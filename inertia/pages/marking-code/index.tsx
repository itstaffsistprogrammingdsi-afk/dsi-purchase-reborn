import { Head } from '@inertiajs/react'
import { AppLayout } from '~/pages/layout/app.layout'
import { MarkingCodePage } from '~/components/marking-code/marking-code.page'

export default function Page() {
  return (
    <AppLayout>
      <Head title="Marking Code" />
      <MarkingCodePage />
    </AppLayout>
  )
}
