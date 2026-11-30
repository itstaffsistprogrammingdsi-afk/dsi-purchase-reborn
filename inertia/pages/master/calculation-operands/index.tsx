import { Head } from '@inertiajs/react'
import { CalculationOperandPage } from '~/components/master/calculation-operands'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Operand Kalkulasi" />
      <CalculationOperandPage />
    </AppLayout>
  )
}
