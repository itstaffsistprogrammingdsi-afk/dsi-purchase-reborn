import { Head } from '@inertiajs/react'
import { LocationMasterPage } from '~/components/master/location'
import { AppLayout } from '~/pages/layout/app.layout'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Lokasi" />
      <LocationMasterPage />
    </AppLayout>
  )
}
