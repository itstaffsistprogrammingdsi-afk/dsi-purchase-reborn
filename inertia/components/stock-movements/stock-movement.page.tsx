import { usePage } from '@inertiajs/react'
import { Space } from 'antd'
import { StockMovementFilter } from './stock-movement-filter'
import { StockMovementHistory } from './stock-movement-history'
import { StockMovementStatistics } from './stock-movement-statistics'
import type { StockMovementPageProps } from './stock_movement.types'
import { PageTitle } from '../common/page_title'

export function StockMovementPage() {
  const { props } = usePage<StockMovementPageProps>()
  const { data, filter, summary } = props

  return (
    <>
      <PageTitle title="Pergerakan Stok" subtitle="Monitoring pergerakan barang" />
      <Space vertical style={{ width: '100%' }} size="middle">
        <StockMovementFilter filter={filter} />
        <StockMovementStatistics summary={summary} />
        <StockMovementHistory data={data} filter={filter} />
      </Space>
    </>
  )
}
