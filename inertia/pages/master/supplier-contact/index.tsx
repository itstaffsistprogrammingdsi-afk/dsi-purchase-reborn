import { Head } from '@inertiajs/react'
import { SupplierContactMasterPage } from '~/components/master/supplier-contact'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Kontak Supplier" />
      <SupplierContactMasterPage />
    </AppLayout>
  )
}
