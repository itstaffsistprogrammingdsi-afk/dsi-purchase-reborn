import { Divider, Space, theme } from 'antd'
import { usePage } from '@inertiajs/react'
import { PageProps } from '../purchase-page'
import { PurchaseInvoice } from '#types/model.type'
import { InvoiceDetailTable } from './invoice-detail-table'
import { InvoiceHeaderForm } from './invoice-header-form'
import { Payments } from './payments'
import { InvoiceImages } from './invoice-images'

interface Props {
  invoice?: PurchaseInvoice
  keyTab: string
}

export function InvoiceContent({ invoice, keyTab }: Props) {
  const { props } = usePage<PageProps>()
  const { purchase } = props

  const {
    token: { colorBgContainer, borderRadiusSM },
  } = theme.useToken()

  return (
    <div
      style={{
        padding: '1rem',
        background: colorBgContainer,
        borderRadius: borderRadiusSM,
      }}
    >
      <Space vertical style={{ width: '100%' }}>
        <InvoiceHeaderForm invoice={invoice} purchase={purchase} keyTab={keyTab} />
        <InvoiceDetailTable invoice={invoice} />
        {invoice && <InvoiceImages invoice={invoice} />}
        <Divider>Pembayaran</Divider>
        <Payments invoice={invoice} />
      </Space>
    </div>
  )
}
