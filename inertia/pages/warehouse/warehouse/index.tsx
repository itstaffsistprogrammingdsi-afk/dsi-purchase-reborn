import { Head } from '@inertiajs/react'
import { WarehousePage } from '~/components/warehouse/warehouse_page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Gudang" />
      <WarehousePage />
    </AppLayout>
  )
}
