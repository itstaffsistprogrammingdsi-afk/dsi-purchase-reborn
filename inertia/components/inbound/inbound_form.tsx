import { InboundSourceType, WarehouseType } from '#types/enum.type'
import type { InboundReceiptPlan, MarkingCode, PurchaseDetailWithRelation } from '#types/model.type'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Space,
  Typography,
} from 'antd'
import type { FormInstance, InputRef } from 'antd'
import { DownloadIcon, Plus, ScanLine, Trash2 } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { PurchaseDetailSelect } from '../selects/purchase_detail_select'
import { WarehouseSelect } from '../selects/warehouse-select'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import type { Dayjs } from 'dayjs'
import { AxiosError } from 'axios'

export function InboundForm() {
  const { message } = useMessage()
  const queryClient = useQueryClient()
  const markingCodeInputRef = useRef<InputRef>(null)
  const [open, setOpen] = useState(false)
  const [markingCodeScan, setMarkingCodeScan] = useState('')
  const [loadingPlanIndex, setLoadingPlanIndex] = useState<number>()
  const [form] = Form.useForm<FormType>()

  const { mutate: create, isPending: isSaving } = useMutation({
    mutationFn: (payload: CreateInboundPayload) => axiosIns.post('/api/inbounds', payload),
    onSuccess: () => {
      message.success('Inbound berhasil disimpan')
      setOpen(false)
      setMarkingCodeScan('')
      form.resetFields()
      queryClient.invalidateQueries({ queryKey: ['inbounds'] })
      queryClient.invalidateQueries({ queryKey: ['purchase_details'] })
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      message.error(error.response?.data?.message ?? 'Gagal menyimpan inbound')
    },
  })

  const buildInboundItem = useCallback(async (detail: PurchaseDetailWithRelation) => {
    const response = await axiosIns.get<InboundReceiptPlan>(
      `/api/purchase-details/${detail.id}/inbound-plan`
    )
    const plan = response.data

    return {
      purchaseDetailId: detail.id,
      purchaseDetail: detail,
      expectedQty: plan.remainingQty,
      receivedQty: plan.mode === 'finished' ? plan.remainingQty : undefined,
      receiptMode: plan.mode,
      receiptPlan: plan,
      componentReceipts:
        plan.mode === 'components'
          ? plan.components.map((component) => ({
              componentId: component.id,
              componentCode: component.componentCode,
              componentName: component.componentName,
              quantityPerUnit: component.quantityPerUnit,
              expectedQty: component.expectedQty,
              cumulativeReceivedQty: component.receivedQty,
              cumulativeGoodQty: component.goodQty,
              cumulativeRejectedQty: component.rejectedQty,
              receivedQty: 0,
              goodQty: 0,
              rejectedQty: 0,
            }))
          : undefined,
    } satisfies InboundFormItem
  }, [])

  const configureItem = useCallback(
    async (index: number, detail: PurchaseDetailWithRelation) => {
      setLoadingPlanIndex(index)
      try {
        form.setFieldValue(['items', index], await buildInboundItem(detail))
      } catch (error) {
        message.error(
          (error as AxiosError<{ message?: string }>).response?.data?.message ??
            'Gagal memuat rencana penerimaan'
        )
      } finally {
        setLoadingPlanIndex(undefined)
      }
    },
    [buildInboundItem, form, message]
  )

  const resolveMarkingCodeMutation = useMutation({
    mutationFn: async (value: string) => {
      const response = await axiosIns.get<MarkingCode>('/api/inbounds/resolve-marking-code', {
        params: { value },
      })
      return response.data
    },
    onSuccess: async (markingCode) => {
      const details = (markingCode.details ?? [])
        .filter((detail) => detail.purchaseDetailId && detail.purchaseDetail)
        .map((detail) => detail.purchaseDetail!)

      if (!details.length) {
        message.warning('Marking code tidak memiliki detail item')
        return
      }

      try {
        form.setFieldValue('items', await Promise.all(details.map(buildInboundItem)))
        setMarkingCodeScan(markingCode.code)
        message.success(`Item inbound terisi dari marking code ${markingCode.code}`)
      } catch (error) {
        message.error(
          (error as AxiosError<{ message?: string }>).response?.data?.message ??
            'Gagal memuat rencana penerimaan'
        )
      }
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      message.error(error.response?.data?.message ?? 'Marking code tidak ditemukan')
    },
  })

  const handleSubmit = useCallback(async () => {
    await form.validateFields()
    const values = form.getFieldsValue(true) as FormType

    create({
      warehouseId: values.warehouseId,
      sourceType: InboundSourceType.purchase,
      receivedAt: values.receivedAt?.toISOString(),
      notes: values.notes,
      items: values.items.map((item) => ({
        purchaseDetailId: item.purchaseDetailId,
        expectedQty: item.expectedQty,
        receivedQty: item.receiptMode === 'finished' ? item.receivedQty : undefined,
        notes: item.notes,
        componentReceipts: item.componentReceipts?.map((component) => ({
          componentId: component.componentId,
          receivedQty: Number(component.receivedQty ?? 0),
          goodQty: Number(component.goodQty ?? 0),
          rejectedQty: Number(component.rejectedQty ?? 0),
          notes: component.notes,
        })),
      })),
    })
  }, [create, form])

  const handleResolveMarkingCode = useCallback(() => {
    const value = markingCodeScan.trim()
    if (!value) {
      markingCodeInputRef.current?.focus()
      return
    }
    resolveMarkingCodeMutation.mutate(value)
  }, [markingCodeScan, resolveMarkingCodeMutation])

  return (
    <>
      <Button
        onClick={() => {
          setOpen(true)
          window.setTimeout(() => markingCodeInputRef.current?.focus(), 120)
        }}
        type="primary"
        icon={<Plus size={18} />}
      >
        Tambah Inbound
      </Button>
      <Modal
        title="Tambah Inbound"
        open={open}
        width="90%"
        onCancel={() => {
          form.resetFields()
          setMarkingCodeScan('')
          setOpen(false)
        }}
        footer={
          <Button
            onClick={handleSubmit}
            type="primary"
            icon={<DownloadIcon size={18} />}
            loading={isSaving}
          >
            Simpan Inbound
          </Button>
        }
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ sourceType: InboundSourceType.purchase, items: [{}] }}
        >
          <Space align="start" wrap>
            <Form.Item rules={[{ required: true }]} label="Gudang Penerima" name="warehouseId">
              <WarehouseSelect type={WarehouseType.main} />
            </Form.Item>
            <Form.Item label="Tanggal Terima" name="receivedAt" rules={[{ required: true }]}>
              <DatePicker showTime style={{ width: '16rem' }} />
            </Form.Item>
            <Form.Item label="Catatan Inbound" name="notes">
              <Input />
            </Form.Item>
          </Space>

          <Space orientation="vertical" style={{ width: '100%' }} size={4}>
            <Typography.Text strong>Scan Marking Code</Typography.Text>
            <Input.Search
              ref={markingCodeInputRef}
              value={markingCodeScan}
              placeholder="Scan / ketik QR marking code"
              enterButton={
                <Space size={6}>
                  <ScanLine size={16} />
                  Scan
                </Space>
              }
              loading={resolveMarkingCodeMutation.isPending}
              onChange={(event) => setMarkingCodeScan(event.target.value)}
              onSearch={handleResolveMarkingCode}
            />
          </Space>

          <Divider>Item Inbound</Divider>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <Space orientation="vertical" style={{ width: '100%' }}>
                {fields.map(({ key, name }) => (
                  <InboundItemFields
                    key={key}
                    index={name}
                    form={form}
                    loadingPlan={loadingPlanIndex === name}
                    onSelect={(detail) => configureItem(name, detail)}
                    onRemove={() => remove(name)}
                    canRemove={fields.length > 1}
                  />
                ))}

                <Button icon={<Plus size={16} />} onClick={() => add({})}>
                  Tambah Item
                </Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Modal>
    </>
  )
}

