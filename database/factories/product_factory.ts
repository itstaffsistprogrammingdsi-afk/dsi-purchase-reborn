import factory from '@adonisjs/lucid/factories'
import Product from '#models/product'
import { ProductCategoryFactory } from './product_category_factory.js'
import { ProductTypeFactory } from './product_type_factory.js'
import { UnitFactory } from './unit_factory.js'

export const ProductFactory = factory
  .define(Product, async ({ faker }) => {
    const productName = faker.commerce.product()
    const lengthCm = faker.number.int({ min: 10, max: 120 })
    const widthCm = faker.number.int({ min: 10, max: 120 })
    const heightCm = faker.number.int({ min: 10, max: 120 })

    return {
      name: productName,
      code: `PRD-${faker.string.alphanumeric({
        length: 8,
        casing: 'upper',
      })}`,
      tradeName: productName,
      description: faker.commerce.productDescription(),
      lengthCm,
      widthCm,
      heightCm,
      cbmPerUnit: Number(((lengthCm * widthCm * heightCm) / 1000000).toFixed(4)),
      basePrice: Number(faker.commerce.price({ min: 10000, max: 500000, dec: 2 })),
      branchPickupPrice: Number(faker.commerce.price({ min: 10000, max: 500000, dec: 2 })),
      weightKg: faker.number.float({ min: 0.2, max: 50, fractionDigits: 2 }),
      shape: faker.helpers.arrayElement(['box', 'cylinder', 'irregular']),
      color: faker.color.human(),
      allocation: faker.helpers.arrayElement(['warehouse', 'branch', 'display', 'production']),
    }
  })
  .relation('category', () => ProductCategoryFactory)
  .relation('type', () => ProductTypeFactory)
  .relation('unit', () => UnitFactory)
  .build()
