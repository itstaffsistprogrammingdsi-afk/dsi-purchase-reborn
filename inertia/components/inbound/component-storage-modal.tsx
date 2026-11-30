import type { InboundItem, WarehouseLocation } from '#types/model.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Input, Modal, Space, Table, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { MapPin, ScanLine } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'

type StoragePlanComponent = {
  receiptId: string
  componentCode: string
  componentName: string
  goodQty: number
  consumedQty: number
  remainingQty: number
  stored: boolean
  storedLocation?: string
  availableQty: number
}

type StoragePlan = {
  inboundItemId: string
  warehouseId: string
  warehouseName?: string
  components: StoragePlanComponent[]
}

type Props = {
  item?: InboundItem
  open: boolean
  onClose: () => void
}

export function ComponentStorageModal({ item, open, onClose }: Props) {
  const { message } = useMessage()
  const queryClient = useQueryClient()
  const [locationScan, setLocationScan] = useState('')
  const [location, setLocation] = useState<WarehouseLocation>()

  useEffect(() => {
    if (!open) {
      setLocationScan('')
      setLocation(undefined)
    }
  }, [open])

  const { data: plan, isLoading: isLoadingPlan } = useQuery({
    queryKey: ['component-storage-plan', item?.id],
    queryFn: async () => {
      const response = await axiosIns.get<StoragePlan>(
        `/api/inbounds/items/${item!.id}/component-storage-plan`
      )
      return response.data
    },
    enabled: open && Boolean(item?.id),
  })

  const resolveLocation = useMutation({
    mutationFn: async (value: string) => {
      const response = await axiosIns.get<WarehouseLocation>(
        `/api/warehouse-locations/scan/${encodeURIComponent(value)}`
      )
      return response.data
    },
    onSuccess: (resolved) => {
      if (resolved.zone?.warehouseId !== plan?.warehouseId) {
        message.error('Lokasi tidak berada di gudang penerima inbound')
        setLocation(undefined)
        return
      }
      setLocation(resolved)
    },
    onError: () => {
      setLocation(undefined)
      message.error('Lokasi penyimpanan tidak ditemukan')
    },
  })

  const storeComponents = useMutation({
    mutationFn: () =>
      axiosIns.post(`/api/inbounds/items/${item!.id}/store-components`, {
        warehouseLocationId: location!.id,
      }),
    onSuccess: async (response) => {
      const total = Number(response.data.totalStoredQty ?? 0)
      message.success(`Komponen berhasil disimpan: ${total.toLocaleString('id-ID')}`)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['component-storage-plan', item?.id] }),
        queryClient.invalidateQueries({ queryKey: ['component-stocks'] }),
        queryClient.invalidateQueries({ queryKey: ['component-stock-movements'] }),
        queryClient.invalidateQueries({ queryKey: ['inbounds'] }),
      ])
      onClose()
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      message.error(error.response?.data?.message ?? 'Gagal menyimpan komponen')
    },
  })

  const columns: TableColumnsType<StoragePlanComponent> = [
    { title: 'Kode', dataIndex: 'componentCode', width: 130 },
    { title: 'Komponen', dataIndex: 'componentName', width: 220 },
    { title: 'Good', dataIndex: 'goodQty', width: 100, align: 'right' },
    { title: 'Terpakai', dataIndex: 'consumedQty', width: 100, align: 'right' },
    { title: 'Sisa', dataIndex: 'remainingQty', width: 100, align: 'right' },
    {
      title: 'Status Storage',
      width: 160,
      render: (_, component) =>
        component.stored ? (
          <Tag color="green">{component.storedLocation}</Tag>
        ) : component.remainingQty > 0 ? (
          <Tag color="gold">Belum disimpan</Tag>
        ) : (
          <Tag>Habis terpakai</Tag>
        ),
    },
  ]

  const hasPendingComponents = plan?.components.some(
    (component) => !component.stored && component.remainingQty > 0
  )

  return (
    <Modal
      title="Storage Komponen"
      open={open}
      width={900}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>
          Tutup
        </Button>,
        <Button
          key="store"
          type="primary"
          disabled={!location || !hasPendingComponents}
          loading={storeComponents.isPending}
          onClick={() => storeComponents.mutate()}
        >
          Simpan Komponen
        </Button>,
      ]}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <Alert
          showIcon
          type="info"
          message={`Gudang tujuan: ${plan?.warehouseName ?? '-'}`}
          description="Hanya sisa komponen good yang belum dipakai membentuk barang jadi yang akan dimasukkan ke stok lokasi."
        />

        <Space.Compact block>
          <Input
            value={locationScan}
            disabled={!plan}
            prefix={<MapPin size={17} />}
            placeholder="Scan QR lokasi atau ketik kode lokasi"
            onChange={(event) => {
              setLocationScan(event.target.value)
              setLocation(undefined)
            }}
            onPressEnter={() => {
              const value = locationScan.trim()
              if (value) resolveLocation.mutate(value)
            }}
          />
          <Button
            icon={<ScanLine size={16} />}
            loading={resolveLocation.isPending}
            disabled={!plan}
            onClick={() => {
              const value = locationScan.trim()
              if (value) resolveLocation.mutate(value)
            }}
          >
            Cek Lokasi
          </Button>
        </Space.Compact>

        {location ? (
          <Typography.Text type="success">
            Lokasi dipilih: {location.zone?.code ?? location.zone?.name} / {location.code}
          </Typography.Text>
        ) : null}

        <Table
          rowKey="receiptId"
          size="small"
          bordered
          pagination={false}
          loading={isLoadingPlan}
          columns={columns}
          dataSource={plan?.components ?? []}
          scroll={{ x: 810 }}
        />
      </Space>
    </Modal>
  )
}
