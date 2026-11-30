import { OutboundStatus } from '#types/enum.type'
import { Col, Row } from 'antd'
import { useState } from 'react'
import { OutboundItemModal } from './outbound-item-modal'
import { OutboundCreateCard } from './outbound-create-card'
import { OutboundDetailCard } from './outbound-detail-card'
import { OutboundListCard } from './outbound-list-card'
import { PageTitle } from '../common/page_title'

export type OutboundFilter = {
  status?: OutboundStatus
  destinationWarehouseId?: string
  purchaseRequestId?: string
}

export function OutboundPage() {
  const [selectedId, setSelectedId] = useState<string>()
  const [addItemOpen, setAddItemOpen] = useState(false)

  return (
    <>
      <PageTitle title="Barang Keluar" subtitle="Pengiriman dari gudang utama ke gudang cabang" />

      <OutboundListCard selectedId={selectedId} onSelect={setSelectedId} />

      <Row gutter={[8, 8]} style={{ marginTop: '0.5rem' }}>
        <Col xs={24} xl={9}>
          <OutboundCreateCard onCreated={setSelectedId} />
        </Col>

        <Col xs={24} xl={15}>
          <OutboundDetailCard selectedId={selectedId} onOpenAddItem={() => setAddItemOpen(true)} />
        </Col>
      </Row>

      <OutboundItemModal
        open={addItemOpen}
        outboundId={selectedId}
        onCancel={() => setAddItemOpen(false)}
        onSaved={() => setAddItemOpen(false)}
      />
    </>
  )
}
