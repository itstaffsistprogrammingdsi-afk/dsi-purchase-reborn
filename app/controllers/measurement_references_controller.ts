import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import MeasurementReference from '#models/measurement_reference'
import { UserRole } from '#types/enum.type'

function numberOrNull(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function axesFor(kind: string, value: unknown) {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value === 'string' && value) {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {
      return value.split(',').map((item) => item.trim())
    }
  }
  return kind === 'line' ? ['length'] : ['width', 'height']
}

export default class MeasurementReferencesController {
  async index({ inertia, auth }: HttpContext) {
    const references = await MeasurementReference.query()
      .orderBy('isFavorite', 'desc')
      .orderBy('lastUsedAt', 'desc')
      .orderBy('name', 'asc')
    return inertia.render('measure/references', {
      references: references.map((reference) => reference.serialize()),
      isAdmin: auth.user?.role === UserRole.superadmin,
    })
  }

  async list() {
    return MeasurementReference.query()
      .where('isActive', true)
      .orderBy('isFavorite', 'desc')
      .orderBy('lastUsedAt', 'desc')
      .orderBy('name', 'asc')
  }

  async store({ request, response, auth }: HttpContext) {
    const payload = this.readPayload(request.all(), auth.user?.role === UserRole.superadmin)
    if ('error' in payload) return response.badRequest({ message: payload.error })

    const reference = await MeasurementReference.create({
      ...payload.value,
      createdBy: auth.user!.id,
      isActive: true,
    })
    return response.created(reference)
  }

  async update({ params, request, response, auth }: HttpContext) {
    const reference = await MeasurementReference.findOrFail(params.id)
    const isAdmin = auth.user?.role === UserRole.superadmin
    if (reference.isVerified && !isAdmin) {
      return response.forbidden({
        message: 'Pembanding terverifikasi hanya bisa diubah admin.',
      })
    }

    const payload = this.readPayload(request.all(), isAdmin, reference)
    if ('error' in payload) return response.badRequest({ message: payload.error })

    reference.merge(payload.value)
    await reference.save()
    return reference
  }

  async destroy({ params, response, auth }: HttpContext) {
    const reference = await MeasurementReference.findOrFail(params.id)
    if (reference.isVerified && auth.user?.role !== UserRole.superadmin) {
      return response.forbidden({ message: 'Pembanding terverifikasi hanya bisa dihapus admin.' })
    }
    await reference.delete()
    return response.ok({ message: 'Pembanding dihapus' })
  }

  async toggleFavorite({ params }: HttpContext) {
    const reference = await MeasurementReference.findOrFail(params.id)
    reference.isFavorite = !reference.isFavorite
    await reference.save()
    return reference
  }

  async touch({ params }: HttpContext) {
    const reference = await MeasurementReference.findOrFail(params.id)
    reference.lastUsedAt = DateTime.now()
    await reference.save()
    return { ok: true }
  }

  private readPayload(
    input: Record<string, any>,
    isAdmin: boolean,
    existing?: MeasurementReference
  ) {
    const name = String(input.name ?? existing?.name ?? '').trim()
    const kind: 'rect' | 'line' =
      String(input.kind ?? existing?.kind ?? 'rect') === 'line' ? 'line' : 'rect'
    if (!name) return { error: 'Nama pembanding wajib diisi.' }

    const widthMm = numberOrNull(input.widthMm ?? existing?.widthMm)
    const heightMm = numberOrNull(input.heightMm ?? existing?.heightMm)
    const lengthMm = numberOrNull(input.lengthMm ?? existing?.lengthMm)
    if (kind === 'line' && !lengthMm) {
      return { error: 'Panjang pembanding garis wajib diisi.' }
    }
    if (kind === 'rect' && (!widthMm || !heightMm)) {
      return { error: 'Panjang dan lebar pembanding wajib diisi.' }
    }

    return {
      value: {
        name: name.slice(0, 120),
        kind,
        widthMm,
        heightMm,
        lengthMm,
        thicknessMm: numberOrNull(input.thicknessMm ?? existing?.thicknessMm),
        calibrationAxes: axesFor(
          kind,
          input.calibrationAxes ?? existing?.calibrationAxes ?? undefined
        ),
        isFlat:
          input.isFlat === undefined
            ? (existing?.isFlat ?? true)
            : input.isFlat === true || input.isFlat === 'true',
        isFavorite:
          input.isFavorite === undefined
            ? (existing?.isFavorite ?? false)
            : input.isFavorite === true || input.isFavorite === 'true',
        isVerified: isAdmin
          ? input.isVerified === undefined
            ? (existing?.isVerified ?? false)
            : input.isVerified === true || input.isVerified === 'true'
          : (existing?.isVerified ?? false),
        notes: String(input.notes ?? existing?.notes ?? '').trim() || null,
      },
    }
  }
}
