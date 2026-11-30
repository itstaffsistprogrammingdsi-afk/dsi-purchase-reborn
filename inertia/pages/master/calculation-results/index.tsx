import { Head } from '@inertiajs/react'
import { PageTitle } from '~/components/common/page_title'
import { ProductCogsList } from '~/components/master/calculation_results'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="HPP Produk" />
      <PageTitle title="Kalkulasi HPP" subtitle="Hasil kalkulasi" />
      <ProductCogsList />
    </AppLayout>
  )
}
