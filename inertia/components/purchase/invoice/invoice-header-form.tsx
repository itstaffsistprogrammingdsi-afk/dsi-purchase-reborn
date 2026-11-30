import { Button, Form, Input, Popconfirm, Select, Space, Switch } from 'antd'
import { Save, Trash } from 'lucide-react'
import { useCallback, useEffect } from 'react'
import dayjs from 'dayjs'
import { PurchaseInvoice, Purchase } from '#types/model.type'
import { PurchaseInvoiceType } from '#types/enum.type'
import { isoToDateOnly } from '~/helpers/common.helper'
import { useMessage } from '~/context/message_provider'
import { LocaleDatePicker } from '~/components/date-picker/locale-date-picker'
import { SupplierSelect } from '~/components/selects/supplier-select'
import { CurrencySelect } from '~/components/selects/currency-select'
import { MoneyInput } from '~/components/input/money-input'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { router } from '@inertiajs/react'

type InvoiceFormType = Omit<PurchaseInvoice, 'invoiceDate'> & {
  invoiceDate: string
}

type Props = {
  invoice?: PurchaseInvoice
  purchase: Purchase
  keyTab: string
}

export function InvoiceHeaderForm({ invoice, purchase }: Props) {
  const { basicOperationMsg, basicApiOperationMsg, message } = useMessage()
  const [invoiceForm] = Form.useForm<InvoiceFormType>()

  const queryClient = useQueryClient()

  const { mutate: save } = useMutation({
    mutationFn: (p: Partial<InvoiceFormType>) => axiosIns.post('/api/purchase-invoices/save', p),
    ...basicApiOperationMsg('menyimpan', 'invoice', {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['purchase_invoices', purchase?.id] })
      },
    }),
  })

  const handleDelete = useCallback(() => {
    if (!invoice) {
      console.error('no invoice data')
      return
    }

    router.delete(`/purchase-invoice/${invoice.id}`, {
      ...basicOperationMsg('menghapus', 'Invoice', {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['purchase_invoices', purchase?.id] })
        },
      }),
    })
  }, [basicOperationMsg, invoice, purchase?.id, queryClient])

  const handleSave = useCallback(async () => {
    let headerValues: InvoiceFormType | undefined = undefined

    try {
      headerValues = await invoiceForm.validateFields()
    } catch (error) {
      message.warning('Mohon lengkapi form invoice')
      return
    }

    const payload: Partial<InvoiceFormType> = {
      ...invoice,
      ...headerValues,
      invoiceDate: headerValues?.invoiceDate,
      purchaseId: purchase.id,
    }

    save(payload)
    // router.post(
    //   '/purchase-invoice/save',
    //   { ...payload, activeInvTab: keyTab },
    //   {
    //     onSuccess: () => {

    //     },
    //   }
    // )
  }, [invoice, invoiceForm, message, purchase.id, save])

  useEffect(() => {
    if (invoice) {
      invoiceForm.setFieldsValue({ ...invoice, invoiceDate: isoToDateOnly(invoice.invoiceDate) })
    } else {
      invoiceForm.resetFields()
    }
  }, [invoice, invoiceForm])

  return (
    <Form
      layout="inline"
      form={invoiceForm}
      initialValues={{
        type: PurchaseInvoiceType.proforma_invoice,
        isActive: true,
        invoiceDate: dayjs().format('YYYY-MM-DD'),
        currency: 'CNY',
      }}
    >
      <Space wrap size={[0, 8]}>
        <Form.Item label="Aktif?" name={'isActive'}>
          <Switch />
        </Form.Item>
        <Form.Item label="Tipe Invoice" name={'type'}>
          <Select
            options={[
              { value: PurchaseInvoiceType.proforma_invoice, label: 'Proforma Invoice' },
              { value: PurchaseInvoiceType.purchase_invoice, label: 'Purchase Invoice' },
              { value: PurchaseInvoiceType.inernal, label: 'Internal' },
            ]}
          />
        </Form.Item>
        <Form.Item label="Nomor Invoice" name={'invoiceNumber'}>
          <Input placeholder="Kosongi untuk generate nomor" />
        </Form.Item>
        <Form.Item label="Tanggal Invoice" name={'invoiceDate'}>
          <LocaleDatePicker />
        </Form.Item>
        <Form.Item label="Supplier" name={'supplierId'}>
          <SupplierSelect />
        </Form.Item>
        <Form.Item label="Mata Uang" name={'currency'}>
          <CurrencySelect />
        </Form.Item>
        <Form.Item label="Kurs" name={'exchangeRate'}>
          <MoneyInput />
        </Form.Item>
        <Form.Item>
          <Button onClick={handleSave} type="primary" icon={<Save size={18} />}>
            Simpan
          </Button>
        </Form.Item>
        <Form.Item>
          <Popconfirm
            title="Hapus Detail Invoice ini?"
            onConfirm={handleDelete}
            okText="Ya"
            cancelText="Tidak"
          >
            <Button disabled={Boolean(!invoice)} danger icon={<Trash size={18} />}>
              Hapus
            </Button>
          </Popconfirm>
        </Form.Item>
      </Space>
    </Form>
  )
}
