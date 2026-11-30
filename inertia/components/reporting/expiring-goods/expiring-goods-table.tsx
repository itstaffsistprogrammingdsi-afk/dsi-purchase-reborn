import { Card, Table, Tag, Typography, type TableColumnsType } from 'antd'
import { useMemo } from 'react'
import type { ExpiringGoodsRow } from './expiring_goods.types'
import { formatDate, formatDaysUntilExpiry, formatNumber } from './expiring_goods.utils'

const severityColor: Record<ExpiringGoodsRow['severity'], string> = {
  expired: 'red',
  warning: 'gold',
}

const severityLabel: Record<ExpiringGoodsRow['severity'], string> = {
  expired: 'Expired',
  warning: 'Warning',
}

type Props = {
  rows: ExpiringGoodsRow[]
}

export function ExpiringGoodsTable({ rows }: Props) {
  const columns = useMemo<TableColumnsType<ExpiringGoodsRow>>(
    () => [
      {
        title: 'Status',
        dataIndex: 'severity',
        render: (value: ExpiringGoodsRow['severity']) => (
          <Tag color={severityColor[value]}>{severityLabel[value]}</Tag>
        ),
      },
      {
        title: 'Expired Date',
        dataIndex: 'expiredDate',
        // render: (value: string) => formatDate(value),
      },
      {
        title: 'Sisa Waktu',
        dataIndex: 'daysUntilExpiry',
        render: (value: number, record) => (
          <Typography.Text type={record.severity === 'expired' ? 'danger' : undefined}>
            {formatDaysUntilExpiry(value)}
          </Typography.Text>
        ),
      },
      {
        title: 'Produk',
        key: 'product',
        render: (_, record) => (
          <>
            <Typography.Text strong>{record.productName}</Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {record.productCode || record.productId}
            </Typography.Text>
          </>
        ),
      },
      {
        title: 'Gudang',
        key: 'warehouse',
        render: (_, record) => (
          <>
            <Typography.Text>{record.warehouseName}</Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {record.warehouseCode || record.warehouseId}
            </Typography.Text>
          </>
        ),
      },
      {
        title: 'Qty Total',
        dataIndex: 'totalQty',
        align: 'right',
        render: (value: number) => <Typography.Text strong>{formatNumber(value)}</Typography.Text>,
      },
      {
        title: 'Qty Stored',
        dataIndex: 'storedQty',
        align: 'right',
        render: (value: number) => formatNumber(value),
      },
      {
        title: 'Qty Allocated',
        dataIndex: 'allocatedQty',
        align: 'right',
        render: (value: number) => formatNumber(value),
      },
    ],
    []
  )

  return (
    <Card title="Daftar Barang Expiring">
      <Table
        rowKey={(row) => `${row.warehouseId}-${row.productId}-${row.expiredDate}`}
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 20, showSizeChanger: true }}
        locale={{ emptyText: 'Belum ada barang yang masuk periode warning expired.' }}
      />
    </Card>
  )
}
