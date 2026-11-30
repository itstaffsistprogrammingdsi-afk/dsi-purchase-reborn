import { Head } from '@inertiajs/react'
import { UnitMasterPage } from '~/components/master/unit'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Satuan" />
      <UnitMasterPage />
    </AppLayout>
  )
}
