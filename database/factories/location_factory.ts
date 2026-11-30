import factory from '@adonisjs/lucid/factories'
import Location from '#models/location'
import { LocationType } from '#types/enum.type'

const locationTypes = Object.values(LocationType)

export const LocationFactory = factory
  .define(Location, async ({ faker }) => ({
    type: faker.helpers.arrayElement(locationTypes),
    name: `${faker.company.name()} Hub`,
    address: faker.location.streetAddress(true),
    sortOrder: faker.number.int({ min: 1, max: 100 }),
  }))
  .build()
