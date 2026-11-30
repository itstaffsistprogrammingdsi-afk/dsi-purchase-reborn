import factory from '@adonisjs/lucid/factories'
import Supplier from '#models/supplier'

export const SupplierFactory = factory
  .define(Supplier, async ({ faker }) => ({
    name: faker.company.name(),
    code: `SUP-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    description: faker.company.catchPhrase(),
    address: faker.location.streetAddress(true),
    city: faker.location.city(),
    currency: faker.finance.currencyCode(),
  }))
  .build()
