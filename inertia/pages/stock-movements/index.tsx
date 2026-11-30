import { Head } from '@inertiajs/react'
import { StockMovementPage } from '~/components/stock-movements/stock-movement.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Pergerakan Stok" />
      <StockMovementPage />
    </AppLayout>
  )
}
