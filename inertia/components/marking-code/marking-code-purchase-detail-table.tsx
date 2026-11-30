import { Card, Input, Select, Space, Table, Typography, type TableColumnsType } from 'antd'
import type { Key } from 'react'
import { useMemo } from 'react'
import type { MarkingCodePurchaseOption, PurchaseDetailRecord } from './marking_code.types'

const { Text } = Typography

type Props = {
  search: string
  onSearch: (value: string) => void
  supplierPurchaseId?: string
  purchases: MarkingCodePurchaseOption[]
  purchaseOptionsLoading: boolean
  onPurchaseSearch: (value: string) => void
  onPurchaseChange: (value?: string) => void
  loading: boolean
  data: PurchaseDetailRecord[]
  selectedRowKeys: Key[]
  lockedSupplierId?: string
  onSelectionChange: (keys: Key[]) => void
}

export function MarkingCodePurchaseDetailTable({
  search,
  onSearch,
  supplierPurchaseId,
  purchases,
  purchaseOptionsLoading,
  onPurchaseSearch,
  onPurchaseChange,
  loading,
  data,
  selectedRowKeys,
  lockedSupplierId,
  onSelectionChange,
}: Props) {
  const columns = useMemo(
    (): TableColumnsType<PurchaseDetailRecord> => [
      {
        title: 'Nomor',
        render: (_, record) =>
          `${record.supplierPurchase?.internalNumber ?? record.purchase?.purchaseNumber ?? '-'}/${record.purchaseDetailNumber ?? '-'}`,
      },
      {
        title: 'Gambar',
        dataIndex: ['product', 'mainImage', 'path'],
        render: (value) => value && <img height={56} src={`/${value}`} />,
      },
      { title: 'Produk', dataIndex: ['product', 'name'] },
      { title: 'Supplier', dataIndex: ['supplier', 'name'] },
      { title: 'Qty', dataIndex: 'qty' },
      { title: 'Satuan', dataIndex: ['unit', 'name'] },
      {
        title: 'CBM',
        dataIndex: 'totalCbm',
        render: (value) => Number(value ?? 0).toFixed(4),
      },
    ],
    []
  )

  return (
    <Card
      size="small"
      title="Detail Pembelian"
      extra={
        <Space wrap>
          <Select
            allowClear
            aria-label="Pilih nomor pembelian"
            value={supplierPurchaseId}
            placeholder="Pilih nomor pembelian"
            showSearch={{ filterOption: false, onSearch: onPurchaseSearch }}
            options={purchases.map((purchase) => ({
              value: purchase.id,
              label: purchase.internalNumber ?? purchase.purchaseNumber,
              supplierName: purchase.supplier?.name,
              supplierInvoiceNumber: purchase.supplierInvoiceNumber,
            }))}
            optionRender={(option) => (
              <Space orientation="vertical" size={0} style={{ minWidth: 0, width: '100%' }}>
                <Text strong style={{ overflowWrap: 'anywhere' }}>
                  {option.data.label}
                </Text>
                <Text type="secondary" ellipsis>
                  {option.data.supplierName || 'Supplier belum dipilih'}
                </Text>
                <Text type="secondary" ellipsis>
                  Invoice: {option.data.supplierInvoiceNumber || '-'}
                </Text>
              </Space>
            )}
            loading={purchaseOptionsLoading}
            onChange={onPurchaseChange}
            notFoundContent="Pembelian tidak ditemukan"
            style={{ width: 260 }}
          />
          <Input.Search
            allowClear
            aria-label="Cari produk"
            value={search}
            placeholder="Cari produk"
            disabled={!supplierPurchaseId}
            onChange={(event) => onSearch(event.target.value)}
            style={{ width: 260 }}
          />
        </Space>
      }
    >
      <Table
        size="small"
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={data}
        locale={{
          emptyText: supplierPurchaseId
            ? 'Detail pembelian tidak ditemukan'
            : 'Pilih pembelian dahulu',
        }}
        pagination={{ pageSize: 8 }}
        rowSelection={{
          selectedRowKeys,
          preserveSelectedRowKeys: true,
          onChange: onSelectionChange,
          getCheckboxProps: (record) => ({
            disabled: !!(lockedSupplierId && record.supplierId !== lockedSupplierId),
          }),
        }}
      />
    </Card>
  )
}
