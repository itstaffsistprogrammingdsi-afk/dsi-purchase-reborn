import { AppLayout } from '../layout/app.layout'
import { Head } from '@inertiajs/react'
import { PurchaseLayout } from '../layout/purchase.layout'
import { PurchasePage } from '~/components/purchase/purchase-page'
import { PageTitle } from '~/components/common/page_title'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Purchase" />
      <PageTitle title="Pembelian" subtitle="Form Pembelian " />
      <PurchaseLayout activeKey="purchase-form">
        <PurchasePage />
      </PurchaseLayout>
    </AppLayout>
  )
}
