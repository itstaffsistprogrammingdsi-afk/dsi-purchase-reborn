import { Inbound, InboundItem } from '#types/model.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { Button, Popconfirm, Space, Table, TableColumnsType, Tag, Typography } from 'antd'
import { router } from '@inertiajs/react'
import dayjs from 'dayjs'
import { MapPinned, PackageCheck, PackagePlus, Printer, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import type { InboundFilterValues } from './inbound_filter'
import { useMessage } from '~/context/message_provider'
import { InboundBundleModal } from './inbound-bundle-modal'
import { ComponentStorageModal } from './component-storage-modal'

type Props = {
  filter: InboundFilterValues
}

function extractApiErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined

  const data = payload as {
    message?: unknown
    error?: unknown
    errors?: unknown
  }

  if (typeof data.message === 'string' && data.message.trim()) return data.message
  if (typeof data.error === 'string' && data.error.trim()) return data.error

  if (Array.isArray(data.errors)) {
    for (const error of data.errors) {
      const message = extractApiErrorMessage(error)
      if (message) return message
      if (typeof error === 'string' && error.trim()) return error
    }
  }

  return extractApiErrorMessage(data.error)
}

function extractHtmlErrorMessage(html: string) {
  const inlineMessage = html.match(/(?:QR piece|Piece QR)[^<]{0,300}/i)?.[0]
  if (inlineMessage) return inlineMessage.replace(/\s+/g, ' ').trim()

  if (typeof DOMParser === 'undefined') return undefined

  const text = new DOMParser()
    .parseFromString(html, 'text/html')
    .body.textContent?.replace(/\s+/g, ' ')
    .trim()

  return text && text.length < 500 ? text : undefined
}

