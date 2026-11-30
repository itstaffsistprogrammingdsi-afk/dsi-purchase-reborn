import { router } from '@inertiajs/react'
import { Flex, Tabs } from 'antd'
import { List, Plus, ShoppingBasket } from 'lucide-react'
import { ReactNode, useCallback } from 'react'

export function PurchaseLayout({ children, activeKey }: Props) {
  const handleTabClick = useCallback((key: string) => {
    if (key == 'purchase-form') {
      router.get('/purchase/create')
    } else if (key == 'purchase-list') {
      router.get('/purchase')
    } else {
      router.get('/purchase/create')
    }
  }, [])

  return (
    <>
      <Tabs
        destroyOnHidden
        type="card"
        activeKey={activeKey}
        items={[
          { key: 'purchase-list', label: <List /> },
          {
            key: 'purchase-form',
            label: (
              <Flex gap={6} align="center">
                <ShoppingBasket />
                <b>Pembelian Import</b>{' '}
              </Flex>
            ),
          },
          { key: 'purchase-create', label: <Plus size={18} /> },
        ]}
        styles={{ header: { margin: 'unset' } }}
        onTabClick={handleTabClick}
      />
      {children}
    </>
  )
}

type Props = {
  children: ReactNode
  activeKey: string
}
