import { usePage } from '@inertiajs/react'
import { Col, Row, Space } from 'antd'
import { PageTitle } from '~/components/common/page_title'
import { BranchMonthlySpendingFilterCard } from './branch-monthly-spending-filter'
import { BranchMonthlySpendingMonthlyTable } from './branch-monthly-spending-monthly-table'
import { BranchMonthlySpendingSummaryCards } from './branch-monthly-spending-summary'
import { BranchMonthlySpendingTable } from './branch-monthly-spending-table'
import type { BranchMonthlySpendingPageProps } from './branch_monthly_spending.types'

export function BranchMonthlySpendingPage() {
  const { props } = usePage<BranchMonthlySpendingPageProps>()
  const { filter, rows, monthlyTotals, summary } = props

  return (
    <>
      <PageTitle
        title="Branch Monthly Spending"
        subtitle="Pengeluaran bulanan tiap gudang cabang berdasarkan outbound yang sudah dikirim"
      />
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <BranchMonthlySpendingFilterCard filter={filter} />
        <BranchMonthlySpendingSummaryCards summary={summary} />
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={16}>
            <BranchMonthlySpendingTable rows={rows} />
          </Col>
          <Col xs={24} xl={8}>
            <BranchMonthlySpendingMonthlyTable data={monthlyTotals} />
          </Col>
        </Row>
      </Space>
    </>
  )
}
