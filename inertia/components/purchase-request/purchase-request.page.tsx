import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Col, Form, Row } from 'antd'
import { useCallback, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { PurchaseRequestForm } from './purchase-request-form'
import { PurchaseRequestTable } from './purchase-request-table'
import type {
  PurchaseRequestFormType,
  PurchaseRequestListItem,
  PurchaseRequestStatus,
} from './types'
import { PageTitle } from '../common/page_title'

export function PurchaseRequestPage() {
  const { basicApiOperationMsg, message } = useMessage()
  const [form] = Form.useForm<PurchaseRequestFormType>()
  const [editingRequest, setEditingRequest] = useState<PurchaseRequestListItem>()
  const queryClient = useQueryClient()

  const refreshPurchaseRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['purchase-requests'] })
  }, [queryClient])

  const savePurchaseRequest = useCallback(
    (payload: PurchaseRequestFormType) => axiosIns.post('/api/purchase-requests/save', payload),
    []
  )

  const { data: purchaseRequests = [], isFetching } = useQuery({
    queryKey: ['purchase-requests'],
    queryFn: async () => {
      const response = await axiosIns.get<PurchaseRequestListItem[]>('/api/purchase-requests')
      return response.data
    },
    initialData: [],
  })

  const { mutate: save, isPending } = useMutation({
    mutationFn: savePurchaseRequest,
    ...basicApiOperationMsg('menyimpan', 'purchase request', {
      onSuccess: () => {
        form.resetFields()
        setEditingRequest(undefined)
        refreshPurchaseRequests()
      },
    }),
  })

  const { mutateAsync: approve, isPending: isApproving } = useMutation({
    mutationFn: (id: string) =>
      axiosIns.post<PurchaseRequestListItem>(`/api/purchase-requests/${id}/approve`),
    ...basicApiOperationMsg('menyetujui', 'purchase request', {
      onSuccess: (response) => {
        const approvedRequest = response.data
        setEditingRequest(approvedRequest)
        form.setFieldsValue({ ...approvedRequest, status: 'approved' })
        refreshPurchaseRequests()
      },
    }),
  })

  const handleSubmit = useCallback(
    async (status: PurchaseRequestStatus) => {
      const values = await form.validateFields()
      save({ ...values, status })
    },
    [form, save]
  )

  const handleEdit = useCallback(
    (purchaseRequest: PurchaseRequestListItem) => {
      setEditingRequest(purchaseRequest)
      form.setFieldsValue({
        id: purchaseRequest.id,
        requesterWarehouseId: purchaseRequest.requesterWarehouseId,
        sourceWarehouseId: purchaseRequest.sourceWarehouseId,
        requesterDivisionId: purchaseRequest.requesterDivisionId,
        status: purchaseRequest.status,
        notes: purchaseRequest.notes,
        items: purchaseRequest.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          requestedQty: Number(item.requestedQty),
          approvedQty: Number(item.approvedQty ?? 0),
          fulfilledQty: Number(item.fulfilledQty ?? 0),
          notes: item.notes,
        })),
      })
    },
    [form]
  )

  const handleCreateNew = useCallback(() => {
    setEditingRequest(undefined)
    form.resetFields()
  }, [form])

  const handleApprove = useCallback(async () => {
    if (!editingRequest) {
      return
    }

    const values = await form.validateFields()

    try {
      await savePurchaseRequest({
        ...values,
        id: editingRequest.id,
        status: editingRequest.status,
      })
    } catch {
      message.error('Gagal menyimpan perubahan sebelum approve')
      return
    }

    await approve(editingRequest.id)
  }, [approve, editingRequest, form, message, savePurchaseRequest])

  return (
    <>
      <PageTitle title="Purchase Request" subtitle="PR oleh gudang cabang" />
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <PurchaseRequestForm
            form={form}
            isSaving={isPending}
            isApproving={isPending || isApproving}
            editingRequestNumber={editingRequest?.requestNumber}
            isApproved={editingRequest?.status === 'approved'}
            onCreateNew={handleCreateNew}
            onApprove={handleApprove}
            onSubmit={handleSubmit}
          />
        </Col>
        <Col xs={24} xl={10}>
          <PurchaseRequestTable
            data={purchaseRequests}
            loading={isFetching}
            selectedId={editingRequest?.id}
            onEdit={handleEdit}
          />
        </Col>
      </Row>
    </>
  )
}
