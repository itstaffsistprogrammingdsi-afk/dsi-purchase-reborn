import { Decimal } from 'decimal.js'

const CBM_DECIMAL_PLACES = 6

export class CbmService {
  static calculatePerUnit(lengthCm?: number, widthCm?: number, heightCm?: number): number {
    if (!lengthCm || !widthCm || !heightCm) return 0

    return new Decimal(lengthCm)
      .times(widthCm)
      .times(heightCm)
      .div(1_000_000)
      .toDecimalPlaces(CBM_DECIMAL_PLACES)
      .toNumber()
  }

  static calculateTotal(cbmPerUnit?: number | string | null, qty?: number | string | null): number {
    return new Decimal(cbmPerUnit ?? 0)
      .times(qty ?? 0)
      .toDecimalPlaces(CBM_DECIMAL_PLACES)
      .toNumber()
  }

  static sum(values: Array<number | string | null | undefined>): number {
    return values
      .reduce<Decimal>((total, value) => total.plus(value ?? 0), new Decimal(0))
      .toDecimalPlaces(CBM_DECIMAL_PLACES)
      .toNumber()
  }
}
