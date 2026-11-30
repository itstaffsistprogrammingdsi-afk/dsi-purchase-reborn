import Image from '#models/image'
import Product from '#models/product'
import ProductCategory from '#models/product_category'
import ProductComponent from '#models/product_component'
import ProductType from '#models/product_type'
import Purchase from '#models/purchase'
import PurchaseBatch from '#models/purchase_batch'
import PurchaseDetail from '#models/purchase_detail'
import Supplier from '#models/supplier'
import SupplierPurchase from '#models/supplier_purchase'
import Unit from '#models/unit'
import { CbmService } from '#services/cbm_service'
import { ImageOwnerType } from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import ExcelJS from 'exceljs'
import { DateTime } from 'luxon'
import { createHash } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

export type KemasanImportMode = 'preview' | 'apply'

type GroupColor = 'yellow' | 'red' | 'green' | 'unknown' | 'mixed'

export type KemasanImportRow = {
  rowNumber: number
  arrivalDates: DateTime[]
  batchName: string
  supplierName: string
  statusText: string
  componentName: string
  productCode?: string
  catalogName: string
  packagingType: string
  orderedQty: number
  color: Exclude<GroupColor, 'mixed'>
}

export type KemasanImportGroup = {
  key: string
  catalogName: string
  rows: KemasanImportRow[]
  color: GroupColor
}

export type KemasanImportGroupReport = {
  catalogName: string
  rows: number[]
  color: GroupColor
  componentCount: number
  status: 'skipped' | 'ready' | 'applied'
  productMatch?: 'catalog' | 'component' | 'code' | 'created'
  productName?: string
  actions: string[]
  warnings: string[]
}

export type KemasanImportReport = {
  mode: KemasanImportMode
  workbook: string
  sheet: 'KEMASAN'
  generatedAt: string
  totals: {
    dataRows: number
    groups: number
    yellowGroups: number
    redGroups: number
    greenGroups: number
    appliedGroups: number
    skippedGroups: number
    purchasesCreated: number
    duplicatePurchases: number
    productsCreated: number
    componentsCreated: number
    componentsUpdated: number
    componentsDeleted: number
    suppliersCreated: number
    batchesCreated: number
    imagesCreated: number
  }
  ignoredRowsWithoutCatalog: number[]
  groups: KemasanImportGroupReport[]
}

type EmbeddedImage = {
  buffer: Buffer
  extension: 'png' | 'jpeg'
}

type ParsedWorkbook = {
  groups: KemasanImportGroup[]
  imagesByRow: Map<number, EmbeddedImage>
  ignoredRowsWithoutCatalog: number[]
}

type ProductResolution = {
  product?: Product
  match?: 'catalog' | 'component' | 'code'
  ambiguousNames?: string[]
}

type SupportingResolution<T> = {
  record?: T
  wouldCreate: boolean
  ambiguousNames?: string[]
}

const SHEET_NAME = 'KEMASAN'
const HEADER_ROW = 4
const FIRST_DATA_ROW = 5
const REQUIRED_HEADERS = new Map<number, string>([
  [1, 'TGL DATANG'],
  [2, 'KODE BATCH/KEBERANGKATAN'],
  [4, 'SUPPLIER'],
  [5, 'STATUS KELENGKAPAN DI SISTEM'],
  [7, 'NAMA BARANG'],
  [8, 'KODE BARANG'],
  [9, 'NAMA BARANG SESUAI KATALOG'],
  [18, 'JENIS'],
  [23, 'QTY PESAN'],
])

const COLORS: Record<string, Exclude<GroupColor, 'mixed'>> = {
  FFFFFF00: 'yellow',
  FFCC4125: 'red',
  FF93C47D: 'green',
}

