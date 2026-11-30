import { Head } from '@inertiajs/react'
import { CalculationTemplatePage } from '~/components/master/calculation-templates'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Template Kalkulasi" />
      <CalculationTemplatePage />
    </AppLayout>
  )
}
