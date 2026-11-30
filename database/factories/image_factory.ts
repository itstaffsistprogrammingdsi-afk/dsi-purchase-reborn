import factory from '@adonisjs/lucid/factories'
import Image from '#models/image'
import { ImageOwnerType } from '#types/enum.type'

const imageOwnerTypes = Object.values(ImageOwnerType)

export const ImageFactory = factory
  .define(Image, async ({ faker }) => ({
    ownerType: faker.helpers.arrayElement(imageOwnerTypes),
    ownerId: faker.string.uuid(),
    // path: `uploads/${faker.system.fileName({ extensionCount: 1 })}`,
    path: `uploads/products/demo-product-${faker.number.int({ min: 1, max: 30 })}.jpg`,
    sortOrder: faker.number.int({ min: 0, max: 9 }),
    isPrimary: false,
  }))
  .state('primary', () => ({
    isPrimary: true,
    sortOrder: 0,
    ownerType: ImageOwnerType.product,
  }))
  .build()
