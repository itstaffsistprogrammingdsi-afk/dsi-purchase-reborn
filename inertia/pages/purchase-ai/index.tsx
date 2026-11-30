import { Head } from '@inertiajs/react'
import { PurchaseAiPage } from '~/components/purchase-ai/purchase-ai-page'
import { AppLayout } from '../layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Input Pembelian via Foto (AI)" />
      <PurchaseAiPage />
    </AppLayout>
  )
}