function InboundItemFields({
  index,
  form,
  loadingPlan,
  onSelect,
  onRemove,
  canRemove,
}: InboundItemFieldsProps) {
  const watchOptions = { form, preserve: true }
  const receiptMode = Form.useWatch(['items', index, 'receiptMode'], watchOptions)
  const plan = Form.useWatch(['items', index, 'receiptPlan'], watchOptions)
  const components = Form.useWatch(['items', index, 'componentReceipts'], watchOptions) ?? []

  const projectedCompletedQty =
    plan && components.length
      ? Math.min(
          plan.orderedQty,
          ...components.map((component) =>
            Math.floor(
              (Number(component.cumulativeGoodQty) + Number(component.goodQty ?? 0)) /
                Number(component.quantityPerUnit)
            )
          )
        )
      : 0
  const newCompletedQty = plan
    ? Math.min(Math.max(0, projectedCompletedQty - plan.componentCompletedQty), plan.remainingQty)
    : 0

  return (
    <Card
      size="small"
      title={`Item ${index + 1}`}
      extra={
        <Button
          danger
          disabled={!canRemove}
          aria-label={`Hapus item ${index + 1}`}
          icon={<Trash2 size={16} />}
          onClick={onRemove}
        />
      }
    >
      <Row gutter={[12, 0]} align="top">
        <Col xs={24} lg={12}>
          <Form.Item
            rules={[{ required: true }]}
            label="Item Pembelian"
            name={[index, 'purchaseDetailId']}
          >
            <PurchaseDetailSelect allowWithoutBatch availableForInbound onValueChange={onSelect} />
          </Form.Item>
        </Col>
        <Col xs={12} lg={4}>
          <Form.Item label="Sisa PO" name={[index, 'expectedQty']}>
            <InputNumber disabled style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col xs={12} lg={8}>
          <Form.Item label="Catatan" name={[index, 'notes']}>
            <Input />
          </Form.Item>
        </Col>
      </Row>

      {loadingPlan ? (
        <Alert type="info" showIcon message="Memuat BOM dan riwayat penerimaan..." />
      ) : null}

      {!loadingPlan && receiptMode === 'finished' ? (
        <Form.Item
          rules={[{ required: true }]}
          label="Received Qty Barang Jadi"
          name={[index, 'receivedQty']}
        >
          <InputNumber min={0.0001} style={{ width: '12rem' }} />
        </Form.Item>
      ) : null}

      {!loadingPlan && receiptMode === 'components' ? (
        <Space orientation="vertical" style={{ width: '100%' }}>
          <Alert
            type={newCompletedQty > 0 ? 'success' : 'warning'}
            showIcon
            message={`Stok barang jadi yang terbentuk dari inbound ini: ${newCompletedQty} pcs`}
            description={`Total setelah inbound: ${projectedCompletedQty} dari ${plan?.orderedQty ?? 0} pcs`}
          />
          {components.map((component, componentIndex) => (
            <Card
              key={component.componentId}
              size="small"
              title={`${component.componentCode} — ${component.componentName}`}
            >
              <Typography.Paragraph type="secondary">
                Kebutuhan: {component.quantityPerUnit}/produk · Expected: {component.expectedQty} ·
                Sebelumnya diterima: {component.cumulativeReceivedQty} · Good:{' '}
                {component.cumulativeGoodQty}
              </Typography.Paragraph>
              <Row gutter={[12, 0]}>
                <Col xs={24} md={6}>
                  <Form.Item
                    label="Diterima Fisik"
                    name={[index, 'componentReceipts', componentIndex, 'receivedQty']}
                    rules={[{ required: true }]}
                  >
                    <InputNumber
                      min={0}
                      precision={0}
                      style={{ width: '100%' }}
                      onChange={(value) => {
                        form.setFieldValue(
                          ['items', index, 'componentReceipts', componentIndex, 'goodQty'],
                          Number(value ?? 0)
                        )
                      }}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item
                    label="Good"
                    name={[index, 'componentReceipts', componentIndex, 'goodQty']}
                    dependencies={[
                      ['items', index, 'componentReceipts', componentIndex, 'receivedQty'],
                      ['items', index, 'componentReceipts', componentIndex, 'rejectedQty'],
                    ]}
                    rules={[
                      { required: true },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          const received = Number(
                            getFieldValue([
                              'items',
                              index,
                              'componentReceipts',
                              componentIndex,
                              'receivedQty',
                            ]) ?? 0
                          )
                          const rejected = Number(
                            getFieldValue([
                              'items',
                              index,
                              'componentReceipts',
                              componentIndex,
                              'rejectedQty',
                            ]) ?? 0
                          )
                          return Number(value ?? 0) + rejected <= received
                            ? Promise.resolve()
                            : Promise.reject(new Error('Good + rejected melebihi diterima'))
                        },
                      }),
                    ]}
                  >
                    <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item
                    label="Rejected/Bad"
                    name={[index, 'componentReceipts', componentIndex, 'rejectedQty']}
                  >
                    <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item
                    label="Catatan"
                    name={[index, 'componentReceipts', componentIndex, 'notes']}
                  >
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
            </Card>
          ))}
        </Space>
      ) : null}
    </Card>
  )
}

