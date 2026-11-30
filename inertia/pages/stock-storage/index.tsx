import { Head } from '@inertiajs/react'
import { StoragePage } from '~/components/stock-storage/storage.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Penyimpanan" />
      <StoragePage />
    </AppLayout>
  )
}
