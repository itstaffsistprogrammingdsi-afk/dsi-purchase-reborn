import env from '#start/env'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import fs from 'node:fs/promises'
import OpenAI from 'openai'

export type LabelScanResult = {
  name?: string | null
  code?: string | null
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
  priceRmb?: number | null
  moq?: number | null
  notes?: string | null
  rawText?: string | null
  confidence?: number | null
}

const schema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'name',
    'code',
    'lengthCm',
    'widthCm',
    'heightCm',
    'priceRmb',
    'moq',
    'notes',
    'rawText',
    'confidence',
  ],
  properties: {
    name: { type: ['string', 'null'] },
    code: { type: ['string', 'null'] },
    lengthCm: { type: ['number', 'null'], minimum: 0 },
    widthCm: { type: ['number', 'null'], minimum: 0 },
    heightCm: { type: ['number', 'null'], minimum: 0 },
    priceRmb: { type: ['number', 'null'], minimum: 0 },
    moq: { type: ['number', 'null'], minimum: 0 },
    notes: { type: ['string', 'null'] },
    rawText: { type: ['string', 'null'] },
    confidence: { type: ['number', 'null'], minimum: 0, maximum: 1 },
  },
} as const

export class LabelScanService {
  static async scan(file: MultipartFile): Promise<LabelScanResult> {
    const apiKey = env.get('OPENAI_API_KEY')
    if (!apiKey) throw new Error('Layanan AI belum dikonfigurasi.')
    const tmpPath = file.tmpPath
    if (!tmpPath) throw new Error('File label tidak terbaca.')

    const bytes = await fs.readFile(tmpPath)
    if (bytes.length > 10 * 1024 * 1024) throw new Error('Foto label terlalu besar.')
    const extension = file.extname?.toLowerCase()
    const mime =
      extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg'
    const imageUrl = `data:${mime};base64,${bytes.toString('base64')}`

    const client = new OpenAI({
      apiKey,
      baseURL: env.get('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
    })
    const response = await client.responses.create({
      model: env.get('OPENAI_MODEL', 'gpt-5.6-terra'),
      input: [
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: [
                'Baca label, karton, atau kemasan produk ini. Teks bisa Mandarin, Inggris, atau campuran.',
                'Ambil hanya data yang terlihat. Jangan mengarang.',
                'Kembalikan ukuran dalam cm. Jika label memakai mm, bagi 10. Jika ada beberapa ukuran, pilih ukuran produk utama.',
                'Cari pola seperti 尺寸, 规格, 长, 宽, 高, size, dimension, length, width, height, price, 价格, MOQ, 起订量.',
                'priceRmb hanya angka dalam RMB. moq hanya angka. rawText berisi teks penting yang terbaca.',
                'confidence 0..1 menunjukkan keyakinan keseluruhan.',
              ].join('\n'),
            },
            { type: 'input_image', image_url: imageUrl, detail: 'high' },
          ],
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'label_scan',
          strict: true,
          schema,
        },
      },
    })

    return JSON.parse(response.output_text) as LabelScanResult
  }
}
