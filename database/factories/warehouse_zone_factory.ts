import factory from '@adonisjs/lucid/factories'
import WarehouseZone from '#models/warehouse_zone'
import { WarehouseZoneType } from '#types/enum.type'
import { WarehouseFactory } from './warehouse_factory.js'

const warehouseZoneTypes = Object.values(WarehouseZoneType)

export const WarehouseZoneFactory = factory
  .define(WarehouseZone, async ({ faker }) => ({
    type: faker.helpers.arrayElement(warehouseZoneTypes),
    name: faker.commerce.productMaterial(),
    code: `ZN-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    xPosition: faker.number.int({ min: 0, max: 500 }),
    yPosition: faker.number.int({ min: 0, max: 500 }),
    width: faker.number.int({ min: 110, max: 140 }),
    height: faker.number.int({ min: 50, max: 60 }),
    floorNumber: faker.number.int({ min: 1, max: 5 }),
  }))
  .relation('warehouse', () => WarehouseFactory)
  .build()