export function normalizeKemasanText(value: string) {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

export function normalizeSupplierName(value: string) {
  return normalizeKemasanText(value)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\bcosmetics\b/g, 'cosmetic')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeBatchName(value: string) {
  return value
    .trim()
    .replace(/^batch\s+\d+\s*\/\s*/i, '')
    .replace(/\s+/g, ' ')
}

export function calculateComponentRatio(componentQty: number, productQty: number) {
  if (!Number.isFinite(productQty) || productQty <= 0) {
    throw new Error('QTY PESAN baris pertama harus lebih dari 0')
  }
  const ratio = componentQty / productQty
  if (!Number.isFinite(ratio) || ratio <= 0) {
    throw new Error('QTY PESAN komponen harus lebih dari 0')
  }
  return Number(ratio.toFixed(4))
}

export function classifyGroupColor(rows: KemasanImportRow[]): GroupColor {
  const colors = new Set(rows.map((row) => row.color))
  return colors.size === 1 ? [...colors][0] : 'mixed'
}

export class KemasanImportService {
  private readonly createdFilePaths: string[] = []

  constructor(
    private readonly workbookPath: string,
    private readonly uploadRoot: string
  ) {}

  async run(mode: KemasanImportMode): Promise<KemasanImportReport> {
    const parsed = await this.parseWorkbook()
    const report = this.createReport(mode, parsed)

    if (mode === 'preview') {
      for (const group of parsed.groups) {
        await this.processGroup(group, parsed.imagesByRow, report)
      }
      this.finalizeReport(report)
      return report
    }

    try {
      await db.transaction(async (trx) => {
        const purchaseCache = new Map<string, SupplierPurchase>()
        for (const group of parsed.groups) {
          await this.processGroup(group, parsed.imagesByRow, report, trx, purchaseCache)
        }
        await this.refreshTouchedPurchasesAndBatches(purchaseCache, trx)
      })
    } catch (error) {
      await Promise.all(this.createdFilePaths.map((path) => unlink(path).catch(() => undefined)))
      throw error
    }

    this.finalizeReport(report)
    return report
  }

  private async parseWorkbook(): Promise<ParsedWorkbook> {
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(this.workbookPath)
    const worksheet = workbook.getWorksheet(SHEET_NAME)
    if (!worksheet) throw new Error(`Sheet "${SHEET_NAME}" tidak ditemukan`)

    for (const [column, expected] of REQUIRED_HEADERS) {
      const actual = this.textValue(worksheet.getCell(HEADER_ROW, column).value)
      if (actual !== expected) {
        throw new Error(
          `Header ${worksheet.getCell(HEADER_ROW, column).address} harus "${expected}", ditemukan "${actual}"`
        )
      }
    }

    const groupsByKey = new Map<string, KemasanImportRow[]>()
    const ignoredRowsWithoutCatalog: number[] = []
    for (let rowNumber = FIRST_DATA_ROW; rowNumber <= worksheet.rowCount; rowNumber++) {
      const componentName = this.textValue(worksheet.getCell(rowNumber, 7).value)
      const catalogName = this.textValue(worksheet.getCell(rowNumber, 9).value)
      if (!catalogName) {
        if (componentName) ignoredRowsWithoutCatalog.push(rowNumber)
        continue
      }

      const row: KemasanImportRow = {
        rowNumber,
        arrivalDates: this.dateValues(worksheet.getCell(rowNumber, 1).value),
        batchName: this.textValue(worksheet.getCell(rowNumber, 2).value),
        supplierName: this.textValue(worksheet.getCell(rowNumber, 4).value),
        statusText: this.textValue(worksheet.getCell(rowNumber, 5).value),
        componentName,
        productCode: this.optionalText(worksheet.getCell(rowNumber, 8).value),
        catalogName: catalogName.replace(/\s+/g, ' ').trim(),
        packagingType: this.textValue(worksheet.getCell(rowNumber, 18).value),
        orderedQty: this.numberValue(worksheet.getCell(rowNumber, 23).value),
        color: this.cellColor(worksheet.getCell(rowNumber, 9)),
      }
      const key = normalizeKemasanText(row.catalogName)
      groupsByKey.set(key, [...(groupsByKey.get(key) ?? []), row])
    }

    const imagesByRow = new Map<number, EmbeddedImage>()
    for (const image of worksheet.getImages()) {
      const rowNumber = image.range.tl.nativeRow + 1
      const columnNumber = image.range.tl.nativeCol + 1
      if (columnNumber !== 6 || imagesByRow.has(rowNumber)) continue
      const media = workbook.getImage(Number(image.imageId))
      const extension = media.extension
      if (extension !== 'png' && extension !== 'jpeg') continue
      const buffer = media.buffer ?? (media.filename ? await readFile(media.filename) : undefined)
      if (!buffer) continue
      imagesByRow.set(rowNumber, {
        buffer: Buffer.from(buffer as unknown as Uint8Array),
        extension,
      })
    }

    const groups = [...groupsByKey.entries()].map(([key, rows]) => ({
      key,
      catalogName: rows[0].catalogName,
      rows,
      color: classifyGroupColor(rows),
    }))

    return { groups, imagesByRow, ignoredRowsWithoutCatalog }
  }

  private createReport(mode: KemasanImportMode, parsed: ParsedWorkbook): KemasanImportReport {
    const colorCount = (color: GroupColor) =>
      parsed.groups.filter((group) => group.color === color).length
    return {
      mode,
      workbook: basename(this.workbookPath),
      sheet: SHEET_NAME,
      generatedAt: DateTime.now().toISO()!,
      totals: {
        dataRows: parsed.groups.reduce((total, group) => total + group.rows.length, 0),
        groups: parsed.groups.length,
        yellowGroups: colorCount('yellow'),
        redGroups: colorCount('red'),
        greenGroups: colorCount('green'),
        appliedGroups: 0,
        skippedGroups: 0,
        purchasesCreated: 0,
        duplicatePurchases: 0,
        productsCreated: 0,
        componentsCreated: 0,
        componentsUpdated: 0,
        componentsDeleted: 0,
        suppliersCreated: 0,
        batchesCreated: 0,
        imagesCreated: 0,
      },
      ignoredRowsWithoutCatalog: parsed.ignoredRowsWithoutCatalog,
      groups: [],
    }
  }

  private async processGroup(
    group: KemasanImportGroup,
    imagesByRow: Map<number, EmbeddedImage>,
    report: KemasanImportReport,
    trx?: TransactionClientContract,
    purchaseCache = new Map<string, SupplierPurchase>()
  ) {
    const groupReport: KemasanImportGroupReport = {
      catalogName: group.catalogName,
      rows: group.rows.map((row) => row.rowNumber),
      color: group.color,
      componentCount: group.rows.length,
      status: 'ready',
      actions: [],
      warnings: [],
    }
    report.groups.push(groupReport)

    if (group.rows.length < 2) {
      return this.skip(groupReport, 'Grup hanya memiliki satu komponen')
    }
    if (group.color === 'green') {
      return this.skip(groupReport, 'Grup hijau sudah pernah diproses')
    }
    if (group.color !== 'yellow' && group.color !== 'red') {
      return this.skip(groupReport, `Warna grup tidak valid: ${group.color}`)
    }

    const commonError = this.validateCommonGroupFields(group)
    if (commonError) return this.skip(groupReport, commonError)

    const supplierResolution = await this.resolveSupplier(group.rows[0].supplierName, trx)
    if (supplierResolution.ambiguousNames?.length) {
      return this.skip(
        groupReport,
        `Supplier ambigu: ${supplierResolution.ambiguousNames.join(', ')}`
      )
    }
    if (supplierResolution.wouldCreate) {
      groupReport.actions.push(`Akan membuat supplier ${group.rows[0].supplierName}`)
    }

    const batchResolution = await this.resolveBatch(group.rows[0].batchName, trx)
    if (batchResolution.ambiguousNames?.length) {
      return this.skip(groupReport, `Batch ambigu: ${batchResolution.ambiguousNames.join(', ')}`)
    }
    if (batchResolution.wouldCreate) {
      groupReport.actions.push(`Akan membuat batch ${normalizeBatchName(group.rows[0].batchName)}`)
    }

    const productResolution = await this.resolveProduct(group, trx)
    if (productResolution.ambiguousNames?.length) {
      return this.skip(
        groupReport,
        `Pencarian produk ambigu: ${productResolution.ambiguousNames.join(', ')}`
      )
    }

    let product = productResolution.product
    if (!product && group.color === 'yellow') {
      return this.skip(groupReport, 'Produk kuning tidak ditemukan di database')
    }

    if (!product) {
      if (!imagesByRow.get(group.rows[0].rowNumber)) {
        return this.skip(
          groupReport,
          'Produk merah baru tidak dapat dibuat karena gambar pertama grup tidak ditemukan'
        )
      }
      const createValidation = await this.validateNewProduct(group, trx)
      if (createValidation.error) return this.skip(groupReport, createValidation.error)
      if (!trx) {
        groupReport.productMatch = 'created'
        groupReport.productName = group.catalogName
        groupReport.actions.push(`Akan membuat produk merah ${group.catalogName}`)
      } else {
        product = await Product.create(
          {
            name: group.catalogName,
            code: createValidation.code!,
            categoryId: createValidation.category!.id,
            typeId: createValidation.type!.id,
            unitId: createValidation.unit!.id,
            cbmPerUnit: 0,
          },
          { client: trx }
        )
        groupReport.productMatch = 'created'
        groupReport.productName = product.name
        groupReport.actions.push(`Produk dibuat: ${product.name}`)
        report.totals.productsCreated++
      }
    } else {
      groupReport.productMatch = productResolution.match
      groupReport.productName = product.name
      const matchSource =
        productResolution.match === 'catalog'
          ? 'nama katalog'
          : productResolution.match === 'component'
            ? 'NAMA BARANG'
            : 'KODE BARANG'
      groupReport.actions.push(`Produk ditemukan via ${matchSource}: ${product.name}`)
    }

    if (product && group.color === 'red') {
      const metadataError = await this.completeRedProductMetadata(product, group, groupReport, trx)
      if (metadataError) return this.skip(groupReport, metadataError)
    }

    if (!trx) {
      if (product) {
        const reconciliationError = await this.previewComponentReconciliation(product, group)
        if (reconciliationError) return this.skip(groupReport, reconciliationError)
      }
      groupReport.actions.push('Akan menyelaraskan komponen master')
      if (product && (await this.findDuplicateDetail(group, product))) {
        groupReport.actions.push('Pembelian sudah ada; detail baru tidak akan dibuat')
        report.totals.duplicatePurchases++
      } else {
        groupReport.actions.push('Akan membuat detail pembelian finalized dengan harga 0')
      }
      return
    }

    if (!product) throw new Error(`Produk gagal disiapkan untuk ${group.catalogName}`)
    const componentError = await this.syncComponents(product, group, report, trx)
    if (componentError) return this.skip(groupReport, componentError)
    groupReport.actions.push('Komponen master diselaraskan')

    const image = imagesByRow.get(group.rows[0].rowNumber)
    const imageError = await this.saveFirstImage(product, image, report, trx)
    if (imageError && groupReport.productMatch === 'created') {
      return this.skip(groupReport, imageError)
    }
    if (imageError) groupReport.warnings.push(imageError)

    const supplier = await this.resolveOrCreateSupplier(group.rows[0].supplierName, report, trx)
    const batch = await this.resolveOrCreateBatch(group.rows[0].batchName, report, trx)
    if (!supplier || !batch) return this.skip(groupReport, 'Supplier atau batch ambigu')

    const duplicate = await this.findDuplicateDetail(group, product, supplier.id, batch.id, trx)
    if (duplicate) {
      const expectedQty = group.rows[0].orderedQty
      if (Number(duplicate.qty) === expectedQty) {
        groupReport.actions.push('Pembelian duplikat dilewati')
        report.totals.duplicatePurchases++
        groupReport.status = 'applied'
        return
      }
      return this.skip(
        groupReport,
        `Konflik pembelian: qty existing ${duplicate.qty}, qty Excel ${expectedQty}`
      )
    }

    const purchase = await this.resolveOrCreatePurchase(group, supplier, batch, trx, purchaseCache)
    const lastNumber = await this.purchaseDetailQuery(trx)
      .where('supplierPurchaseId', purchase.id)
      .max('purchase_detail_number as number')
      .first()
    const qty = group.rows[0].orderedQty
    const cbmPerUnit = Number(product.cbmPerUnit ?? 0)
    await PurchaseDetail.create(
      {
        purchaseId: batch.id,
        supplierPurchaseId: purchase.id,
        invoiceNumber: purchase.supplierInvoiceNumber ?? purchase.internalNumber,
        productId: product.id,
        qty,
        supplierId: supplier.id,
        currency: purchase.currency,
        exchangeRate: purchase.exchangeRate ?? undefined,
        pricePerUnit: 0,
        totalUnitPrice: 0,
        mouldPrice: 0,
        mouldQty: 0,
        totalMouldPrice: 0,
        discount: 0,
        shippingCost: 0,
        totalPrice: 0,
        cbmPerUnit,
        totalCbm: CbmService.calculateTotal(cbmPerUnit, qty),
        purchaseDetailNumber: Number(lastNumber?.$extras.number ?? 0) + 1,
      },
      { client: trx }
    )
    groupReport.actions.push('Detail pembelian finalized dibuat')
    groupReport.status = 'applied'
    report.totals.purchasesCreated++
  }

  private validateCommonGroupFields(group: KemasanImportGroup) {
    const first = group.rows[0]
    if (!first.batchName) return 'KODE BATCH/KEBERANGKATAN kosong'
    if (!first.supplierName) return 'SUPPLIER kosong'
    if (!first.componentName || group.rows.some((row) => !row.componentName)) {
      return 'NAMA BARANG komponen kosong'
    }
    if (group.rows.some((row) => !Number.isFinite(row.orderedQty) || row.orderedQty <= 0)) {
      return 'QTY PESAN wajib berupa angka positif pada semua komponen'
    }
    if (
      group.rows.some(
        (row) => normalizeBatchName(row.batchName) !== normalizeBatchName(first.batchName)
      )
    ) {
      return 'Satu grup memiliki batch berbeda'
    }
    if (
      group.rows.some(
        (row) =>
          normalizeSupplierName(row.supplierName) !== normalizeSupplierName(first.supplierName)
      )
    ) {
      return 'Satu grup memiliki supplier berbeda'
    }
    return undefined
  }

  private async resolveProduct(
    group: KemasanImportGroup,
    trx?: TransactionClientContract
  ): Promise<ProductResolution> {
    const primary = await this.productQuery(trx).whereILike('name', `%${group.catalogName}%`)
    if (primary.length === 1) return { product: primary[0], match: 'catalog' }
    if (primary.length > 1) return { ambiguousNames: primary.map((product) => product.name) }

    const candidates = new Map<string, Product>()
    for (const componentName of new Set(group.rows.map((row) => row.componentName))) {
      const matches = await this.productQuery(trx).whereILike('name', `%${componentName}%`)
      for (const match of matches) candidates.set(match.id, match)
    }
    if (candidates.size === 1) return { product: [...candidates.values()][0], match: 'component' }
    if (candidates.size > 1) {
      return { ambiguousNames: [...candidates.values()].map((product) => product.name) }
    }

    // Red rows may represent an incomplete master whose catalog wording has
    // changed. A unique product code is a safe final fallback and prevents a
    // duplicate master from being created (for example PCIS 15gr vs 19gr).
    if (group.color === 'red') {
      const code = group.rows.find((row) => row.productCode)?.productCode
      if (code) {
        const codeMatches = await this.productQuery(trx).whereILike('code', code)
        if (codeMatches.length === 1) return { product: codeMatches[0], match: 'code' }
        if (codeMatches.length > 1) {
          return { ambiguousNames: codeMatches.map((product) => product.name) }
        }
      }
    }
    return {}
  }

  private async validateNewProduct(group: KemasanImportGroup, trx?: TransactionClientContract) {
    const code = group.rows.find((row) => row.productCode)?.productCode
    if (!code) return { error: 'Produk merah baru tidak memiliki KODE BARANG' }
    const packagingType = group.rows[0].packagingType
    if (!packagingType) return { error: 'Produk merah baru tidak memiliki JENIS' }

    // Do not issue parallel queries when a transaction client is in use.
    // node-postgres deprecates concurrent client.query calls on one connection.
    const category = await this.categoryQuery(trx).whereILike('name', 'Packaging').first()
    const type = await this.typeQuery(trx).whereILike('name', packagingType).first()
    const unit = await this.unitQuery(trx).whereILike('name', 'Pcs').first()
    const codeOwner = await this.productQuery(trx).whereILike('code', code).first()
    if (!category) return { error: 'Kategori Packaging tidak ditemukan' }
    if (!type) return { error: `Tipe produk ${packagingType} tidak ditemukan` }
    if (!unit) return { error: 'Unit Pcs tidak ditemukan' }
    if (codeOwner) return { error: `Kode produk ${code} sudah dipakai oleh ${codeOwner.name}` }
    return { code, category, type, unit }
  }

  private async completeRedProductMetadata(
    product: Product,
    group: KemasanImportGroup,
    groupReport: KemasanImportGroupReport,
    trx?: TransactionClientContract
  ) {
    const updates: Partial<Pick<Product, 'code' | 'categoryId' | 'typeId' | 'unitId'>> = {}
    const sourceCode = group.rows.find((row) => row.productCode)?.productCode
    if (!product.code && sourceCode) {
      const codeOwner = await this.productQuery(trx)
        .whereILike('code', sourceCode)
        .whereNot('id', product.id)
        .first()
      if (codeOwner) return `Kode produk ${sourceCode} sudah dipakai oleh ${codeOwner.name}`
      updates.code = sourceCode
    }

    if (!product.categoryId) {
      const category = await this.categoryQuery(trx).whereILike('name', 'Packaging').first()
      if (!category) return 'Kategori Packaging tidak ditemukan'
      updates.categoryId = category.id
    }
    if (!product.typeId) {
      const packagingType = group.rows[0].packagingType
      const type = packagingType
        ? await this.typeQuery(trx).whereILike('name', packagingType).first()
        : undefined
      if (!type) return `Tipe produk ${packagingType || '(kosong)'} tidak ditemukan`
      updates.typeId = type.id
    }
    if (!product.unitId) {
      const unit = await this.unitQuery(trx).whereILike('name', 'Pcs').first()
      if (!unit) return 'Unit Pcs tidak ditemukan'
      updates.unitId = unit.id
    }

    const fields = Object.keys(updates)
    if (!fields.length) return undefined
    if (!trx) {
      groupReport.actions.push(`Akan melengkapi metadata produk: ${fields.join(', ')}`)
      return undefined
    }
    product.useTransaction(trx)
    product.merge(updates)
    await product.save()
    groupReport.actions.push(`Metadata produk dilengkapi: ${fields.join(', ')}`)
    return undefined
  }

  private async resolveSupplier(
    name: string,
    trx?: TransactionClientContract
  ): Promise<SupportingResolution<Supplier>> {
    const normalized = normalizeSupplierName(name)
    const suppliers = await this.supplierQuery(trx)
    const matches = suppliers.filter(
      (supplier) => normalizeSupplierName(supplier.name) === normalized
    )
    if (matches.length === 1) return { record: matches[0], wouldCreate: false }
    if (matches.length > 1) {
      return { wouldCreate: false, ambiguousNames: matches.map((supplier) => supplier.name) }
    }
    return { wouldCreate: true }
  }

  private async resolveOrCreateSupplier(
    name: string,
    report: KemasanImportReport,
    trx: TransactionClientContract
  ) {
    const resolution = await this.resolveSupplier(name, trx)
    if (resolution.ambiguousNames?.length) return undefined
    if (resolution.record) return resolution.record
    report.totals.suppliersCreated++
    return Supplier.create(
      {
        name: name.trim(),
        code: `IMP-${this.hash(normalizeSupplierName(name)).slice(0, 8).toUpperCase()}`,
        currency: 'CNY',
        description: 'Dibuat oleh import KEMASAN',
      },
      { client: trx }
    )
  }

  private async resolveBatch(
    name: string,
    trx?: TransactionClientContract
  ): Promise<SupportingResolution<PurchaseBatch>> {
    const normalized = normalizeKemasanText(normalizeBatchName(name))
    const batches = await this.batchQuery(trx)
    const matches = batches.filter(
      (batch) => normalizeKemasanText(normalizeBatchName(batch.batchNumber)) === normalized
    )
    if (matches.length === 1) return { record: matches[0], wouldCreate: false }
    if (matches.length > 1) {
      return { wouldCreate: false, ambiguousNames: matches.map((batch) => batch.batchNumber) }
    }
    return { wouldCreate: true }
  }

  private async resolveOrCreateBatch(
    name: string,
    report: KemasanImportReport,
    trx: TransactionClientContract
  ) {
    const resolution = await this.resolveBatch(name, trx)
    if (resolution.ambiguousNames?.length) return undefined
    if (resolution.record) {
      await this.ensureLegacyPurchase(resolution.record, trx)
      return resolution.record
    }
    const batch = await PurchaseBatch.create(
      {
        batchNumber: normalizeBatchName(name),
        purchaseType: 'import',
        country: 'CHN',
        targetCbm: 0,
        grandTotalCbm: 0,
      },
      { client: trx }
    )
    await this.ensureLegacyPurchase(batch, trx)
    report.totals.batchesCreated++
    return batch
  }

  /**
   * purchase_details.purchase_id still references the legacy purchases table.
   * The batch controller creates this matching row too; the import must retain
   * that invariant for a newly-created purchase batch.
   */
  private async ensureLegacyPurchase(batch: PurchaseBatch, trx: TransactionClientContract) {
    const existing = await this.purchaseQuery(trx).where('id', batch.id).first()
    if (existing) return existing
    return Purchase.create(
      {
        id: batch.id,
        purchaseNumber: `BATCH/${batch.batchNumber}`,
        batchNumber: batch.batchNumber,
        purchaseType: batch.purchaseType,
        country: batch.country ?? undefined,
        exchangeRate: batch.exchangeRate,
        targetCbm: batch.targetCbm,
        grandTotalCbm: batch.grandTotalCbm,
      },
      { client: trx }
    )
  }

  private componentPlan(product: Product, group: KemasanImportGroup, existing: ProductComponent[]) {
    const desired = group.rows.map((row) => ({
      name: row.componentName.trim(),
      quantityPerUnit: calculateComponentRatio(row.orderedQty, group.rows[0].orderedQty),
      existing: undefined as ProductComponent | undefined,
    }))
    const unused = new Set(existing)
    for (const item of desired) {
      const exact = [...unused].find(
        (component) => normalizeKemasanText(component.name) === normalizeKemasanText(item.name)
      )
      if (exact) {
        item.existing = exact
        unused.delete(exact)
      }
    }
    const unmatched = desired.filter((item) => !item.existing)
    if (unmatched.length === unused.size) {
      const remaining = [...unused]
      unmatched.forEach((item, index) => {
        item.existing = remaining[index]
        unused.delete(remaining[index])
      })
    }
    return { desired, extras: [...unused], product }
  }

  private async previewComponentReconciliation(product: Product, group: KemasanImportGroup) {
    const existing = await this.componentQuery().where('productId', product.id).orderBy('createdAt')
    const plan = this.componentPlan(product, group, existing)
    return this.componentDeletionBlocker(plan.extras)
  }

  private async syncComponents(
    product: Product,
    group: KemasanImportGroup,
    report: KemasanImportReport,
    trx: TransactionClientContract
  ) {
    const existing = await this.componentQuery(trx)
      .where('productId', product.id)
      .orderBy('createdAt')
    const plan = this.componentPlan(product, group, existing)
    const blocker = await this.componentDeletionBlocker(plan.extras, trx)
    if (blocker) return blocker

    const usedCodes = new Set(existing.map((component) => normalizeKemasanText(component.code)))
    for (let index = 0; index < plan.desired.length; index++) {
      const item = plan.desired[index]
      if (item.existing) {
        const changed =
          item.existing.name !== item.name ||
          Number(item.existing.quantityPerUnit) !== item.quantityPerUnit
        if (changed) {
          item.existing.useTransaction(trx)
          item.existing.merge({ name: item.name, quantityPerUnit: String(item.quantityPerUnit) })
          await item.existing.save()
          report.totals.componentsUpdated++
        }
        continue
      }
      const code = this.nextComponentCode(product.code, index + 1, usedCodes)
      usedCodes.add(normalizeKemasanText(code))
      await ProductComponent.create(
        {
          productId: product.id,
          code,
          name: item.name,
          quantityPerUnit: String(item.quantityPerUnit),
        },
        { client: trx }
      )
      report.totals.componentsCreated++
    }
    for (const extra of plan.extras) {
      extra.useTransaction(trx)
      await extra.delete()
      report.totals.componentsDeleted++
    }
    return undefined
  }

  private async componentDeletionBlocker(
    extras: ProductComponent[],
    trx?: TransactionClientContract
  ) {
    if (!extras.length) return undefined
    const connection = trx ?? db
    const ids = extras.map((component) => component.id)
    const lot = await connection
      .from('component_stock_lots')
      .whereIn('product_component_id', ids)
      .first()
    const movement = await connection
      .from('component_stock_movements')
      .whereIn('product_component_id', ids)
      .first()
    if (lot || movement) {
      return 'Komponen master berbeda dan komponen lama sudah memiliki stok; sinkronisasi dibatalkan'
    }
    return undefined
  }

  private async saveFirstImage(
    product: Product,
    image: EmbeddedImage | undefined,
    report: KemasanImportReport,
    trx: TransactionClientContract
  ) {
    const front = await this.imageQuery(trx)
      .where('ownerType', ImageOwnerType.product)
      .where('ownerId', product.id)
      .where((query) => query.where('role', 'front').orWhere('isPrimary', true))
      .first()
    if (front) return undefined
    if (!image) return 'Gambar pertama grup tidak ditemukan atau bukan PNG/JPEG'

    const productDirectory = join(this.uploadRoot, 'products')
    await mkdir(productDirectory, { recursive: true })
    const extension = image.extension === 'jpeg' ? 'jpg' : 'png'
    const fileName = `${product.id}_kemasan_${this.hash(image.buffer).slice(0, 12)}.${extension}`
    const absolutePath = join(productDirectory, fileName)
    try {
      await writeFile(absolutePath, image.buffer, { flag: 'wx' })
      this.createdFilePaths.push(absolutePath)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      const existing = await readFile(absolutePath)
      if (!existing.equals(image.buffer)) throw new Error(`File gambar bentrok: ${absolutePath}`)
    }
    await Image.create(
      {
        ownerType: ImageOwnerType.product,
        ownerId: product.id,
        path: `uploads/products/${fileName}`,
        role: 'front',
        sortOrder: 0,
        isPrimary: true,
      },
      { client: trx }
    )
    report.totals.imagesCreated++
    return undefined
  }

  private async findDuplicateDetail(
    group: KemasanImportGroup,
    product: Product,
    supplierId?: string,
    batchId?: string,
    trx?: TransactionClientContract
  ) {
    let resolvedSupplierId = supplierId
    let resolvedBatchId = batchId
    if (!resolvedSupplierId)
      resolvedSupplierId = (await this.resolveSupplier(group.rows[0].supplierName)).record?.id
    if (!resolvedBatchId)
      resolvedBatchId = (await this.resolveBatch(group.rows[0].batchName)).record?.id
    if (!resolvedSupplierId || !resolvedBatchId) return undefined
    return this.purchaseDetailQuery(trx)
      .where('productId', product.id)
      .where('purchaseId', resolvedBatchId)
      .where((query) => {
        query.where('supplierId', resolvedSupplierId!)
        query.orWhereHas('supplierPurchase', (purchase) =>
          purchase.where('supplierId', resolvedSupplierId!)
        )
      })
      .first()
  }

  private async resolveOrCreatePurchase(
    group: KemasanImportGroup,
    supplier: Supplier,
    batch: PurchaseBatch,
    trx: TransactionClientContract,
    cache: Map<string, SupplierPurchase>
  ) {
    const cacheKey = `${batch.id}:${supplier.id}`
    const cached = cache.get(cacheKey)
    if (cached) {
      await this.mergePurchaseDates(cached, group, trx)
      return cached
    }
    const token = this.hash(cacheKey).slice(0, 16).toUpperCase()
    const internalNumber = `KMS/${token}`
    let purchase = await this.supplierPurchaseQuery(trx)
      .where('internalNumber', internalNumber)
      .first()
    const dates = group.rows.flatMap((row) => row.arrivalDates)
    const latestDate = dates.sort((a, b) => b.toMillis() - a.toMillis())[0]
    const sourceDates = [...new Set(dates.map((date) => date.toISODate()))].sort().join(', ')
    if (!purchase) {
      purchase = await SupplierPurchase.create(
        {
          internalNumber,
          purchaseType: 'import',
          purchaseBatchId: batch.id,
          supplierId: supplier.id,
          supplierInvoiceNumber: `KEMASAN-${normalizeBatchName(group.rows[0].batchName)}`,
          invoiceDate: latestDate ?? null,
          currency: supplier.currency?.toUpperCase() || 'CNY',
          exchangeRate: null,
          dueDate: null,
          status: 'finalized',
          inputMethod: 'legacy',
          totalAmount: 0,
          totalPaid: 0,
          finalizedAt: latestDate ?? DateTime.now(),
          additionalNote: `Imported from KEMASAN IMPORT.xlsx, sheet KEMASAN. Tanggal datang: ${sourceDates || '-'}`,
        },
        { client: trx }
      )
    } else {
      await this.mergePurchaseDates(purchase, group, trx)
    }
    cache.set(cacheKey, purchase)
    return purchase
  }

  private async mergePurchaseDates(
    purchase: SupplierPurchase,
    group: KemasanImportGroup,
    trx: TransactionClientContract
  ) {
    const groupDates = group.rows.flatMap((row) => row.arrivalDates)
    if (!groupDates.length) return
    const existingDates = [
      ...String(purchase.additionalNote ?? '').matchAll(/\d{4}-\d{2}-\d{2}/g),
    ].map((match) => match[0])
    const sourceDates = [
      ...new Set([...existingDates, ...groupDates.map((date) => date.toISODate()!)]),
    ].sort()
    const latestDate = groupDates.sort((a, b) => b.toMillis() - a.toMillis())[0]
    let changed = false
    if (!purchase.invoiceDate || latestDate.toMillis() > purchase.invoiceDate.toMillis()) {
      purchase.invoiceDate = latestDate
      purchase.finalizedAt = latestDate
      changed = true
    }
    const additionalNote = `Imported from KEMASAN IMPORT.xlsx, sheet KEMASAN. Tanggal datang: ${sourceDates.join(', ')}`
    if (purchase.additionalNote !== additionalNote) {
      purchase.additionalNote = additionalNote
      changed = true
    }
    if (!changed) return
    purchase.useTransaction(trx)
    await purchase.save()
  }

  private async refreshTouchedPurchasesAndBatches(
    cache: Map<string, SupplierPurchase>,
    trx: TransactionClientContract
  ) {
    const batchIds = new Set<string>()
    for (const purchase of cache.values()) {
      const total = await this.purchaseDetailQuery(trx)
        .where('supplierPurchaseId', purchase.id)
        .sum('total_price as total')
        .first()
      purchase.useTransaction(trx)
      purchase.totalAmount = Number(total?.$extras.total ?? 0)
      await purchase.save()
      if (purchase.purchaseBatchId) batchIds.add(purchase.purchaseBatchId)
    }
    for (const batchId of batchIds) {
      const total = await this.purchaseDetailQuery(trx)
        .where('purchaseId', batchId)
        .sum('total_cbm as total')
        .first()
      await this.batchQuery(trx)
        .where('id', batchId)
        .update({ grandTotalCbm: Number(total?.$extras.total ?? 0) })
    }
  }

  private skip(report: KemasanImportGroupReport, warning: string) {
    report.status = 'skipped'
    report.warnings.push(warning)
  }

  private finalizeReport(report: KemasanImportReport) {
    report.totals.appliedGroups = report.groups.filter((group) => group.status === 'applied').length
    report.totals.skippedGroups = report.groups.filter((group) => group.status === 'skipped').length
  }

  private nextComponentCode(productCode: string | undefined, start: number, used: Set<string>) {
    const base = (productCode || 'IMP').replace(/[^A-Za-z0-9-]/g, '').toUpperCase() || 'IMP'
    let sequence = start
    while (true) {
      const code = `${base}-C${String(sequence).padStart(2, '0')}`
      if (!used.has(normalizeKemasanText(code))) return code
      sequence++
    }
  }

  private textValue(value: ExcelJS.CellValue) {
    const resolved = this.resolveCellValue(value)
    return String(resolved ?? '').trim()
  }

  private optionalText(value: ExcelJS.CellValue) {
    const text = this.textValue(value).replace(/\s+/g, ' ').trim()
    return text || undefined
  }

  private numberValue(value: ExcelJS.CellValue) {
    const resolved = this.resolveCellValue(value)
    const parsed = Number(String(resolved ?? '').replace(',', '.'))
    return parsed
  }

  private resolveCellValue(value: ExcelJS.CellValue): unknown {
    if (value && typeof value === 'object' && 'result' in value) return value.result
    if (value && typeof value === 'object' && 'text' in value) return value.text
    return value
  }

  private dateValues(value: ExcelJS.CellValue) {
    const resolved = this.resolveCellValue(value)
    if (resolved instanceof Date) return [DateTime.fromJSDate(resolved).startOf('day')]
    const dates: DateTime[] = []
    const text = String(resolved ?? '')
    for (const match of text.matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)) {
      const parsed = DateTime.fromObject({
        day: Number(match[1]),
        month: Number(match[2]),
        year: Number(match[3]),
      })
      if (parsed.isValid) dates.push(parsed.startOf('day'))
    }
    return dates
  }

  private cellColor(cell: ExcelJS.Cell): Exclude<GroupColor, 'mixed'> {
    const fill = cell.fill
    if (fill.type !== 'pattern' || fill.pattern !== 'solid') return 'unknown'
    const argb = fill.fgColor?.argb?.toUpperCase()
    return argb ? (COLORS[argb] ?? 'unknown') : 'unknown'
  }

  private hash(value: string | Buffer) {
    return createHash('sha256').update(value).digest('hex')
  }

  private productQuery(trx?: TransactionClientContract) {
    return trx ? Product.query({ client: trx }) : Product.query()
  }
  private categoryQuery(trx?: TransactionClientContract) {
    return trx ? ProductCategory.query({ client: trx }) : ProductCategory.query()
  }
  private typeQuery(trx?: TransactionClientContract) {
    return trx ? ProductType.query({ client: trx }) : ProductType.query()
  }
  private unitQuery(trx?: TransactionClientContract) {
    return trx ? Unit.query({ client: trx }) : Unit.query()
  }
  private supplierQuery(trx?: TransactionClientContract) {
    return trx ? Supplier.query({ client: trx }) : Supplier.query()
  }
  private batchQuery(trx?: TransactionClientContract) {
    return trx ? PurchaseBatch.query({ client: trx }) : PurchaseBatch.query()
  }
  private purchaseQuery(trx?: TransactionClientContract) {
    return trx ? Purchase.query({ client: trx }) : Purchase.query()
  }
  private componentQuery(trx?: TransactionClientContract) {
    return trx ? ProductComponent.query({ client: trx }) : ProductComponent.query()
  }
  private purchaseDetailQuery(trx?: TransactionClientContract) {
    return trx ? PurchaseDetail.query({ client: trx }) : PurchaseDetail.query()
  }
  private imageQuery(trx?: TransactionClientContract) {
    return trx ? Image.query({ client: trx }) : Image.query()
  }
  private supplierPurchaseQuery(trx?: TransactionClientContract) {
    return trx ? SupplierPurchase.query({ client: trx }) : SupplierPurchase.query()
  }
}
