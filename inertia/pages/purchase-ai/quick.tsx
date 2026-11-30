import type { AiPurchaseItem, SupplierPurchase } from '#types/model.type'
import type { PaginatedResponse } from '#types/lucid.type'
import { Head } from '@inertiajs/react'
import { AppLayout } from '../layout/app.layout'
import { QuickCapturePage } from '~/components/purchase-ai/quick-capture-page'

type Props = {
  purchase: SupplierPurchase
  items: PaginatedResponse<AiPurchaseItem>
}

export default function Page({ purchase, items }: Props) {
  return (
    <AppLayout>
      <Head title="Catat Produk Cepat" />
      <QuickCapturePage purchase={purchase} items={items} />
    </AppLayout>
  )
}
