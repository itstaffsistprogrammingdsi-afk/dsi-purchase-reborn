import { Head } from '@inertiajs/react'
import { BranchMonthlySpendingPage } from '~/components/reporting/branch-monthly-spending/branch-monthly-spending.page'
import { AppLayout } from '~/pages/layout/app.layout'

export default function BranchMonthlySpendingReportPage() {
  return (
    <AppLayout>
      <Head title="Branch Monthly Spending" />
      <BranchMonthlySpendingPage />
    </AppLayout>
  )
}
