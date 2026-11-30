import { Card, Col, Row, Statistic } from 'antd'
import { Boxes, MapPin, Package, Wallet } from 'lucide-react'
import { formatCurrency, formatNumber } from './utils'
import type { PurchaseTrackingSummary } from './purchase-tracking'

type Props = {
  summary: PurchaseTrackingSummary
}

export function SummaryCards({ summary }: Props) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} xl={6}>
        <Card size="small">
          <Statistic
            title="Lokasi Terisi"
            value={summary.totalLocations}
            formatter={(value) => formatNumber(Number(value ?? 0), 0)}
            prefix={<MapPin size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} xl={6}>
        <Card size="small">
          <Statistic
            title="Jenis Barang"
            value={summary.totalProducts}
            formatter={(value) => formatNumber(Number(value ?? 0), 0)}
            prefix={<Boxes size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} xl={6}>
        <Card size="small">
          <Statistic
            title="Total Barang"
            value={summary.totalQuantity}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<Package size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} xl={6}>
        <Card size="small">
          <Statistic
            title="Total Nominal (IDR)"
            value={summary.totalNominal}
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            prefix={<Wallet size={18} />}
          />
        </Card>
      </Col>
    </Row>
  )
}
