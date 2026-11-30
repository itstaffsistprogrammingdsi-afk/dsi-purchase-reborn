import { Head } from '@inertiajs/react'
import { WarehouseStockValuePage } from '~/components/reporting/warehouse-stock-value/warehouse-stock-value.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function WarehouseStockValueReportPage() {
  return (
    <AppLayout>
      <Head title="Warehouse Stock Value" />
      <WarehouseStockValuePage />
    </AppLayout>
  )
}
