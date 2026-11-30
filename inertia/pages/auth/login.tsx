import { BlankLayout } from '../layout/blank.layout'
import { LoginPage } from '~/components/auth.page/login'

export default function Page() {
  return (
    <BlankLayout>
      <LoginPage />
    </BlankLayout>
  )
}
