import { Button, Descriptions, Form, Modal } from 'antd'
import { DownloadIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { WarehouseSelect } from '../selects/warehouse-select'
import { MovementType, StockMovementRefType, WarehouseType } from '#types/enum.type'
import { WarehouseZoneSelect } from '../selects/warehouse_zone_select'
import { WarehouseLocationSelect } from '../selects/warehouse_location_select'
import { PurchaseDetailRecord } from './purchase-tracking'
import { useMutation } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { StockMovement } from '#types/model.type'
import { router } from '@inertiajs/react'

type Props = {
  purchaseDetail: PurchaseDetailRecord
}

type FormType = {
  warehouseId: string
  warehouseZoneId: string
  warehouseLocationId: string
}

export function InboundForm({ purchaseDetail: d }: Props) {
  const { basicApiOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<FormType>()
  const warehouseId = Form.useWatch('warehouseId', form)
  const warehouseZoneId = Form.useWatch('warehouseZoneId', form)

  const { mutate: create } = useMutation({ mutationFn: (p: Partial<StockMovement>) => axiosIns.post('/api/stock-movements', p),
    ...basicApiOperationMsg('menyimpan', 'Stok', {
      onSuccess: () => {
        setOpen(false)
        form.resetFields()
        router.reload()
      },
    }),
  })

  const handleInbound = useCallback(async () => {
    const formVals = await form.validateFields()

    create({ productId: d.productId,
      warehouseId: formVals.warehouseId,
      quantity: String(d.qty),
      movementType: MovementType.purchase_in,
      referenceType: StockMovementRefType.purchase_detail,
      referenceId: d.id,
      toLocationId: formVals.warehouseLocationId,
    })
  }, [create, d.id, d.productId, d.qty, form])

  if (d.hasStockMovement) {
    return <></>
  }

  return (
    <>
      <Button
        icon={<DownloadIcon size={18} />}
        onClick={() => {
          setOpen(true)
        }}
      />

      <Modal
        title="Inbound ke Gudang Pusat"
        open={open}
        onCancel={() => {
          form.resetFields()
          setOpen(false)
        }}
        footer={
          <Button onClick={handleInbound} type="primary" icon={<DownloadIcon size={18} />}>
            Inbound
          </Button>
        }
      >
        <Descriptions
          style={{ marginBottom: '1rem' }}
          items={[
            { label: 'Batch', children: d.purchase.batchNumber },
            { label: 'Produk', children: d.product.name },
            { label: 'Qty', children: d.qty },
          ]}
        />
        <Form form={form} layout="vertical">
          <Form.Item rules={[{ required: true }]} label="Gudang Pusat" name={'warehouseId'}>
            <WarehouseSelect type={WarehouseType.main} />
          </Form.Item>
          <Form.Item
            rules={[{ required: true }]}
            label="Zona/Layer Gudang"
            name={'warehouseZoneId'}
          >
            <WarehouseZoneSelect warehouseId={warehouseId} />
          </Form.Item>
          <Form.Item
            rules={[{ required: true }]}
            label="Lokasi Penyimpanan Gudang"
            name={'warehouseLocationId'}
          >
            <WarehouseLocationSelect zoneId={warehouseZoneId} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
