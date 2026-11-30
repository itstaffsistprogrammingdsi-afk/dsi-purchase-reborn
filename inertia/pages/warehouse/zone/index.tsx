import { Head } from '@inertiajs/react'
import { WarehouseZonesPage } from '~/components/warehouse/zone/warehouse_zone_page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page({ warehouse, zones }: { warehouse: any; zones: any[] }) {
  return (
    <AppLayout>
      <Head title={`Warehouse Zones - ${warehouse.name}`} />
      <WarehouseZonesPage warehouse={warehouse} zones={zones} />
    </AppLayout>
  )
}
