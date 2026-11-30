import AiPurchaseItem from '#models/ai_purchase_item'
import ProductCategory from '#models/product_category'
import ProductType from '#models/product_type'
import env from '#start/env'
import type { AiProductPrediction } from '#types/ai_purchase.type'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import OpenAI from 'openai'

const MAX_ATTEMPTS = 3

const predictionSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'name',
    'tradeName',
    'description',
    'lengthCm',
    'widthCm',
    'heightCm',
    'color',
    'shape',
    'categoryId',
    'typeId',
    'confidence',
    'uncertaintyNotes',
  ],
  properties: {
    name: { type: 'string' },
    tradeName: { type: ['string', 'null'] },
    description: { type: ['string', 'null'] },
    lengthCm: { type: ['number', 'null'], minimum: 0 },
    widthCm: { type: ['number', 'null'], minimum: 0 },
    heightCm: { type: ['number', 'null'], minimum: 0 },
    color: { type: ['string', 'null'] },
    shape: { type: ['string', 'null'] },
    categoryId: { type: ['string', 'null'] },
    typeId: { type: ['string', 'null'] },
    confidence: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'dimensions', 'color', 'shape', 'category', 'type'],
      properties: {
        name: { type: 'number', minimum: 0, maximum: 1 },
        dimensions: { type: 'number', minimum: 0, maximum: 1 },
        color: { type: 'number', minimum: 0, maximum: 1 },
        shape: { type: 'number', minimum: 0, maximum: 1 },
        category: { type: 'number', minimum: 0, maximum: 1 },
        type: { type: 'number', minimum: 0, maximum: 1 },
      },
    },
    uncertaintyNotes: { type: 'array', items: { type: 'string' } },
  },
} as const

export class AiPurchaseAnalysisService {
  static async claim(limit = env.get('OPENAI_CONCURRENCY', 3)) {
    return db.transaction(async (trx) => {
      await trx
        .from('ai_purchase_items')
        .where('status', 'processing')
        .where('started_at', '<', DateTime.now().minus({ minutes: 15 }).toSQL())
        .update({
          status: 'pending',
          error_message: 'Job dipulihkan setelah worker berhenti sebelum selesai.',
          next_attempt_at: DateTime.now().toSQL(),
          updated_at: DateTime.now().toSQL(),
        })

      const rows = await trx
        .from('ai_purchase_items')
        .where('status', 'pending')
        .where((query) =>
          query
            .whereNull('next_attempt_at')
            .orWhere('next_attempt_at', '<=', DateTime.now().toSQL())
        )
        .where('attempt_count', '<', MAX_ATTEMPTS)
        .orderBy('created_at', 'asc')
        .forUpdate()
        .skipLocked()
        .limit(limit)
        .select('id')

      const ids = rows.map((row) => row.id as string)
      if (ids.length) {
        await trx
          .from('ai_purchase_items')
          .whereIn('id', ids)
          .update({
            status: 'processing',
            started_at: DateTime.now().toSQL(),
            error_message: null,
            attempt_count: db.raw('attempt_count + 1'),
            updated_at: DateTime.now().toSQL(),
          })
      }
      return ids
    })
  }

  static async processAvailable() {
    if (!env.get('OPENAI_API_KEY')) {
      throw new Error('OPENAI_API_KEY belum dikonfigurasi; antrean tidak diproses.')
    }
    const ids = await this.claim()
    await Promise.allSettled(ids.map((id) => this.processItem(id)))
    return ids.length
  }

  static async processItem(id: string) {
    const item = await AiPurchaseItem.query()
      .where('id', id)
      .preload('frontImage')
      .preload('sideImage')
      .preload('backImage')
      .preload('leftImage')
      .preload('topImage')
      .preload('bottomImage')
      .firstOrFail()

    try {
      if (!item.frontImage || !item.sideImage) throw new Error('Foto depan dan kanan tidak lengkap')
      const apiKey = env.get('OPENAI_API_KEY')
      if (!apiKey) throw new Error('OPENAI_API_KEY belum dikonfigurasi')

      const views = [
        { label: 'depan', image: item.frontImage },
        { label: 'belakang', image: item.backImage },
        { label: 'kiri', image: item.leftImage },
        { label: 'kanan', image: item.sideImage },
        { label: 'atas', image: item.topImage },
        { label: 'bawah', image: item.bottomImage },
      ].filter((view) => Boolean(view.image))

      const [categories, types, ...encodedViews] = await Promise.all([
        ProductCategory.all(),
        ProductType.all(),
        ...views.map((view) => this.toDataUrl(view.image!.path)),
      ])

      const model = env.get('OPENAI_MODEL', 'gpt-5.6-terra')
      const baseURL = env.get('OPENAI_BASE_URL', 'https://api.openai.com/v1')
      const client = new OpenAI({ apiKey, baseURL })
      const schema = {
        ...predictionSchema,
        properties: {
          ...predictionSchema.properties,
          categoryId: {
            type: ['string', 'null'],
            enum: [...categories.map((row) => row.id), null],
          },
          typeId: { type: ['string', 'null'], enum: [...types.map((row) => row.id), null] },
        },
      }
      const response = await client.responses.create({
        model,
        input: [
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: [
                  `Analisis satu produk dari foto multi-sisi: ${views.map((view) => view.label).join(', ')}.`,
                  'Gunakan semua sudut yang tersedia untuk memperkirakan bentuk dan dimensi; jangan mengulang objek yang sama sebagai produk berbeda.',
                  'Penggaris Joyko 30 cm adalah acuan skala. Estimasikan dimensi hanya jika perspektif memungkinkan.',
                  'Jangan mengarang atribut yang tidak terlihat; gunakan null dan jelaskan ketidakpastian.',
                  `Kategori tersedia: ${categories.map((row) => `${row.id}=${row.name}`).join(', ')}`,
                  `Tipe tersedia: ${types.map((row) => `${row.id}=${row.name}`).join(', ')}`,
                  'categoryId dan typeId hanya boleh memakai ID dari daftar; gunakan null jika tidak cocok.',
                ].join('\n'),
              },
              ...encodedViews.map((imageUrl) => ({
                type: 'input_image' as const,
                image_url: imageUrl,
                detail: 'high' as const,
              })),
            ],
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'product_prediction',
            strict: true,
            schema,
          },
        },
      })

      const result = JSON.parse(response.output_text) as AiProductPrediction
      item.merge({
        status: 'succeeded',
        aiResult: result,
        editedResult: result,
        model,
        responseId: response.id,
        inputTokens: response.usage?.input_tokens,
        outputTokens: response.usage?.output_tokens,
        errorMessage: null,
        finishedAt: DateTime.now(),
        nextAttemptAt: null,
      })
      await item.save()
    } catch (error) {
      const finalFailure = item.attemptCount >= MAX_ATTEMPTS
      item.merge({
        status: finalFailure ? 'failed' : 'pending',
        errorMessage: error instanceof Error ? error.message : 'Analisis gagal',
        finishedAt: finalFailure ? DateTime.now() : null,
        nextAttemptAt: finalFailure
          ? null
          : DateTime.now().plus({ seconds: Math.pow(2, item.attemptCount) * 5 }),
      })
      await item.save()
      throw error
    }
  }

  private static async toDataUrl(path: string) {
    const relative = path.replace(/^uploads\//, '')
    const bytes = await fs.readFile(join(env.get('UPLOAD_PATH'), relative))
    const extension = relative.split('.').pop()?.toLowerCase()
    const mime =
      extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg'
    return `data:${mime};base64,${bytes.toString('base64')}`
  }
}
