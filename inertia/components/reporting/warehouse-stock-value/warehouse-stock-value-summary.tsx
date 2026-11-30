import { Card, Col, Row, Statistic } from 'antd'
import { Boxes, Building2, Package, Wallet } from 'lucide-react'
import type { WarehouseStockValueSummary } from './warehouse_stock_value.types'
import { formatCurrency, formatNumber } from './warehouse_stock_value.utils'

type Props = {
  summary: WarehouseStockValueSummary
}

export function WarehouseStockValueSummaryCards({ summary }: Props) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Total Nilai Stok"
            value={summary.totalStockValue}
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            prefix={<Wallet size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Gudang"
            value={summary.totalWarehouses}
            formatter={(value) => formatNumber(Number(value ?? 0), 0)}
            prefix={<Building2 size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="SKU Tersimpan"
            value={summary.totalProducts}
            formatter={(value) => formatNumber(Number(value ?? 0), 0)}
            prefix={<Boxes size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Total Qty"
            value={summary.totalQuantity}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<Package size={18} />}
          />
        </Card>
      </Col>
    </Row>
  )
}
