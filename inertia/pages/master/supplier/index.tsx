import { Head } from '@inertiajs/react'
import { SupplierMasterPage } from '~/components/master/supplier'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Divisi" />
      <SupplierMasterPage />
    </AppLayout>
  )
}
