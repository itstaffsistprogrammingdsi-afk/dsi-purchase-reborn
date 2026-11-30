import { Button, Col, Form, Input, InputNumber, Modal, Popconfirm, Row, Space } from 'antd'
import { Plus, Save, Trash, Upload } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { PurchaseInvoice, PurchaseInvoiceDetail } from '#types/model.type'
import { ProductSelect } from '~/components/selects/product-select'
import { router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { MoneyInput } from '~/components/input/money-input'
import useIsMobile from '~/hooks/use_is_mobile'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'

export function InvoiceDetailForm({ headerData, existingDetail, onClose }: Props) {
  const { basicOperationMsg, basicApiOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<PurchaseInvoiceDetail & { __productUnitName?: string }>()
  const queryClient = useQueryClient()
  const isMobile = useIsMobile()
  const cbmPerUnit = Form.useWatch('cbmPerUnit', form)
  const totalCbm = Form.useWatch('totalCbm', form)

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose()
  }, [form, onClose])

  const { mutate: syncInvDetail } = useMutation({
    mutationFn: (p: { purchaseId: string }) =>
      axiosIns.post(`/api/purchase-invoice-details/${existingDetail?.id}/purchase`, p),
    ...basicApiOperationMsg('menyimpan', 'Detail Pembelian', {
      onSuccess: () => {
        handleClose()
        router.reload()
      },
    }),
  })

  const { mutate: save } = useMutation({
    mutationFn: (p: PurchaseInvoiceDetail) =>
      axiosIns.post(`/api/purchase-invoice-details/save`, p),
    ...basicApiOperationMsg('menyimpan', 'Detail Invoice', {
      onSuccess: () => {
        handleClose()
        queryClient.invalidateQueries({ queryKey: ['purchase_invoices', headerData?.purchaseId] })
      },
    }),
  })

  const handleSave = useCallback(async () => {
    if (!headerData) {
      console.warn('no head data')
      return
    }
    const { __productUnitName: _productUnitName, ...formVal } = await form.validateFields()
    const payload: PurchaseInvoiceDetail = {
      ...existingDetail,
      ...formVal,
      purchaseInvoiceId: headerData.id,
    }

    save(payload)
  }, [existingDetail, form, headerData, save])

  const handleDelete = useCallback(() => {
    if (!existingDetail) {
      console.error('no detail data')
      return
    }
    router.delete(`/purchase-invoice/detail/${existingDetail.id}`, {
      ...basicOperationMsg('menghapus', 'Detail Invoice', {
        onSuccess: () => {
          handleClose()
        },
      }),
    })
  }, [existingDetail, handleClose])

  const handlePostDetail = useCallback(() => {
    syncInvDetail({ purchaseId: headerData?.purchaseId ?? '' })
  }, [headerData?.purchaseId, syncInvDetail])

  const handleValuesChange = useCallback(
    (cur: Partial<PurchaseInvoiceDetail>, r: Partial<PurchaseInvoiceDetail>) => {
      if (
        cur.qty ||
        cur.pricePerUnit ||
        cur.mouldPrice ||
        cur.mouldQty ||
        cur.discount ||
        cur.shippingCost
      ) {
        const qty = r.qty ?? 0
        const pricePerUnit = r.pricePerUnit ? Number(r.pricePerUnit) : 0
        const totalUnitPrice = qty * pricePerUnit
        const mouldQty = r.mouldQty ?? 0
        const mouldPrice = r.mouldPrice ? Number(r.mouldPrice) : 0
        const totalMouldPrice = mouldQty * mouldPrice
        const discount = r.discount ? Number(r.discount) : 0
        const shippingCost = r.shippingCost ? Number(r.shippingCost) : 0
        const totalPrice = totalUnitPrice + totalMouldPrice + shippingCost - discount
        let totalCbm = 0
        if (cbmPerUnit) {
          totalCbm = cbmPerUnit * qty
        }
        form.setFieldsValue({
          totalUnitPrice: String(totalUnitPrice),
          totalMouldPrice: String(totalMouldPrice),
          totalPrice: String(totalPrice),
          totalCbm,
        })
      }
    },
    [cbmPerUnit, form]
  )

  useEffect(() => {
    if (existingDetail) {
      handleOpen()
      form.setFieldsValue({
        ...existingDetail,
        __productUnitName: existingDetail.unit?.name,
      })
    }
  }, [existingDetail, form, handleOpen])

  return (
    <>
      <Button
        onClick={handleOpen}
        disabled={Boolean(!headerData)}
        variant="outlined"
        color="primary"
        type="primary"
        icon={<Plus size={16} />}
      >
        Tambah Detail Invoice
      </Button>
      <Modal
        title="Tambah detail Invoice"
        open={open}
        onCancel={handleClose}
        width={isMobile ? '100%' : '60%'}
        footer={
          <Space wrap>
            <Popconfirm
              title="Hapus Detail Invoice ini?"
              onConfirm={handleDelete}
              okText="Ya"
              cancelText="Tidak"
            >
              <Button disabled={Boolean(!existingDetail)} danger icon={<Trash size={18} />}>
                Hapus
              </Button>
            </Popconfirm>
            <Button
              variant="outlined"
              color="primary"
              icon={<Upload size={18} />}
              onClick={handlePostDetail}
              disabled={Boolean(!existingDetail)}
            >
              Masukkan ke Detail Pembelian
            </Button>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form} onValuesChange={handleValuesChange}>
          <Form.Item name={'cbmPerUnit'} hidden>
            <Input />
          </Form.Item>
          <Form.Item name={'totalCbm'} hidden>
            <Input />
          </Form.Item>
          <Form.Item name={'__productUnitName'} hidden>
            <Input />
          </Form.Item>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col>
              <Form.Item label="Produk" name={'productId'} rules={[{ required: true }]}>
                <ProductSelect
                  onDataChange={(d) => {
                    const qty = form.getFieldValue('qty') ?? 1
                    form.setFieldValue('cbmPerUnit', d.cbmPerUnit)
                    form.setFieldValue('totalCbm', d.cbmPerUnit * qty)
                    form.setFieldValue('__productUnitName', d.unit?.name)
                  }}
                />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Qty" name={'qty'} rules={[{ required: true }]}>
                <InputNumber />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Satuan Produk">
                <Input value={form.getFieldValue('__productUnitName')} disabled />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Harga Satuan" name={'pricePerUnit'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Total Harga Satuan" name={'totalUnitPrice'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Harga Mould" name={'mouldPrice'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Mould Qty" name={'mouldQty'}>
                <InputNumber />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Total Harga Mould" name={'totalMouldPrice'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Diskon" name={'discount'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Ongkir" name={'shippingCost'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Grand Total" name={'totalPrice'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="CBM per Unit" name={'cbmPerUnit'}>
                {cbmPerUnit}
              </Form.Item>
            </Col>
            <Col>
              <Form.Item label="Total CBM" name={'totalCbm'}>
                {totalCbm}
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
  existingDetail: PurchaseInvoiceDetail | undefined
  onClose: () => void
}
