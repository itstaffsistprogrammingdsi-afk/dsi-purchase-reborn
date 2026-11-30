import { usePage } from '@inertiajs/react'
import { Space } from 'antd'
import { PageTitle } from '~/components/common/page_title'
import { ExpiringGoodsFilterCard } from './expiring-goods-filter'
import { ExpiringGoodsNotificationCard } from './expiring-goods-notification'
import { ExpiringGoodsSummaryCards } from './expiring-goods-summary'
import { ExpiringGoodsTable } from './expiring-goods-table'
import type { ExpiringGoodsPageProps } from './expiring_goods.types'

export function ExpiringGoodsPage() {
  const { props } = usePage<ExpiringGoodsPageProps>()
  const { filter, rows, summary, notification } = props

  return (
    <>
      <PageTitle
        title="Expiring Goods"
        subtitle="Monitoring stok aktif yang sudah expired atau akan expired sesuai rule warning yang dikonfigurasi"
      />
      <Space vertical size="middle" style={{ width: '100%' }}>
        <ExpiringGoodsFilterCard filter={filter} />
        <ExpiringGoodsNotificationCard notification={notification} summary={summary} />
        <ExpiringGoodsSummaryCards summary={summary} />
        <ExpiringGoodsTable rows={rows} />
      </Space>
    </>
  )
}
