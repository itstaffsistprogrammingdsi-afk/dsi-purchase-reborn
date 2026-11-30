import factory from '@adonisjs/lucid/factories'
import Warehouse from '#models/warehouse'
import { WarehouseType } from '#types/enum.type'

const warehouseTypes = Object.values(WarehouseType)

export const WarehouseFactory = factory
  .define(Warehouse, async ({ faker }) => ({
    name: `${faker.location.city()} Warehouse`,
    code: `WH-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    description: faker.company.catchPhrase(),
    type: faker.helpers.arrayElement(warehouseTypes),
    location: faker.location.streetAddress(true),
  }))
  .build()
