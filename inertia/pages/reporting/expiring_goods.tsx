import { Head } from '@inertiajs/react'
import { ExpiringGoodsPage } from '~/components/reporting/expiring-goods/expiring-goods.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function ExpiringGoodsReportPage() {
  return (
    <AppLayout>
      <Head title="Expiring Goods" />
      <ExpiringGoodsPage />
    </AppLayout>
  )
}
