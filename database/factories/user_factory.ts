import factory from '@adonisjs/lucid/factories'
import User from '#models/user'
import { UserRole } from '#types/enum.type'

const userRoles = Object.values(UserRole)

export const UserFactory = factory
  .define(User, async ({ faker }) => {
    const firstName = faker.person.firstName()
    const lastName = faker.person.lastName()

    return {
      fullName: `${firstName} ${lastName}`,
      username: faker.internet.username({ firstName, lastName }).toLowerCase(),
      password: 'password',
      role: faker.helpers.arrayElement(userRoles),
    }
  })
  .build()
