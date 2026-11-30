import { Head } from '@inertiajs/react'
import { ProductMasterPage } from '~/components/master/product'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Produk" />
      <ProductMasterPage />
    </AppLayout>
  )
}
