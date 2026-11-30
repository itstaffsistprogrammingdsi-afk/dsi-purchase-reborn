import type { AiPurchaseItem, PurchaseDetail } from '#types/model.type'
import { router } from '@inertiajs/react'
import { Alert, Button, Card, Image, List, Space } from 'antd'
import { Camera, Download } from 'lucide-react'
import { AddPurchaseItem } from './add-purchase-item'
import { PurchaseItemCard } from './purchase-item-card'
import type { PurchaseMutationCallback } from './purchase-ai-types'

type Props = {
  purchaseId: string
  status: string
  currency: string
  items: AiPurchaseItem[]
  details: PurchaseDetail[]
  loading: boolean
  onSaved: PurchaseMutationCallback
  totalCount: number
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
}

export function PurchaseItemsSection(props: Props) {
  const { purchaseId, status, currency, items, details, loading, onSaved } = props
  const readonly = status !== 'draft'

  return (
    <Card
      title={`Produk yang dibeli (${props.totalCount})`}
      extra={
        <Space wrap>
          {!readonly && (
            <>
              <Button
                icon={<Camera size={16} />}
                onClick={() => router.visit(`/purchase-ai/${purchaseId}/quick`)}
              >
                Catat Cepat
              </Button>
              <AddPurchaseItem purchaseId={purchaseId} onSaved={onSaved} />
            </>
          )}
          <Button
            icon={<Download size={16} />}
            onClick={() => window.location.assign(`/api/purchase-ai/${purchaseId}/excel`)}
          >
            Excel
          </Button>
        </Space>
      }
    >
      <PurchaseItemsContent
        purchaseId={purchaseId}
        currency={currency}
        items={items}
        details={details}
        loading={loading}
        readonly={readonly}
        onSaved={onSaved}
        hasMore={props.hasMore}
        loadingMore={props.loadingMore}
        onLoadMore={props.onLoadMore}
      />
    </Card>
  )
}

function PurchaseItemsContent(props: Omit<Props, 'status' | 'totalCount'> & { readonly: boolean }) {
  const { purchaseId, currency, items, details, loading, readonly, onSaved } = props
  if (!items.length && details.length)
    return <LegacyPurchaseItems details={details} currency={currency} />

  if (!items.length) {
    return (
      <Alert
        type="info"
        showIcon
        title="Belum ada produk"
        description="Tambahkan produk dan ambil foto depan, belakang, kiri, kanan, atas, dan bawah dengan penggaris Joyko 30 cm terlihat."
      />
    )
  }

  return (
    <List
      loading={loading}
      dataSource={items}
      renderItem={(item, index) => (
        <PurchaseItemCard
          key={item.id}
          item={item}
          index={index}
          purchaseId={purchaseId}
          currency={currency}
          readonly={readonly}
          onSaved={onSaved}
        />
      )}
      footer={
        props.hasMore ? (
          <Button block loading={props.loadingMore} onClick={props.onLoadMore}>
            Muat produk berikutnya
          </Button>
        ) : undefined
      }
    />
  )
}

function LegacyPurchaseItems({
  details,
  currency,
}: {
  details: PurchaseDetail[]
  currency: string
}) {
  return (
    <List
      dataSource={details}
      renderItem={(detail) => (
        <List.Item>
          <Space>
            {detail.product?.frontImage ? (
              <Image width={72} src={`/${detail.product.frontImage.path}`} />
            ) : null}
            {detail.product?.sideImage ? (
              <Image width={72} src={`/${detail.product.sideImage.path}`} />
            ) : null}
            <div>
              <strong>{detail.product?.name ?? detail.productId}</strong>
              <br />
              {detail.qty} × {currency} {Number(detail.pricePerUnit).toLocaleString('id-ID')}
            </div>
          </Space>
        </List.Item>
      )}
    />
  )
}
