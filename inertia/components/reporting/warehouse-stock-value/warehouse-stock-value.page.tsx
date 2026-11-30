import { usePage } from '@inertiajs/react'
import { Space } from 'antd'
import { PageTitle } from '~/components/common/page_title'
import { WarehouseStockValueFilterCard } from './warehouse-stock-value-filter'
import { WarehouseStockValueSummaryCards } from './warehouse-stock-value-summary'
import { WarehouseStockValueTable } from './warehouse-stock-value-table'
import type { WarehouseStockValuePageProps } from './warehouse_stock_value.types'

export function WarehouseStockValuePage() {
  const { props } = usePage<WarehouseStockValuePageProps>()
  const { filter, rows, summary } = props

  return (
    <>
      <PageTitle
        title="Warehouse Stock Value"
        subtitle="Nilai persediaan per gudang berdasarkan harga produk yang berlaku"
      />
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <WarehouseStockValueFilterCard filter={filter} />
        <WarehouseStockValueSummaryCards summary={summary} />
        <WarehouseStockValueTable rows={rows} />
      </Space>
    </>
  )
}
