import { Card, Table, Tag, Typography, type TableColumnsType } from 'antd'
import { useMemo } from 'react'
import type {
  WarehouseStockValueItem,
  WarehouseStockValueRow,
} from './warehouse_stock_value.types'
import { formatCurrency, formatNumber } from './warehouse_stock_value.utils'

const warehouseTypeColor: Record<string, string> = {
  main: 'blue',
  branch: 'green',
}

const priceSourceLabel: Record<WarehouseStockValueItem['priceSource'], string> = {
  basePrice: 'Base Price',
  branchPickupPrice: 'Branch Pickup Price',
}

type Props = {
  rows: WarehouseStockValueRow[]
}

export function WarehouseStockValueTable({ rows }: Props) {
  const warehouseColumns = useMemo<TableColumnsType<WarehouseStockValueRow>>(
    () => [
      {
        title: 'Gudang',
        key: 'warehouse',
        render: (_, record) => (
          <>
            <Typography.Text strong>{record.warehouseName}</Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {record.warehouseCode || record.warehouseId}
            </Typography.Text>
          </>
        ),
      },
      {
        title: 'Tipe',
        dataIndex: 'warehouseType',
        render: (value: WarehouseStockValueRow['warehouseType']) => (
          <Tag color={warehouseTypeColor[value]}>
            {value === 'main' ? 'Main Warehouse' : 'Branch Warehouse'}
          </Tag>
        ),
      },
      {
        title: 'SKU',
        dataIndex: 'totalProducts',
        align: 'right',
        render: (value: number) => formatNumber(value, 0),
      },
      {
        title: 'Qty',
        dataIndex: 'totalQuantity',
        align: 'right',
        render: (value: number) => formatNumber(value),
      },
      {
        title: 'Nilai Stok',
        dataIndex: 'totalStockValue',
        align: 'right',
        render: (value: number) => <Typography.Text strong>{formatCurrency(value)}</Typography.Text>,
      },
    ],
    []
  )

  const itemColumns = useMemo<TableColumnsType<WarehouseStockValueItem>>(
    () => [
      {
        title: 'Produk',
        key: 'product',
        render: (_, record) => (
          <>
            <Typography.Text>{record.productName}</Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {record.productCode || record.productId}
            </Typography.Text>
          </>
        ),
      },
      {
        title: 'Sumber Harga',
        dataIndex: 'priceSource',
        render: (value: WarehouseStockValueItem['priceSource']) => priceSourceLabel[value],
      },
      {
        title: 'Qty',
        dataIndex: 'quantity',
        align: 'right',
        render: (value: number) => formatNumber(value),
      },
      {
        title: 'Harga Satuan',
        dataIndex: 'unitPrice',
        align: 'right',
        render: (value: number) => formatCurrency(value),
      },
      {
        title: 'Nilai Stok',
        dataIndex: 'stockValue',
        align: 'right',
        render: (value: number) => <Typography.Text strong>{formatCurrency(value)}</Typography.Text>,
      },
    ],
    []
  )

  return (
    <Card title="Warehouse Stock Value">
      <Table
        rowKey="warehouseId"
        columns={warehouseColumns}
        dataSource={rows}
        pagination={false}
        locale={{ emptyText: 'Belum ada data stok untuk ditampilkan.' }}
        expandable={{
          expandedRowRender: (record) => (
            <Table
              rowKey="productId"
              columns={itemColumns}
              dataSource={record.items}
              pagination={false}
              size="small"
            />
          ),
        }}
      />
    </Card>
  )
}
