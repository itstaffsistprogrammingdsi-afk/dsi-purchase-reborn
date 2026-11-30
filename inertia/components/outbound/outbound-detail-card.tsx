import { Outbound, OutboundItem, OutboundItemUnit, StockBundle } from '#types/model.type'
import { OutboundStatus } from '#types/enum.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Input, InputNumber, Space, Table, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { PackagePlus, Printer, Send, Trash2, XCircle } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { AxiosError } from 'axios'
import { OutboundBundleSplitModal } from './outbound-bundle-split-modal'

type DisplayOutboundUnit = OutboundItemUnit & { scanQuantity: number }

type ItemEdit = {
  plannedQty?: number
  varianceReason?: string
  notes?: string
}

type Props = {
  selectedId?: string
  onOpenAddItem: () => void
}

export function OutboundDetailCard({ selectedId, onOpenAddItem }: Props) {
  const { basicApiOperationMsg, message } = useMessage()
  const queryClient = useQueryClient()
  const [qrByItem, setQrByItem] = useState<Record<string, string>>({})
  const [isPrinting, setIsPrinting] = useState(false)
  const [splitRequest, setSplitRequest] = useState<{
    bundle: StockBundle
    itemId: string
    suggestedQuantity: number
  }>()

  const { data: selectedOutbound, isFetching: isLoading } = useQuery({
    queryKey: ['outbounds', selectedId],
    queryFn: async () => {
      const response = await axiosIns.get<Outbound>(`/api/outbounds/${selectedId}`)
      return response.data
    },
    enabled: Boolean(selectedId),
  })

  const refreshDetail = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['outbounds'] })
    if (selectedId) {
      queryClient.invalidateQueries({ queryKey: ['outbounds', selectedId] })
    }
  }, [queryClient, selectedId])

  const { mutate: updateItem, isPending: isUpdatingItem } = useMutation({
    mutationFn: ({ itemId, payload }: { itemId: string; payload: ItemEdit }) =>
      axiosIns.put(`/api/outbounds/${selectedId}/items/${itemId}`, payload),
    ...basicApiOperationMsg('menyimpan', 'item outbound', {
      onSuccess: refreshDetail,
    }),
  })

  const { mutateAsync: scanUnit, isPending: isScanning } = useMutation({
    mutationFn: ({ itemId, qrValue }: { itemId: string; qrValue: string }) =>
      axiosIns.post(`/api/outbounds/${selectedId}/items/${itemId}/scan`, { qrValue }),
    onSuccess: () => {
      message.success('QR outbound berhasil ditambahkan')
      refreshDetail()
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      message.error(getOutboundScanErrorMessage(error))
    },
  })

  const handleScanValue = useCallback(
    async (item: OutboundItem, value: string) => {
      const code = value.trim()
      if (code.length === 0) return
      if (code.startsWith('BND/')) {
        let response
        try {
          response = await axiosIns.get<{ type: 'bundle'; bundle: StockBundle }>(
            '/api/stock-bundles/scan',
            { params: { value: code } }
          )
        } catch (error) {
          message.error(getOutboundScanErrorMessage(error))
          return
        }
        const bundleQuantity =
          response.data.bundle.units?.length ?? response.data.bundle.initialPieceCount
        const remaining = Math.max(0, Number(item.plannedQty) - (item.units?.length ?? 0))
        if (remaining > 0 && bundleQuantity > remaining) {
          setSplitRequest({
            bundle: response.data.bundle,
            itemId: item.id,
            suggestedQuantity: remaining,
          })
          return
        }
      }
      try {
        await scanUnit({ itemId: item.id, qrValue: code })
      } catch {
        return
      }
      setQrByItem((current) => ({ ...current, [item.id]: '' }))
    },
    [message, scanUnit]
  )

  const { mutate: deleteUnit } = useMutation({
    mutationFn: (unitId: string) => axiosIns.delete(`/api/outbounds/${selectedId}/units/${unitId}`),
    ...basicApiOperationMsg('menghapus', 'QR outbound', {
      onSuccess: refreshDetail,
    }),
  })

  const { mutate: deleteItem } = useMutation({
    mutationFn: (itemId: string) => axiosIns.delete(`/api/outbounds/${selectedId}/items/${itemId}`),
    ...basicApiOperationMsg('menghapus', 'item outbound', {
      onSuccess: refreshDetail,
    }),
  })

  const { mutate: submitOutbound, isPending: isSubmitting } = useMutation({
    mutationFn: () => axiosIns.post(`/api/outbounds/${selectedId}/submit`),
    ...basicApiOperationMsg('mengirim', 'outbound', {
      onSuccess: refreshDetail,
      onError: (e: AxiosError<any>) => {
        if (
          e.response?.data.message == 'Alasan variance wajib diisi untuk item lebih/kurang/tanpa PR'
        ) {
          message.warning('Alasan variance wajib diisi untuk item lebih/kurang/tanpa PR')
        }
      },
    }),
  })

  const { mutate: cancelOutbound, isPending: isCancelling } = useMutation({
    mutationFn: () => axiosIns.post(`/api/outbounds/${selectedId}/cancel`),
    ...basicApiOperationMsg('membatalkan', 'outbound', {
      onSuccess: refreshDetail,
    }),
  })

  const handlePrintDeliveryOrder = useCallback(async () => {
    if (!selectedOutbound) return

    setIsPrinting(true)
    try {
      const response = await fetch(`/api/outbounds/${selectedOutbound.id}/delivery-order`)
      if (!response.ok) throw new Error('Gagal membuat Surat Jalan')

      const url = URL.createObjectURL(await response.blob())
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `surat_jalan_${selectedOutbound.outboundNumber.replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf`
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gagal membuat Surat Jalan')
    } finally {
      setIsPrinting(false)
    }
  }, [message, selectedOutbound])

  const itemColumns = useMemo(
    (): TableColumnsType<OutboundItem> => [
      {
        title: 'Produk',
        render: (_, item) => (
          <Space vertical size={0}>
            <Typography.Text>{item.product?.name ?? item.productId}</Typography.Text>
            <Typography.Text type="secondary">
              {item.purchaseRequestItemId ? 'PR item' : 'Unrequested'}
            </Typography.Text>
          </Space>
        ),
      },
      {
        title: 'Qty',
        render: (_, item) => (
          <Space vertical size={0}>
            <Typography.Text>Request: {Number(item.requestedQtySnapshot)}</Typography.Text>
            <Typography.Text>Scan: {item.units?.length ?? Number(item.shippedQty)}</Typography.Text>
          </Space>
        ),
      },
      {
        title: 'Rencana',
        render: (_, item) =>
          selectedOutbound?.status === OutboundStatus.draft ? (
            <InputNumber
              min={0}
              defaultValue={Number(item.plannedQty)}
              onBlur={(event) => {
                updateItem({
                  itemId: item.id,
                  payload: { plannedQty: Number(event.target.value || 0) },
                })
              }}
              style={{ width: '7rem' }}
            />
          ) : (
            Number(item.plannedQty)
          ),
      },
      {
        title: 'Alasan Variance',
        render: (_, item) =>
          selectedOutbound?.status === OutboundStatus.draft ? (
            <Input
              defaultValue={item.varianceReason ?? undefined}
              placeholder="Wajib jika lebih/kurang/tanpa PR"
              onBlur={(event) => {
                updateItem({ itemId: item.id, payload: { varianceReason: event.target.value } })
              }}
            />
          ) : (
            (item.varianceReason ?? '-')
          ),
      },
      {
        title: 'Scan QR',
        render: (_, item) =>
          selectedOutbound?.status === OutboundStatus.draft ? (
            <Input.Search
              value={qrByItem[item.id]}
              placeholder="Scan / ketik QR"
              enterButton="Scan"
              loading={isScanning}
              onChange={(event) =>
                setQrByItem((current) => ({ ...current, [item.id]: event.target.value }))
              }
              onSearch={(value) => handleScanValue(item, value)}
            />
          ) : null,
      },
      {
        title: '',
        render: (_, item) =>
          selectedOutbound?.status === OutboundStatus.draft ? (
            <Button danger icon={<Trash2 size={16} />} onClick={() => deleteItem(item.id)} />
          ) : null,
      },
    ],
    [deleteItem, handleScanValue, isScanning, qrByItem, selectedOutbound?.status, updateItem]
  )

  const unitColumns = useMemo(
    (): TableColumnsType<DisplayOutboundUnit> => [
      { title: 'QR', render: (_, unit) => unit.scannedCode ?? unit.qrValue },
      { title: 'Qty Piece', dataIndex: 'scanQuantity' },
      { title: 'Lokasi', render: (_, unit) => unit.location?.code ?? unit.warehouseLocationId },
      {
        title: '',
        render: (_, unit) =>
          selectedOutbound?.status === OutboundStatus.draft ? (
            <Button
              danger
              size="small"
              icon={<Trash2 size={14} />}
              onClick={() => deleteUnit(unit.id)}
            />
          ) : null,
      },
    ],
    [deleteUnit, selectedOutbound?.status]
  )

  return (
    <Card
      loading={isLoading}
      title={
        <Space align="center">
          <Send size={18} />
          <span>Detail Outbound</span>
        </Space>
      }
      extra={
        selectedOutbound ? (
          <Tag color={statusColor(selectedOutbound.status)}>{selectedOutbound.status}</Tag>
        ) : null
      }
    >
      {!selectedOutbound && (
        <Typography.Text type="secondary">
          Pilih outbound dari daftar riwayat atau buat baru.
        </Typography.Text>
      )}

      {selectedOutbound && (
        <>
          <Space style={{ width: '100%', justifyContent: 'space-between' }} align="start">
            <Space vertical size={0}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {selectedOutbound.outboundNumber}
              </Typography.Title>
              <Typography.Text type="secondary">
                {selectedOutbound.sourceWarehouse?.name} ke{' '}
                {selectedOutbound.destinationWarehouse?.name}
              </Typography.Text>
              <Typography.Text type="secondary">
                PR: {selectedOutbound.purchaseRequest?.requestNumber ?? '-'}
              </Typography.Text>
            </Space>
            <Space>
              <Button
                icon={<Printer size={16} />}
                loading={isPrinting}
                onClick={handlePrintDeliveryOrder}
              >
                Print Surat Jalan
              </Button>
              {selectedOutbound.status === OutboundStatus.draft && (
                <>
                  <Button icon={<PackagePlus size={16} />} onClick={onOpenAddItem}>
                    Tambah Item
                  </Button>
                  <Button
                    danger
                    icon={<XCircle size={16} />}
                    loading={isCancelling}
                    onClick={() => cancelOutbound()}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="primary"
                    icon={<Send size={16} />}
                    loading={isSubmitting}
                    onClick={() => submitOutbound()}
                  >
                    Submit Kirim
                  </Button>
                </>
              )}
            </Space>
          </Space>

          <Table
            style={{ marginTop: '1rem' }}
            size="small"
            rowKey="id"
            loading={isLoading || isUpdatingItem}
            columns={itemColumns}
            dataSource={selectedOutbound.items ?? []}
            expandable={{
              expandedRowRender: (item) => (
                <Table
                  size="small"
                  rowKey="id"
                  columns={unitColumns}
                  dataSource={groupOutboundUnits(item.units ?? [])}
                  pagination={false}
                />
              ),
            }}
          />
        </>
      )}
      <OutboundBundleSplitModal
        open={Boolean(splitRequest)}
        bundle={splitRequest?.bundle}
        suggestedQuantity={splitRequest?.suggestedQuantity}
        onClose={() => setSplitRequest(undefined)}
        onSplit={async (selected) => {
          if (splitRequest)
            await scanUnit({ itemId: splitRequest.itemId, qrValue: selected.qrValue })
        }}
      />
    </Card>
  )
}

