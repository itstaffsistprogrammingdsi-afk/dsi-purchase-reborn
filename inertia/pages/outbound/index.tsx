import { Head } from '@inertiajs/react'
import { OutboundPage } from '~/components/outbound/outbound.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Barang Keluar" />
      <OutboundPage />
    </AppLayout>
  )
}
