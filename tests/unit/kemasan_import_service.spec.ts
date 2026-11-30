import { test } from '@japa/runner'
import {
  calculateComponentRatio,
  classifyGroupColor,
  normalizeBatchName,
  normalizeKemasanText,
  normalizeSupplierName,
  type KemasanImportRow,
} from '#services/kemasan_import_service'

function row(color: KemasanImportRow['color']): KemasanImportRow {
  return {
    rowNumber: 5,
    arrivalDates: [],
    batchName: 'Batch 01/GZ0001',
    supplierName: 'Mr. Cosmetic',
    statusText: 'LENGKAP',
    componentName: 'Botol',
    catalogName: 'Produk',
    packagingType: 'BOTOL',
    orderedQty: 100,
    color,
  }
}

test.group('Kemasan import helpers', () => {
  test('normalizes grouping, supplier aliases, and batch prefixes', ({ assert }) => {
    assert.equal(normalizeKemasanText('  POT   Clear  '), 'pot clear')
    assert.equal(normalizeSupplierName('Mr Cosmetics'), normalizeSupplierName('Mr. Cosmetic'))
    assert.equal(
      normalizeSupplierName('Guangzhou Zishun Packaging Materials Co., Ltd'),
      normalizeSupplierName('Guangzhou Zishun Packaging Materials Co Ltd')
    )
    assert.equal(normalizeBatchName('Batch 03/GZ00046_POT&BOTOL'), 'GZ00046_POT&BOTOL')
  })

  test('calculates component quantity per product from ordered quantities', ({ assert }) => {
    assert.equal(calculateComponentRatio(10_000, 10_000), 1)
    assert.equal(calculateComponentRatio(90_000, 10_000), 9)
    assert.throws(() => calculateComponentRatio(10, 0), /lebih dari 0/)
  })

  test('detects uniform and mixed group colors', ({ assert }) => {
    assert.equal(classifyGroupColor([row('yellow'), row('yellow')]), 'yellow')
    assert.equal(classifyGroupColor([row('yellow'), row('red')]), 'mixed')
  })
})
