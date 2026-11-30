import { Head } from '@inertiajs/react'
import { PurchaseSimpleForm } from '~/components/purchase-simple/purchase-simple-form'
import { AppLayout } from '../layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Pembelian Cepat" />
      <PurchaseSimpleForm />
    </AppLayout>
  )
}
