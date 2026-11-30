import { StockBundleStatus } from '#types/enum.type'
import type { StockBundle, StockUnit } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Empty,
  Input,
  InputNumber,
  Modal,
  Space,
  Tag,
  Typography,
  type InputRef,
} from 'antd'
import type { AxiosError } from 'axios'
import { MapPin, PackageSearch, Printer, RefreshCcw, ScanLine, Split } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { PageTitle } from '../common/page_title'

type Result = { type: 'piece'; unit: StockUnit } | { type: 'bundle'; bundle: StockBundle }

export function StockIdentifierPage() {
  const inputRef = useRef<InputRef>(null)
  const { message } = useMessage()
  const [qrValue, setQrValue] = useState('')
  const [result, setResult] = useState<Result>()
  const [splitOpen, setSplitOpen] = useState(false)
  const [splitQuantity, setSplitQuantity] = useState(1)

  useEffect(() => {
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }, [])

  const scanMutation = useMutation({
    mutationFn: async (value: string): Promise<Result> => {
      if (value.startsWith('BND/')) {
        return (await axiosIns.get<Result>('/api/stock-bundles/scan', { params: { value } })).data
      }
      const unit = (await axiosIns.get<StockUnit>('/api/stock-units/scan', { params: { value } }))
        .data
      return { type: 'piece', unit }
    },
    onSuccess: (data) => {
      setResult(data)
      message.success(data.type === 'bundle' ? 'Bundle ditemukan' : 'Stock unit ditemukan')
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      setResult(undefined)
      message.error(error.response?.data?.message ?? 'QR tidak ditemukan')
    },
  })

  const splitMutation = useMutation({
    mutationFn: async () => {
      if (result?.type !== 'bundle') throw new Error('Bundle tidak ditemukan')
      return (
        await axiosIns.post<StockBundle[]>(`/api/stock-bundles/${result.bundle.id}/split`, {
          quantity: splitQuantity,
        })
      ).data
    },
    onSuccess: (children) => {
      setSplitOpen(false)
      setResult({ type: 'bundle', bundle: children[0] })
      for (const child of children) {
        const anchor = document.createElement('a')
        anchor.href = `/api/stock-bundles/${child.id}/label`
        anchor.download = `bundle_${child.id}.pdf`
        anchor.click()
      }
      message.success('Bundle di-split; dua label pengganti mulai diunduh')
    },
    onError: (error: any) => message.error(error.response?.data?.message ?? error.message),
  })

  const reset = () => {
    setQrValue('')
    setResult(undefined)
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }
  const bundle = result?.type === 'bundle' ? result.bundle : undefined
  const unit = result?.type === 'piece' ? result.unit : bundle?.units?.[0]
  const bundleQuantity = bundle?.units?.length ?? bundle?.initialPieceCount ?? 0
  const location =
    unit?.location?.code ??
    (unit?.warehouseLocationId ? unit.warehouseLocationId : 'Belum disimpan')

  return (
    <Space vertical size="middle" style={{ width: '100%' }}>
      <PageTitle
        title="Stock QR Lookup"
        subtitle="Scan QR piece atau bundle untuk melihat status dan posisi terakhir."
        extra={
          <Button icon={<RefreshCcw size={16} />} onClick={reset}>
            Reset
          </Button>
        }
      />
      <Card>
        <Space.Compact block>
          <Input
            ref={inputRef}
            size="large"
            value={qrValue}
            placeholder="Scan QR piece atau bundle"
            onChange={(event) => setQrValue(event.target.value)}
            onPressEnter={() => qrValue.trim() && scanMutation.mutate(qrValue.trim())}
          />
          <Button
            type="primary"
            size="large"
            icon={<ScanLine size={16} />}
            loading={scanMutation.isPending}
            onClick={() => qrValue.trim() && scanMutation.mutate(qrValue.trim())}
          >
            Scan
          </Button>
        </Space.Compact>
      </Card>

      {result ? (
        <Card
          title={
            <Space>
              <PackageSearch size={18} />
              Hasil Pencarian
            </Space>
          }
          extra={
            bundle?.status === StockBundleStatus.active && bundleQuantity > 1 ? (
              <Button
                icon={<Split size={16} />}
                onClick={() => {
                  setSplitQuantity(1)
                  setSplitOpen(true)
                }}
              >
                Split Bundle
              </Button>
            ) : null
          }
        >
          {bundle?.status === StockBundleStatus.split ? (
            <Alert
              type="warning"
              showIcon
              message="Bundle ini sudah di-split dan tidak dapat dipakai untuk operasi stok."
              style={{ marginBottom: 16 }}
            />
          ) : null}
          <Descriptions column={1} bordered>
            <Descriptions.Item label="Tipe">
              <Tag color={bundle ? 'blue' : 'default'}>{bundle ? 'BUNDLE' : 'PIECE'}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="QR">
              <Typography.Text strong>{bundle?.qrValue ?? unit?.qrValue}</Typography.Text>
            </Descriptions.Item>
            {bundle ? (
              <Descriptions.Item label="Qty Piece">{bundleQuantity}</Descriptions.Item>
            ) : (
              <Descriptions.Item label="Piece No">{unit?.pieceNo}</Descriptions.Item>
            )}
            <Descriptions.Item label="Status">
              <Tag>{bundle?.status ?? unit?.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Produk">
              {unit?.product?.name ?? bundle?.inboundItem?.purchaseDetail?.product?.name ?? '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Purchase Detail">
              {unit?.purchaseDetail?.code ?? bundle?.inboundItem?.purchaseDetail?.code ?? '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Gudang">{unit?.warehouse?.name ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="Lokasi">
              <Space>
                <MapPin size={15} />
                {location}
              </Space>
            </Descriptions.Item>
            {bundle?.parent ? (
              <Descriptions.Item label="Parent Bundle">{bundle.parent.qrValue}</Descriptions.Item>
            ) : null}
            {bundle?.children?.length ? (
              <Descriptions.Item label="Child Bundles">
                <Space wrap>
                  {bundle.children.map((child) => (
                    <Tag key={child.id}>
                      {child.qrValue} ({child.units?.length ?? child.initialPieceCount})
                    </Tag>
                  ))}
                </Space>
              </Descriptions.Item>
            ) : null}
          </Descriptions>
          {bundle?.status === StockBundleStatus.active ? (
            <Button
              style={{ marginTop: 16 }}
              icon={<Printer size={16} />}
              href={`/api/stock-bundles/${bundle.id}/label`}
            >
              Print Label
            </Button>
          ) : null}
        </Card>
      ) : (
        <Card>
          <Empty description="Belum ada QR yang ditampilkan" />
        </Card>
      )}

      <Modal
        open={splitOpen}
        title="Split Bundle"
        onCancel={() => setSplitOpen(false)}
        footer={null}
      >
        <Space vertical size="middle" style={{ width: '100%' }}>
          <Alert
            type="warning"
            showIcon
            message="QR lama akan dinonaktifkan dan diganti dua bundle baru."
          />
          <Typography.Text>Total {bundleQuantity} piece</Typography.Text>
          <InputNumber
            min={1}
            max={Math.max(1, bundleQuantity - 1)}
            precision={0}
            value={splitQuantity}
            onChange={(value) => setSplitQuantity(Number(value ?? 1))}
          />
          <Button
            type="primary"
            loading={splitMutation.isPending}
            disabled={splitQuantity >= bundleQuantity}
            onClick={() => splitMutation.mutate()}
          >
            Split dan Print Dua Label
          </Button>
        </Space>
      </Modal>
    </Space>
  )
}
