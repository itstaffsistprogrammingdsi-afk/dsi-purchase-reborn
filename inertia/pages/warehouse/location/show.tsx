import { Head } from '@inertiajs/react'
import { WarehouseLocationShowPage } from '~/components/warehouse/warehouse_location_show'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page({
  location,
  zone,
  warehouse,
}: {
  location: any
  zone: any
  warehouse: any
}) {
  return (
    <AppLayout>
      <Head title={`Location - ${location.code}`} />
      <WarehouseLocationShowPage location={location} zone={zone} warehouse={warehouse} />
    </AppLayout>
  )
}
