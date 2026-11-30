import { BaseSeeder } from '@adonisjs/lucid/seeders'
import app from '@adonisjs/core/services/app'
import env from '#start/env'
import Image from '#models/image'
import Product from '#models/product'
import ProductCategory from '#models/product_category'
import ProductType from '#models/product_type'
import { ImageOwnerType } from '#types/enum.type'
import { readFileSync } from 'node:fs'
import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import * as XLSX from 'xlsx'

type ProductImportRow = {
  name: unknown
  code: unknown
  trade_name: unknown
  description: unknown
  category_id: unknown
  type_id: unknown
  allocation: unknown
  length_cm: unknown
  width_cm: unknown
  height_cm: unknown
  cbm_per_unit: unknown
  weight_kg: unknown
  shape: unknown
  color: unknown
  'nama gambar': unknown
}

type ImportSummary = {
  productsCreated: number
  productsUpdated: number
  categoriesCreated: number
  typesCreated: number
  imagesCreated: number
}

export default class ProductImportSeeder extends BaseSeeder {
  private readonly csvPath = app.makePath(
    'database/import/Import Data Purchase - product_ori.csv'
  )

  private readonly imageSourceDirectory = app.makePath('database/import/images')

  async run() {
    const rows = this.readRows()
    const sourceImageNames = await readdir(this.imageSourceDirectory)
    const sourceImagesByNormalizedName = new Map(
      sourceImageNames.map((fileName) => [fileName.toLocaleLowerCase(), fileName])
    )
    const uploadBasePath = env.get('UPLOAD_PATH')
    const uploadRoot = isAbsolute(uploadBasePath) ? uploadBasePath : app.makePath(uploadBasePath)
    const productImageDirectory = join(uploadRoot, 'products')
    const summary: ImportSummary = {
      productsCreated: 0,
      productsUpdated: 0,
      categoriesCreated: 0,
      typesCreated: 0,
      imagesCreated: 0,
    }

    await mkdir(productImageDirectory, { recursive: true })

    const categories = await this.loadCategories()
    const types = await this.loadTypes()

    for (const [index, row] of rows.entries()) {
      const rowNumber = index + 2
      const name = this.requiredText(row.name, 'name', rowNumber)
      const code = this.requiredText(row.code, 'code', rowNumber)
      const categoryName = this.requiredText(row.category_id, 'category_id', rowNumber)
      const typeName = this.requiredText(row.type_id, 'type_id', rowNumber)

      const category = await this.findOrCreateCategory(
        categoryName,
        categories,
        summary
      )
      const type = await this.findOrCreateType(typeName, types, summary)

      // Code alone cannot be used as the import key because the supplied CSV contains
      // different products that intentionally share a code (for example SSTP and SSTB).
      let product = await Product.query()
        .whereRaw('lower(code) = lower(?)', [code])
        .whereRaw('lower(name) = lower(?)', [name])
        .first()

      const payload = {
        name,
        code,
        tradeName: this.optionalText(row.trade_name),
        description: this.optionalText(row.description),
        categoryId: category.id,
        typeId: type.id,
        allocation: this.optionalText(row.allocation),
        lengthCm: this.optionalNumber(row.length_cm, 'length_cm', rowNumber),
        widthCm: this.optionalNumber(row.width_cm, 'width_cm', rowNumber),
        heightCm: this.optionalNumber(row.height_cm, 'height_cm', rowNumber),
        cbmPerUnit: this.optionalNumber(row.cbm_per_unit, 'cbm_per_unit', rowNumber),
        weightKg: this.optionalNumber(row.weight_kg, 'weight_kg', rowNumber),
        shape: this.optionalText(row.shape),
        color: this.optionalText(row.color),
      }

      if (product) {
        await product.merge(payload).save()
        summary.productsUpdated++
      } else {
        product = await Product.create(payload)
        summary.productsCreated++
      }

      const requestedImageName = this.optionalText(row['nama gambar'])
      if (!requestedImageName) continue

      const sourceImageName = this.resolveSourceImageName(
        requestedImageName,
        sourceImagesByNormalizedName
      )

      if (!sourceImageName) {
        throw new Error(
          `Image "${requestedImageName}" referenced on CSV row ${rowNumber} was not found`
        )
      }

      const safeSourceImageName = basename(sourceImageName)
      const storedFileName = `${product.id}_${safeSourceImageName}`
      const storedPath = `uploads/products/${storedFileName}`

      await copyFile(
        join(this.imageSourceDirectory, safeSourceImageName),
        join(productImageDirectory, storedFileName)
      )

      const existingImage = await Image.query()
        .where('ownerType', ImageOwnerType.product)
        .where('ownerId', product.id)
        .where('path', storedPath)
        .first()

      if (!existingImage) {
        const existingImageCount = await Image.query()
          .where('ownerType', ImageOwnerType.product)
          .where('ownerId', product.id)
          .count('* as total')
          .first()
        const sortOrder = Number(existingImageCount?.$extras.total ?? 0)

        await Image.create({
          ownerType: ImageOwnerType.product,
          ownerId: product.id,
          path: storedPath,
          sortOrder,
          isPrimary: sortOrder === 0,
        })
        summary.imagesCreated++
      }
    }

    console.log(
      [
        'Product import complete:',
        `${summary.productsCreated} products created`,
        `${summary.productsUpdated} rows matched/updated`,
        `${summary.categoriesCreated} categories created`,
        `${summary.typesCreated} types created`,
        `${summary.imagesCreated} images created`,
      ].join(' ')
    )
  }

