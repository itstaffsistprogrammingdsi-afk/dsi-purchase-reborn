import { Head } from '@inertiajs/react'
import { PersonMasterPage } from '~/components/master/person'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Tipe Produk" />
      <PersonMasterPage />
    </AppLayout>
  )
}