function groupOutboundUnits(units: OutboundItemUnit[]): DisplayOutboundUnit[] {
  const groups = new Map<string, DisplayOutboundUnit>()
  for (const unit of units) {
    const key = unit.scanGroupId ?? unit.id
    const existing = groups.get(key)
    if (existing) existing.scanQuantity += 1
    else groups.set(key, { ...unit, scanQuantity: 1 })
  }
  return [...groups.values()]
}

function getOutboundScanErrorMessage(error: unknown) {
  const responseMessage = (error as AxiosError<{ message?: string }>)?.response?.data?.message ?? ''

  if (responseMessage.includes('Piece berada dalam bundle aktif')) {
    return 'Piece ini masih berada di dalam bundle. Scan QR bundle, atau split bundle terlebih dahulu.'
  }
  if (
    responseMessage.includes('Bundle QR sudah tidak aktif') ||
    responseMessage.includes('Bundle sudah tidak aktif')
  ) {
    return 'QR bundle ini sudah tidak aktif karena pernah di-split. Gunakan QR bundle pengganti.'
  }
  if (responseMessage.includes('harus berstatus stored')) {
    return 'Barang belum berstatus stored dan belum dapat dimasukkan ke outbound.'
  }
  if (responseMessage.includes('Produk QR tidak sesuai')) {
    return 'Produk pada QR tidak sesuai dengan item outbound yang dipilih.'
  }
  if (responseMessage.includes('gudang asal outbound')) {
    return 'Barang pada QR tidak berada di gudang asal outbound.'
  }
  if (responseMessage.includes('belum memiliki lokasi penyimpanan')) {
    return 'Barang belum memiliki lokasi penyimpanan.'
  }
  if (!responseMessage || responseMessage.toLowerCase().includes('row not found')) {
    return 'QR piece atau bundle tidak ditemukan.'
  }
  return responseMessage
}

function statusColor(status: OutboundStatus) {
  if (status === OutboundStatus.submitted) return 'green'
  if (status === OutboundStatus.cancelled) return 'red'
  return 'blue'
}
