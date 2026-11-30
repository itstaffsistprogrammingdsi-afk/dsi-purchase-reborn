import { loginValidator } from '#validators/auth'
import { saveCalcInputValidator } from '#validators/calculation_input'
import { Infer } from '@vinejs/vine/types'

export type LoginReq = Infer<typeof loginValidator>

export type SaveCalcInputReq = Infer<typeof saveCalcInputValidator>
