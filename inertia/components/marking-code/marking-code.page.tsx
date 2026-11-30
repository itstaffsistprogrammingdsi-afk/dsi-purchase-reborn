import type { MarkingCode } from '#types/model.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Col, Form, Row } from 'antd'
import type { Key } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PageTitle } from '~/components/common/page_title'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { MarkingCodeGeneratorCard } from './marking-code-generator-card'
import { MarkingCodeHistoryTable } from './marking-code-history-table'
import { MarkingCodePurchaseDetailTable } from './marking-code-purchase-detail-table'
import type {
  MarkingCodeFormValues,
  MarkingCodePayload,
  PurchaseDetailRecord,
  MarkingCodePurchaseOption,
} from './marking_code.types'

const purchaseDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function formatPurchaseDate(createdAt?: string) {
  if (!createdAt) return 'tanggal'

  const parts = purchaseDateFormatter.formatToParts(new Date(createdAt))
  const values = new Map(parts.map((part) => [part.type, part.value]))

  return `${values.get('day')}${values.get('month')}${values.get('year')}`
}

export function MarkingCodePage() {
  const [form] = Form.useForm<MarkingCodeFormValues>()
  const [search, setSearch] = useState('')
  const [supplierPurchaseId, setSupplierPurchaseId] = useState<string>()
  const [purchaseSearch, setPurchaseSearch] = useState('')
  const [selectedPurchase, setSelectedPurchase] = useState<MarkingCodePurchaseOption>()
  const [selectedDetails, setSelectedDetails] = useState<PurchaseDetailRecord[]>([])
  const { message, basicApiOperationMsg } = useMessage()
  const queryClient = useQueryClient()
  const formValues = Form.useWatch([], form)
  const lastAutoCartonQtyRef = useRef<number | undefined>(undefined)

  const debouncedPurchaseSearch = useDebounce((value: string) => {
    setPurchaseSearch(value)
  }, 300)

  const { data: purchases = [], isFetching: isFetchingPurchases } = useQuery({
    queryKey: ['marking-code-purchase-options', purchaseSearch],
    queryFn: async () => {
      const response = await axiosIns.get<MarkingCodePurchaseOption[]>(
        '/api/marking-codes/purchase-options',
        { params: { search: purchaseSearch, limit: 30 } }
      )
      return response.data
    },
    placeholderData: [],
  })

  const purchaseOptions = useMemo(() => {
    if (!selectedPurchase || purchases.some((purchase) => purchase.id === selectedPurchase.id)) {
      return purchases
    }

    return [selectedPurchase, ...purchases]
  }, [purchases, selectedPurchase])

  const { data: purchaseDetails = [], isFetching: isFetchingPurchaseDetails } = useQuery({
    queryKey: [
      'purchase-details',
      'marking-code',
      supplierPurchaseId,
      search,
      selectedPurchase?.source,
    ],
    enabled: Boolean(supplierPurchaseId),
    queryFn: async () => {
      const response = await axiosIns.get<PurchaseDetailRecord[]>('/api/purchase-details', {
        params: {
          search,
          ...(selectedPurchase?.source === 'simple'
            ? { purchaseId: supplierPurchaseId }
            : { supplierPurchaseId }),
          limit: 100,
          withPurchase: true,
          withSupplierPurchase: true,
          withProduct: true,
          withUnit: true,
          withSupplier: true,
          withWarehouse: true,
          withDivision: true,
        },
      })

      return response.data.filter((detail) => !!detail.supplierId)
    },
    placeholderData: [],
  })

  const { data: markingCodes = [], isFetching: isFetchingMarkingCodes } = useQuery({
    queryKey: ['marking-codes', supplierPurchaseId, selectedPurchase?.source],
    enabled: Boolean(supplierPurchaseId),
    queryFn: async () => {
      const response = await axiosIns.get<MarkingCode[]>('/api/marking-codes', {
        params:
          selectedPurchase?.source === 'simple'
            ? { purchaseId: supplierPurchaseId }
            : { supplierPurchaseId },
      })
      return response.data
    },
    initialData: [],
  })

  const selectedRowKeys = useMemo(
    () => selectedDetails.map((detail) => detail.id),
    [selectedDetails]
  )

  const lockedSupplierId = selectedDetails[0]?.supplierId

  const computedTotalCbm = useMemo(
    () => selectedDetails.reduce((total, detail) => total + Number(detail.totalCbm ?? 0), 0),
    [selectedDetails]
  )

  const defaultCartonQty = 1

  const previewCode = useMemo(() => {
    const values = formValues ?? {}
    const batch = selectedPurchase?.batch?.batchNumber?.replaceAll('/', '-') || 'batch'

    return [
      values.cityCode || 'kota',
      batch,
      'LUMINA',
      formatPurchaseDate(selectedPurchase?.createdAt),
      values.shipmentMethod || 'metode',
      'auto',
    ].join('/')
  }, [formValues, selectedPurchase])

  useEffect(() => {
    const currentCartonQty = form.getFieldValue('cartonQty')
    if (currentCartonQty === undefined || currentCartonQty === lastAutoCartonQtyRef.current) {
      form.setFieldValue('cartonQty', defaultCartonQty)
      lastAutoCartonQtyRef.current = defaultCartonQty
    }
  }, [form])

  const { mutate: createMarkingCode, isPending } = useMutation({
    mutationFn: (payload: MarkingCodePayload) =>
      axiosIns.post<MarkingCode>('/api/marking-codes', payload),
    ...basicApiOperationMsg('membuat', 'Marking Code', {
      onSuccess: async () => {
        form.resetFields()
        setSelectedDetails([])
        lastAutoCartonQtyRef.current = undefined
        await queryClient.invalidateQueries({ queryKey: ['marking-codes'] })
      },
    }),
  })

  const {
    mutate: deleteMarkingCode,
    isPending: isDeletingMarkingCode,
    variables: deletingMarkingCodeId,
  } = useMutation({
    mutationFn: (id: string) => axiosIns.delete(`/api/marking-codes/${id}`),
    ...basicApiOperationMsg('menghapus', 'Marking Code', {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: ['marking-codes'] })
      },
    }),
  })

  const handleSave = async () => {
    const values = await form.validateFields()

    if (selectedDetails.length < 1) {
      message.warning('Pilih minimal satu detail pembelian')
      return
    }

    if (!selectedPurchase?.batch?.batchNumber) {
      message.warning('Pembelian toko harus memiliki batch sebelum membuat marking code')
      return
    }

    createMarkingCode({
      ...values,
      cartonQty: values.cartonQty ?? defaultCartonQty,
      purchaseDetailIds: selectedDetails.map((detail) => detail.id),
    })
  }

  const handleDownload = useCallback(
    async (markingCode: MarkingCode) => {
      try {
        const res = await fetch(`/api/marking-codes/${markingCode.id}/download`)
        if (!res.ok) {
          throw new Error('Gagal mengunduh marking code')
        }

        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')

        a.href = url
        a.download = `marking_code_${markingCode.code.replace(/[\\/]/g, '-')}.pdf`
        a.click()

        window.URL.revokeObjectURL(url)
        await queryClient.invalidateQueries({ queryKey: ['marking-codes'] })
      } catch (error) {
        message.error(error instanceof Error ? error.message : 'Gagal mengunduh marking code')
      }
    },
    [message, queryClient]
  )

  const handleDelete = useCallback(
    (markingCode: MarkingCode) => deleteMarkingCode(markingCode.id),
    [deleteMarkingCode]
  )

  const handleSelectionChange = (keys: Key[]) => {
    const availableDetails = new Map(
      [...selectedDetails, ...purchaseDetails].map((detail) => [detail.id, detail])
    )
    const nextDetails = keys
      .map((key) => availableDetails.get(String(key)))
      .filter((detail): detail is PurchaseDetailRecord => detail !== undefined)
    const supplierIds = new Set(nextDetails.map((detail) => detail.supplierId ?? null))

    if (supplierIds.size === 1) {
      setSelectedDetails(nextDetails)
      return
    }

    setSelectedDetails([])
  }

  const handlePurchaseChange = (value?: string) => {
    setSupplierPurchaseId(value)
    setSelectedPurchase(purchases.find((purchase) => purchase.id === value))
    if (!value) {
      setPurchaseSearch('')
    }
    setSearch('')
    setSelectedDetails([])
    form.resetFields(['cartonQty'])
    lastAutoCartonQtyRef.current = undefined
  }

  return (
    <>
      <PageTitle
        title="Marking Code"
        subtitle="Pilih satu pembelian toko untuk membuat dan melihat marking code"
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={15}>
          <MarkingCodePurchaseDetailTable
            search={search}
            onSearch={setSearch}
            supplierPurchaseId={supplierPurchaseId}
            purchases={purchaseOptions}
            purchaseOptionsLoading={isFetchingPurchases}
            onPurchaseSearch={debouncedPurchaseSearch}
            onPurchaseChange={handlePurchaseChange}
            loading={isFetchingPurchaseDetails}
            data={purchaseDetails}
            selectedRowKeys={selectedRowKeys}
            lockedSupplierId={lockedSupplierId}
            onSelectionChange={handleSelectionChange}
          />
        </Col>

        <Col xs={24} xl={9}>
          <MarkingCodeGeneratorCard
            form={form}
            previewCode={previewCode}
            itemCount={selectedDetails.length}
            computedTotalCbm={computedTotalCbm}
            displayedCartonQty={formValues?.cartonQty ?? defaultCartonQty}
            isPending={isPending}
            disabled={!supplierPurchaseId}
            onSave={handleSave}
          />
        </Col>

        <Col span={24}>
          <MarkingCodeHistoryTable
            loading={isFetchingMarkingCodes}
            data={markingCodes}
            purchaseSelected={Boolean(supplierPurchaseId)}
            onDownload={handleDownload}
            onDelete={handleDelete}
            deletingMarkingCodeId={isDeletingMarkingCode ? deletingMarkingCodeId : undefined}
          />
        </Col>
      </Row>
    </>
  )
}
