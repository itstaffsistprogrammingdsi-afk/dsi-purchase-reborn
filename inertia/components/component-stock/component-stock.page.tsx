import { useQuery } from '@tanstack/react-query'
import { Button, Card, Input, Space, Statistic, Table, Tabs, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import { RotateCcw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { PageTitle } from '../common/page_title'
import { WarehouseSelect } from '../selects/warehouse-select'

type ComponentStockLot = {
  id: string
  productComponentId?: string | null
  initialQuantity: string
  availableQuantity: string
  warehouse: { id: string; name: string }
  location: { id: string; code: string; zone?: { code?: string; name: string } }
  purchaseDetailComponent: {
    id: string
    productComponentId?: string | null
    componentCode: string
    componentName: string
  }
  inboundComponentReceipt?: {
    inboundItem?: { inbound?: { inboundNumber: string } }
  }
}

type ComponentStockMovement = {
  id: string
  movementType: 'storage_in' | 'production_out' | 'adjustment'
  quantity: string
  createdAt: string
  purchaseDetailComponent: { componentCode: string; componentName: string }
  warehouse: { name: string }
  location: { code: string }
  referenceInboundItem?: { inbound?: { inboundNumber: string } }
  creator?: { fullName?: string; username: string }
}

type StockSummaryRow = {
  key: string
  componentCode: string
  componentName: string
  warehouseName: string
  locationLabel: string
  receivedQty: number
  availableQty: number
  usedQty: number
  lotCount: number
}

const movementLabels = {
  storage_in: 'Storage Masuk',
  production_out: 'Dipakai Produksi',
  adjustment: 'Penyesuaian',
} as const

export function ComponentStockPage() {
  const [warehouseId, setWarehouseId] = useState<string>()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  const params = { warehouseId, search: search || undefined }
  const { data: lots, isFetching: isFetchingLots } = useQuery({
    queryKey: ['component-stocks', params],
    queryFn: async () =>
      (await axiosIns.get<ComponentStockLot[]>('/api/component-stocks', { params })).data,
  })
  const { data: movements, isFetching: isFetchingMovements } = useQuery({
    queryKey: ['component-stock-movements', warehouseId],
    queryFn: async () =>
      (
        await axiosIns.get<ComponentStockMovement[]>('/api/component-stock-movements', {
          params: { warehouseId, limit: 200 },
        })
      ).data,
  })

  const summary = useMemo(() => {
    const grouped = new Map<string, StockSummaryRow>()
    for (const lot of lots ?? []) {
      const component = lot.purchaseDetailComponent
      const identity = component.productComponentId ?? component.id
      const key = `${identity}:${lot.warehouse.id}:${lot.location.id}`
      const initialQuantity = Number(lot.initialQuantity)
      const availableQuantity = Number(lot.availableQuantity)
      const existing = grouped.get(key)
      if (existing) {
        existing.receivedQty += initialQuantity
        existing.availableQty += availableQuantity
        existing.usedQty += initialQuantity - availableQuantity
        existing.lotCount += 1
      } else {
        grouped.set(key, {
          key,
          componentCode: component.componentCode,
          componentName: component.componentName,
          warehouseName: lot.warehouse.name,
          locationLabel: `${lot.location.zone?.code ?? lot.location.zone?.name ?? 'Zona'} / ${lot.location.code}`,
          receivedQty: initialQuantity,
          availableQty: availableQuantity,
          usedQty: initialQuantity - availableQuantity,
          lotCount: 1,
        })
      }
    }
    return [...grouped.values()].sort((a, b) => a.componentName.localeCompare(b.componentName))
  }, [lots])

  const stockColumns: TableColumnsType<StockSummaryRow> = [
    { title: 'Kode Komponen', dataIndex: 'componentCode', width: 160 },
    { title: 'Nama Komponen', dataIndex: 'componentName', width: 260 },
    { title: 'Gudang', dataIndex: 'warehouseName', width: 200 },
    { title: 'Lokasi', dataIndex: 'locationLabel', width: 180 },
    { title: 'Total Masuk', dataIndex: 'receivedQty', width: 130, align: 'right' },
    { title: 'Terpakai', dataIndex: 'usedQty', width: 120, align: 'right' },
    {
      title: 'Saldo Tersedia',
      dataIndex: 'availableQty',
      width: 150,
      align: 'right',
      render: (value) => <strong>{Number(value).toLocaleString('id-ID')}</strong>,
    },
    { title: 'Jumlah Lot', dataIndex: 'lotCount', width: 110, align: 'right' },
  ]

  const movementColumns: TableColumnsType<ComponentStockMovement> = [
    {
      title: 'Waktu',
      dataIndex: 'createdAt',
      width: 170,
      render: (value) => dayjs(value).format('DD-MM-YYYY HH:mm'),
    },
    {
      title: 'Tipe',
      dataIndex: 'movementType',
      width: 160,
      render: (value: ComponentStockMovement['movementType']) => (
        <Tag
          color={value === 'storage_in' ? 'green' : value === 'production_out' ? 'blue' : 'gold'}
        >
          {movementLabels[value]}
        </Tag>
      ),
    },
    { title: 'Kode', dataIndex: ['purchaseDetailComponent', 'componentCode'], width: 150 },
    { title: 'Komponen', dataIndex: ['purchaseDetailComponent', 'componentName'], width: 240 },
    {
      title: 'Qty',
      dataIndex: 'quantity',
      width: 110,
      align: 'right',
      render: (value, record) =>
        `${record.movementType === 'production_out' ? '-' : '+'}${Number(value).toLocaleString('id-ID')}`,
    },
    { title: 'Gudang', dataIndex: ['warehouse', 'name'], width: 190 },
    { title: 'Lokasi', dataIndex: ['location', 'code'], width: 140 },
    {
      title: 'Referensi Inbound',
      width: 180,
      render: (_, movement) => movement.referenceInboundItem?.inbound?.inboundNumber ?? '-',
    },
    {
      title: 'Operator',
      width: 170,
      render: (_, movement) => movement.creator?.fullName ?? movement.creator?.username ?? '-',
    },
  ]

  const totalAvailable = summary.reduce((total, row) => total + row.availableQty, 0)

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <PageTitle
        title="Stok Komponen"
        subtitle="Saldo komponen per gudang dan lokasi, termasuk pemakaian untuk pembentukan barang jadi"
      />

      <Card size="small">
        <Space wrap>
          <WarehouseSelect value={warehouseId} onChange={setWarehouseId} />
          <Input
            allowClear
            value={searchInput}
            placeholder="Kode atau nama komponen"
            style={{ width: 260 }}
            onChange={(event) => setSearchInput(event.target.value)}
            onPressEnter={() => setSearch(searchInput.trim())}
          />
          <Button
            type="primary"
            icon={<Search size={16} />}
            onClick={() => setSearch(searchInput.trim())}
          >
            Cari
          </Button>
          <Button
            icon={<RotateCcw size={16} />}
            onClick={() => {
              setWarehouseId(undefined)
              setSearchInput('')
              setSearch('')
            }}
          >
            Reset
          </Button>
        </Space>
      </Card>

      <Space wrap size="middle">
        <Card size="small">
          <Statistic title="Jenis/Lokasi Komponen" value={summary.length} />
        </Card>
        <Card size="small">
          <Statistic title="Total Saldo Tersedia" value={totalAvailable} precision={4} />
        </Card>
        <Card size="small">
          <Statistic title="Jumlah Lot" value={(lots ?? []).length} />
        </Card>
      </Space>

      <Card>
        <Tabs
          items={[
            {
              key: 'stock',
              label: 'Saldo Stok',
              children: (
                <Table
                  rowKey="key"
                  size="small"
                  bordered
                  loading={isFetchingLots}
                  columns={stockColumns}
                  dataSource={summary}
                  scroll={{ x: 1310 }}
                />
              ),
            },
            {
              key: 'movements',
              label: 'Riwayat Mutasi',
              children: (
                <Table
                  rowKey="id"
                  size="small"
                  bordered
                  loading={isFetchingMovements}
                  columns={movementColumns}
                  dataSource={movements ?? []}
                  scroll={{ x: 1510 }}
                  pagination={{ defaultPageSize: 20, showSizeChanger: true }}
                />
              ),
            },
          ]}
        />
      </Card>
    </Space>
  )
}
