import { Head } from '@inertiajs/react'
import { DivisionMasterPage } from '~/components/master/division'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Divisi" />
      <DivisionMasterPage />
    </AppLayout>
  )
}
