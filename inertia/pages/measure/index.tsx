import { AppLayout } from '../layout/app.layout'
import { MeasureThemeProvider } from '~/components/measure/measure_theme'
import { MeasureIndexPage } from '~/components/measure/measure_index_page'
import type { MeasurementSessionDto } from '~/components/measure/types'

type Props = {
  sessions: {
    data: MeasurementSessionDto[]
    meta: { currentPage: number; lastPage: number; perPage: number; total: number }
  }
  filters: { q: string; status: string }
}

export default function Page({ sessions, filters }: Props) {
  return (
    <AppLayout>
      <MeasureThemeProvider>
        <MeasureIndexPage sessions={sessions} filters={filters} />
      </MeasureThemeProvider>
    </AppLayout>
  )
}
