import type { AiPurchaseItem } from '#types/model.type'
import { Card, Col, Row, Statistic } from 'antd'

type Props = {
  items: AiPurchaseItem[]
  currency: string
  total: number
}

export function PurchaseSummary({ items, currency, total }: Props) {
  const completed = items.filter((item) => item.status === 'succeeded').length

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Jumlah produk" value={items.length} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Selesai dianalisis" value={completed} suffix={`/ ${items.length}`} />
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
