import { Head } from '@inertiajs/react'
import { ProductTypeMasterPage } from '~/components/master/product-type'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Tipe Produk" />
      <ProductTypeMasterPage />
    </AppLayout>
  )
}
