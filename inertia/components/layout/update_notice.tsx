import { Alert, Button } from 'antd'
import { useEffect, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { getAppVersion, isNativeApp } from '~/helpers/native'

type ServerVersion = {
  version: string
  build: number
  minSupportedVersion?: string
  apkUrl?: string | null
  notes?: string
}

export function UpdateNotice() {
  const [update, setUpdate] = useState<ServerVersion | null>(null)

  useEffect(() => {
    if (!isNativeApp()) return
    let active = true

    Promise.all([
      getAppVersion().catch(() => null),
      axiosIns.get<ServerVersion>('/api/app-version').then((response) => response.data),
    ])
      .then(([current, server]) => {
        if (!active || !current) return
        const currentBuild = Number(current.build ?? 0)
        const serverBuild = Number(server.build ?? 0)
        if (serverBuild > currentBuild) setUpdate(server)
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [])

  if (!update) return null

  return (
    <Alert
      type="info"
      showIcon
      closable
      style={{ marginBottom: 12 }}
      title={`Versi ${update.version} tersedia (versi terpasang lebih lama).`}
      description={update.notes}
      action={
        update.apkUrl ? (
          <Button size="small" onClick={() => window.open(update.apkUrl!, '_blank')}>
            Unduh
          </Button>
        ) : null
      }
    />
  )
}
