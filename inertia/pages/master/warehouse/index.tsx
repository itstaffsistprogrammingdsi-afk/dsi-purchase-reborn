import { Head } from '@inertiajs/react'
import { WarehouseMasterPage } from '~/components/master/warehouse'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Gudang" />
      <WarehouseMasterPage />
    </AppLayout>
  )
}
