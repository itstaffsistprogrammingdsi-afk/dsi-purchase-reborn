import type { AiPurchaseItem } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  Image,
  List,
  Popconfirm,
  Progress,
  Row,
  Space,
  Tag,
  Tooltip,
} from 'antd'
import { Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { confidenceColor, getApiError, summarizeConfidence } from './purchase-ai-utils'
import { ReviewPurchaseItem } from './review-purchase-item'
import { ItemMeasurement } from './item-measurement'

type Props = {
  item: AiPurchaseItem
  index: number
  purchaseId: string
  currency: string
  readonly: boolean
  onSaved: PurchaseMutationCallback
}

const statusMeta = {
  pending: { color: 'gold', label: 'Menunggu antrean AI', percent: 15 },
  processing: { color: 'processing', label: 'AI sedang membaca foto', percent: 60 },
  succeeded: { color: 'success', label: 'Siap direview', percent: 100 },
  failed: { color: 'error', label: 'Analisis gagal', percent: 100 },
} as const

export function PurchaseItemCard({ item, index, purchaseId, currency, readonly, onSaved }: Props) {
  const meta = statusMeta[item.status]
  const { message } = useMessage()
  const [reviewing, setReviewing] = useState(false)
  const retry = useMutation({
    mutationFn: () => axiosIns.post(`/api/purchase-ai/${purchaseId}/items/${item.id}/retry`),
    onSuccess: onSaved,
    onError: (error) => message.error(getApiError(error)),
  })
  const remove = useMutation({
    mutationFn: () => axiosIns.delete(`/api/purchase-ai/${purchaseId}/items/${item.id}`),
    onSuccess: onSaved,
    onError: (error) => message.error(getApiError(error)),
  })
  const prediction = item.editedResult ?? item.aiResult
  const confidence = summarizeConfidence(prediction?.confidence ?? item.aiResult?.confidence)
  const fixedPhotos = [
    { label: 'Depan', image: item.frontImage },
    { label: 'Belakang', image: item.backImage },
    { label: 'Kiri', image: item.leftImage },
    { label: 'Kanan', image: item.sideImage },
    { label: 'Atas', image: item.topImage },
    { label: 'Bawah', image: item.bottomImage },
  ].filter((photo) => Boolean(photo.image))
  const knownIds = new Set(fixedPhotos.map((photo) => photo.image!.id))
  const extraPhotos = (item.photos ?? [])
    .filter((photo) => !knownIds.has(photo.id))
    .map((photo) => ({ label: photo.photoType ?? 'Foto', image: photo }))
  const photos = [...fixedPhotos, ...extraPhotos]

  return (
    <List.Item style={{ display: 'block' }}>
      <Card
        size="small"
        title={`Produk ${index + 1}${prediction?.name ? ` · ${prediction.name}` : ''}`}
        extra={<Tag color={meta.color}>{meta.label}</Tag>}
      >
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={10}>
            <Space wrap size={8}>
              {photos.map((photo) => (
                <span
                  key={photo.label}
                  style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}
                >
                  <Image width={72} alt={`Foto ${photo.label}`} src={`/${photo.image!.path}`} />
                  <span style={{ fontSize: 10, color: '#8a7a8b', textAlign: 'center' }}>
                    {photo.label}
                  </span>
                </span>
              ))}
            </Space>
          </Col>
          <Col xs={24} sm={8}>
            <Progress
              percent={meta.percent}
              status={item.status === 'failed' ? 'exception' : undefined}
            />
            <div>
              Qty {item.qty} × {currency} {Number(item.pricePerUnit).toLocaleString('id-ID')}
            </div>
            <strong>
              Subtotal: {currency}{' '}
              {(Number(item.qty) * Number(item.pricePerUnit)).toLocaleString('id-ID')}
            </strong>
            {confidence ? (
              <div style={{ marginTop: 8 }}>
                <Tooltip
                  title={
                    <div>
                      {confidence.fields.map((field) => (
                        <div key={field.key}>
                          {field.label}: {field.percent}%
                        </div>
                      ))}
                    </div>
                  }
                >
                  <Tag color={confidenceColor(confidence.percent)}>
                    Keyakinan AI {confidence.percent}%
                  </Tag>
                </Tooltip>
                {confidence.percent < 80 && (
                  <span style={{ fontSize: 12, color: '#8a7a8b' }}>
                    Periksa lewat tombol Review.
                  </span>
                )}
              </div>
            ) : null}
            {item.errorMessage ? (
              <Alert type="error" title={item.errorMessage} style={{ marginTop: 8 }} />
            ) : null}
          </Col>
          <Col xs={24} sm={6}>
            <ItemActions
              item={item}
              readonly={readonly}
              retrying={retry.isPending}
              removing={remove.isPending}
              onReview={() => setReviewing(true)}
              onRetry={() => retry.mutate()}
              onRemove={() => remove.mutate()}
            />
          </Col>
        </Row>
        <ItemMeasurement
          item={item}
          purchaseId={purchaseId}
          readonly={readonly}
          onSaved={onSaved}
        />
      </Card>
      <ReviewPurchaseItem
        item={item}
        purchaseId={purchaseId}
        open={reviewing}
        onClose={() => setReviewing(false)}
        onSaved={onSaved}
      />
    </List.Item>
  )
}

type ItemActionsProps = {
  item: AiPurchaseItem
  readonly: boolean
  retrying: boolean
  removing: boolean
  onReview: () => void
  onRetry: () => void
  onRemove: () => void
}

function ItemActions(props: ItemActionsProps) {
  const { item, readonly, retrying, removing, onReview, onRetry, onRemove } = props
  return (
    <Space wrap>
      {item.status === 'succeeded' ? (
        <Button icon={<Pencil size={16} />} onClick={onReview}>
          Review
        </Button>
      ) : null}
      {item.status === 'failed' ? (
        <Button icon={<RefreshCw size={16} />} loading={retrying} onClick={onRetry}>
          Coba lagi
        </Button>
      ) : null}
      {!readonly ? (
        <Popconfirm
          title="Hapus produk ini?"
          description="Foto dan hasil AI untuk produk ini ikut dihapus."
          okText="Hapus"
          cancelText="Batal"
          okButtonProps={{ danger: true }}
          onConfirm={onRemove}
        >
          <Button aria-label="Hapus produk" danger icon={<Trash2 size={16} />} loading={removing} />
        </Popconfirm>
      ) : null}
    </Space>
  )
}