  private readRows() {
    const workbook = XLSX.read(readFileSync(this.csvPath), { type: 'buffer', raw: false })
    const firstSheetName = workbook.SheetNames[0]

    if (!firstSheetName) {
      throw new Error(`No worksheet found in ${this.csvPath}`)
    }

    return XLSX.utils.sheet_to_json<ProductImportRow>(workbook.Sheets[firstSheetName], {
      defval: '',
    })
  }

  private async loadCategories() {
    const categories = await ProductCategory.all()
    return new Map(categories.map((category) => [this.normalize(category.name), category]))
  }

  private async loadTypes() {
    const types = await ProductType.all()
    return new Map(types.map((type) => [this.normalize(type.name), type]))
  }

  private async findOrCreateCategory(
    name: string,
    categories: Map<string, ProductCategory>,
    summary: ImportSummary
  ) {
    const normalizedName = this.normalize(name)
    const existing = categories.get(normalizedName)
    if (existing) return existing

    const category = await ProductCategory.create({ name })
    categories.set(normalizedName, category)
    summary.categoriesCreated++
    return category
  }

  private async findOrCreateType(
    name: string,
    types: Map<string, ProductType>,
    summary: ImportSummary
  ) {
    const normalizedName = this.normalize(name)
    const existing = types.get(normalizedName)
    if (existing) return existing

    const type = await ProductType.create({ name })
    types.set(normalizedName, type)
    summary.typesCreated++
    return type
  }

  private resolveSourceImageName(
    requestedName: string,
    sourceImagesByNormalizedName: Map<string, string>
  ) {
    const safeRequestedName = basename(requestedName)
    const exactMatch = sourceImagesByNormalizedName.get(safeRequestedName.toLocaleLowerCase())
    if (exactMatch) return exactMatch

    // Two entries in the source CSV use `,jpg` even though the actual files use `.jpg`.
    const correctedExtension = safeRequestedName.replace(/,([a-z0-9]+)$/i, '.$1')
    return sourceImagesByNormalizedName.get(correctedExtension.toLocaleLowerCase())
  }

  private requiredText(value: unknown, column: string, rowNumber: number) {
    const text = this.optionalText(value)
    if (!text) throw new Error(`Missing ${column} on CSV row ${rowNumber}`)
    return text
  }

  private optionalText(value: unknown) {
    const text = String(value ?? '').trim()
    return text || undefined
  }

  private optionalNumber(value: unknown, column: string, rowNumber: number) {
    const text = this.optionalText(value)
    if (text === undefined) return undefined

    const number = Number(text)
    if (!Number.isFinite(number)) {
      throw new Error(`Invalid ${column} value "${text}" on CSV row ${rowNumber}`)
    }

    return number
  }

  private normalize(value: string) {
    return value.trim().toLocaleLowerCase()
  }
}
