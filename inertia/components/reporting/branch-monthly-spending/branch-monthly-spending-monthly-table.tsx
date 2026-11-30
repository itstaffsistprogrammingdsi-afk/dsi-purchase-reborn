import { Card, Table, Typography, type TableColumnsType } from 'antd'
import { useMemo } from 'react'
import type { BranchMonthlySpendingMonthTotal } from './branch_monthly_spending.types'
import { formatCurrency } from './branch_monthly_spending.utils'

type Props = {
  data: BranchMonthlySpendingMonthTotal[]
}

export function BranchMonthlySpendingMonthlyTable({ data }: Props) {
  const columns = useMemo<TableColumnsType<BranchMonthlySpendingMonthTotal>>(
    () => [
      {
        title: 'Bulan',
        dataIndex: 'label',
      },
      {
        title: 'Total Spending',
        dataIndex: 'totalAmount',
        align: 'right',
        render: (value: number) => <Typography.Text strong>{formatCurrency(value)}</Typography.Text>,
      },
    ],
    []
  )

  return (
    <Card title="Monthly Totals">
      <Table rowKey="month" columns={columns} dataSource={data} pagination={false} size="small" />
    </Card>
  )
}
