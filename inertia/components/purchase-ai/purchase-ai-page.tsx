import type { AiPurchaseItem, PurchaseBatch, SupplierPurchase } from '#types/model.type'
import type { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Space, Steps } from 'antd'
import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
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
  itemsPage?: PaginatedResponse<AiPurchaseItem> | null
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
  const initialItems = props.itemsPage?.data ?? props.purchase?.aiItems ?? []
  const initialMeta = props.itemsPage?.meta ?? {
    total: initialItems.length,
    perPage: 30,
    currentPage: 1,
    lastPage: 1,
  }
  const [items, setItems] = useState<AiPurchaseItem[]>(initialItems)
  const [itemsMeta, setItemsMeta] = useState(initialMeta)
  const [loadingMore, setLoadingMore] = useState(false)

  const { data: purchase = props.purchase ?? null, isFetching } = useQuery({
    queryKey: ['purchase-ai', purchaseId],
    queryFn: async () =>
      (await axiosIns.get<SupplierPurchase>(`/api/purchase-ai/${purchaseId}`)).data,
    enabled: Boolean(purchaseId),
    initialData: props.purchase ?? undefined,
    refetchInterval: ({ state }) => {
      const current = state.data
      const active = current?.aiItemsReady === false
      return current?.status === 'draft' && active ? 2000 : false
    },
  })

  const loadItems = useCallback(
    async (page = 1, append = false) => {
      if (!purchaseId) return
      const { data } = await axiosIns.get<PaginatedResponse<AiPurchaseItem>>(
        `/api/purchase-ai/${purchaseId}/items`,
        { params: { page, limit: 30 } }
      )
      setItems((current) => (append ? [...current, ...data.data] : data.data))
      setItemsMeta(data.meta)
    },
    [purchaseId]
  )

  const refresh = useCallback(() => {
    if (!purchaseId) return
    queryClient.invalidateQueries({ queryKey: ['purchase-ai', purchaseId] })
    void loadItems(1)
  }, [loadItems, purchaseId, queryClient])

  useEffect(() => {
    if (!props.itemsPage) return
    setItems(props.itemsPage.data)
    setItemsMeta(props.itemsPage.meta)
  }, [props.itemsPage])

  if (!purchase) return <CreatePurchaseForm batches={props.batches} />

  const details = purchase.details ?? []
  const itemTotal = calculatePurchaseTotal(items)
  const displayedTotal =
    Number(purchase.totalAmount) > 0 ? Number(purchase.totalAmount) : itemTotal

  return (
    <Space
      orientation="vertical"
      size="large"
      style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}
    >
      <PageTitle
        title="Input Pembelian via Foto (AI)"
        subtitle="Langkah 2 dari 3 — tambahkan produk, periksa, catat DP, lalu finalisasi."
        extra={<BackToPurchasesButton />}
      />
      <Steps
        size="small"
        current={purchase.status === 'draft' ? 1 : 2}
        items={[{ title: 'Data invoice' }, { title: 'Unggah & cek' }, { title: 'Finalisasi' }]}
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
        totalCount={purchase.aiItemCount ?? itemsMeta.total}
        hasMore={itemsMeta.currentPage < itemsMeta.lastPage}
        loadingMore={loadingMore}
        onLoadMore={async () => {
          setLoadingMore(true)
          try {
            await loadItems(itemsMeta.currentPage + 1, true)
          } finally {
            setLoadingMore(false)
          }
        }}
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
      <PurchaseSummary
        items={items}
        currency={purchase.currency}
        total={displayedTotal}
        totalCount={purchase.aiItemCount ?? itemsMeta.total}
        completedCount={purchase.aiItemsSucceeded ?? items.filter((item) => item.status === 'succeeded').length}
      />
      {purchase.status === 'draft' ? (
        <FinalizePurchase
          purchase={purchase}
          total={displayedTotal}
          onSaved={refresh}
          itemCount={purchase.aiItemCount ?? itemsMeta.total}
          allReady={purchase.aiItemsReady ?? items.every((item) => item.status === 'succeeded')}
        />
      ) : (
        <PurchaseDestinations purchaseId={purchase.id} details={details} onSaved={refresh} />
      )}
      <BackToPurchasesButton block />
    </Space>
  )
}
