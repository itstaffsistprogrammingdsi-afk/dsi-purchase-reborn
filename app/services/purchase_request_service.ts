import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export class PurchaseRequestService {
  static async generateRequestNumber(trx: TransactionClientContract): Promise<string> {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const prefix = `PR/${year}${month}${day}/`

    const result = await trx
      .from('purchase_requests')
      .where('request_number', 'like', `${prefix}%`)
      .orderBy('request_number', 'desc')
      .limit(1)
      .forUpdate()
      .first()

    let nextCounter = 1

    if (result?.request_number) {
      const lastCounter = Number(result.request_number.split('/').pop())
      nextCounter = lastCounter + 1
    }

    return `${prefix}${String(nextCounter).padStart(6, '0')}`
  }
}
