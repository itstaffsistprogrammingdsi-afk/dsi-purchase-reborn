import CalculationInput from '#models/calculation_input'
import CalculationItem from '#models/calculation_item'
import CalculationItemResult from '#models/calculation_item_result'
import CalculationOperand from '#models/calculation_operand'
import CalculationResult from '#models/calculation_result'
import {
  CalculationItemOperator,
  CalculationItemType,
  CalculationOperandType,
} from '#types/enum.type'
import db from '@adonisjs/lucid/services/db'

export class CalcDetailService {
  private calcRes: CalculationResult

  constructor(calcRes: CalculationResult) {
    this.calcRes = calcRes
  }

  private formatNumber(val: number, decimals = 12): number {
    return Number.parseFloat(val.toFixed(decimals))
  }

  private async getOperands(itemId: string): Promise<CalculationOperand[]> {
    return await CalculationOperand.query().where('itemId', itemId).orderBy('position', 'asc')
  }

  public async getCalcResReference(item: CalculationItem): Promise<number | string> {
    if (!item.templateRefId) return 'err: no templateRefId'

    const otherCalcRes = await db
      .from('calculation_item_results')
      .select(['calculation_item_results.value'])
      .join('calculation_items as ci', 'ci.id', '=', 'calculation_item_results.item_id')
      .join('calculation_templates as ct', 'ct.id', '=', 'ci.template_id')
      .where('ct.id', item.templateRefId ?? '')
      .where('ci.is_result', true)
      .first()

    if (otherCalcRes) {
      return Number(otherCalcRes.value)
    }

    return 'err: referensi lain belum terkalkulasi'
  }

  private async getOprandItemRefValue(operandRef: string | null): Promise<number | string> {
    if (!operandRef) return 'err: no operand ref'

    const otherItem = await CalculationItem.find(operandRef)
    if (!otherItem) return 'err: no item on this ref'

    switch (otherItem.calcType) {
      case CalculationItemType.fixed_value:
        return otherItem.fixedValue ?? 'fixed value but no value'
      case CalculationItemType.percentage_value:
        return otherItem.percentageValue ?? 'percentage value but no value'
      case CalculationItemType.fixed_input:
        const calcInput = await CalculationInput.query()
          .where('itemId', otherItem.id)
          .where('ownerId', this.calcRes.ownerId)
          .first()
        if (!calcInput) return `err: no input on => ${otherItem.name}`
        return calcInput.value
      case CalculationItemType.formula:
        const itemRes = await CalculationItemResult.query()
          .where('itemId', otherItem.id)
          .where('ownerId', this.calcRes.ownerId)
          .first()
        if (!itemRes) return `err: no result on formula => ${otherItem.name}`
        return itemRes.value
      case CalculationItemType.aggregate:
        const itemRes2 = await CalculationItemResult.query()
          .where('itemId', otherItem.id)
          .where('ownerId', this.calcRes.ownerId)
          .first()
        if (!itemRes2) return `err: no result on aggregate => ${otherItem.name}`
        return itemRes2.value
      case CalculationItemType.calc_result:
        return await this.getCalcResReference(otherItem)

      default:
        return 'err: fail to get item ref value'
    }
  }

  private async getOperandValue(operand: CalculationOperand): Promise<number | string> {
    switch (operand.operandType) {
      case CalculationOperandType.fixed:
        return operand.fixedValue ?? 'no fixed value'
      case CalculationOperandType.percentage:
        return operand.percentageValue ? operand.percentageValue / 100 : 'no fixed percentage'
      case CalculationOperandType.item:
        return this.getOprandItemRefValue(operand.operandRef)

      default:
        return `err: can't get operand value of: ${operand.id}`
    }
  }

  private async calculateFormula(
    operand1: CalculationOperand,
    operator: CalculationItemOperator,
    operand2: CalculationOperand
  ): Promise<number | string> {
    const operand1Val = await this.getOperandValue(operand1)
    if (typeof operand1Val === 'string') {
      return operand1Val
    }
    const operand2Val = await this.getOperandValue(operand2)
    if (typeof operand2Val === 'string') {
      return operand2Val
    }

    console.log(operand1, operator, operand2)

    switch (operator) {
      case CalculationItemOperator.addition:
        return operand1Val + operand2Val
      case CalculationItemOperator.subtraction:
        return operand1Val - operand2Val
      case CalculationItemOperator.multiplication:
        return operand1Val * operand2Val
      case CalculationItemOperator.division:
        return operand1Val / operand2Val

      default:
        return 'err: fail to calculate formula'
    }
  }

  private async calculateAggregate(
    operands: CalculationOperand[],
    operator: CalculationItemOperator
  ): Promise<number | string> {
    if (operands.length < 2) {
      return 'err: aggregate must have more than 1 operands'
    }

    const operandVals: number[] = []

    for (const o of operands) {
      const operandVal = await this.getOperandValue(o)
      if (typeof operandVal === 'string') {
        return `err: value of operand ${o.id}, msg: ${operandVal}`
      }
      operandVals.push(operandVal)
    }

    switch (operator) {
      case CalculationItemOperator.addition:
        return operandVals.reduce((a, b) => a + b, 0)

      case CalculationItemOperator.subtraction:
        return operandVals.reduce((a, b) => a - b)

      case CalculationItemOperator.multiplication:
        return operandVals.reduce((a, b) => a * b, 1)

      case CalculationItemOperator.division:
        return operandVals.reduce((a, b) => a / b)

      default:
        return 'err: fail to calculate aggregate'
    }
  }

  public async calculateFormulaItem(item: CalculationItem): Promise<number | string> {
    const operands = await this.getOperands(item.id)

    if (operands.length !== 2) {
      return 'err: formula must have 2 operands'
    }

    if (!item.operator) {
      return 'err: no operator'
    }

    const res = await this.calculateFormula(operands[0], item.operator, operands[1])
    if (typeof res === 'string') return res

    const formatted = this.formatNumber(res)
    await CalculationItemResult.updateOrCreate(
      {
        itemId: item.id,
        ownerType: this.calcRes.ownerType,
        ownerId: this.calcRes.ownerId,
      },
      {
        value: formatted,
      }
    )

    return formatted
  }

  public async calculateAggregateItem(item: CalculationItem): Promise<number | string> {
    const operands = await this.getOperands(item.id)

    if (!item.operator) {
      return 'err: no operator'
    }

    const res = await this.calculateAggregate(operands, item.operator)
    if (typeof res === 'string') return res

    const formatted = this.formatNumber(res)
    await CalculationItemResult.updateOrCreate(
      {
        itemId: item.id,
        ownerType: this.calcRes.ownerType,
        ownerId: this.calcRes.ownerId,
      },
      {
        value: formatted,
      }
    )

    return formatted
  }
}
