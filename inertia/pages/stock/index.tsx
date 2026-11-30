import { Head } from '@inertiajs/react'
import { StockPage } from '~/components/stock/stock.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Stok Produk" />
      <StockPage />
    </AppLayout>
  )
}
