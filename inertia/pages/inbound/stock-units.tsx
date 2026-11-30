import type { StockUnitStatus } from '#types/enum.type'
import type { PaginatedResponse } from '#types/lucid.type'
import type { InboundItem, StockUnit } from '#types/model.type'
import { Head } from '@inertiajs/react'
import { InboundStockUnitMonitor } from '~/components/inbound/inbound_stock_unit_monitor'
import { AppLayout } from '~/pages/layout/app.layout'

export type InboundStockUnitFilter = {
  pieceFrom?: number
  pieceTo?: number
  status?: StockUnitStatus
  limit: number
}

export type InboundStockUnitSummary = Record<StockUnitStatus, number> & {
  total: number
}

export type InboundStockUnitPageProps = {
  inboundItem: InboundItem
  data: PaginatedResponse<StockUnit>
  filter: InboundStockUnitFilter
  summary: InboundStockUnitSummary
}

export default function Page(props: InboundStockUnitPageProps) {
  const productName = props.inboundItem.purchaseDetail?.product?.name

  return (
    <AppLayout>
      <Head title={`Monitor Stok${productName ? ` - ${productName}` : ''}`} />
      <InboundStockUnitMonitor {...props} />
    </AppLayout>
  )
}
