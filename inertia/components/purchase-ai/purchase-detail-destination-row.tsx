import type { PurchaseDetail, PurchaseRequestItem } from '#types/model.type'
import { WarehouseType } from '#types/enum.type'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Col, Form, InputNumber, Row, Space, Tag, Typography } from 'antd'
import { QrCode } from 'lucide-react'
import { DivisionSelect } from '~/components/selects/division-select'
import { PurchaseRequestItemSelect } from '~/components/selects/purchase-request-item-select'
import { WarehouseSelect } from '~/components/selects/warehouse-select'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

type DestinationForm = {
  purchaseRequestItemId?: string
  fulfilledQty?: number
  targetWarehouseId?: string
  targetDivisionId?: string
}

type Props = {
  purchaseId: string
  detail: PurchaseDetail
  onSaved: PurchaseMutationCallback
  apiPrefix?: string
  enablePurchaseRequest?: boolean
}

export function PurchaseDetailDestinationRow({ purchaseId, detail, onSaved, apiPrefix = '/api/purchase-ai', enablePurchaseRequest = true }: Props) {
  const [form] = Form.useForm<DestinationForm>()
  const { message } = useMessage()
  const linkedPrId = Form.useWatch('purchaseRequestItemId', form)
  const generate = useMutation({
    mutationFn: (payload: DestinationForm) =>
      axiosIns.post(`${apiPrefix}/${purchaseId}/details/${detail.id}/destination`, payload),
    onSuccess: () => {
      message.success('Tujuan tersimpan dan kode barang berhasil dibuat')
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const handlePrChange = (item?: PurchaseRequestItem) => {
    if (!item) return
    form.setFieldsValue({
      fulfilledQty: Math.min(Number(item.approvedQty), Number(detail.qty)),
      targetWarehouseId: item.purchaseRequest?.requesterWarehouseId,
      targetDivisionId: item.purchaseRequest?.requesterDivisionId,
    })
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    generate.mutate(values)
  }

  return (
    <Card
      size="small"
      title={detail.product?.name ?? detail.productId}
      extra={
        detail.code ? (
          <Tag color="success">Kode siap</Tag>
        ) : (
          <Tag color="warning">Belum ada kode</Tag>
        )
      }
    >
      <Form<DestinationForm>
        form={form}
        layout="vertical"
        initialValues={{
          purchaseRequestItemId: detail.purchaseRequestItem?.id,
          fulfilledQty: detail.purchaseRequestItem
            ? Number(detail.purchaseRequestItem.fulfilledQty)
            : undefined,
          targetWarehouseId: detail.targetWarehouseId,
          targetDivisionId: detail.targetDivisionId,
        }}
      >
        <Row gutter={[16, 0]}>
          {enablePurchaseRequest ? <Col xs={24} lg={8}>
            <Form.Item label="Link PR (opsional)" name="purchaseRequestItemId">
              <PurchaseRequestItemSelect
                purchaseDetailId={detail.id}
                onDataChange={handlePrChange}
              />
            </Form.Item>
          </Col> : null}
          <Col xs={24} sm={12} lg={5}>
            <Form.Item
              label="Gudang tujuan"
              name="targetWarehouseId"
              rules={[{ required: !linkedPrId, message: 'Gudang tujuan wajib diisi' }]}
            >
              <WarehouseSelect type={WarehouseType.branch} disabled={Boolean(linkedPrId)} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} lg={5}>
            <Form.Item
              label="Divisi tujuan"
              name="targetDivisionId"
              rules={[{ required: !linkedPrId, message: 'Divisi tujuan wajib diisi' }]}
            >
              <DivisionSelect disabled={Boolean(linkedPrId)} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Form.Item
              label="Fulfilled qty"
              name="fulfilledQty"
              rules={[{ required: Boolean(linkedPrId), message: 'Qty wajib diisi' }]}
            >
              <InputNumber min={1} max={Number(detail.qty)} disabled={!linkedPrId} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Form.Item label=" ">
              <Button
                block
                type="primary"
                icon={<QrCode size={16} />}
                loading={generate.isPending}
                onClick={handleSubmit}
              >
                {detail.code ? 'Generate ulang' : 'Generate kode'}
              </Button>
            </Form.Item>
          </Col>
        </Row>
      </Form>
      {detail.code ? (
        <Space wrap>
          <Typography.Text type="secondary">Kode:</Typography.Text>
          <Typography.Text code copyable>
            {detail.code}
          </Typography.Text>
        </Space>
      ) : null}
    </Card>
  )
}
