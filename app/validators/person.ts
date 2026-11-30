import { PersonCategory } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createPersonValidator = vine.compile(
  vine.object({
    name: vine.string(),
    category: vine.enum(PersonCategory),
    description: vine.string().optional(),
  })
)

export const updatePersonValidator = vine.compile(
  vine.object({
    id: vine.string(),
    name: vine.string(),
    category: vine.enum(PersonCategory),
    description: vine.string().optional(),
  })
)
