import { Head } from '@inertiajs/react'
import { ProductCategoryMasterPage } from '~/components/master/product-category'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Kategori Produk" />
      <ProductCategoryMasterPage />
    </AppLayout>
  )
}
