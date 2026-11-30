import { Head } from '@inertiajs/react'
import { PurchaseRequestPage } from '~/components/purchase-request/purchase-request.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Purchase Request" />
      <PurchaseRequestPage />
    </AppLayout>
  )
}
