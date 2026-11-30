import { PurchaseTracking } from '~/components/purchase-tracking/purchase-tracking'
import { AppLayout } from '../layout/app.layout'
import { Head } from '@inertiajs/react'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Tracking Pembelian" />
      <PurchaseTracking />
    </AppLayout>
  )
}
