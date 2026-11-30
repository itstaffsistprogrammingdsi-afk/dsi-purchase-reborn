import type { PurchaseBatch, SupplierPurchase } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Col, Descriptions, Form, Input, Modal, Row, Select, Tag } from 'antd'
import dayjs from 'dayjs'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { SupplierSelect } from '~/components/selects/supplier-select'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { DraftPurchaseForm, PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'
import { CurrencySelect } from '../selects/currency-select'
import { LocaleDatePicker } from '../date-picker/locale-date-picker'

type Props = {
  purchase: SupplierPurchase
  batches: PurchaseBatch[]
  onSaved: PurchaseMutationCallback
}

export function PurchaseHeader({ purchase, batches, onSaved }: Props) {
  const [editing, setEditing] = useState(false)
  const [form] = Form.useForm<DraftPurchaseForm>()
  const purchaseType = Form.useWatch('purchaseType', form)
  const { message } = useMessage()
  const update = useMutation({
    mutationFn: (values: DraftPurchaseForm) =>
      axiosIns.put(`/api/purchase-ai/${purchase.id}`, values),
    onSuccess: () => {
      message.success('Header pembelian disimpan')
      setEditing(false)
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const openEdit = () => {
    form.setFieldsValue({
      supplierId: purchase.supplierId,
      purchaseType: purchase.purchaseType,
      purchaseBatchId: purchase.purchaseBatchId ?? undefined,
      supplierInvoiceNumber: purchase.supplierInvoiceNumber ?? undefined,
      invoiceDate: purchase.invoiceDate?.slice(0, 10),
      currency: purchase.currency,
      exchangeRate: purchase.exchangeRate ?? undefined,
      dueDate: purchase.dueDate?.slice(0, 10),
    })
    setEditing(true)
  }

  const batchOptions = batches
    .filter((batch) => !purchaseType || batch.purchaseType === purchaseType)
    .map((batch) => ({ value: batch.id, label: batch.batchNumber }))

  return (
    <Card
      title={purchase.internalNumber}
      extra={
        purchase.status === 'draft' ? (
          <Button icon={<Pencil size={16} />} onClick={openEdit}>
            Ubah info invoice
          </Button>
        ) : null
      }
    >
      <Descriptions column={{ xs: 1, md: 3 }}>
        <Descriptions.Item label="Supplier">{purchase.supplier?.name}</Descriptions.Item>
        <Descriptions.Item label="Invoice supplier">
          {purchase.supplierInvoiceNumber || <Tag color="warning">Belum diisi</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label="Batch keberangkatan">
          {purchase.batch?.batchNumber ?? 'Tidak terkait batch'}
        </Descriptions.Item>
        <Descriptions.Item label="Tipe">
          {purchase.purchaseType === 'import' ? 'Impor' : 'Lokal'}
        </Descriptions.Item>
        <Descriptions.Item label="Mata uang">{purchase.currency}</Descriptions.Item>
        <Descriptions.Item label="Status">
          <Tag color={purchase.status === 'draft' ? 'gold' : 'green'}>
            {purchase.status === 'draft' ? 'Draf' : 'Final'}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Tanggal invoice">
          {formatDate(purchase.invoiceDate)}
        </Descriptions.Item>
        <Descriptions.Item label="Jatuh tempo">{formatDate(purchase.dueDate)}</Descriptions.Item>
      </Descriptions>
      <Modal
        title="Ubah info invoice"
        open={editing}
        onCancel={() => setEditing(false)}
        onOk={() => form.submit()}
        confirmLoading={update.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          onValuesChange={(changedValues) => {
            if (changedValues.purchaseType) form.setFieldValue('purchaseBatchId', undefined)
          }}
          onFinish={(values) => update.mutate(values)}
        >
          <Form.Item label="Supplier" name="supplierId" rules={[{ required: true }]}>
            <SupplierSelect />
          </Form.Item>
          <Form.Item label="Tipe" name="purchaseType" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'import', label: 'Impor' },
                { value: 'local', label: 'Lokal' },
              ]}
            />
          </Form.Item>
          <Form.Item
            label="Batch keberangkatan"
            name="purchaseBatchId"
            rules={[
              {
                required: purchaseType === 'import',
                message: 'Wajib untuk pembelian impor',
              },
            ]}
            extra="Kelompok pengiriman impor (mis. kontainer/kapal)."
          >
            <Select allowClear options={batchOptions} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            label="Nomor invoice supplier"
            name="supplierInvoiceNumber"
            extra="Wajib sebelum finalisasi; boleh kosong selama draft."
          >
            <Input placeholder="Contoh: INV/2026/0012" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Tanggal invoice" name="invoiceDate">
                <LocaleDatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Jatuh tempo" name="dueDate">
                <LocaleDatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Mata uang" name="currency" rules={[{ required: true }]}>
            <CurrencySelect style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = dayjs(value)
  return date.isValid() ? date.format('DD/MM/YYYY') : '-'
}
