import { Alert, Card, Typography } from 'antd'
import dayjs from 'dayjs'
import type { ExpiringGoodsNotification, ExpiringGoodsSummary } from './expiring_goods.types'

type Props = {
  notification: ExpiringGoodsNotification
  summary: ExpiringGoodsSummary
}

export function ExpiringGoodsNotificationCard({ notification, summary }: Props) {
  const alertType =
    notification.severity === 'expired'
      ? 'error'
      : notification.severity === 'warning'
        ? 'warning'
        : 'success'

  return (
    <Card>
      <Alert
        type={alertType}
        showIcon
        title={notification.title}
        description={
          <>
            <Typography.Paragraph style={{ marginBottom: 8 }}>
              {notification.message}
            </Typography.Paragraph>
            <Typography.Text type="secondary">
              Monitoring sampai {dayjs(summary.thresholdDate).format('DD MMM YYYY')} dengan rule{' '}
              {summary.warningMonths} bulan dari sekarang.
            </Typography.Text>
          </>
        }
      />
    </Card>
  )
}
