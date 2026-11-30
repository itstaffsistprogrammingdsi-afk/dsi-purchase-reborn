import User from '#models/user'
import { UserRole } from '#types/enum.type'

export function hasRole(user: User | null, roles: UserRole[]) {
  return user ? roles.includes(user.role) : false
}
