import { AppLayout } from '../layout/app.layout'
import { MeasureThemeProvider } from '~/components/measure/measure_theme'
import { MeasureSessionPage } from '~/components/measure/measure_session_page'
import type { MeasurementSessionDto } from '~/components/measure/types'

type Props = {
  session: MeasurementSessionDto
}

export default function Page({ session }: Props) {
  return (
    <AppLayout>
      <MeasureThemeProvider>
        <MeasureSessionPage session={session} />
      </MeasureThemeProvider>
    </AppLayout>
  )
}
