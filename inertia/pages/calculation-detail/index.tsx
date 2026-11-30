import { Head } from '@inertiajs/react'
import { CalcDetailTable } from '~/page_components/calculation_detail'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Detail Kalkulasi" />
      <CalcDetailTable />
    </AppLayout>
  )
}
