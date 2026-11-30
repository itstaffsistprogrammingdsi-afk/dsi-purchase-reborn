import { Form, InputNumber, Modal, Space, Table, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import type { FulfillableItem } from './purchase_detail_form.types'
import { useMemo, useState } from 'react'

type Props = {
  open: boolean
  isMobile: boolean
  isFetching: boolean
  fulfillableItems: FulfillableItem[]
  selectedFulfillItemId?: string
  selectedFulfilledQty?: number
  onCancel: () => void
  onApply: () => void
  onSelectItem: (id: string | undefined, qty: number | undefined) => void
  onChangeQty: (qty: number | undefined) => void
  purchaseDetailQty: number
}

export function PurchaseDetailFulfillModal({ open,
  isMobile,
  isFetching,
  fulfillableItems,
  selectedFulfillItemId,
  selectedFulfilledQty,
  onCancel,
  onApply,
  onSelectItem,
  onChangeQty,
  purchaseDetailQty,
}: Props) {
  const [selectedData, setSelectedData] = useState<FulfillableItem>()

  const columns: TableColumnsType<FulfillableItem> = [
    { title: 'Nomor PR', dataIndex: ['purchaseRequest', 'requestNumber'] },
    { title: 'Produk', dataIndex: ['product', 'name'] },
    {
      title: 'Gudang Tujuan',
      render: (_, row) => row.purchaseRequest.requesterWarehouse?.name ?? '-',
    },
    {
      title: 'Divisi Tujuan',
      render: (_, row) => row.purchaseRequest.requesterDivision?.name ?? '-',
    },
    { title: 'Approved Qty', dataIndex: 'approvedQty' },
    { title: 'Fulfilled Qty', dataIndex: 'fulfilledQty' },
    {
      title: 'Status Link',
      render: (_, row) =>
        row.fullfilledByPurchaseDetailId ? <Tag color="blue">Linked</Tag> : <Tag>Open</Tag>,
    },
  ]

  const maxFillable = useMemo(
    () => Math.min(Number(selectedData?.approvedQty ?? 0), purchaseDetailQty),
    [purchaseDetailQty, selectedData?.approvedQty]
  )

  return (
    <Modal
      title="Link/Fulfill Purchase Request Item"
      open={open}
      onCancel={onCancel}
      width={isMobile ? '100%' : '80%'}
      onOk={onApply}
    >
      <Space vertical style={{ width: '100%' }} size="middle">
        <Table
          size="small"
          rowKey="id"
          loading={isFetching}
          columns={columns}
          dataSource={fulfillableItems}
          pagination={{ pageSize: 8 }}
          rowSelection={{
            type: 'radio',
            selectedRowKeys: selectedFulfillItemId ? [selectedFulfillItemId] : [],
            onChange: (selectedRowKeys, selectedRows) => {
              const selectedId = selectedRowKeys[0] as string | undefined
              const selectedRow = selectedRows[0]
              setSelectedData(selectedRow)
              const fulfilledQty = Number(selectedRow.fulfilledQty)
              const approvedQty = Number(selectedRow.approvedQty)
              onSelectItem(selectedId, selectedRow ? fulfilledQty || approvedQty : undefined)
            },
          }}
        />
        <Form layout="vertical">
          <Form.Item label="Fulfilled Qty" extra={`Max: ${maxFillable}`}>
            <InputNumber
              style={{ width: '100%' }}
              min={1}
              max={maxFillable}
              value={selectedFulfilledQty}
              onChange={(v) => onChangeQty(v ? Number(v) : undefined)}
            />
          </Form.Item>
        </Form>
      </Space>
    </Modal>
  )
}
