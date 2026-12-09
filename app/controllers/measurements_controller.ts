import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { unlink } from 'node:fs/promises'
import MeasurementPhoto from '#models/measurement_photo'
import MeasurementSession, { type ArMeasurement } from '#models/measurement_session'
import {
  SIDE_AXES_SERVER,
  computeSessionDimensions,
  suggestNextSides,
  type MeasureAxis,
  type MeasureSide,
} from '#services/measurement_rules'
import { resolveUploadPath } from '#services/upload_path'

const SIDES: MeasureSide[] = ['front', 'back', 'right', 'left', 'top', 'bottom']
const SIDE_LABELS: Record<MeasureSide, string> = {
  front: 'Depan',
  back: 'Belakang',
  right: 'Kanan',
  left: 'Kiri',
  top: 'Atas',
  bottom: 'Bawah',
}
const AXIS_LABELS: Record<MeasureAxis, string> = {
  length: 'Panjang',
  width: 'Lebar',
  height: 'Tinggi',
}
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type PhotoValues = Partial<Record<MeasureAxis, number>>

function readJson<T>(value: unknown): T | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T
    } catch {
      return null
    }
  }
  if (typeof value === 'object') return value as T
  return null
}

function numberOrNull(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function round(value: number, digits = 2) {
  return Number(value.toFixed(digits))
}

function isUniqueViolation(error: unknown) {
  const candidate = error as { code?: string; cause?: { code?: string } }
  return candidate?.code === '23505' || candidate?.cause?.code === '23505'
}

export default class MeasurementsController {
  async index({ inertia, request, auth }: HttpContext) {
    const page = Number(request.input('page', 1)) || 1
    const search = String(request.input('q', '') ?? '').trim()
    const status = String(request.input('status', '') ?? '')

    const query = MeasurementSession.query()
      .where('userId', auth.user!.id)
      .preload('photos')
      .orderBy('updatedAt', 'desc')

    if (search) query.whereILike('name', `%${search}%`)
    if (status === 'draft' || status === 'completed') query.where('status', status)

    const sessions = await query.paginate(page, 20)
    const serialized = sessions.serialize()

    return inertia.render('measure/index', {
      sessions: serialized,
      filters: { q: search, status },
    })
  }

  async show({ inertia, params, auth, response }: HttpContext) {
    const session = await MeasurementSession.query()
      .where('id', params.id)
      .where('userId', auth.user!.id)
      .preload('photos')
      .first()

    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })

    return inertia.render('measure/show', { session: this.serialize(session) })
  }

  async showApi({ params, auth, response }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    await session.load('photos')
    return this.serialize(session)
  }

  async list({ request, auth }: HttpContext) {
    const page = Number(request.input('page', 1)) || 1
    const search = String(request.input('q', '') ?? '').trim()
    const query = MeasurementSession.query()
      .where('userId', auth.user!.id)
      .preload('photos')
      .orderBy('updatedAt', 'desc')
    if (search) query.whereILike('name', `%${search}%`)
    return query.paginate(page, 20)
  }

  async store({ request, response, auth }: HttpContext) {
    const name = String(request.input('name', '') ?? '').trim()
    if (name.length < 1 || name.length > 160) {
      return response.badRequest({ message: 'Nama objek wajib diisi, maksimal 160 karakter.' })
    }

    const unit = request.input('unit', 'cm')
    const mode = request.input('mode', 'reference')
    if (!['cm', 'mm'].includes(unit)) {
      return response.badRequest({ message: 'Satuan harus cm atau mm.' })
    }
    if (!['reference', 'webxr'].includes(mode)) {
      return response.badRequest({ message: 'Mode pengukuran tidak dikenal.' })
    }

    const rawClientId = String(request.input('clientId', '') ?? '').trim()
    if (rawClientId && !UUID_PATTERN.test(rawClientId)) {
      return response.badRequest({ message: 'clientId harus berupa UUID yang valid.' })
    }
    const clientId = rawClientId || null

    if (clientId) {
      const existing = await MeasurementSession.query()
        .where('userId', auth.user!.id)
        .where('clientId', clientId)
        .first()
      if (existing) {
        await existing.load('photos')
        return response.ok(this.serialize(existing))
      }
    }

    const payload = {
      userId: auth.user!.id,
      clientId,
      name,
      unit: unit as 'cm' | 'mm',
      mode: mode as 'reference' | 'webxr',
      status: 'draft' as const,
      notes: String(request.input('notes', '') ?? '').trim() || null,
    }

    try {
      const session = await MeasurementSession.create(payload)
      return response.created(this.serialize(session))
    } catch (error) {
      // Dua tab atau retry bersamaan bisa melewati pengecekan di atas.
      if (clientId && isUniqueViolation(error)) {
        const existing = await MeasurementSession.query()
          .where('userId', auth.user!.id)
          .where('clientId', clientId)
          .first()
        if (existing) {
          await existing.load('photos')
          return response.ok(this.serialize(existing))
        }
      }
      throw error
    }
  }

  async update({ params, request, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    if (session.status === 'completed') {
      return response.conflict({ message: 'Sesi yang sudah selesai tidak bisa diubah.' })
    }

    if (request.input('name') !== undefined) {
      const name = String(request.input('name', '') ?? '').trim()
      if (!name) return response.badRequest({ message: 'Nama objek tidak boleh kosong.' })
      session.name = name.slice(0, 160)
    }
    if (request.input('notes') !== undefined) {
      session.notes = String(request.input('notes', '') ?? '').trim() || null
    }
    if (request.input('unit') !== undefined) {
      const unit = String(request.input('unit'))
      if (!['cm', 'mm'].includes(unit)) {
        return response.badRequest({ message: 'Satuan harus cm atau mm.' })
      }
      session.unit = unit as 'cm' | 'mm'
    }

    await session.save()
    await session.load('photos')
    return this.serialize(session)
  }

  async destroy({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    await session.load('photos')
    for (const photo of session.photos) await this.removeFile(photo.path)
    await session.delete()
    return response.ok({ message: 'Sesi pengukuran dihapus.' })
  }

  async upsertPhoto({ params, request, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    if (session.status === 'completed') {
      return response.conflict({ message: 'Sesi yang sudah selesai tidak bisa diubah.' })
    }

    const side = String(request.input('side', '')) as MeasureSide
    if (!SIDES.includes(side)) return response.badRequest({ message: 'Sisi foto tidak dikenal.' })

    const values = readJson<PhotoValues>(request.input('values')) ?? {}
    const allowedAxes = SIDE_AXES_SERVER[side]
    const cleanValues: PhotoValues = {}
    for (const axis of allowedAxes) {
      const value = Number(values[axis])
      if (Number.isFinite(value) && value > 0) cleanValues[axis] = round(value)
    }
    if (!Object.keys(cleanValues).length) {
      return response.badRequest({
        message: `Isi minimal satu dimensi untuk sisi ${SIDE_LABELS[side]}.`,
      })
    }

    const file = request.file('photo', {
      size: '15mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })

    const existing = await MeasurementPhoto.query()
      .where('sessionId', session.id)
      .where('side', side)
      .first()

    if (!existing && !file) {
      return response.badRequest({ message: 'Foto sisi wajib diunggah.' })
    }
    if (file && !file.isValid) {
      return response.badRequest({
        message: 'Foto harus JPG, PNG, atau WebP maksimal 15 MB.',
      })
    }

    let path = existing?.path ?? null
    if (file) {
      const extension = file.extname || 'jpg'
      const fileName = `${side}_${crypto.randomUUID()}.${extension}`
      await file.move(resolveUploadPath('measurements', session.id), { name: fileName })
      path = `uploads/measurements/${session.id}/${fileName}`
    }

    const points = readJson<Record<string, unknown>>(request.input('points'))
    const meta = readJson<Record<string, unknown>>(request.input('meta'))
    const payload = {
      sessionId: session.id,
      side,
      path: path!,
      referenceType: request.input('referenceType') ? String(request.input('referenceType')) : null,
      referenceWidthMm: numberOrNull(request.input('referenceWidthMm')),
      referenceHeightMm: numberOrNull(request.input('referenceHeightMm')),
      scalePxPerMm: numberOrNull(request.input('scalePxPerMm')),
      points,
      values: cleanValues,
      method: (['webxr', 'reference', 'manual'].includes(String(request.input('method')))
        ? String(request.input('method'))
        : 'reference') as 'webxr' | 'reference' | 'manual',
      accuracyPct: numberOrNull(request.input('accuracyPct')),
      meta,
    }

    const photo = existing ?? new MeasurementPhoto()
    photo.merge(payload)
    await photo.save()

    if (file && existing?.path && existing.path !== path) await this.removeFile(existing.path)

    await this.recalculate(session)
    await session.load('photos')
    return response.ok({
      photo: this.serializePhoto(photo),
      session: this.serialize(session),
    })
  }

  async deletePhoto({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    if (session.status === 'completed') {
      return response.conflict({ message: 'Sesi yang sudah selesai tidak bisa diubah.' })
    }

    const photo = await MeasurementPhoto.query()
      .where('id', params.photoId)
      .where('sessionId', session.id)
      .first()
    if (!photo) return response.notFound({ message: 'Foto tidak ditemukan.' })

    await this.removeFile(photo.path)
    await photo.delete()
    await this.recalculate(session)
    await session.load('photos')
    return response.ok({ session: this.serialize(session) })
  }

  async saveAr({ params, request, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    if (session.status === 'completed') {
      return response.conflict({ message: 'Sesi yang sudah selesai tidak bisa diubah.' })
    }

    const lengthMm = Number(request.input('lengthMm'))
    const widthMm = Number(request.input('widthMm'))
    const heightMm = Number(request.input('heightMm'))
    const axes = [lengthMm, widthMm, heightMm]
    if (axes.some((value) => !Number.isFinite(value) || value < 1 || value > 100000)) {
      return response.badRequest({
        message: 'Hasil AR harus berisi panjang, lebar, dan tinggi yang valid.',
      })
    }

    const methodInput = String(request.input('method', 'webxr'))
    const method = methodInput === 'arcore' ? 'arcore' : 'webxr'
    const accuracy = Number(request.input('accuracyPct', method === 'arcore' ? 2 : 2.5))
    const measurement: ArMeasurement = {
      lengthMm: round(lengthMm, 1),
      widthMm: round(widthMm, 1),
      heightMm: round(heightMm, 1),
      accuracyPct: Number(Math.min(10, Math.max(0.5, accuracy)).toFixed(1)),
      method,
      label: method === 'arcore' ? 'ARCore' : 'WebXR AR',
      trackingQuality: String(request.input('trackingQuality', 'good')).slice(0, 40),
      measuredAt: String(request.input('measuredAt', new Date().toISOString())),
      device: String(request.header('user-agent') ?? '').slice(0, 180) || undefined,
    }

    session.arMeasurement = measurement
    session.mode = 'webxr'
    await session.save()
    await this.recalculate(session)
    await session.load('photos')
    return response.ok(this.serialize(session))
  }

  async deleteAr({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    if (session.status === 'completed') {
      return response.conflict({ message: 'Sesi yang sudah selesai tidak bisa diubah.' })
    }
    session.arMeasurement = null
    session.mode = 'reference'
    await session.save()
    await this.recalculate(session)
    await session.load('photos')
    return response.ok(this.serialize(session))
  }

  async complete({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    await session.load('photos')

    const result = computeSessionDimensions(
      session.photos.map((photo) => ({
        side: photo.side,
        values: photo.values ?? {},
        accuracyPct: photo.accuracyPct === null ? null : Number(photo.accuracyPct),
      })),
      3,
      this.directValues(session)
    )

    if (!result.complete) {
      return response.status(422).send({
        message: `Dimensi ${result.missing
          .map((axis) => AXIS_LABELS[axis])
          .join(', ')} belum tersedia. Tambahkan foto sisi lain.`,
        missing: result.missing,
        suggestedSides: suggestNextSides(
          session.photos.map((photo) => ({ side: photo.side, values: photo.values ?? {} }))
        ),
      })
    }

    session.lengthCm = result.lengthCm
    session.widthCm = result.widthCm
    session.heightCm = result.heightCm
    session.accuracyPct = result.accuracyPct
    session.sufficiency = result as unknown as Record<string, unknown>
    session.status = 'completed'
    session.completedAt = DateTime.now()
    await session.save()
    return this.serialize(session)
  }

  async reopen({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    session.status = 'draft'
    session.completedAt = null
    await session.save()
    await session.load('photos')
    return this.serialize(session)
  }

  async exportJson({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    await session.load('photos')

    const data = {
      ...this.serialize(session),
      exportedAt: new Date().toISOString(),
      disclaimer:
        'Hasil pengukuran bersifat estimasi. Metode referensi ±1–3% untuk benda datar; akurasi menurun jika objek tidak sebidang dengan referensi.',
    }
    const fileName = `ukur-${this.slug(session.name)}-${session.id.slice(0, 8)}.json`
    return response
      .header('Content-Type', 'application/json; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${fileName}"`)
      .send(JSON.stringify(data, null, 2))
  }

  async exportCsv({ params, response, auth }: HttpContext) {
    const session = await this.findSession(params.id, auth.user!.id)
    if (!session) return response.notFound({ message: 'Sesi pengukuran tidak ditemukan.' })
    await session.load('photos')

    const rows: string[][] = [
      ['Sesi', 'Sisi', 'Panjang (cm)', 'Lebar (cm)', 'Tinggi (cm)', 'Metode', 'Akurasi (%)'],
    ]
    rows.push([
      session.name,
      'Ringkasan',
      session.lengthCm === null ? '' : String(session.lengthCm),
      session.widthCm === null ? '' : String(session.widthCm),
      session.heightCm === null ? '' : String(session.heightCm),
      session.mode,
      session.accuracyPct === null ? '' : String(session.accuracyPct),
    ])
    for (const photo of session.photos) {
      rows.push([
        session.name,
        SIDE_LABELS[photo.side] ?? photo.side,
        photo.values?.length ? String(round(photo.values.length / 10)) : '',
        photo.values?.width ? String(round(photo.values.width / 10)) : '',
        photo.values?.height ? String(round(photo.values.height / 10)) : '',
        photo.method,
        photo.accuracyPct === null ? '' : String(photo.accuracyPct),
      ])
    }

    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n')
    const fileName = `ukur-${this.slug(session.name)}-${session.id.slice(0, 8)}.csv`
    return response
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${fileName}"`)
      .send(`\uFEFF${csv}`)
  }

  private async findSession(id: string, userId: string) {
    return MeasurementSession.query().where('id', id).where('userId', userId).first()
  }

  private directValues(session: MeasurementSession) {
    const ar = session.arMeasurement
    if (!ar) return null
    const values = {
      lengthMm: Number(ar.lengthMm),
      widthMm: Number(ar.widthMm),
      heightMm: Number(ar.heightMm),
      accuracyPct: ar.accuracyPct === undefined ? null : Number(ar.accuracyPct),
      label: ar.label ?? 'WebXR AR',
    }
    if (
      ![values.lengthMm, values.widthMm, values.heightMm].every(
        (value) => Number.isFinite(value) && value > 0
      )
    ) {
      return null
    }
    return values
  }

  private async recalculate(session: MeasurementSession) {
    const photos = await MeasurementPhoto.query().where('sessionId', session.id)
    const result = computeSessionDimensions(
      photos.map((photo) => ({
        side: photo.side,
        values: photo.values ?? {},
        accuracyPct: photo.accuracyPct === null ? null : Number(photo.accuracyPct),
      })),
      3,
      this.directValues(session)
    )
    session.lengthCm = result.lengthCm
    session.widthCm = result.widthCm
    session.heightCm = result.heightCm
    session.accuracyPct = result.accuracyPct
    session.sufficiency = result as unknown as Record<string, unknown>
    if (!result.complete) {
      session.status = 'draft'
      session.completedAt = null
    }
    await session.save()
  }

  private serialize(session: MeasurementSession) {
    return {
      ...session.serialize(),
      photos: (session.photos ?? []).map((photo) => this.serializePhoto(photo)),
    }
  }

  private serializePhoto(photo: MeasurementPhoto) {
    return photo.serialize()
  }

  private async removeFile(path: string | null) {
    if (!path) return
    const relative = path.replace(/^uploads\//, '')
    await unlink(resolveUploadPath(relative)).catch(() => undefined)
  }

  private slug(name: string) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)
  }
}
