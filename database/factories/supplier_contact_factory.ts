import factory from '@adonisjs/lucid/factories'
import SupplierContact from '#models/supplier_contact'
import { SupplierFactory } from './supplier_factory.js'

export const SupplierContactFactory = factory
  .define(SupplierContact, async ({ faker }) => ({
    name: faker.person.fullName(),
    description: faker.company.buzzPhrase(),
    phone: faker.phone.number(),
  }))
  .relation('supplier', () => SupplierFactory)
  .build()
