import type { PurchaseBatch, SupplierPurchase } from '#types/model.type'
import { router, usePage } from '@inertiajs/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Space, Steps } from 'antd'
import { ArrowLeft } from 'lucide-react'
import { useCallback } from 'react'
import { PageTitle } from '~/components/common/page_title'
import axiosIns from '~/helpers/axios'
import { CreatePurchaseForm } from './create-purchase-form'
import { FinalizePurchase } from './finalize-purchase'
import { PurchaseHeader } from './purchase-header'
import { PurchaseItemsSection } from './purchase-items-section'
import { PurchasePayments } from './purchase-payments'
import { PurchaseSummary } from './purchase-summary'
import { PurchaseDestinations } from './purchase-destinations'
import { calculatePurchaseTotal } from './purchase-ai-utils'
import { PurchaseAdditionalInfo } from './purchase-additional-info'

type PageProps = {
  purchase?: SupplierPurchase | null
  batches: PurchaseBatch[]
}

function BackToPurchasesButton({ block = false }: { block?: boolean }) {
  return (
    <Button block={block} icon={<ArrowLeft size={17} />} onClick={() => router.visit('/purchase')}>
      Kembali ke Daftar Pembelian
    </Button>
  )
}

export function PurchaseAiPage() {
  const { props } = usePage<PageProps>()
  const purchaseId = props.purchase?.id
  const queryClient = useQueryClient()
  const { data: purchase = props.purchase ?? null, isFetching } = useQuery({
    queryKey: ['purchase-ai', purchaseId],
    queryFn: async () =>
      (await axiosIns.get<SupplierPurchase>(`/api/purchase-ai/${purchaseId}`)).data,
    enabled: Boolean(purchaseId),
    initialData: props.purchase ?? undefined,
    refetchInterval: ({ state }) => {
      const current = state.data
      const hasActiveAnalysis = current?.aiItems?.some((item) =>
        ['pending', 'processing'].includes(item.status)
      )
      return current?.status === 'draft' && hasActiveAnalysis ? 2000 : false
    },
  })

  const refresh = useCallback(() => {
    if (purchaseId) queryClient.invalidateQueries({ queryKey: ['purchase-ai', purchaseId] })
  }, [purchaseId, queryClient])

  if (!purchase) return <CreatePurchaseForm batches={props.batches} />

  const items = purchase.aiItems ?? []
  const details = purchase.details ?? []
  const itemTotal = calculatePurchaseTotal(items)
  const displayedTotal = items.length ? itemTotal : Number(purchase.totalAmount)

  return (
    <Space
      orientation="vertical"
      size="large"
      style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}
    >
      <PageTitle
        title="Input Pembelian via Foto (AI)"
        subtitle="Langkah 2 dari 3 — tambahkan foto produk, periksa hasil AI, catat DP, lalu finalisasi."
        extra={<BackToPurchasesButton />}
      />
      <Steps
        size="small"
        current={purchase.status === 'draft' ? 1 : 2}
        items={[{ title: 'Data invoice' }, { title: 'Unggah & cek AI' }, { title: 'Finalisasi' }]}
        responsive
      />
      <PurchaseHeader purchase={purchase} batches={props.batches} onSaved={refresh} />
      <PurchaseItemsSection
        purchaseId={purchase.id}
        status={purchase.status}
        currency={purchase.currency}
        items={items}
        details={details}
        loading={isFetching}
        onSaved={refresh}
      />
      <PurchasePayments purchase={purchase} total={displayedTotal} onSaved={refresh} />
      {purchase.status !== 'draft' ? (
        <Alert
          type="success"
          showIcon
          title={`Pembelian telah difinalisasi: ${purchase.internalNumber}`}
        />
      ) : null}
      <PurchaseAdditionalInfo key={purchase.id} purchase={purchase} onSaved={refresh} />
      <PurchaseSummary items={items} currency={purchase.currency} total={displayedTotal} />
      {purchase.status === 'draft' ? (
        <FinalizePurchase purchase={purchase} total={displayedTotal} onSaved={refresh} />
      ) : (
        <PurchaseDestinations purchaseId={purchase.id} details={details} onSaved={refresh} />
      )}
      <BackToPurchasesButton block />
    </Space>
  )
}
