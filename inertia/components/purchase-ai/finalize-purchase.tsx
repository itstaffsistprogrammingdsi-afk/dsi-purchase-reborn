import type { SupplierPurchase } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Card, Space, Statistic } from 'antd'
import { Check } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

type Props = {
  purchase: SupplierPurchase
  total: number
  onSaved: PurchaseMutationCallback
}

export function FinalizePurchase({ purchase, total, onSaved }: Props) {
  const { message } = useMessage()
  const finalize = useMutation({
    mutationFn: () => axiosIns.post(`/api/purchase-ai/${purchase.id}/finalize`),
    onSuccess: () => {
      message.success('Pembelian berhasil difinalisasi')
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })
  const ready = isPurchaseReady(purchase)

  return (
    <Card>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <Alert
          type={ready ? 'success' : 'warning'}
          showIcon
          title={
            ready
              ? 'Pembelian siap difinalisasi'
              : 'Lengkapi nomor invoice, batch impor, dan review seluruh produk.'
          }
        />
        <Statistic title="Total akhir" value={total} prefix={purchase.currency} precision={2} />
        <Button
          block
          size="large"
          type="primary"
          icon={<Check size={18} />}
          disabled={!ready}
          loading={finalize.isPending}
          onClick={() => finalize.mutate()}
        >
          Finalisasi Pembelian
        </Button>
      </Space>
    </Card>
  )
}

function isPurchaseReady(purchase: SupplierPurchase) {
  const itemsReady = purchase.aiItems?.every((item) => {
    const prediction = item.editedResult ?? item.aiResult
    return (
      item.status === 'succeeded' &&
      (Boolean(item.selectedProductId) || Boolean(prediction?.name && prediction?.categoryId))
    )
  })

  return (
    Boolean(purchase.supplierInvoiceNumber) &&
    Boolean(purchase.aiItems?.length) &&
    itemsReady &&
    (purchase.purchaseType !== 'import' || Boolean(purchase.purchaseBatchId))
  )
}
