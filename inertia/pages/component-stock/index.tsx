import { Head } from '@inertiajs/react'
import { ComponentStockPage } from '~/components/component-stock/component-stock.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Stok Komponen" />
      <ComponentStockPage />
    </AppLayout>
  )
}
