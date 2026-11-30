import factory from '@adonisjs/lucid/factories'
import Division from '#models/division'

export const DivisionFactory = factory
  .define(Division, async ({ faker }) => ({
    name: faker.commerce.department(),
    code: `DIV-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    description: faker.company.catchPhrase(),
  }))
  .build()
