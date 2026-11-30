import { Head } from '@inertiajs/react'
import { StockIdentifierPage } from '~/components/stock-unit/stock-identifier.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Unit Stok" />
      <StockIdentifierPage />
    </AppLayout>
  )
}
