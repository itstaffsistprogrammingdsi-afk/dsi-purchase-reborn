import type { AiProductPrediction, AiPurchaseItem, Product } from '#types/model.type'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Alert, Col, Form, Input, Modal, Row, Space, Tag } from 'antd'
import { useMemo } from 'react'
import { MoneyInput } from '~/components/input/money-input'
import { ProductCategorySelect } from '~/components/selects/product-category-select'
import { ProductSelect } from '~/components/selects/product-select'
import { ProductTypeSelect } from '~/components/selects/product-type-select'
import { UnitSelect } from '~/components/selects/unit-select'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { confidenceColor, getApiError, summarizeConfidence } from './purchase-ai-utils'

type ReviewForm = AiProductPrediction & {
  selectedProductId?: string
  unitId?: string
  qty: number
  pricePerUnit: number
}

type Props = {
  item: AiPurchaseItem
  purchaseId: string
  open: boolean
  onClose: () => void
  onSaved: PurchaseMutationCallback
}

export function ReviewPurchaseItem({ item, purchaseId, open, onClose, onSaved }: Props) {
  const prediction = item.editedResult ?? item.aiResult
  const confidence = summarizeConfidence(item.aiResult?.confidence ?? item.editedResult?.confidence)
  const uncertaintyNotes = item.aiResult?.uncertaintyNotes ?? item.editedResult?.uncertaintyNotes
  const [form] = Form.useForm<ReviewForm>()
  const { message } = useMessage()
  const { data: candidates = [], isFetching: candidatesLoading } = useQuery({
    queryKey: ['purchase-ai-candidates', purchaseId, item.id, prediction?.name],
    queryFn: async () =>
      (await axiosIns.get<Product[]>(`/api/purchase-ai/${purchaseId}/items/${item.id}/candidates`))
        .data,
    enabled: open && Boolean(prediction?.name),
  })
  const save = useMutation({
    mutationFn: (values: ReviewForm) => {
      const { selectedProductId, qty, pricePerUnit, ...editedResult } = values
      return axiosIns.put(`/api/purchase-ai/${purchaseId}/items/${item.id}`, {
        selectedProductId: selectedProductId || null,
        qty,
        pricePerUnit,
        editedResult,
      })
    },
    onSuccess: () => {
      message.success('Hasil review disimpan')
      onClose()
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const initialValues = useMemo(
    () => ({
      ...prediction,
      selectedProductId: item.selectedProductId ?? undefined,
      qty: item.qty,
      pricePerUnit: item.pricePerUnit,
    }),
    [item.pricePerUnit, item.qty, item.selectedProductId, prediction]
  )

  return (
    <Modal
      title="Review hasil AI"
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={save.isPending}
      width={850}
      destroyOnHidden
    >
      <Alert
        type="info"
        showIcon
        title="Pilih produk master yang sama, atau biarkan kosong untuk membuat produk baru dari hasil edit."
        style={{ marginBottom: 16 }}
      />
      {confidence ? (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          title={`Keyakinan AI ${confidence.percent}% — periksa field dengan nilai terendah.`}
          description={
            <Space wrap size={4}>
              {confidence.fields.map((field) => (
                <Tag key={field.key} color={confidenceColor(field.percent)}>
                  {field.label} {field.percent}%
                </Tag>
              ))}
            </Space>
          }
        />
      ) : null}
      {uncertaintyNotes?.length ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          title="Catatan ketidakpastian dari AI"
          description={uncertaintyNotes.join(' • ')}
        />
      ) : null}
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={(values) => save.mutate(values)}
      >
        <Form.Item label="Produk master yang mirip" name="selectedProductId">
          <ProductSelect
            allowClear
            suggestedProducts={candidates}
            suggestionsLoading={candidatesLoading}
          />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={12}>
            <Form.Item label="Nama produk" name="name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item label="Nama dagang" name="tradeName">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="Kategori" name="categoryId" rules={[{ required: true }]}>
              <ProductCategorySelect />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="Tipe" name="typeId">
              <ProductTypeSelect />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="Satuan" name="unitId">
              <UnitSelect />
            </Form.Item>
          </Col>
          <DimensionFields />
          <Col xs={12}>
            <Form.Item label="Warna" name="color">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item label="Bentuk" name="shape">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item label="Qty" name="qty" rules={[{ required: true }]}>
              <MoneyInput min={1} precision={0} />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item label="Harga satuan" name="pricePerUnit" rules={[{ required: true }]}>
              <MoneyInput min={0} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item label="Deskripsi" name="description">
              <Input.TextArea />
            </Form.Item>
          </Col>
        </Row>
        <UncertaintyNotes notes={prediction?.uncertaintyNotes ?? []} />
      </Form>
    </Modal>
  )
}

function DimensionFields() {
  return (
    <>
      {(['lengthCm', 'widthCm', 'heightCm'] as const).map((name, index) => (
        <Col xs={8} key={name}>
          <Form.Item label={['Panjang', 'Lebar', 'Tinggi'][index]} name={name}>
            <MoneyInput min={0} suffix="cm" />
          </Form.Item>
        </Col>
      ))}
    </>
  )
}

function UncertaintyNotes({ notes }: { notes: string[] }) {
  if (!notes.length) return null

  return (
    <Alert
      type="warning"
      showIcon
      title="Catatan ketidakpastian"
      description={
        <ul>
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      }
    />
  )
}
