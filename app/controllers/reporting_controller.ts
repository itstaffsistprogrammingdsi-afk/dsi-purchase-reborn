import type { HttpContext } from '@adonisjs/core/http'
import { ExpiringGoodsReportService } from '#services/expiring_goods_report_service'
import { WarehouseStockValueReportService } from '#services/warehouse_stock_value_report_service'
import ReportingPolicy from '#policies/reporting_policy'

export default class ReportingController {
  async warehouseStockValue({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(ReportingPolicy).authorize('warehouseValue')

    const filter = request.only(['warehouseId'])
    const report = await WarehouseStockValueReportService.getReport(filter)

    return inertia.render('reporting/warehouse_stock_value', report)
  }

  async branchMonthlySpending({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(ReportingPolicy).authorize('branchSpending')

    const year = Number(request.input('year')) || undefined
    const warehouseId = request.input('warehouseId')
    const report = await WarehouseStockValueReportService.getBranchMonthlySpendingReport({
      year,
      warehouseId,
    })

    return inertia.render('reporting/branch_monthly_spending', report)
  }

  async expiringGoods({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(ReportingPolicy).authorize('expiringGoods')

    const warehouseId = request.input('warehouseId')
    const report = await ExpiringGoodsReportService.getReport({
      warehouseId,
    })

    return inertia.render('reporting/expiring_goods', report)
  }
}
