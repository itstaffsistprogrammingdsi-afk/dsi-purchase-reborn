import { Button } from 'antd'
import { useCallback } from 'react'
import { OutboundFilter } from './outbound.page'
import dayjs from 'dayjs'
import { Sheet } from 'lucide-react'
import { useMessage } from '~/context/message_provider'

type Props = {
  filter: OutboundFilter
}

export function OutboundExportButton({ filter }: Props) {
  const { message } = useMessage()

  const handleExport = useCallback(async () => {
    const query = new URLSearchParams()

    for (const [key, value] of Object.entries(filter)) {
      if (value) {
        query.set(key, String(value))
      }
    }

    try {
      const res = await fetch(`/outbound/excel?${query.toString()}`)
      if (!res.ok) {
        throw new Error('Gagal export outbound')
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = `outbound_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`
      a.click()

      window.URL.revokeObjectURL(url)
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gagal export outbound')
    }
  }, [filter, message])

  return (
    <>
      <Button color="primary" variant="outlined" icon={<Sheet size={16} />} onClick={handleExport}>
        Export Excel
      </Button>
    </>
  )
}
