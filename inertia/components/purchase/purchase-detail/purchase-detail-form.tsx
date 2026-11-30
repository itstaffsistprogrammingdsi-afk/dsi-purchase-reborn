import { router, usePage } from '@inertiajs/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Form, Modal, Popconfirm, Space } from 'antd'
import { Download, Link2, Plus, Save, Settings, Trash } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import useIsMobile from '~/hooks/use_is_mobile'
import { PageProps } from '../purchase-page'
import { PurchaseDetailFields } from './purchase-detail-fields'
import { PurchaseDetailFulfillModal } from './purchase-detail-fulfill-modal'
import type {
  FulfillableItem,
  PurchaseDetailFormPayload,
  PurchaseDetailFormProps,
  PurchaseDetailFormValues,
} from './purchase_detail_form.types'
import type { PurchaseInvoiceDetail } from '#types/model.type'

const ACTIVE_INV_ID = 'purchase_inv_active_id'

export function PurchaseDetailForm({ existingDetail, onClose }: PurchaseDetailFormProps) {
  const { basicOperationMsg, basicApiOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [openFulfillModal, setOpenFulfillModal] = useState(false)
  const [selectedFulfillItemId, setSelectedFulfillItemId] = useState<string>()
  const [selectedFulfilledQty, setSelectedFulfilledQty] = useState<number>()
  const [form] = Form.useForm<PurchaseDetailFormValues>()
  const { props } = usePage<PageProps>()
  const { purchase: headerData } = props
  const isMobile = useIsMobile()
  const cbmPerUnit = Form.useWatch('cbmPerUnit', form)
  const totalCbm = Form.useWatch('totalCbm', form)
  const selectedPurchaseRequestItemId = Form.useWatch('purchaseRequestItemId', form)
  const queryClient = useQueryClient()
  const { message } = useMessage()

  const { data: invoiceDetail } = useQuery({
    queryKey: ['purchase_details', existingDetail?.id, 'purchase_invoice_details'],
    enabled: Boolean(existingDetail),
    queryFn: () =>
      axiosIns.get<PurchaseInvoiceDetail>(
        `/api/purchase-details/${existingDetail?.id}/invoice_detail`
      ),
  })

  const { data: fulfillableItems = [], isFetching: isFetchingFulfillableItems } = useQuery({
    queryKey: ['purchase_request_items', 'fulfillable', existingDetail?.id],
    enabled: openFulfillModal,
    queryFn: async () => {
      const response = await axiosIns.get<FulfillableItem[]>(
        '/api/purchase-requests/items/fulfillable',
        {
          params: { purchaseDetailId: existingDetail?.id },
        }
      )
      return response.data
    },
    initialData: [],
  })

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    setOpenFulfillModal(false)
    form.resetFields()
    setSelectedFulfillItemId(undefined)
    setSelectedFulfilledQty(undefined)
    onClose()
  }, [form, onClose])

  const { mutate: syncInvDetail } = useMutation({
    mutationFn: (payload: { invoiceId: string }) =>
      axiosIns.post(`/api/purchase-details/${existingDetail?.id}/invoice`, payload),
    ...basicApiOperationMsg('menyimpan', 'Detail Invoice', {
      onSuccess: () => {
        handleClose()
        queryClient.invalidateQueries({
          queryKey: ['purchase_invoice_details', sessionStorage.getItem(ACTIVE_INV_ID)],
        })
      },
    }),
  })

  const toPayload = useCallback(
    (values: PurchaseDetailFormValues): PurchaseDetailFormPayload | null => {
      if (!headerData?.id) {
        return null
      }

      return {
        id: existingDetail?.id,
        purchaseId: headerData.id,
        productId: values.productId,
        qty: values.qty,
        invoiceNumber: values.invoiceNumber,
        paymentNumber: values.paymentNumber,
        responsiblePersonId: values.responsiblePersonId,
        targetWarehouseId: values.targetWarehouseId,
        targetDivisionId: values.targetDivisionId,
        purchaseRequestItemId: values.purchaseRequestItemId,
        fulfilledQty: values.fulfilledQty,
        supplierId: values.supplierId,
        forwarderId: values.forwarderId,
        currency: values.currency,
        pricePerUnit: values.pricePerUnit,
        totalUnitPrice: values.totalUnitPrice,
        mouldPrice: values.mouldPrice,
        mouldQty: values.mouldQty,
        totalMouldPrice: values.totalMouldPrice,
        discount: values.discount,
        shippingCost: values.shippingCost,
        totalPrice: values.totalPrice,
        code: values.code,
        cbmPerUnit: values.cbmPerUnit,
        totalCbm: values.totalCbm,
      }
    },
    [existingDetail?.id, headerData?.id]
  )

  const handleSave = useCallback(async () => {
    const values = await form.validateFields()
    const payload = toPayload(values)
    if (!payload) {
      console.warn('No purchase header selected')
      return
    }

    router.post('/purchase/detail/save', payload, {
      ...basicOperationMsg('menyimpan', 'Detail Pembelian', {
        onSuccess: () => handleClose(),
      }),
    })
  }, [basicOperationMsg, form, handleClose, toPayload])

  const handleDelete = useCallback(() => {
    if (!existingDetail) {
      return
    }
    router.delete(`/purchase/detail/${existingDetail.id}`, {
      ...basicOperationMsg('menghapus', 'Detail Invoice', {
        onSuccess: () => handleClose(),
      }),
    })
  }, [basicOperationMsg, existingDetail, handleClose])

  const handleGenerateCode = useCallback(async () => {
    const currentValues = form.getFieldsValue(true)
    const isLinkedToPurchaseRequest = Boolean(currentValues.purchaseRequestItemId)
    const missingTargetWarehouse = !currentValues.targetWarehouseId
    const missingTargetDivision = !currentValues.targetDivisionId

    if (!isLinkedToPurchaseRequest && (missingTargetWarehouse || missingTargetDivision)) {
      message.warning('Tidak ada link PR mohon isi gudang tujuan dan divisi tujuan')
      form.setFields([
        {
          name: 'targetWarehouseId',
          errors: missingTargetWarehouse
            ? ['Gudang tujuan wajib diisi jika tidak ada link PR']
            : [],
        },
        {
          name: 'targetDivisionId',
          errors: missingTargetDivision ? ['Divisi tujuan wajib diisi jika tidak ada link PR'] : [],
        },
      ])
      return
    }

    const values = await form.validateFields()
    const payload = toPayload(values)
    if (!payload) {
      return
    }

    router.post('/purchase/detail/generate-code', payload, {
      ...basicOperationMsg('generate kode', 'Detail Pembelian', {
        onSuccess: () => handleClose(),
      }),
    })
  }, [basicOperationMsg, form, handleClose, message, toPayload])

  // const handleDownloadMarkingCode = useCallback(async () => {
  //   if (!existingDetail) {
  //     message.info('Simpan detail pembelian terlebih dahulu')
  //     return
  //   }

  //   try {
  //     const res = await fetch(`/api/purchase-details/${existingDetail.id}/marking-code`)

  //     if (!res.ok) {
  //       const error = await res.json().catch(() => null)
  //       message.info(error?.message || 'Marking code belum bisa diunduh')
  //       return
  //     }

  //     const blob = await res.blob()
  //     const url = window.URL.createObjectURL(blob)
  //     const a = document.createElement('a')

  //     a.href = url
  //     a.download = `marking_code_${existingDetail.id}.pdf`
  //     a.click()

  //     window.URL.revokeObjectURL(url)
  //   } catch (error) {
  //     message.error(error instanceof Error ? error.message : 'Gagal mengunduh marking code')
  //   }
  // }, [existingDetail, message])

  const syncToInvoice = useCallback(() => {
    const activeInvoiceId = sessionStorage.getItem(ACTIVE_INV_ID)
    if (!activeInvoiceId) {
      message.warning('Pilih invoice aktif terlebih dahulu.')
      return
    }
    syncInvDetail({ invoiceId: activeInvoiceId })
  }, [message, syncInvDetail])

  const handleOpenFulfillModal = useCallback(() => {
    setSelectedFulfillItemId(form.getFieldValue('purchaseRequestItemId'))
    setSelectedFulfilledQty(form.getFieldValue('fulfilledQty') ?? form.getFieldValue('qty'))
    setOpenFulfillModal(true)
  }, [form])

  const handleApplyFulfill = useCallback(() => {
    if (!selectedFulfillItemId) {
      message.warning('Pilih purchase request item terlebih dahulu')
      return
    }

    const selected = fulfillableItems.find((item) => item.id === selectedFulfillItemId)
    if (!selected) {
      message.warning('Data purchase request item tidak ditemukan')
      return
    }

    const qty = selectedFulfilledQty ?? Number(selected.approvedQty)
    form.setFieldsValue({
      purchaseRequestItemId: selected.id,
      fulfilledQty: qty,
      qty,
      productId: selected.productId,
      __productUnitName: selected.product?.unit?.name,
      targetWarehouseId: selected.purchaseRequest.requesterWarehouseId,
      targetDivisionId: selected.purchaseRequest.requesterDivisionId,
    })
    setOpenFulfillModal(false)
  }, [form, fulfillableItems, message, selectedFulfillItemId, selectedFulfilledQty])

  const handleValuesChange = useCallback(
    (_current: Partial<PurchaseDetailFormValues>, allValues: Partial<PurchaseDetailFormValues>) => {
      const qty = allValues.qty ?? 0
      const pricePerUnit = Number(allValues.pricePerUnit ?? 0)
      const mouldQty = allValues.mouldQty ?? 0
      const mouldPrice = Number(allValues.mouldPrice ?? 0)
      const discount = Number(allValues.discount ?? 0)
      const shippingCost = Number(allValues.shippingCost ?? 0)
      const totalUnitPrice = qty * pricePerUnit
      const totalMouldPrice = mouldQty * mouldPrice
      const totalPrice = totalUnitPrice + totalMouldPrice + shippingCost - discount
      const computedTotalCbm = (cbmPerUnit ?? 0) * qty

      form.setFieldsValue({
        totalUnitPrice,
        totalMouldPrice,
        totalPrice,
        totalCbm: computedTotalCbm,
      })
    },
    [cbmPerUnit, form]
  )

  useEffect(() => {
    if (!existingDetail) {
      return
    }

    handleOpen()
    const linkedItem = existingDetail.purchaseRequestItem
    form.setFieldsValue({
      ...existingDetail,
      purchaseRequestItemId: linkedItem?.id,
      fulfilledQty: linkedItem ? Number(linkedItem.fulfilledQty) : existingDetail.fulfilledQty,
      __productUnitName: existingDetail.unit?.name,
    })
  }, [existingDetail, form, handleOpen])

  return (
    <>
      <Button
        onClick={handleOpen}
        disabled={!headerData}
        variant="outlined"
        color="primary"
        type="primary"
        icon={<Plus size={16} />}
      >
        Tambah Detail Pembelian
      </Button>
      <Modal
        title="Tambah Detail Pembelian"
        open={open}
        onCancel={handleClose}
        width={isMobile ? '100%' : '75%'}
        footer={
          <Space wrap>
            <Popconfirm
              title="Hapus Detail Invoice ini?"
              onConfirm={handleDelete}
              okText="Ya"
              cancelText="Tidak"
            >
              <Button danger icon={<Trash size={18} />}>
                Hapus
              </Button>
            </Popconfirm>
            <Button
              variant="outlined"
              color="primary"
              icon={<Download size={18} />}
              onClick={syncToInvoice}
              disabled={Boolean(invoiceDetail?.data) || !existingDetail}
            >
              Simpan Invoice
            </Button>
            <Button
              variant="outlined"
              color="primary"
              icon={<Link2 size={18} />}
              onClick={handleOpenFulfillModal}
              disabled={Boolean(invoiceDetail?.data) || !existingDetail}
            >
              Link/Fulfill PR
            </Button>
            <Button
              variant="outlined"
              color="primary"
              icon={<Settings size={18} />}
              onClick={handleGenerateCode}
              disabled={!existingDetail}
            >
              Generate Kode
            </Button>
            {/* <Button
              variant="outlined"
              color="primary"
              icon={<Download size={18} />}
              onClick={handleDownloadMarkingCode}
              disabled={!existingDetail}
            >
              Download Marking Code
            </Button> */}
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form
          layout="vertical"
          form={form}
          onValuesChange={handleValuesChange}
          initialValues={{ qty: 1, currency: 'CNY' }}
        >
          <PurchaseDetailFields
            form={form}
            invoiceLinked={Boolean(invoiceDetail?.data)}
            selectedPurchaseRequestItemId={selectedPurchaseRequestItemId}
            cbmPerUnit={cbmPerUnit}
            totalCbm={totalCbm}
            purchaseDetail={existingDetail}
          />
        </Form>
      </Modal>
      <PurchaseDetailFulfillModal
        open={openFulfillModal}
        isMobile={isMobile}
        isFetching={isFetchingFulfillableItems}
        fulfillableItems={fulfillableItems}
        selectedFulfillItemId={selectedFulfillItemId}
        selectedFulfilledQty={selectedFulfilledQty}
        onCancel={() => setOpenFulfillModal(false)}
        onApply={handleApplyFulfill}
        onSelectItem={(id, qty) => {
          setSelectedFulfillItemId(id)
          setSelectedFulfilledQty(qty)
        }}
        onChangeQty={setSelectedFulfilledQty}
        purchaseDetailQty={existingDetail?.qty ?? 0}
      />
    </>
  )
}
