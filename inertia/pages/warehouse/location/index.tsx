import { Head } from '@inertiajs/react'
import { WarehouseLocationsPage } from '~/components/warehouse/zone/warehouse_location_page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page({
  zone,
  warehouse,
  locations,
}: {
  zone: any
  warehouse: any
  locations: any[]
}) {
  return (
    <AppLayout>
      <Head title={`Zone Locations - ${zone.name}`} />
      <WarehouseLocationsPage zone={zone} warehouse={warehouse} locations={locations} />
    </AppLayout>
  )
}
