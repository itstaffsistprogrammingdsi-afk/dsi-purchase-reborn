import { Card, Col, Row, Statistic } from 'antd'
import { Building2, CalendarRange, ReceiptText, Wallet } from 'lucide-react'
import type { BranchMonthlySpendingSummary } from './branch_monthly_spending.types'
import { formatCurrency, formatNumber } from './branch_monthly_spending.utils'

type Props = {
  summary: BranchMonthlySpendingSummary
}

export function BranchMonthlySpendingSummaryCards({ summary }: Props) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic title="Tahun" value={summary.year} prefix={<CalendarRange size={18} />} />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Total Spending"
            value={summary.grandTotalAmount}
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            prefix={<Wallet size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Gudang Cabang"
            value={summary.totalBranches}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<Building2 size={18} />}
          />
        </Card>
      </Col>
      <Col xs={24} md={12} xl={6}>
        <Card>
          <Statistic
            title="Outbound Records"
            value={summary.totalOutboundRecords}
            formatter={(value) => formatNumber(Number(value ?? 0))}
            prefix={<ReceiptText size={18} />}
          />
        </Card>
      </Col>
    </Row>
  )
}