type ComponentReceiptForm = {
  componentId: string
  componentCode: string
  componentName: string
  quantityPerUnit: number
  expectedQty: number
  cumulativeReceivedQty: number
  cumulativeGoodQty: number
  cumulativeRejectedQty: number
  receivedQty: number
  goodQty: number
  rejectedQty: number
  notes?: string
}

type InboundFormItem = {
  purchaseDetailId: string
  purchaseDetail?: PurchaseDetailWithRelation
  expectedQty?: number
  receivedQty?: number
  receiptMode?: 'finished' | 'components'
  receiptPlan?: InboundReceiptPlan
  componentReceipts?: ComponentReceiptForm[]
  notes?: string
}

type FormType = {
  warehouseId: string
  receivedAt?: Dayjs
  notes?: string
  items: InboundFormItem[]
}

type CreateInboundPayload = {
  warehouseId: string
  sourceType: InboundSourceType
  receivedAt?: string
  notes?: string
  items: Array<{
    purchaseDetailId: string
    expectedQty?: number
    receivedQty?: number
    notes?: string
    componentReceipts?: Array<{
      componentId: string
      receivedQty: number
      goodQty: number
      rejectedQty: number
      notes?: string
    }>
  }>
}

type InboundItemFieldsProps = {
  index: number
  form: FormInstance<FormType>
  loadingPlan: boolean
  onSelect: (detail: PurchaseDetailWithRelation) => void
  onRemove: () => void
  canRemove: boolean
}
