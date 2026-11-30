import factory from '@adonisjs/lucid/factories'
import Unit from '#models/unit'

export const UnitFactory = factory
  .define(Unit, async ({ faker }) => ({
    name: faker.helpers.arrayElement(['pcs', 'box', 'carton', 'pack', 'set']),
    description: faker.commerce.productDescription(),
  }))
  .build()
