import type { PurchaseDetail } from '#types/model.type'
import { Alert, Card, List } from 'antd'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { PurchaseDetailDestinationRow } from './purchase-detail-destination-row'

type Props = {
  purchaseId: string
  details: PurchaseDetail[]
  onSaved: PurchaseMutationCallback
  apiPrefix?: string
  enablePurchaseRequest?: boolean
}

export function PurchaseDestinations({ purchaseId, details, onSaved, apiPrefix = '/api/purchase-ai', enablePurchaseRequest = true }: Props) {
  const pendingCount = details.filter((detail) => !detail.code).length

  return (
    <Card title="Tujuan & kode barang">
      <Alert
        showIcon
        type={pendingCount ? 'warning' : 'success'}
        title={
          pendingCount
            ? `${pendingCount} produk belum siap dicetak QR`
            : 'Semua kode barang siap untuk proses inbound'
        }
        description="Hubungkan produk ke PR approved, atau isi gudang dan divisi tujuan secara langsung."
        style={{ marginBottom: 16 }}
      />
      <List
        dataSource={details}
        locale={{ emptyText: 'Detail pembelian belum tersedia' }}
        renderItem={(detail) => (
          <List.Item style={{ display: 'block' }}>
            <PurchaseDetailDestinationRow
              purchaseId={purchaseId}
              detail={detail}
              onSaved={onSaved}
              apiPrefix={apiPrefix}
              enablePurchaseRequest={enablePurchaseRequest}
            />
          </List.Item>
        )}
      />
    </Card>
  )
}
