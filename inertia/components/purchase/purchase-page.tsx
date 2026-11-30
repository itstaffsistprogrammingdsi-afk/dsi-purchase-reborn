import { Divider, Progress, Space, theme } from 'antd'
import { Invoice } from './invoice/invoice'
import { PurchaseDetailList } from './purchase-detail/purchase-detail'
import { useMemo } from 'react'
import { usePage } from '@inertiajs/react'
import { Purchase, PurchaseDetail, PurchaseInvoice, PurchaseInvoiceDetail } from '#types/model.type'
import { PaginatedResponse } from '#types/lucid.type'
import Product from '#models/product'
import { PurchaseForm } from './purchase-form'

// export const PurchaseFormContext = createContext<ContextType>({})

export function PurchasePage() {
  const { props } = usePage<PageProps>()
  const { purchase } = props

  const {
    token: { colorBgContainer, borderRadiusSM },
  } = theme.useToken()

  // const [activeInvoiceId, setActiveInvoiceId] = useState<string | undefined>()

  const cbmPercentage = useMemo((): number => {
    if (!purchase) return 0
    if (purchase.targetCbm && purchase.grandTotalCbm) {
      return (purchase.grandTotalCbm / purchase.targetCbm) * 100
    }
    return 0
  }, [purchase])

  return (
    // <PurchaseFormContext.Provider value={{ purchase: null }}>
    <>
      <Space
        vertical
        style={{
          padding: '1rem',
          background: colorBgContainer,
          borderRadius: borderRadiusSM,
          width: '100%',
        }}
      >
        <PurchaseForm />
        {purchase && (
          <span>{`CBM/Target: (${purchase?.grandTotalCbm}/${purchase?.targetCbm})`}</span>
        )}
        <Progress percent={cbmPercentage} />
        <PurchaseDetailList />
        <Divider>Invoice</Divider>
        <Invoice />
        {/* </PurchaseFormContext.Provider> */}
      </Space>
    </>
  )
}

// type ContextType = {}

export type InvoiceRecord = PurchaseInvoice & {
  details: Array<PurchaseInvoiceDetail & { product: Product }>
}

export type PurchaseDetailRecord = PurchaseDetail & {
  product: Product
}

export type PageProps = {
  purchase: Purchase
  purchaseDetails: PaginatedResponse<PurchaseDetail>
}
