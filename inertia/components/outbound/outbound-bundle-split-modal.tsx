import type { StockBundle } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, InputNumber, Modal, Space, Typography } from 'antd'
import { useEffect, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'

type Props = {
  bundle?: StockBundle
  suggestedQuantity?: number
  open: boolean
  onClose: () => void
  onSplit: (selected: StockBundle) => Promise<void>
}

async function downloadLabel(bundle: StockBundle) {
  const response = await fetch(`/api/stock-bundles/${bundle.id}/label`)
  if (!response.ok) throw new Error('Gagal mengunduh label pengganti')
  const url = URL.createObjectURL(await response.blob())
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `bundle_${bundle.id}.pdf`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function OutboundBundleSplitModal({
  bundle,
  suggestedQuantity,
  open,
  onClose,
  onSplit,
}: Props) {
  const total = bundle?.units?.length ?? bundle?.initialPieceCount ?? 0
  const [quantity, setQuantity] = useState(1)
  const { message } = useMessage()

  useEffect(() => {
    if (open) setQuantity(Math.max(1, Math.min(suggestedQuantity ?? 1, total - 1)))
  }, [open, suggestedQuantity, total])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!bundle) throw new Error('Bundle tidak ditemukan')
      return (
        await axiosIns.post<StockBundle[]>(`/api/stock-bundles/${bundle.id}/split`, { quantity })
      ).data
    },
    onSuccess: async (children) => {
      await Promise.all(children.map(downloadLabel))
      message.success('Bundle di-split dan dua label pengganti diunduh')
      await onSplit(children[0])
      onClose()
    },
    onError: (error: any) => message.error(error.response?.data?.message ?? error.message),
  })

  return (
    <Modal open={open} title="Split Bundle untuk Outbound" onCancel={onClose} footer={null}>
      <Space vertical size="middle" style={{ width: '100%' }}>
        <Alert
          showIcon
          type="warning"
          title="QR bundle lama akan dinonaktifkan. Dua label pengganti akan diunduh."
        />
        <Typography.Text>Total bundle: {total} piece</Typography.Text>
        <InputNumber
          min={1}
          max={Math.max(1, total - 1)}
          precision={0}
          value={quantity}
          onChange={(value) => setQuantity(Number(value ?? 1))}
        />
        <Button
          type="primary"
          loading={mutation.isPending}
          disabled={total < 2 || quantity >= total}
          onClick={() => mutation.mutate()}
        >
          Split, Print, dan Alokasikan {quantity} Piece
        </Button>
      </Space>
    </Modal>
  )
}
