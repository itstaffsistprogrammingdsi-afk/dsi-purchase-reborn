import { Button, Empty, List, Modal, Popconfirm, Space, Tag, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { SIDE_LABELS } from '~/lib/measure-core'
import {
  listOutbox,
  removeOutbox,
  retryOutboxItem,
  type OutboxItem,
  type OutboxStatus,
} from '~/lib/offline/db'

type Props = {
  open: boolean
  sessionId?: string
  onClose: () => void
  onChanged: () => void
}

const TYPE_LABELS: Record<OutboxItem['type'], string> = {
  photo: 'Foto',
  ar: 'Hasil AR',
  complete: 'Selesaikan sesi',
  deletePhoto: 'Hapus foto',
}

const STATUS_LABELS: Record<OutboxStatus, string> = {
  pending: 'Menunggu',
  sending: 'Mengirim',
  failed: 'Gagal',
  blocked_auth: 'Perlu login',
  blocked_dependency: 'Tertahan',
}

const STATUS_COLORS: Record<OutboxStatus, string> = {
  pending: 'default',
  sending: 'processing',
  failed: 'red',
  blocked_auth: 'orange',
  blocked_dependency: 'orange',
}

export function OutboxDetails({ open, sessionId, onClose, onChanged }: Props) {
  const [items, setItems] = useState<OutboxItem[]>([])
  const [loading, setLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setItems(await listOutbox(sessionId))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sessionId])

  const retry = async (item: OutboxItem) => {
    await retryOutboxItem(item.id)
    await load()
    onChanged()
  }

  const discard = async (item: OutboxItem) => {
    await removeOutbox(item.id)
    await load()
    onChanged()
  }

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Antrean offline" width={720}>
      {items.length === 0 ? (
        <Empty description="Tidak ada perubahan yang menunggu." />
      ) : (
        <List
          loading={loading}
          dataSource={items}
          renderItem={(item) => {
            const status = item.status ?? 'pending'
            const canRetry = status === 'failed' || status === 'blocked_dependency'
            return (
              <List.Item
                actions={[
                  canRetry && (
                    <Button key="retry" size="small" onClick={() => retry(item)}>
                      Coba lagi
                    </Button>
                  ),
                  status !== 'sending' && (
                    <Popconfirm
                      key="discard"
                      title="Buang item ini?"
                      description="Perubahan ini tidak akan dikirim ke server."
                      okText="Buang"
                      cancelText="Batal"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => discard(item)}
                    >
                      <Button size="small" type="text" danger>
                        Buang
                      </Button>
                    </Popconfirm>
                  ),
                ].filter(Boolean)}
              >
                <List.Item.Meta
                  title={
                    <Space wrap>
                      <span>
                        {TYPE_LABELS[item.type]}
                        {item.type === 'photo' && item.side ? ` · ${SIDE_LABELS[item.side]}` : ''}
                      </span>
                      <Tag color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Tag>
                    </Space>
                  }
                  description={
                    <Space orientation="vertical" size={2}>
                      <Typography.Text type="secondary">
                        {new Date(item.createdAt).toLocaleString('id-ID')}
                      </Typography.Text>
                      {item.lastError && (
                        <Typography.Text type="danger">{item.lastError}</Typography.Text>
                      )}
                    </Space>
                  }
                />
              </List.Item>
            )
          }}
        />
      )}
    </Modal>
  )
}
