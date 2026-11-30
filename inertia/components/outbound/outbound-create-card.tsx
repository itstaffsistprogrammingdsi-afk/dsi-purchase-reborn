import { PurchaseRequest, Outbound } from '#types/model.type'
import { WarehouseType } from '#types/enum.type'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button, Card, Form, Input, Select, Space, Typography } from 'antd'
import { PackagePlus } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { WarehouseSelect } from '../selects/warehouse-select'

type CreateOutboundForm = {
  sourceWarehouseId: string
  destinationWarehouseId: string
  purchaseRequestId?: string
  notes?: string
}

type Props = {
  onCreated: (id: string) => void
}

export function OutboundCreateCard({ onCreated }: Props) {
  const { basicApiOperationMsg } = useMessage()
  const [createForm] = Form.useForm<CreateOutboundForm>()
  const purchaseRequestId = Form.useWatch('purchaseRequestId', createForm)

  const { data: purchaseRequests = [] } = useQuery({ queryKey: ['purchase-requests', 'outbound-options'],
    queryFn: async () => {
      const response = await axiosIns.get<PurchaseRequest[]>('/api/purchase-requests', {
        params: { limit: 100 },
      })
      return response.data.filter((item) => item.status === 'approved')
    },
    initialData: [],
  })

  const selectedPurchaseRequest = useMemo(
    () => purchaseRequests.find((item) => item.id === purchaseRequestId),
    [purchaseRequestId, purchaseRequests]
  )

  const { mutate: createOutbound, isPending: isCreating } = useMutation({ mutationFn: (payload: CreateOutboundForm) => axiosIns.post<Outbound>('/api/outbounds', payload),
    ...basicApiOperationMsg('membuat', 'outbound', {
      onSuccess: (response) => {
        createForm.resetFields()
        onCreated(response.data.id)
      },
    }),
  })

  const handleCreate = useCallback(async () => {
    const values = await createForm.validateFields()
    createOutbound(values)
  }, [createForm, createOutbound])

  const handlePurchaseRequestChange = useCallback(
    (value?: string) => {
      const pr = purchaseRequests.find((item) => item.id === value)
      createForm.setFieldsValue({ sourceWarehouseId: pr?.sourceWarehouseId,
        destinationWarehouseId: pr?.requesterWarehouseId,
      })
    },
    [createForm, purchaseRequests]
  )

  return (
    <Card
      title={
        <Space align="center">
          <PackagePlus size={18} />
          <span>Buat Outbound</span>
        </Space>
      }
      style={{ marginBottom: '1rem' }}
    >
      <Form form={createForm} layout="vertical">
        <Form.Item label="Dari PR" name="purchaseRequestId">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Pilih PR approved atau kosongkan untuk ad hoc"
            onChange={handlePurchaseRequestChange}
            options={purchaseRequests.map((item) => ({ value: item.id,
              label: `${item.requestNumber} - ${item.requesterWarehouse?.name ?? ''}`,
            }))}
          />
        </Form.Item>

        <Form.Item label="Gudang Utama" name="sourceWarehouseId" rules={[{ required: true }]}>
          <WarehouseSelect type={WarehouseType.main} disabled={Boolean(selectedPurchaseRequest)} />
        </Form.Item>

        <Form.Item label="Gudang Cabang" name="destinationWarehouseId" rules={[{ required: true }]}>
          <WarehouseSelect
            type={WarehouseType.branch}
            disabled={Boolean(selectedPurchaseRequest)}
          />
        </Form.Item>

        <Form.Item label="Catatan" name="notes">
          <Input.TextArea rows={3} />
        </Form.Item>

        <Button
          type="primary"
          icon={<PackagePlus size={18} />}
          loading={isCreating}
          onClick={handleCreate}
        >
          Buat Draft
        </Button>

        {selectedPurchaseRequest && (
          <Typography.Paragraph style={{ marginTop: '0.75rem', marginBottom: 0 }} type="secondary">
            Draft ini dikunci ke PR yang dipilih agar gudang asal dan tujuan tetap konsisten.
          </Typography.Paragraph>
        )}
      </Form>
    </Card>
  )
}
