export const branchMonthlySpendingPageUrl = '/reporting/branch-monthly-spending'

export type BranchMonthlySpendingFilter = {
  year: number
  warehouseId?: string
}

export type BranchMonthlySpendingRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  monthlyAmounts: number[]
  totalAmount: number
}

export type BranchMonthlySpendingMonthTotal = {
  month: number
  label: string
  totalAmount: number
}

export type BranchMonthlySpendingSummary = {
  year: number
  totalBranches: number
  totalOutboundRecords: number
  grandTotalAmount: number
}

export type BranchMonthlySpendingPageProps = {
  filter: BranchMonthlySpendingFilter
  rows: BranchMonthlySpendingRow[]
  monthlyTotals: BranchMonthlySpendingMonthTotal[]
  summary: BranchMonthlySpendingSummary
}

export function cleanParams(values: Record<string, string | number | undefined>) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined && value !== '')
  ) as Record<string, string | number>
}
