import type { PaginatedResponse } from '#types/lucid.type'
import type {
  Image,
  Location,
  Product,
  Purchase,
  PurchaseDetail,
  PurchaseDetailMovement,
} from '#types/model.type'
import { router, usePage } from '@inertiajs/react'
import { Button, Card, Image as AntImage, Space, Table, Tag, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { MapPin, MapPinPlus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { PageTitle } from '~/components/common/page_title'
import { MovementForm } from './movement-form'
import { Filter } from './filter'
import { PurchaseSteps } from './purchase-steps'
import { SummaryCards } from './summary-cards'
import { formatCurrency, formatNumber } from './utils'

const { Text } = Typography

export function PurchaseTracking() {
  const { props } = usePage<PageProps>()
  const { filter, locations, purchaseDetails, summary } = props
  const [openMovementForm, setOpenMovementForm] = useState(false)
  const [selectedPurchaseDetail, setSelectedPurchaseDetail] = useState<PurchaseDetailRecord>()
  const [selectedMovement, setSelectedMovement] = useState<PurchaseDetailMovement>()

  const handleCloseMovementForm = useCallback(() => {
    setOpenMovementForm(false)
    setSelectedMovement(undefined)
    setSelectedPurchaseDetail(undefined)
  }, [])

  const handleStepClick = useCallback(
    (detailId: string, movementId: string) => {
      const detail = purchaseDetails.data.find((d) => d.id === detailId)
      if (!detail) return

      const movement = detail.movements.find((item) => item.id === movementId)
      setSelectedPurchaseDetail(detail)
      setSelectedMovement(movement)
      setOpenMovementForm(true)
    },
    [purchaseDetails.data]
  )

  const columns = useMemo(
    (): TableColumnsType<PurchaseDetailRecord> => [
      {
        title: 'Pembelian',
        width: 180,
        render: (_, record) => (
          <Space orientation="vertical" size={0}>
            <Text strong>
              {record.purchase.purchaseNumber}/{record.purchaseDetailNumber}
            </Text>
            <Text type="secondary">Batch: {record.purchase.batchNumber || '-'}</Text>
          </Space>
        ),
      },
      {
        title: 'Barang',
        width: 280,
        render: (_, record) => (
          <Space align="center">
            {record.product.mainImage?.path ? (
              <AntImage
                preview={false}
                width={56}
                height={56}
                src={`/${record.product.mainImage.path}`}
                style={{ borderRadius: 6, objectFit: 'cover' }}
              />
            ) : null}
            <Space orientation="vertical" size={0}>
              <Text strong>{record.product.name}</Text>
              <Text type="secondary">{record.product.code || 'Tanpa kode'}</Text>
            </Space>
          </Space>
        ),
      },
      {
        title: 'Qty',
        dataIndex: 'qty',
        width: 90,
        align: 'right',
        render: (value) => formatNumber(Number(value ?? 0)),
      },
      {
        title: 'Lokasi Terakhir',
        width: 190,
        render: (_, record) => {
          const latestMovement = record.movements[record.movements.length - 1]

          if (!latestMovement) {
            return <Tag>Belum ada lokasi</Tag>
          }

          return (
            <Space orientation="vertical" size={2}>
              <Tag color="blue" icon={<MapPin size={14} />}>
                {latestMovement.location.name || 'Lokasi tanpa nama'}
              </Tag>
              <Text type="secondary">{dayjs(latestMovement.date).format('DD MMM YYYY')}</Text>
            </Space>
          )
        },
      },
      {
        title: 'Nominal (IDR)',
        dataIndex: 'nominalIdr',
        width: 170,
        align: 'right',
        render: (value) => formatCurrency(Number(value ?? 0)),
      },
      {
        title: 'Riwayat Pergerakan',
        width: 380,
        render: (_, r) => <PurchaseSteps onStepClick={handleStepClick} data={r} />,
      },
      {
        title: 'Aksi',
        width: 72,
        fixed: 'right',
        render: (_, r) => (
          <Button
            aria-label={`Tambah pergerakan ${r.product.name}`}
            title="Tambah pergerakan"
            icon={<MapPinPlus size={18} />}
            onClick={() => {
              setOpenMovementForm(true)
              setSelectedPurchaseDetail(r)
            }}
          />
        ),
      },
    ],
    [handleStepClick]
  )

  const selectedLocationName = useMemo(
    () =>
      filter.locationId
        ? locations.find((location) => location.id === filter.locationId)?.name
        : undefined,
    [filter.locationId, locations]
  )

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <PageTitle
        title="Tracking Pembelian"
        subtitle="Pantau barang berdasarkan lokasi terakhir dan nilai pembeliannya"
      />

      <Card size="small" title="Filter Barang">
        <Filter />
      </Card>

      <SummaryCards summary={summary} />

      <Card
        size="small"
        title={
          selectedLocationName
            ? `Barang di ${selectedLocationName}`
            : 'Barang Berdasarkan Lokasi Terakhir'
        }
      >
        <Table
          bordered
          size="small"
          rowKey="id"
          columns={columns}
          dataSource={purchaseDetails.data}
          scroll={{ x: 1360 }}
          pagination={{
            total: purchaseDetails.meta.total,
            current: purchaseDetails.meta.currentPage,
            pageSize: purchaseDetails.meta.perPage,
            showSizeChanger: false,
            showTotal: (total) => `${formatNumber(total, 0)} barang`,
          }}
          onChange={(pagination) => {
            router.get(
              '/purchase-tracking',
              {
                ...filter,
                page: pagination.current,
              },
              {
                preserveState: true,
                replace: true,
              }
            )
          }}
        />
      </Card>

      <MovementForm
        open={openMovementForm}
        onClose={handleCloseMovementForm}
        headerData={selectedPurchaseDetail}
        existingData={selectedMovement}
      />
    </Space>
  )
}

export type PurchaseDetailRecord = PurchaseDetail & {
  movements: MovementRecord[]
  product: Product & { mainImage?: Image | null }
  purchase: Purchase
  hasStockMovement: boolean
  nominalIdr: number
}

export type MovementRecord = PurchaseDetailMovement & {
  location: Location
}

export type FilterType = {
  name?: string
  batch?: string
  locationId?: string
}

export type PurchaseTrackingSummary = {
  totalProducts: number
  totalQuantity: number
  totalNominal: number
  totalLocations: number
}

export type PageProps = {
  purchaseDetails: PaginatedResponse<PurchaseDetailRecord>
  filter: FilterType
  locations: Location[]
  summary: PurchaseTrackingSummary
}
