import CalculationItem from '#models/calculation_item'
import CalculationResult from '#models/calculation_result'
import CalculationTemplate from '#models/calculation_template'
import Product from '#models/product'
import { CalcDetailService } from '#services/calc_detail_service'
import { CalculationItemType, CalculationOwner } from '#types/enum.type'
import type { HttpContext } from '@adonisjs/core/http'

export default class CalculationDetailsController {
  async index({ inertia, params }: HttpContext) {
    const resultId = params.result_id ?? ''

    const calcResult = await CalculationResult.findOrFail(resultId)
    const calcTemplate = await CalculationTemplate.findOrFail(calcResult.templateId)
    const calcItems = await CalculationItem.query().where('templateId', calcTemplate.id)
    let ownerName = ''
    if (calcResult.ownerType === CalculationOwner.products) {
      const product = await Product.find(calcResult.ownerId)
      if (product) {
        ownerName = product.name
      }
    }

    const data: { [key: string]: string | number } = {}

    const calcService = new CalcDetailService(calcResult)

    for (const item of calcItems) {
      switch (item.calcType) {
        case CalculationItemType.fixed_value:
          if (!item.fixedValue) data[item.code] = 'err: no item fixed value'
          else data[item.code] = item.fixedValue
          break
        case CalculationItemType.percentage_value:
          data[item.code] = CalculationItemType.percentage_value
          break
        case CalculationItemType.fixed_input:
          data[item.code] = CalculationItemType.fixed_input
          break
        case CalculationItemType.percentage_input:
          data[item.code] = CalculationItemType.percentage_input
          break
        case CalculationItemType.calc_result:
          data[item.code] = await calcService.getCalcResReference(item)
          break
        case CalculationItemType.formula:
          data[item.code] = await calcService.calculateFormulaItem(item)
          break
        case CalculationItemType.aggregate:
          data[item.code] = await calcService.calculateAggregateItem(item)
          break
        default:
          data[item.code] = 'err: undefined'
          break
      }
    }

    return inertia.render('calculation-detail/index', {
      calcItems,
      data,
      calcResult,
      ownerName,
      calcTemplate,
    })
  }
}
