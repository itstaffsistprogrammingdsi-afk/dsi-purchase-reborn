import { StockUnitStatus, type StorageConditionStatus } from '#types/enum.type'
import type { StockUnit } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Card, Descriptions, Empty, Input, Space, Tag, Typography } from 'antd'
import type { AxiosError } from 'axios'
import dayjs from 'dayjs'
import { MapPin, PackageSearch, QrCode, RefreshCcw, ScanLine } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { InputRef } from 'antd'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { PageTitle } from '../common/page_title'

const { Text } = Typography

type ScanError = {
  message?: string
}

const stockUnitStatusColor: Record<StockUnitStatus, string> = {
  [StockUnitStatus.issued]: 'default',
  [StockUnitStatus.stored]: 'green',
  [StockUnitStatus.allocated]: 'blue',
  [StockUnitStatus.shipped]: 'purple',
  [StockUnitStatus.cancelled]: 'red',
}

const conditionStatusColor: Record<StorageConditionStatus, string> = {
  good: 'green',
  bad: 'red',
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return '-'
  }

  return dayjs(value).format('DD MMM YYYY HH:mm')
}

function buildLocationLabel(unit?: StockUnit | null) {
  if (!unit?.location) {
    return unit?.status === StockUnitStatus.stored ||
      unit?.status === StockUnitStatus.allocated ||
      unit?.status === StockUnitStatus.shipped
      ? 'Lokasi belum tercatat'
      : 'Belum disimpan'
  }

  const parts = [unit.location.code, unit.location.zone?.code, unit.location.zone?.name].filter(
    Boolean
  )

  return parts.join(' • ')
}

export function StockUnitPage() {
  const inputRef = useRef<InputRef>(null)
  const { message } = useMessage()

  const [qrValue, setQrValue] = useState('')
  const [result, setResult] = useState<StockUnit | null>(null)

  useEffect(() => {
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }, [])

  const scanMutation = useMutation({
    mutationFn: async (value: string) => {
      const response = await axiosIns.get<StockUnit>('/api/stock-units/scan', {
        params: { value },
      })
      return response.data
    },
    onSuccess: (data) => {
      setResult(data)
      message.success('Stock unit ditemukan')
    },
    onError: (error: AxiosError<ScanError>) => {
      setResult(null)
      message.error(error.response?.data?.message ?? 'Stock unit tidak ditemukan')
    },
  })

  const locationLabel = useMemo(() => buildLocationLabel(result), [result])

  const handleScan = () => {
    const value = qrValue.trim()

    if (!value) {
      inputRef.current?.focus()
      return
    }

    scanMutation.mutate(value)
  }

  const handleReset = () => {
    setQrValue('')
    setResult(null)
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }

  return (
    <Space vertical size="middle" style={{ width: '100%' }}>
      <PageTitle
        title="Unit Stok"
        subtitle="Scan QR barang untuk cek posisi terakhir dan status stock unit."
        extra={
          <Button icon={<RefreshCcw size={16} />} onClick={handleReset}>
            Reset
          </Button>
        }
      />

      <Card>
        <Space vertical size="middle" style={{ width: '100%' }}>
          <Alert
            showIcon
            type="info"
            title="Scan QR Value"
            description="Tempel hasil scan barcode scanner ke input ini lalu tekan Enter."
          />

          <Space.Compact block>
            <Input
              ref={inputRef}
              size="large"
              value={qrValue}
              prefix={<QrCode size={16} />}
              placeholder="Contoh: MC/SGM/IMP/.../1"
              onChange={(event) => setQrValue(event.target.value)}
              onPressEnter={handleScan}
            />
            <Button
              type="primary"
              size="large"
              icon={<ScanLine size={16} />}
              loading={scanMutation.isPending}
              onClick={handleScan}
            >
              Scan
            </Button>
          </Space.Compact>
        </Space>
      </Card>

      {result ? (
        <Card
          title={
            <Space>
              <PackageSearch size={18} />
              <span>Hasil Pencarian</span>
            </Space>
          }
        >
          <Descriptions column={1} bordered size="middle">
            <Descriptions.Item label="QR Value">
              <Text strong>{result.qrValue}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              <Tag color={stockUnitStatusColor[result.status]}>{result.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Kondisi">
              {result.conditionStatus ? (
                <Tag color={conditionStatusColor[result.conditionStatus]}>
                  {result.conditionStatus}
                </Tag>
              ) : (
                '-'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Produk">{result.product?.name ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="Purchase Detail">
              {result.purchaseDetail?.code ?? '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Gudang">{result.warehouse?.name ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="Lokasi">
              <Space>
                <MapPin size={15} />
                <span>{locationLabel}</span>
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="Piece No">{result.pieceNo}</Descriptions.Item>
            <Descriptions.Item label="Stored At">
              {formatDateTime(result.storedAt)}
            </Descriptions.Item>
            <Descriptions.Item label="Stored By">
              {result.storer?.fullName ?? result.storer?.username ?? '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Created At">
              {formatDateTime(result.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label="Updated At">
              {formatDateTime(result.updatedAt)}
            </Descriptions.Item>
          </Descriptions>
        </Card>
      ) : (
        <Card>
          <Empty description="Belum ada stock unit yang ditampilkan" />
        </Card>
      )}
    </Space>
  )
}
