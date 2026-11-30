import factory from '@adonisjs/lucid/factories'
import ProductType from '#models/product_type'

export const ProductTypeFactory = factory
  .define(ProductType, async ({ faker }) => ({
    name: faker.commerce.productMaterial(),
    code: `TYP-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    description: faker.commerce.productDescription(),
  }))
  .build()
