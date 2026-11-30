import { Head } from '@inertiajs/react'
import { InboundPage } from '~/components/inbound/inbound_index.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Barang Masuk" />
      <InboundPage />
    </AppLayout>
  )
}
