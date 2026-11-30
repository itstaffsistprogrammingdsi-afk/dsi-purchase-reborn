import { Button, Flex, message, Space, Tabs } from 'antd'
import { Plus, ReceiptText } from 'lucide-react'
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { PageProps } from '../purchase-page'
import { usePage } from '@inertiajs/react'
import { InvoiceContent } from './invoice-content'
import { PurchaseInvoice } from '#types/model.type'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'

type InvoiceTabItem = {
  label: ReactNode
  key: string
  children: ReactNode
  invoice?: PurchaseInvoice
}

const ACTIVE_TAB = 'purchase_inv_active_tab'
const ACTIVE_INV_ID = 'purchase_inv_active_id'

export function Invoice() {
  const [activeKey, setActiveKey] = useState('')
  const newTabIndex = useRef(0)
  const [messageApi, contextHolder] = message.useMessage()
  const { props } = usePage<PageProps>()
  const { purchase } = props
  const [items, setItems] = useState<InvoiceTabItem[]>([])

  const { data: invoices } = useQuery({ queryKey: ['purchase_invoices', purchase?.id],
    enabled: Boolean(purchase?.id),
    queryFn: () =>
      axiosIns.get<Array<PurchaseInvoice>>(`/api/purchase-invoices?purchaseId=${purchase?.id}`),
  })

  const add = useCallback(() => {
    if (!purchase) {
      messageApi.warning('Mohon isi Nomor Batch lalu simpan untuk menambah Invoice')
      return
    }

    newTabIndex.current = newTabIndex.current + 1
    const newActiveKey = `inv-${newTabIndex.current}`
    setItems((currentItems) => [
      ...currentItems,
      {
        label: (
          <Flex align="center" gap={6}>
            <ReceiptText /> <b>INV {newTabIndex.current}</b>
          </Flex>
        ),
        children: <InvoiceContent keyTab={newActiveKey} />,
        key: newActiveKey,
      },
    ])
    setActiveKey(newActiveKey)
    sessionStorage.removeItem(ACTIVE_INV_ID)
  }, [messageApi, purchase])

  const onEdit = useCallback(
    (_: React.MouseEvent | React.KeyboardEvent | string, action: 'add' | 'remove') => {
      if (action === 'add') {
        add()
      }
    },
    [add]
  )

  const onChange = (newActiveKey: string) => {
    setActiveKey(newActiveKey)
    sessionStorage.setItem(ACTIVE_TAB, newActiveKey)
    const activeItem = items.find((item) => item.key === newActiveKey)
    const id = activeItem?.invoice?.id
    if (id) {
      sessionStorage.setItem(ACTIVE_INV_ID, id)
    } else {
      sessionStorage.removeItem(ACTIVE_INV_ID)
    }
  }

  useEffect(() => {
    const newPanes = invoices?.data.map((d, i) => {
      newTabIndex.current = i + 1
      const newActiveKey = `inv-${newTabIndex.current}`
      return {
        label: (
          <Flex align="center" gap={6}>
            <ReceiptText /> <b>INV {newTabIndex.current}</b>
          </Flex>
        ),
        children: <InvoiceContent invoice={d} keyTab={newActiveKey} />,
        key: newActiveKey,
        invoice: d,
      }
    })

    if (!newPanes || newPanes.length === 0) {
      setItems((current) => (current.length === 0 ? current : []))
      sessionStorage.removeItem(ACTIVE_INV_ID)
      return
    }

    setItems(newPanes)

    const activeTab = sessionStorage.getItem(ACTIVE_TAB)

    const isValidActiveTab = newPanes.some((item) => item.key === activeTab)
    const nextActiveKey = isValidActiveTab ? activeTab! : newPanes[0].key // fallback to first tab
    setActiveKey(nextActiveKey)
    sessionStorage.setItem(ACTIVE_TAB, nextActiveKey)

    const activeItem = newPanes.find((item) => item.key === nextActiveKey)
    const id = activeItem?.invoice?.id
    if (id) {
      sessionStorage.setItem(ACTIVE_INV_ID, id)
    } else {
      sessionStorage.removeItem(ACTIVE_INV_ID)
    }
  }, [invoices])

  return (
    <>
      <Space style={{ width: '100%' }} vertical>
        {contextHolder}
        <Button icon={<Plus size={18} />} color="primary" variant="outlined" onClick={add}>
          Tambah Invoice
        </Button>
        <Tabs
          type="card"
          onChange={onChange}
          activeKey={activeKey}
          onEdit={onEdit}
          items={items}
          destroyOnHidden
          removeIcon={<></>}
        />
      </Space>
    </>
  )
}
