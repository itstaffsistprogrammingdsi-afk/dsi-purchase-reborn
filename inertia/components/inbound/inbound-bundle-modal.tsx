import type { InboundItem, StockBundle } from '#types/model.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, InputNumber, List, Modal, Space, Statistic, Typography } from 'antd'
import { Printer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'

type Props = { item?: InboundItem; open: boolean; onClose: () => void }

function makeQuantities(total: number, packSize: number) {
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(packSize) || packSize < 1)
    return []
  const quantities = Array.from({ length: Math.floor(total / packSize) }, () => packSize)
  const remainder = total % packSize
  if (remainder) quantities.push(remainder)
  return quantities
}

async function download(url: string, filename: string) {
  const response = await fetch(url)
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.message ?? 'Gagal mengunduh label bundle')
  }
  const objectUrl = URL.createObjectURL(await response.blob())
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(objectUrl)
}

export function InboundBundleModal({ item, open, onClose }: Props) {
  const total = Number(item?.receivedQty ?? 0)
  const [packSize, setPackSize] = useState(1)
  const [quantities, setQuantities] = useState<number[]>([])
  const { message } = useMessage()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (open && total > 0) {
      setPackSize(total)
      setQuantities([total])
    }
  }, [open, total])

  const bundlesQuery = useQuery({
    queryKey: ['inbound-bundles', item?.id],
    queryFn: async () =>
      (await axiosIns.get<StockBundle[]>(`/api/inbounds/items/${item?.id}/bundles`)).data,
    enabled: open && Boolean(item?.id),
  })
  const existing = bundlesQuery.data ?? []
  const quantityTotal = useMemo(
    () => quantities.reduce((sum, value) => sum + Number(value || 0), 0),
    [quantities]
  )

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error('Inbound item tidak ditemukan')
      return axiosIns.post(`/api/inbounds/items/${item.id}/bundles`, { quantities })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['inbound-bundles', item?.id] })
      message.success('Bundle berhasil dibuat')
      if (item) await download(`/api/inbounds/items/${item.id}/bundles-qr`, `bundle_${item.id}.pdf`)
    },
    onError: (error: any) => message.error(error.response?.data?.message ?? error.message),
  })

  return (
    <Modal open={open} title="Bundle QR Carton" onCancel={onClose} footer={null} width={620}>
      <Space vertical size="middle" style={{ width: '100%' }}>
        <Alert type="info" showIcon title="Satu bundle hanya berisi piece dari inbound item ini." />
        {existing.length ? (
          <>
            <Space wrap>
              <Statistic title="Bundle Aktif" value={existing.length} />
              <Statistic
                title="Total Piece"
                value={existing.reduce(
                  (sum, bundle) => sum + (bundle.units?.length ?? bundle.initialPieceCount),
                  0
                )}
              />
            </Space>
            <Button
              icon={<Printer size={16} />}
              onClick={() =>
                item &&
                download(
                  `/api/inbounds/items/${item.id}/bundles-qr`,
                  `bundle_${item.id}.pdf`
                ).catch((error) => message.error(error.message))
              }
            >
              Print Ulang Label Bundle
            </Button>
          </>
        ) : (
          <>
            <Space align="end">
              <Space vertical size={4}>
                <Typography.Text>Piece per carton</Typography.Text>
                <InputNumber
                  min={1}
                  max={total}
                  precision={0}
                  value={packSize}
                  onChange={(value) => {
                    const next = Number(value ?? 1)
                    setPackSize(next)
                    setQuantities(makeQuantities(total, next))
                  }}
                />
              </Space>
              <Statistic title="Received Qty" value={total} />
              <Statistic title="Preview Carton" value={quantities.length} />
            </Space>
            <List
              bordered
              size="small"
              dataSource={quantities}
              renderItem={(quantity, index) => (
                <List.Item>
                  <Typography.Text>Carton {index + 1}</Typography.Text>
                  <InputNumber
                    min={1}
                    precision={0}
                    value={quantity}
                    onChange={(value) =>
                      setQuantities((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index ? Number(value ?? 1) : entry
                        )
                      )
                    }
                  />
                </List.Item>
              )}
            />
            <Alert
              type={quantityTotal === total ? 'success' : 'error'}
              showIcon
              title={`Total bundle: ${quantityTotal} / ${total} piece`}
            />
            <Button
              type="primary"
              loading={generateMutation.isPending}
              disabled={quantityTotal !== total || !quantities.length}
              onClick={() => generateMutation.mutate()}
            >
              Buat dan Print Bundle QR
            </Button>
          </>
        )}
      </Space>
    </Modal>
  )
}