export function InboundTable({ filter }: Props) {
  const [printingItemId, setPrintingItemId] = useState<string>()
  const [deletingInboundId, setDeletingInboundId] = useState<string>()
  const [bundleItem, setBundleItem] = useState<InboundItem>()
  const [componentStorageItem, setComponentStorageItem] = useState<InboundItem>()
  const { message } = useMessage()
  const queryClient = useQueryClient()

  const { data, isFetching } = useQuery({
    queryKey: ['inbounds', filter],
    queryFn: () =>
      axiosIns.get<Inbound[]>('/api/inbounds', {
        params: {
          ...filter,
          withWarehouse: true,
          withItems: true,
          withReceiver: true,
        },
      }),
  })

  const handlePrintPiecesQr = useCallback(
    async (item: InboundItem) => {
      const code = item.purchaseDetail?.code

      if (!code) {
        message.warning('Tolong generate kode terlebih dahulu')
        return
      }

      setPrintingItemId(item.id)

      try {
        const res = await fetch(`/api/inbounds/items/${item.id}/pieces-qr`, {
          headers: { Accept: 'application/json' },
        })

        if (!res.ok) {
          const responseText = await res.text()
          let payload: unknown
          try {
            payload = JSON.parse(responseText)
          } catch {
            payload = undefined
          }

          throw new Error(
            extractApiErrorMessage(payload) ||
              extractHtmlErrorMessage(responseText) ||
              'Gagal mencetak QR code'
          )
        }

        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')

        a.href = url
        a.download = `pieces_qr_${code.replace(/[\\/]/g, '-')}.pdf`
        a.click()

        window.URL.revokeObjectURL(url)
      } catch (error) {
        console.log(error)
        const errorMessage = error instanceof Error ? error.message : 'Gagal mencetak QR code'
        const isBundleConflict = errorMessage.toLowerCase().includes('bundle aktif')

        if (isBundleConflict) {
          message.warning(errorMessage)
        } else {
          message.error(errorMessage)
        }
      } finally {
        setPrintingItemId(undefined)
      }
    },
    [message]
  )

  const { mutate: deleteInbound } = useMutation({
    mutationFn: async (inboundId: string) => {
      setDeletingInboundId(inboundId)
      message.loading('Mohon tunggu...')
      return axiosIns.delete(`/api/inbounds/${inboundId}`)
    },
    onSuccess: () => {
      message.destroy()
      message.success('Berhasil menghapus Inbound')
      queryClient.invalidateQueries({ queryKey: ['inbounds'] })
    },
    onError: (error) => {
      message.destroy()
      const axiosError = error as AxiosError<{ message?: string }>
      message.error(axiosError.response?.data?.message || 'Gagal menghapus Inbound')
    },
    onSettled: () => {
      setDeletingInboundId(undefined)
    },
  })

  const columns = useMemo(
    (): TableColumnsType<Inbound> => [
      { title: 'Nomor Inbound', dataIndex: 'inboundNumber', width: 180 },
      {
        title: 'Tanggal Terima',
        dataIndex: 'receivedAt',
        width: 165,
        render: (v: string) => dayjs(v).format('DD-MM-YYYY HH:mm'),
      },
      { title: 'Gudang', dataIndex: ['warehouse', 'name'], width: 180 },
      {
        title: 'Penerima',
        width: 170,
        render: (_, record) => record.receiver?.fullName || record.receiver?.username,
      },
      {
        title: 'Jumlah Item',
        width: 110,
        align: 'right',
        render: (_, record) => record.items?.length ?? 0,
      },
      {
        title: 'Total Qty',
        width: 110,
        align: 'right',
        render: (_, record) =>
          (record.items ?? []).reduce((total, item) => total + Number(item.receivedQty), 0),
      },
      { title: 'Catatan', dataIndex: 'notes', width: 260, ellipsis: true },
      {
        title: 'Aksi',
        width: 110,
        fixed: 'right',
        render: (_, record) => (
          <Space>
            <Popconfirm
              title="Hapus inbound ini?"
              description="Gunakan hanya untuk membatalkan input yang salah. Inbound hanya bisa dihapus jika item belum disimpan."
              okText="Ya"
              cancelText="Tidak"
              onConfirm={() => deleteInbound(record.id)}
            >
              <Button
                danger
                type="link"
                icon={<Trash2 size={16} />}
                loading={deletingInboundId === record.id}
              >
                Hapus
              </Button>
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [deleteInbound, deletingInboundId]
  )

  const itemColumns = useMemo(
    (): TableColumnsType<InboundItem> => [
      {
        title: 'Purchase Detail',
        width: 230,
        render: (_, item) => {
          const detail = item.purchaseDetail
          if (!detail) return item.purchaseDetailId
          return `${detail.purchase.purchaseNumber}/${detail.purchaseDetailNumber}`
        },
      },
      {
        title: 'Kode Barang',
        width: 170,
        render: (_, item) => item.purchaseDetail?.code,
      },
      {
        title: 'Produk',
        width: 280,
        ellipsis: true,
        render: (_, item) => item.purchaseDetail?.product?.name,
      },
      {
        title: 'Expected Qty',
        dataIndex: 'expectedQty',
        width: 130,
        align: 'right',
        render: (value) => Number(value || 0),
      },
      {
        title: 'Stok Barang Jadi Terbentuk',
        dataIndex: 'receivedQty',
        width: 190,
        align: 'right',
        render: (value) => Number(value || 0),
      },
      {
        title: 'Mode Penerimaan',
        dataIndex: 'receiptMode',
        width: 160,
        render: (value) =>
          value === 'components' ? <Tag color="blue">Split Komponen</Tag> : <Tag>Barang Jadi</Tag>,
      },
      {
        title: 'Rincian Komponen',
        width: 560,
        render: (_, item) =>
          item.componentPlan?.components.length ? (
            <Space orientation="vertical" size={2} style={{ minWidth: 520 }}>
              {item.componentPlan.components.map((component) => (
                <Typography.Text key={component.id} style={{ whiteSpace: 'nowrap' }}>
                  {component.componentName}: diterima {component.receivedQty}, good{' '}
                  {component.goodQty}, saldo {component.availableQty},{' '}
                  {component.shortageQty > 0
                    ? `kurang ${component.shortageQty}`
                    : `lebih ${component.overageQty}`}
                </Typography.Text>
              ))}
            </Space>
          ) : (
            '-'
          ),
      },
      { title: 'Catatan', dataIndex: 'notes', width: 220, ellipsis: true },
      {
        title: 'Aksi',
        width: 530,
        fixed: 'right',
        render: (_, item) => (
          <Space wrap={false}>
            {item.receiptMode === 'components' ? (
              <Button
                type="link"
                icon={<PackageCheck size={16} />}
                onClick={() => setComponentStorageItem(item)}
              >
                Storage Komponen
              </Button>
            ) : null}
            <Button
              type="link"
              icon={<MapPinned size={16} />}
              onClick={() => router.visit(`/inbound/items/${item.id}/stock-units`)}
            >
              Monitor Stok
            </Button>
            <Button
              type="link"
              icon={<PackagePlus size={16} />}
              disabled={Number(item.receivedQty) < 1}
              onClick={() => setBundleItem(item)}
            >
              Bundle QR
            </Button>
            <Button
              type="link"
              icon={<Printer size={16} />}
              disabled={Number(item.receivedQty) < 1}
              loading={printingItemId === item.id}
              onClick={() => handlePrintPiecesQr(item)}
            >
              Piece QR
            </Button>
          </Space>
        ),
      },
    ],
    [handlePrintPiecesQr, printingItemId]
  )

  return (
    <>
      <Table
        rowKey="id"
        columns={columns}
        size="small"
        dataSource={data?.data ?? []}
        loading={isFetching}
        bordered
        scroll={{ x: 1350 }}
        expandable={{
          columnWidth: 48,
          expandedRowRender: (record) => (
            <Table
              rowKey="id"
              pagination={false}
              columns={itemColumns}
              size="small"
              dataSource={record.items ?? []}
              bordered
              scroll={{ x: 2490 }}
            />
          ),
        }}
      />
      <InboundBundleModal
        item={bundleItem}
        open={Boolean(bundleItem)}
        onClose={() => setBundleItem(undefined)}
      />
      <ComponentStorageModal
        item={componentStorageItem}
        open={Boolean(componentStorageItem)}
        onClose={() => setComponentStorageItem(undefined)}
      />
    </>
  )
}
