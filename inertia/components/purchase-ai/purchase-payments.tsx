import type { PurchasePayment, SupplierPurchase } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import {
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  List,
  Modal,
  Popconfirm,
  Row,
  Select,
  Tag,
} from 'antd'
import dayjs from 'dayjs'
import { CreditCard, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { MoneyInput } from '~/components/input/money-input'
import { CurrencySelect } from '~/components/selects/currency-select'
import { LocaleDatePicker } from '~/components/date-picker/locale-date-picker'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

const paymentStatusMeta = {
  unpaid: { label: 'Belum dibayar', color: 'red' },
  partial: { label: 'Sebagian', color: 'gold' },
  paid: { label: 'Lunas', color: 'green' },
} as const

const paymentMethodLabels: Record<string, string> = {
  cash: 'Tunai',
  bank_transfer: 'Transfer bank',
  credit: 'Kredit',
  alipay: 'Alipay',
}

type Props = { purchase: SupplierPurchase; total: number; onSaved: PurchaseMutationCallback }
type PaymentForm = {
  paymentDate: string
  method: string
  currency: string
  amount: number
  exchangeRate?: number
  notes?: string
}

export function PurchasePayments({ purchase, total, onSaved }: Props) {
  const remainingPayment = Math.max(total - Number(purchase.totalPaid ?? 0), 0)
  const { message } = useMessage()
  const remove = useMutation({
    mutationFn: (paymentId: string) =>
      axiosIns.delete(`/api/purchase-ai/${purchase.id}/payments/${paymentId}`),
    onSuccess: () => {
      message.success('Pembayaran dihapus')
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })
  const canManagePayments = purchase.status !== 'cancelled'

  return (
    <Card
      title="Pembayaran / DP"
      extra={canManagePayments ? <PaymentModal purchase={purchase} onSaved={onSaved} /> : null}
    >
      <Descriptions column={{ xs: 1, md: 2, xl: 4 }}>
        <Descriptions.Item label="Grand total">
          {purchase.currency} {total.toLocaleString('id-ID')}
        </Descriptions.Item>
        <Descriptions.Item label="Sudah dibayar">
          {purchase.currency} {Number(purchase.totalPaid).toLocaleString('id-ID')}
        </Descriptions.Item>
        <Descriptions.Item label="Sisa yang harus dibayar">
          {purchase.currency} {remainingPayment.toLocaleString('id-ID')}
        </Descriptions.Item>
        <Descriptions.Item label="Status pembayaran">
          <Tag color={paymentStatusMeta[purchase.paymentStatus]?.color}>
            {paymentStatusMeta[purchase.paymentStatus]?.label ?? purchase.paymentStatus}
          </Tag>
        </Descriptions.Item>
      </Descriptions>
      <List
        size="small"
        dataSource={purchase.payments ?? []}
        renderItem={(payment) => (
          <List.Item
            actions={
              canManagePayments
                ? [
                    <PaymentModal
                      key="edit"
                      purchase={purchase}
                      payment={payment}
                      onSaved={onSaved}
                    />,
                    <Popconfirm
                      key="delete"
                      title="Hapus pembayaran ini?"
                      description="Tindakan ini tidak dapat dibatalkan."
                      okText="Hapus"
                      cancelText="Batal"
                      okButtonProps={{ danger: true, loading: remove.isPending }}
                      onConfirm={() => remove.mutate(payment.id)}
                    >
                      <Button
                        danger
                        size="small"
                        icon={<Trash2 size={15} />}
                        loading={remove.isPending}
                      >
                        Hapus
                      </Button>
                    </Popconfirm>,
                  ]
                : undefined
            }
          >
            {dayjs(payment.paymentDate).format('DD/MM/YYYY')} ·{' '}
            {paymentMethodLabels[payment.method] ?? payment.method} · {payment.currency}{' '}
            {Number(payment.amount).toLocaleString('id-ID')}
          </List.Item>
        )}
      />
    </Card>
  )
}

function PaymentModal({
  purchase,
  payment,
  onSaved,
}: Omit<Props, 'total'> & { payment?: PurchasePayment }) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<PaymentForm>()
  const { message } = useMessage()
  const isEditing = Boolean(payment)
  const save = useMutation({
    mutationFn: (values: PaymentForm) =>
      isEditing
        ? axiosIns.put(`/api/purchase-ai/${purchase.id}/payments/${payment!.id}`, values)
        : axiosIns.post(`/api/purchase-ai/${purchase.id}/payments`, values),
    onSuccess: () => {
      message.success(isEditing ? 'Pembayaran diperbarui' : 'Pembayaran tersimpan')
      form.resetFields()
      setOpen(false)
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })
  const openModal = () => {
    form.setFieldsValue(
      payment
        ? {
            paymentDate: dayjs(payment.paymentDate).format('YYYY-MM-DD'),
            method: payment.method,
            currency: payment.currency,
            amount: Number(payment.amount),
            exchangeRate: payment.exchangeRate,
            notes: payment.notes,
          }
        : { paymentDate: dayjs().format('YYYY-MM-DD'), method: 'bank_transfer', currency: 'CNY' }
    )
    setOpen(true)
  }

  return (
    <>
      <Button
        size={isEditing ? 'small' : 'middle'}
        icon={isEditing ? <Pencil size={15} /> : <CreditCard size={16} />}
        onClick={openModal}
      >
        {isEditing ? 'Ubah' : 'Catat DP/Pembayaran'}
      </Button>
      <Modal
        title={isEditing ? 'Ubah pembayaran' : 'Catat pembayaran'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(values) => save.mutate(values)}>
          <Form.Item label="Tanggal" name="paymentDate" rules={[{ required: true }]}>
            <LocaleDatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="Metode" name="method" rules={[{ required: true }]}>
            <Select
              options={['cash', 'bank_transfer', 'credit', 'alipay'].map((value) => ({
                value,
                label: paymentMethodLabels[value] ?? value,
              }))}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Mata uang" name="currency" rules={[{ required: true }]}>
                <CurrencySelect />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Jumlah" name="amount" rules={[{ required: true }]}>
                <MoneyInput min={1} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Kurs ke mata uang invoice" name="exchangeRate">
            <MoneyInput min={0} />
          </Form.Item>
          <Form.Item label="Catatan" name="notes">
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
