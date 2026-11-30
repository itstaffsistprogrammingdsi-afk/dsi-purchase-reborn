import { Head } from '@inertiajs/react'
import { CalculationItemPage } from '~/components/master/calculation-items'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Item Kalkulasi" />
      <CalculationItemPage />
    </AppLayout>
  )
}
