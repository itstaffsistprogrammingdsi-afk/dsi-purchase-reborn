import { PersonCategory, WarehouseType } from '#types/enum.type'
import type { FormInstance } from 'antd'
import { Col, Form, Input, InputNumber, Row } from 'antd'
import { MoneyInput } from '~/components/input/money-input'
import { CurrencySelect } from '~/components/selects/currency-select'
import { DivisionSelect } from '~/components/selects/division-select'
import { PersonSelect } from '~/components/selects/person-select'
import { ProductSelect } from '~/components/selects/product-select'
import { SupplierSelect } from '~/components/selects/supplier-select'
import { WarehouseSelect } from '~/components/selects/warehouse-select'
import type { PurchaseDetailFormValues } from './purchase_detail_form.types'
import { PurchaseDetail } from '#types/model.type'

type Props = {
  form: FormInstance<PurchaseDetailFormValues>
  invoiceLinked: boolean
  selectedPurchaseRequestItemId?: string
  cbmPerUnit?: number
  totalCbm?: number
  purchaseDetail: PurchaseDetail | undefined
}

export function PurchaseDetailFields({
  form,
  invoiceLinked,
  selectedPurchaseRequestItemId,
  cbmPerUnit,
  totalCbm,
  purchaseDetail,
}: Props) {
  const isLinkedToPurchaseRequest = Boolean(selectedPurchaseRequestItemId)

  return (
    <>
      <Form.Item name={'cbmPerUnit'} hidden>
        <Input />
      </Form.Item>
      <Form.Item name={'totalCbm'} hidden>
        <Input />
      </Form.Item>
      <Row wrap gutter={[16, 0]} justify={'start'}>
        <Col>
          <Form.Item label="Produk" name={'productId'} rules={[{ required: true }]}>
            <ProductSelect
              disabled={isLinkedToPurchaseRequest}
              onDataChange={(d) => {
                const qty = form.getFieldValue('qty') ?? 1
                form.setFieldValue('cbmPerUnit', d.cbmPerUnit)
                form.setFieldValue('totalCbm', d.cbmPerUnit * qty)
                form.setFieldValue('__productUnitName', d.unit?.name)
              }}
            />
          </Form.Item>
        </Col>
        <Form.Item name={'__productUnitName'} hidden>
          <Input />
        </Form.Item>
        <Col>
          <Form.Item label="Qty" name={'qty'} rules={[{ required: true }]}>
            <InputNumber disabled={isLinkedToPurchaseRequest} />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="Nomor Invoice" name={'invoiceNumber'}>
            <Input disabled={invoiceLinked} />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="Nomor/Kode Pembayaran" name={'paymentNumber'}>
            <Input />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="PR Item Link" name={'purchaseRequestItemId'}>
            <Input disabled />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item
            label="Gudang Tujuan"
            name={'targetWarehouseId'}
            rules={[{ required: Boolean(isLinkedToPurchaseRequest && purchaseDetail) }]}
          >
            <WarehouseSelect type={WarehouseType.branch} disabled={isLinkedToPurchaseRequest} />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item
            label="Divisi Tujuan"
            name={'targetDivisionId'}
            rules={[{ required: Boolean(isLinkedToPurchaseRequest && purchaseDetail) }]}
          >
            <DivisionSelect disabled={isLinkedToPurchaseRequest} />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="Fulfilled Qty" name={'fulfilledQty'}>
            <InputNumber disabled />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="PIC" name={'responsiblePersonId'}>
            <PersonSelect category={PersonCategory.goods_pic} />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="Forwarder" name={'forwarderId'}>
            <PersonSelect category={PersonCategory.forwarder} />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="Supplier" name={'supplierId'} rules={[{ required: true }]}>
            <SupplierSelect />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="Mata Uang" name={'currency'}>
            <CurrencySelect />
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
          <Form.Item label="Kode Barang" name={'code'}>
            <Input />
          </Form.Item>
        </Col>
        <Col>
          <Form.Item label="CBM per Unit">{cbmPerUnit}</Form.Item>
        </Col>
        <Col>
          <Form.Item label="Total CBM">{totalCbm}</Form.Item>
        </Col>
      </Row>
    </>
  )
}
