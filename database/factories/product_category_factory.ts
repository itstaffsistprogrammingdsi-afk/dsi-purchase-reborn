import factory from '@adonisjs/lucid/factories'
import ProductCategory from '#models/product_category'

export const ProductCategoryFactory = factory
  .define(ProductCategory, async ({ faker }) => ({
    name: faker.commerce.department(),
    code: `CAT-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
    description: faker.commerce.productDescription(),
  }))
  .build()
