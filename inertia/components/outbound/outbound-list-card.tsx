import { Outbound } from '#types/model.type'
import { OutboundStatus } from '#types/enum.type'
import { useQuery } from '@tanstack/react-query'
import { Card, Space, Table, Tag } from 'antd'
import type { TableColumnsType } from 'antd'
import { Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { Filter } from './outbound-filter'
import { OutboundFilter } from './outbound.page'
import { OutboundExportButton } from './outbound-export-button'

type Props = {
  selectedId?: string
  onSelect: (id: string) => void
}

export function OutboundListCard({ selectedId, onSelect }: Props) {
  const [filter, setFilter] = useState<OutboundFilter>({})

  const { data: outbounds = [], isFetching: loading } = useQuery({
    queryKey: ['outbounds', filter],
    queryFn: async () => {
      const response = await axiosIns.get<Outbound[]>('/api/outbounds', {
        params: { limit: 100, ...filter },
      })
      return response.data
    },
    initialData: [],
  })

  const columns = useMemo(
    (): TableColumnsType<Outbound> => [
      { title: 'Nomor', dataIndex: 'outboundNumber' },
      {
        title: 'Status',
        dataIndex: 'status',
        render: (value: OutboundStatus) => <Tag color={statusColor(value)}>{value}</Tag>,
      },
      {
        title: 'Taken By',
        render: (_, item) => {
          if (!item.takenBy) {
            return <Tag>Belum diambil</Tag>
          }

          const appLabel = item.takerApp ? ` (${item.takerApp})` : ''
          return `${item.takenBy}${appLabel}`
        },
      },
      { title: 'Gudang Tujuan', render: (_, item) => item.destinationWarehouse?.name ?? '-' },
      { title: 'PR', render: (_, item) => item.purchaseRequest?.requestNumber ?? '-' },
      {
        title: 'Qty',
        render: (_, item) =>
          item.items?.reduce((total, row) => total + Number(row.shippedQty), 0) ?? 0,
      },
    ],
    []
  )

  return (
    <Card
      title={
        <Space align="center">
          <Send size={18} />
          <span>Riwayat Outbound</span>
        </Space>
      }
      extra={
        <Space>
          <Filter filter={filter} setFilter={setFilter} />
          <OutboundExportButton filter={filter} />
        </Space>
      }
    >
      <Table
        size="small"
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={outbounds}
        scroll={{ x: true }}
        pagination={{ pageSize: 8 }}
        rowClassName={(record) =>
          record.id === selectedId ? 'outbound-row is-selected' : 'outbound-row'
        }
        onRow={(record) => ({ onClick: () => onSelect(record.id), style: { cursor: 'pointer' } })}
      />
    </Card>
  )
}

function statusColor(status: OutboundStatus) {
  if (status === OutboundStatus.submitted) return 'green'
  if (status === OutboundStatus.cancelled) return 'red'
  return 'blue'
}
