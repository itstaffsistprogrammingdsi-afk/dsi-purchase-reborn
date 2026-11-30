import { MovementType, StockMovementRefType } from '#types/enum.type'
import { Stock, StockMovement, WarehouseLocation } from '#types/model.type'
import { usePage } from '@inertiajs/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Tag,
} from 'antd'
import { ArrowRightLeftIcon } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'

type StockWithProduct = Stock & {
  product?: {
    name?: string
    code?: string
  }
}

type FormType = {
  productId: string
  toLocationQr: string
  qty: number
}

export function InternalTransferForm({ activeLocation, stocks }: Props) {
  const { basicApiOperationMsg, message } = useMessage()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'qr' | 'aggregate'>('qr')
  const [qrInput, setQrInput] = useState('')
  const [qrValues, setQrValues] = useState<string[]>([])
  const [form] = Form.useForm<FormType>()
  const queryClient = useQueryClient()
  const productId = Form.useWatch('productId', form)

  const {
    props: { warehouseId },
  } = usePage<{ warehouseId: string }>()

  const availableStocks = useMemo(
    () => stocks.filter((stock) => Number(stock.quantity) > 0),
    [stocks]
  )

  const selectedStock = useMemo(
    () => availableStocks.find((stock) => stock.productId === productId),
    [availableStocks, productId]
  )

  const maxQty = Number(selectedStock?.quantity ?? 0)

  const { mutate: create, isPending } = useMutation({
    mutationFn: (p: Partial<StockMovement>) => axiosIns.post('/api/stock-movements', p),
    ...basicApiOperationMsg('menyimpan', 'transfer stok', {
      onSuccess: () => {
        setOpen(false)
        form.resetFields()
        setQrValues([])
        setQrInput('')
        queryClient.invalidateQueries({ queryKey: ['stocks'] })
        queryClient.invalidateQueries({ queryKey: ['warehouse_locations'] })
      },
    }),
  })

  const handleTransfer = useCallback(async () => {
    if (!activeLocation) {
      return
    }

    const formVals = await form.validateFields()

    if (mode === 'qr') {
      if (qrValues.length < 1) {
        message.warning('Tambahkan minimal satu QR bundle atau PCS')
        return
      }

      create({
        warehouseId,
        qrValues,
        movementType: MovementType.transfer_out,
        referenceType: StockMovementRefType.internal_transfer,
        fromLocationId: activeLocation.id,
        toLocationQr: formVals.toLocationQr,
      })
      return
    }

    create({
      productId: formVals.productId,
      warehouseId: selectedStock?.warehouseId ?? warehouseId,
      quantity: String(formVals.qty),
      movementType: MovementType.transfer_out,
      referenceType: StockMovementRefType.internal_transfer,
      fromLocationId: activeLocation.id,
      toLocationQr: formVals.toLocationQr,
    })
  }, [
    activeLocation,
    create,
    form,
    message,
    mode,
    qrValues,
    selectedStock?.warehouseId,
    warehouseId,
  ])

  const addQrValue = () => {
    const value = qrInput.trim()
    if (!value) return
    if (qrValues.includes(value)) {
      message.warning('QR tersebut sudah ditambahkan')
      return
    }
    setQrValues((values) => [...values, value])
    setQrInput('')
  }

  return (
    <>
      <Button
        disabled={!activeLocation || availableStocks.length < 1}
        type="primary"
        icon={<ArrowRightLeftIcon size={18} />}
        onClick={() => setOpen(true)}
      >
        Transfer Internal
      </Button>
      <Modal
        title="Transfer Internal Stok"
        open={open}
        onCancel={() => {
          form.resetFields()
          setQrValues([])
          setQrInput('')
          setOpen(false)
        }}
        footer={
          <Button
            loading={isPending}
            onClick={handleTransfer}
            type="primary"
            icon={<ArrowRightLeftIcon size={18} />}
          >
            Transfer
          </Button>
        }
      >
        <Descriptions
          style={{ marginBottom: '1rem' }}
          size="small"
          items={[{ label: 'Dari Lokasi', children: activeLocation?.code }]}
        />
        <Form form={form} layout="vertical">
          <Space.Compact block style={{ marginBottom: 16 }}>
            <Button type={mode === 'qr' ? 'primary' : 'default'} onClick={() => setMode('qr')}>
              QR Bundle / PCS
            </Button>
            <Button
              type={mode === 'aggregate' ? 'primary' : 'default'}
              onClick={() => setMode('aggregate')}
            >
              Legacy Aggregate
            </Button>
          </Space.Compact>
          {mode === 'qr' ? (
            <>
              <Alert
                type="info"
                showIcon
                message="Scan QR bundle atau PCS. Bundle akan dipindahkan utuh; untuk memindahkan sebagian, split bundle terlebih dahulu."
                style={{ marginBottom: 16 }}
              />
              <Space.Compact block>
                <Input
                  value={qrInput}
                  placeholder="Scan / ketik QR bundle atau PCS"
                  onChange={(event) => setQrInput(event.target.value)}
                  onPressEnter={addQrValue}
                />
                <Button onClick={addQrValue}>Tambah</Button>
              </Space.Compact>
              <Space wrap style={{ margin: '12px 0' }}>
                {qrValues.map((value) => (
                  <Tag
                    key={value}
                    closable
                    onClose={() => setQrValues((values) => values.filter((item) => item !== value))}
                  >
                    {value}
                  </Tag>
                ))}
              </Space>
            </>
          ) : null}
          {mode === 'aggregate' ? (
            <>
              <Form.Item rules={[{ required: true }]} label="Produk" name="productId">
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Pilih produk"
                  options={availableStocks.map((stock) => {
                    const product = (stock as StockWithProduct).product
                    const productName = product?.name ?? stock.productId
                    return {
                      value: stock.productId,
                      label: `${productName} - stok ${Number(stock.quantity)}`,
                    }
                  })}
                  onChange={() => {
                    form.setFieldsValue({ qty: undefined })
                  }}
                />
              </Form.Item>
              <Form.Item
                rules={[{ required: true }, { type: 'number', min: 1, max: maxQty }]}
                label="Qty"
                name="qty"
              >
                <InputNumber disabled={!selectedStock} style={{ width: '100%' }} />
              </Form.Item>
            </>
          ) : null}
          <Form.Item rules={[{ required: true }]} label="QR Lokasi Tujuan" name="toLocationQr">
            <Input placeholder="Scan / ketik QR lokasi tujuan" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  activeLocation: WarehouseLocation | undefined
  stocks: StockWithProduct[]
}
