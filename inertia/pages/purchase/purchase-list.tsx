import { AppLayout } from '../layout/app.layout'
import { Head } from '@inertiajs/react'
import { PurchaseList } from '~/components/purchase/purchase-list'
import { PageTitle } from '~/components/common/page_title'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Daftar Pembelian" />
      <PageTitle title="Daftar Pembelian" subtitle="Semua pembelian impor, lokal, dan hasil AI." />
      <PurchaseList />
    </AppLayout>
  )
}
