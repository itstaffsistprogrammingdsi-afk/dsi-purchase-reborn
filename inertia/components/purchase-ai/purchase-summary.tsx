import { Card, Col, Row, Statistic } from 'antd'

type Props = {
  items: AiPurchaseItem[]
  currency: string
  total: number
  totalCount: number
  completedCount: number
}

export function PurchaseSummary({ currency, total, totalCount, completedCount }: Props) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Jumlah produk" value={totalCount} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Selesai dianalisis" value={completedCount} suffix={`/ ${totalCount}`} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Total akhir" value={total} prefix={currency} precision={2} />
        </Card>
      </Col>
    </Row>
  )
}
