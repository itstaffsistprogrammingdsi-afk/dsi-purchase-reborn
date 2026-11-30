import factory from '@adonisjs/lucid/factories'
import Person from '#models/person'
import { PersonCategory } from '#types/enum.type'

const personCategories = Object.values(PersonCategory)

export const PersonFactory = factory
  .define(Person, async ({ faker }) => ({
    name: faker.person.fullName(),
    description: faker.company.catchPhrase(),
    category: faker.helpers.arrayElement(personCategories),
  }))
  .build()
