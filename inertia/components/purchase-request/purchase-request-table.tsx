import type { SharedProps } from '@adonisjs/inertia/types'
import { usePage } from '@inertiajs/react'
import { Card, Table, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import { useMemo } from 'react'
import type { PurchaseRequestItemForm, PurchaseRequestListItem } from './types'
import { PurchaseRequestStatus, UserRole } from '#types/enum.type'

type Props = {
  data: PurchaseRequestListItem[]
  loading: boolean
  selectedId?: string
  onEdit: (purchaseRequest: PurchaseRequestListItem) => void
}

const tagColor = {
  draft: 'default',
  submitted: 'blue',
  approved: 'green',
  rejected: 'red',
  fulfilled: 'purple',
  cancelled: 'orange',
}

export function PurchaseRequestTable({ data, loading, selectedId, onEdit }: Props) {
  const {
    props: {
      auth: { user },
    },
  } = usePage<SharedProps>()
  const isBranchWarehouseStaff = user?.role === UserRole.branch_warehouse_staff

  const columns = useMemo(
    (): TableColumnsType<PurchaseRequestListItem> => [
      { title: 'Nomor Request', dataIndex: 'requestNumber' },
      {
        title: 'Status',
        dataIndex: 'status',
        render: (status: PurchaseRequestStatus) => <Tag color={tagColor[status]}>{status}</Tag>,
      },
      {
        title: 'Jumlah Item',
        dataIndex: 'items',
        render: (items: PurchaseRequestItemForm[] = []) => items.length,
      },
      { title: 'Requested By', dataIndex: 'requestedBy' },
      { title: 'Approved By', dataIndex: 'approvedBy' },
      {
        title: 'Tanggal',
        dataIndex: 'createdAt',
        render: (date: string) => new Date(date).toLocaleDateString('id-ID'),
      },
    ],
    []
  )

  const filteredData = useMemo(() => {
    if (!isBranchWarehouseStaff || !user?.id) {
      return data
    }

    return data.filter((item) => item.requestedById === user.id)
  }, [data, isBranchWarehouseStaff, user?.id])

  return (
    <Card title="Daftar Purchase Request">
      <Table
        size="small"
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={filteredData}
        pagination={{ pageSize: 10 }}
        rowClassName={(record) => (record.id === selectedId ? 'ant-table-row-selected' : '')}
        onRow={(record) => ({ onClick: () => onEdit(record), style: { cursor: 'pointer' } })}
        scroll={{ x: true }}
      />
    </Card>
  )
}
