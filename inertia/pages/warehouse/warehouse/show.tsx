import { Head } from '@inertiajs/react'
import { WarehouseMonitoringPage } from '~/components/warehouse/warehouse_monitoring_page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title={'Gudang'} />
      <WarehouseMonitoringPage />
    </AppLayout>
  )
}
