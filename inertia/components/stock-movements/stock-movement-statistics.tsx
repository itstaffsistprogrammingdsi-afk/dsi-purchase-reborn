import { Card, Col, Row, Statistic } from 'antd'
import { ArrowDownToLine, ArrowUpFromLine, Shuffle } from 'lucide-react'
import type { StockMovementSummary } from './stock_movement.types'

type Props = {
  summary: StockMovementSummary
}

export function StockMovementStatistics({ summary }: Props) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8} xl={4}>
        <Card>
          <Statistic
            title="Movement"
            value={summary.totalMovements}
            prefix={<Shuffle size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={8} xl={5}>
        <Card>
          <Statistic title="Total Qty" value={summary.totalQuantity} precision={2} />
        </Card>
      </Col>
      <Col xs={24} md={8} xl={5}>
        <Card>
          <Statistic
            title="Purchase In"
            value={summary.purchaseIn}
            precision={2}
            styles={{ content: { color: '#3f8600' } }}
            prefix={<ArrowDownToLine size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={8} xl={5}>
        <Card>
          <Statistic
            title="Transfer In"
            value={summary.transferIn}
            precision={2}
            styles={{ content: { color: '#0958d9' } }}
            prefix={<ArrowDownToLine size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={8} xl={5}>
        <Card>
          <Statistic
            title="Transfer Out"
            value={summary.transferOut}
            precision={2}
            styles={{ content: { color: '#cf1322' } }}
            prefix={<ArrowUpFromLine size={18} />}
          />
        </Card>
      </Col>
    </Row>
  )
}
