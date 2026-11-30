import { Card, Col, Row, Statistic } from 'antd'
import { BellRing, Boxes, Building2, TriangleAlert } from 'lucide-react'
import type { ExpiringGoodsSummary } from './expiring_goods.types'
import { formatNumber } from './expiring_goods.utils'

type Props = {
  summary: ExpiringGoodsSummary
}

export function ExpiringGoodsSummaryCards({ summary }: Props) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Total Qty Terpantau"
            value={summary.totalQty}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<BellRing size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Sudah Expired"
            value={summary.expiredQty}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<TriangleAlert size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Mendekati Expired"
            value={summary.warningQty}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<Boxes size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Gudang Terdampak"
            value={summary.affectedWarehouses}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<Building2 size={18} />}
          />
        </Card>
      </Col>
    </Row>
  )
}
