import { Button, Card, Space } from 'antd'
import dayjs from 'dayjs'
import { Sheet } from 'lucide-react'
import { useCallback } from 'react'
import { useState } from 'react'
import { InboundForm } from './inbound_form'
import { InboundFilter, type InboundFilterValues } from './inbound_filter'
import { InboundTable } from './inbound_table'
import { PageTitle } from '../common/page_title'
import { useMessage } from '~/context/message_provider'

export function InboundPage() {
  const [filter, setFilter] = useState<InboundFilterValues>({})
  const { message } = useMessage()

  const handleExport = useCallback(async () => {
    const query = new URLSearchParams()

    for (const [key, value] of Object.entries(filter)) {
      if (value) {
        query.set(key, String(value))
      }
    }

    try {
      const res = await fetch(`/inbound/excel?${query.toString()}`)
      if (!res.ok) {
        throw new Error('Gagal export inbound')
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = `inbound_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`
      a.click()

      window.URL.revokeObjectURL(url)
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gagal export inbound')
    }
  }, [filter, message])

  return (
    <>
      <PageTitle
        title="Barang Masuk"
        subtitle="Pencatatan kedatangan barang di gudang pusat"
        extra={
          <Space>
            <InboundFilter filter={filter} onChange={setFilter} />
            <Button
              color="primary"
              variant="outlined"
              icon={<Sheet size={16} />}
              onClick={handleExport}
            >
              Export Excel
            </Button>
            <InboundForm />
          </Space>
        }
      />
      <Card size="small">
        <InboundTable filter={filter} />
      </Card>
    </>
  )
}
