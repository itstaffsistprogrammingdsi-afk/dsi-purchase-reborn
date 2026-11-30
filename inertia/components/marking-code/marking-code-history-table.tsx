import type { MarkingCode } from '#types/model.type'
import { Button, Card, Popconfirm, Space, Table, Typography, type TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import { Download, QrCode, Trash2 } from 'lucide-react'
import { useMemo } from 'react'

type Props = {
  loading: boolean
  data: MarkingCode[]
  purchaseSelected?: boolean
  onDownload: (markingCode: MarkingCode) => void
  onDelete: (markingCode: MarkingCode) => void
  deletingMarkingCodeId?: string
}

export function MarkingCodeHistoryTable({
  loading,
  data,
  purchaseSelected = true,
  onDownload,
  onDelete,
  deletingMarkingCodeId,
}: Props) {
  const columns = useMemo(
    (): TableColumnsType<MarkingCode> => [
      {
        title: 'Kode',
        dataIndex: 'code',
        render: (value) => <Typography.Text copyable>{value}</Typography.Text>,
      },
      { title: 'Supplier', dataIndex: ['supplier', 'name'] },
      {
        title: 'Total CBM',
        dataIndex: 'totalCbm',
        render: (value) => Number(value ?? 0).toFixed(4),
      },
      { title: 'Karton', dataIndex: 'cartonQty' },
      { title: 'Download', dataIndex: 'downloadCount' },
      {
        title: 'Dibuat',
        dataIndex: 'createdAt',
        render: (value) => dayjs(value).format('DD MMM YYYY HH:mm'),
      },
      {
        title: 'Actions',
        render: (_, record) => (
          <Space>
            <Button
              color="primary"
              variant="outlined"
              icon={<Download size={16} />}
              onClick={() => onDownload(record)}
            >
              PDF
            </Button>
            <Popconfirm
              title="Hapus marking code ini?"
              description="Marking code dan seluruh detailnya akan dihapus permanen."
              okText="Hapus"
              cancelText="Batal"
              okButtonProps={{ danger: true }}
              disabled={Boolean(deletingMarkingCodeId)}
              onConfirm={() => onDelete(record)}
            >
              <Button
                danger
                icon={<Trash2 size={16} />}
                loading={deletingMarkingCodeId === record.id}
                disabled={Boolean(deletingMarkingCodeId) && deletingMarkingCodeId !== record.id}
              >
                Hapus
              </Button>
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [deletingMarkingCodeId, onDelete, onDownload]
  )

  return (
    <Card size="small" title="Riwayat Marking Code" extra={<QrCode size={18} />}>
      <Table
        size="small"
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={data}
        locale={{
          emptyText: purchaseSelected
            ? 'Riwayat marking code tidak ditemukan'
            : 'Pilih pembelian dahulu',
        }}
        pagination={{ pageSize: 10 }}
      />
    </Card>
  )
}
