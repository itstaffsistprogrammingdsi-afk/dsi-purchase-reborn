import { MovementType } from '#types/enum.type'
import type { PaginatedResponse } from '#types/lucid.type'
import { router } from '@inertiajs/react'
import { Card, Space, Table, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import { useMemo } from 'react'
import {
  cleanParams,
  MovementFilter,
  movementColors,
  movementLabels,
  StockMovementRecord,
  stockMovementPageUrl,
} from './stock_movement.types'

type Props = {
  data: PaginatedResponse<StockMovementRecord>
  filter: MovementFilter
}

function locationLabel(location?: StockMovementRecord['fromLocation']) {
  if (!location) return '-'

  const zone = location.zone?.code || location.zone?.name
  return zone ? `${zone} / ${location.code}` : location.code
}

function quantityColor(movementType: MovementType) {
  return movementType === MovementType.transfer_out ? '#cf1322' : '#237804'
}

export function StockMovementHistory({ data, filter }: Props) {
  const columns = useMemo(
    (): TableColumnsType<StockMovementRecord> => [
      {
        title: 'Waktu',
        dataIndex: 'createdAt',
        render: (value) => dayjs(value).format('DD MMM YYYY HH:mm'),
        width: 160,
      },
      {
        title: 'Produk',
        dataIndex: ['product', 'name'],
        render: (value, record) => value || record.productId,
      },
      {
        title: 'Gudang',
        dataIndex: ['warehouse', 'name'],
        render: (value, record) => value || record.warehouseId,
      },
      {
        title: 'Movement',
        dataIndex: 'movementType',
        render: (value: MovementType) => (
          <Tag color={movementColors[value]}>{movementLabels[value] ?? value}</Tag>
        ),
      },
      {
        title: 'Qty',
        dataIndex: 'quantity',
        align: 'right',
        render: (value, record) => (
          <b style={{ color: quantityColor(record.movementType) }}>
            {Number(value).toLocaleString()}
          </b>
        ),
      },
      {
        title: 'Dari',
        dataIndex: 'fromLocationId',
        render: (_, record) => locationLabel(record.fromLocation),
      },
      {
        title: 'Ke',
        dataIndex: 'toLocationId',
        render: (_, record) => locationLabel(record.toLocation),
      },
      {
        title: 'Referensi',
        dataIndex: 'referenceType',
        render: (value, record) => (
          <Space vertical size={0}>
            <span>{value || '-'}</span>
            {record.referenceId && <small style={{ color: '#666' }}>{record.referenceId}</small>}
          </Space>
        ),
      },
      {
        title: 'Dibuat Oleh',
        dataIndex: ['creator', 'fullName'],
        render: (value, record) => value || record.creator?.username || '-',
      },
    ],
    []
  )

  return (
    <Card title="Riwayat Movement">
      <Table
        size="small"
        rowKey="id"
        columns={columns}
        dataSource={data.data}
        scroll={{ x: true }}
        pagination={{
          total: data.meta.total,
          current: data.meta.currentPage,
          pageSize: data.meta.perPage,
        }}
        onChange={(pagination) => {
          router.get(
            stockMovementPageUrl,
            cleanParams({ ...filter,
              page: pagination.current,
            }),
            {
              preserveState: true,
              replace: true,
            }
          )
        }}
      />
    </Card>
  )
}
