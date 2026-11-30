import { Head } from '@inertiajs/react'
import { StockTransferPage } from '~/components/stock-transfer/stock-transfer.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Transfer Antar Gudang" />
      <StockTransferPage />
    </AppLayout>
  )
}
