import type { SupplierPurchase } from '#types/model.type'
import { Head } from '@inertiajs/react'
import { AppLayout } from '../layout/app.layout'
import { QuickCapturePage } from '~/components/purchase-ai/quick-capture-page'

type Props = {
  purchase: SupplierPurchase
}

export default function Page({ purchase }: Props) {
  return (
    <AppLayout>
      <Head title="Catat Produk Cepat" />
      <QuickCapturePage purchase={purchase} />
    </AppLayout>
  )
}
