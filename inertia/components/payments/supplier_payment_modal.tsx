import type { SupplierPurchase } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Col, Form, Input, Modal, Row, Select, Space } from 'antd'
import dayjs from 'dayjs'
import { CreditCard } from 'lucide-react'
import { useState } from 'react'
import { LocaleDatePicker } from '~/components/date-picker/locale-date-picker'
import { MoneyInput } from '~/components/input/money-input'
import { CurrencySelect } from '~/components/selects/currency-select'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import { getApiError } from '~/components/purchase-ai/purchase-ai-utils'

const methodOptions = [
  { value: 'cash', label: 'Tunai' },
  { value: 'bank_transfer', label: 'Transfer bank' },
  { value: 'credit', label: 'Kredit' },
  { value: 'alipay', label: 'Alipay' },
]

type PaymentForm = {
  paymentDate: string
  method: string
  currency: string
  exchangeRate?: number
  amount: number
  notes?: string
}

type Props = {
  purchase: SupplierPurchase
  onSaved: () => void
  compact?: boolean
}

export function SupplierPaymentModal({ purchase, onSaved, compact = false }: Props) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<PaymentForm>()
  const { message } = useMessage()
  const currency = Form.useWatch('currency', form) ?? purchase.currency
  const remaining = Math.max(0, Number(purchase.totalAmount) - Number(purchase.totalPaid))
  const needsExchangeRate = currency?.toUpperCase() !== purchase.currency.toUpperCase()

  const save = useMutation({
    mutationFn: (values: PaymentForm) =>
      axiosIns.post(`/api/purchase-ai/${purchase.id}/payments`, values),
    onSuccess: () => {
      message.success('Pembayaran tersimpan')
      setOpen(false)
      form.resetFields()
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const openModal = () => {
    form.setFieldsValue({
      paymentDate: dayjs().format('YYYY-MM-DD'),
      method: 'bank_transfer',
      currency: purchase.currency,
      amount: remaining,
    })
    setOpen(true)
  }

  return (
    <>
      <Button
        type="primary"
        size={compact ? 'small' : 'middle'}
        icon={<CreditCard size={16} />}
        onClick={openModal}
        disabled={remaining <= 0}
      >
        Catat Pembayaran
      </Button>
      <Modal
        title={`Catat pembayaran — ${purchase.internalNumber}`}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Simpan pembayaran"
        cancelText="Batal"
        confirmLoading={save.isPending}
        destroyOnHidden
      >
        <Space orientation="vertical" size={12} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            title={`Sisa tagihan: ${purchase.currency} ${remaining.toLocaleString('id-ID')}`}
            description={`Total ${purchase.currency} ${Number(purchase.totalAmount).toLocaleString('id-ID')} · sudah dibayar ${purchase.currency} ${Number(purchase.totalPaid).toLocaleString('id-ID')}`}
          />
          <Form form={form} layout="vertical" onFinish={(values) => save.mutate(values)}>
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Form.Item label="Tanggal" name="paymentDate" rules={[{ required: true }]}>
                  <LocaleDatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Metode" name="method" rules={[{ required: true }]}>
                  <Select options={methodOptions} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Form.Item label="Mata uang" name="currency" rules={[{ required: true }]}>
                  <CurrencySelect style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Jumlah" name="amount" rules={[{ required: true }]}>
                  <MoneyInput min={1} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item
              label="Kurs ke mata uang invoice"
              name="exchangeRate"
              rules={[
                {
                  required: needsExchangeRate,
                  message: 'Isi kurs jika mata uang pembayaran berbeda dari mata uang invoice.',
                },
              ]}
              extra={
                needsExchangeRate
                  ? `1 ${currency} = … ${purchase.currency}`
                  : 'Tidak perlu diisi jika mata uangnya sama.'
              }
            >
              <MoneyInput min={0} />
            </Form.Item>
            <Form.Item label="Catatan" name="notes">
              <Input.TextArea rows={2} placeholder="Opsional, mis. nomor referensi transfer" />
            </Form.Item>
          </Form>
        </Space>
      </Modal>
    </>
  )
}
