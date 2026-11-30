import { Card, Table, Typography, type TableColumnsType } from 'antd'
import { useMemo } from 'react'
import type { BranchMonthlySpendingRow } from './branch_monthly_spending.types'
import { formatCurrency } from './branch_monthly_spending.utils'

type Props = {
  rows: BranchMonthlySpendingRow[]
}

export function BranchMonthlySpendingTable({ rows }: Props) {
  const columns = useMemo<TableColumnsType<BranchMonthlySpendingRow>>(
    () => [
      {
        title: 'Gudang Cabang',
        key: 'warehouse',
        fixed: 'left',
        width: 220,
        render: (_, record) => (
          <>
            <Typography.Text strong>{record.warehouseName}</Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {record.warehouseCode || record.warehouseId}
            </Typography.Text>
          </>
        ),
      },
      ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(
        (label, index) => ({
          title: label,
          key: `month_${index + 1}`,
          width: 130,
          align: 'right' as const,
          render: (_: unknown, record: BranchMonthlySpendingRow) =>
            formatCurrency(record.monthlyAmounts[index] ?? 0),
        })
      ),
      {
        title: 'Total',
        dataIndex: 'totalAmount',
        fixed: 'right',
        width: 150,
        align: 'right',
        render: (value: number) => <Typography.Text strong>{formatCurrency(value)}</Typography.Text>,
      },
    ],
    []
  )

  return (
    <Card title="Branch Monthly Spending">
      <Table
        rowKey="warehouseId"
        columns={columns}
        dataSource={rows}
        pagination={false}
        scroll={{ x: 1900 }}
        locale={{ emptyText: 'Belum ada data spending untuk filter ini.' }}
      />
    </Card>
  )
}
