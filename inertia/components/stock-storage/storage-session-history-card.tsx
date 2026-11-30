import type { StorageSession } from '#types/model.type'
import { Button, Card, Empty, Space, Typography } from 'antd'
import dayjs from 'dayjs'

const { Text } = Typography

type Props = {
  sessions: StorageSession[]
  onSelectSession: (session: StorageSession) => void
}

export function StorageSessionHistoryCard({ sessions, onSelectSession }: Props) {
  return (
    <Card title="Riwayat Session">
      <Space vertical style={{ width: '100%' }}>
        {sessions.length < 1 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Tidak ada session" />
        ) : (
          sessions.map((session) => (
            <Button
              key={session.id}
              block
              style={{ height: 'auto', padding: '0.7rem', textAlign: 'left' }}
              onClick={() => onSelectSession(session)}
            >
              <Space vertical size={0} style={{ width: '100%' }}>
                <Text strong>{session.sessionNumber}</Text>
                <Text type="secondary">{session.location?.code ?? session.warehouseLocationId}</Text>
                <Text type="secondary">{session.status}</Text>
                {session.expiredDate ? (
                  <Text type="secondary">
                    Exp: {dayjs(session.expiredDate).format('DD-MM-YYYY')}
                  </Text>
                ) : null}
                <Text type="secondary">
                  {session.itemsCount ?? session.items_count ?? session.items?.length ?? 0} item
                </Text>
              </Space>
            </Button>
          ))
        )}
      </Space>
    </Card>
  )
}
