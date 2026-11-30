import { Button, Col, Form, Input, Modal, Row, Select, Space } from 'antd'
import { Plus, Save, Trash } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PurchaseInvoice, PurchasePayment } from '#types/model.type'
import { router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { MoneyInput } from '~/components/input/money-input'
import { LocaleDatePicker } from '~/components/date-picker/locale-date-picker'
import { CurrencySelect } from '~/components/selects/currency-select'
import useIsMobile from '~/hooks/use_is_mobile'
import dayjs from 'dayjs'
import Decimal from 'decimal.js'
import { useMutation } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { PaymentMethod } from '#types/enum.type'

export function PaymentForm({ headerData, existingPayment, onClose }: Props) {
  const { basicOperationMsg, basicApiOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<PurchasePayment>()
  const isMobile = useIsMobile()

  const { mutate: save } = useMutation({
    mutationFn: (p: PurchasePayment) => axiosIns.post('/api/purchase-payments/save', p),
    ...basicApiOperationMsg('menyimpan', 'payment', {
      onSuccess: () => {
        // queryClient.invalidateQueries({ queryKey: ['purchase_invoices', purchase?.id] })
        handleClose()
      },
    }),
  })

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose()
  }, [form, onClose])

  const handleSave = useCallback(async () => {
    if (!headerData) {
      console.warn('no header data')
      return
    }
    const formVal = await form.validateFields()
    const payload: PurchasePayment = {
      ...existingPayment,
      ...formVal,
      purchaseInvoiceId: headerData.id,
    }
    save(payload)
    // router.post('/api/purchase-payments/save', payload, {
    //   ...basicOperationMsg('menyimpan', 'Payment', {
    //     onSuccess: () => {
    //       handleClose()
    //       router.reload()
    //     },
    //   }),
    // })
  }, [headerData, form, existingPayment, save])

  const handleDelete = useCallback(() => {
    if (!existingPayment) {
      console.error('no payment data')
      return
    }
    router.delete(`/api/purchase-payments/${existingPayment.id}`, {
      ...basicOperationMsg('menghapus', 'Payment', {
        onSuccess: () => {
          handleClose()
        },
      }),
    })
  }, [existingPayment, handleClose])

  useEffect(() => {
    if (existingPayment) {
      handleOpen()
      form.setFieldsValue(existingPayment)
    }
  }, [existingPayment, form, handleOpen])

  return (
    <>
      <Button
        onClick={handleOpen}
        disabled={Boolean(!headerData || new Decimal(headerData.totalAmount ?? '').isZero())}
        variant="outlined"
        color="primary"
        type="primary"
        icon={<Plus size={16} />}
      >
        Tambah Pembayaran
      </Button>
      <Modal
        title="Tambah Pembayaran"
        open={open}
        onCancel={handleClose}
        width={isMobile ? '100%' : '60%'}
        footer={
          <Space wrap>
            <Button
              disabled={Boolean(!existingPayment)}
              danger
              icon={<Trash size={18} />}
              onClick={handleDelete}
            >
              Hapus
            </Button>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form
          layout="vertical"
          form={form}
          initialValues={{ paymentDate: dayjs(), currency: 'CNY' }}
        >
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col>
              <Form.Item label="Nomor Payment" name={'paymentNumber'}>
                <Input placeholder="Kosongi untuk Generate nomor" />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Tanggal" name={'paymentDate'} rules={[{ required: true }]}>
                <LocaleDatePicker />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Metode" name={'method'} rules={[{ required: true }]}>
                <Select
                  style={{ minWidth: '10rem' }}
                  options={[
                    { value: PaymentMethod.cash, label: 'Cash' },
                    { value: PaymentMethod.bank_transfer, label: 'Bank Transfer' },
                    { value: PaymentMethod.credit, label: 'Credit' },
                    { value: PaymentMethod.alipay, label: 'Alipay' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Mata Uang" name={'currency'} rules={[{ required: true }]}>
                <CurrencySelect style={{ minWidth: '16rem' }} />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Kurs" name={'exchangeRate'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Nominal" name={'amount'} rules={[{ required: true }]}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Catatan" name={'notes'}>
                <Input.TextArea />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  headerData: PurchaseInvoice | undefined
  existingPayment: PurchasePayment | undefined
  onClose: () => void
}
