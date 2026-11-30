import factory from '@adonisjs/lucid/factories'
import WarehouseLocation from '#models/warehouse_location'
import { WarehouseZoneFactory } from './warehouse_zone_factory.js'

export const WarehouseLocationFactory = factory
  .define(WarehouseLocation, async ({ faker }) => ({
    code: `LOC-${faker.string.alphanumeric({ length: 8, casing: 'upper' })}`,
    xPosition: faker.number.int({ min: 0, max: 500 }),
    yPosition: faker.number.int({ min: 0, max: 500 }),
    width: faker.number.int({ min: 110, max: 140 }),
    height: faker.number.int({ min: 50, max: 60 }),
    lengthCm: faker.number.int({ min: 100, max: 250 }),
    widthCm: faker.number.int({ min: 80, max: 150 }),
    heightCm: faker.number.int({ min: 100, max: 300 }),
    // maxQuantity: faker.number.int({ min: 10, max: 500 }),
    metadata: { label: faker.commerce.productAdjective() },
    isActive: faker.datatype.boolean(),
  }))
  .relation('zone', () => WarehouseZoneFactory)
  .build()
