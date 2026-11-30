import type { WarehouseLocation } from '#types/model.type'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Space,
  Tooltip,
} from 'antd'
import { Pencil, Plus, Save, Trash } from 'lucide-react'
import { useCallback, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { calculateLocationCapacity, formatCbm } from './capacity'

type Props = {
  zoneId: string
  clearActiveLocation: () => void
  activeLocation: WarehouseLocation | undefined
  canDrag: boolean
  canResize: boolean
  warehouseId: string | undefined
}

export function LocationForm({
  zoneId,
  clearActiveLocation,
  activeLocation,
  canDrag,
  canResize,
  warehouseId,
}: Props) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<WarehouseLocation>()
  const lengthCm = Form.useWatch('lengthCm', form)
  const widthCm = Form.useWatch('widthCm', form)
  const heightCm = Form.useWatch('heightCm', form)
  const queryClient = useQueryClient()
  const { basicApiOperationMsg } = useMessage()
  const capacityCbm = calculateLocationCapacity({ lengthCm, widthCm, heightCm })

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
  }, [form])

  const { mutate: create } = useMutation({
    mutationFn: (p: WarehouseLocation) => axiosIns.post(`/api/warehouse-locations`, p),
    ...basicApiOperationMsg('menyimpan', 'Lokasi', {
      onSuccess: () => {
        handleClose()
        queryClient.invalidateQueries({ queryKey: ['warehouse_locations', zoneId] })
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
      },
    }),
  })

  const { mutate: update } = useMutation({
    mutationFn: (p: WarehouseLocation) => axiosIns.put(`/api/warehouse-locations/${p.id}`, p),
    ...basicApiOperationMsg('menyimpan', 'Zona', {
      onSuccess: () => {
        handleClose()
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
        queryClient.invalidateQueries({ queryKey: ['warehouse_locations', zoneId] })
      },
    }),
  })

  const { mutate: destroy } = useMutation({
    mutationFn: (id: string) => axiosIns.delete(`/api/warehouse-locations/${id}`),
    ...basicApiOperationMsg('menghapus', 'Zona', {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['warehouse_locations', zoneId] })
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
      },
    }),
  })

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()
    const dimensions = [formVal.lengthCm, formVal.widthCm, formVal.heightCm]
    const hasAnyDimension = dimensions.some((value) => Number(value ?? 0) > 0)
    const hasCompleteDimensions = dimensions.every((value) => Number(value ?? 0) > 0)

    if (hasAnyDimension && !hasCompleteDimensions) {
      form.setFields(
        (['lengthCm', 'widthCm', 'heightCm'] as const).map((name) => ({
          name,
          errors: ['Lengkapi panjang, lebar, dan tinggi untuk menghitung kapasitas.'],
        }))
      )
      return
    }

    const payload: WarehouseLocation = {
      ...formVal,
      zoneId,
    }

    if (activeLocation) {
      update({ ...activeLocation, ...payload })
    } else {
      create(payload)
    }
  }, [activeLocation, create, form, update, zoneId])

  const handleDelete = useCallback(async () => {
    if (!activeLocation) {
      console.warn('no active location')
      return
    }
    destroy(activeLocation.id)
  }, [destroy, activeLocation])

  return (
    <>
      <Space>
        <Popconfirm title="Hapus Lokasi?" onConfirm={handleDelete}>
          <Button
            color="danger"
            variant="outlined"
            icon={<Trash size={18} />}
            disabled={!activeLocation || canDrag || canResize}
          />
        </Popconfirm>
        <Tooltip title="Edit Lokasi">
          <Button
            color="blue"
            variant="outlined"
            onClick={() => {
              if (activeLocation) {
                setOpen(true)
                form.setFieldsValue(activeLocation)
              }
            }}
            icon={<Pencil size={18} />}
            disabled={!activeLocation || canDrag || canResize}
          />
        </Tooltip>
        <Tooltip title="Tambah Lokasi">
          <Button
            color="green"
            variant="outlined"
            disabled={!zoneId || canDrag || canResize}
            onClick={() => {
              clearActiveLocation()
              setOpen(true)
            }}
            icon={<Plus size={18} />}
          />
        </Tooltip>
      </Space>
      <Modal
        title={activeLocation ? 'Edit Lokasi' : 'Tambah Lokasi'}
        open={open}
        onCancel={handleClose}
        width={640}
        footer={
          <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
            Simpan
          </Button>
        }
      >
        <Form layout="vertical" form={form}>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Kode" name={'code'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Maksimum Qty" name={'maxQuantity'}>
                <InputNumber min={0} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Alert
                type={capacityCbm > 0 ? 'success' : 'info'}
                showIcon
                title="Dimensi fisik lokasi"
                description={
                  capacityCbm > 0
                    ? `Kapasitas volume lokasi: ${formatCbm(capacityCbm)}`
                    : 'Isi panjang, lebar, dan tinggi untuk menghitung kapasitas CBM.'
                }
                style={{ marginBottom: 16 }}
              />
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Panjang Fisik" name="lengthCm">
                <InputNumber
                  min={0}
                  precision={2}
                  addonAfter="cm"
                  placeholder="0"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Lebar Fisik" name="widthCm">
                <InputNumber
                  min={0}
                  precision={2}
                  addonAfter="cm"
                  placeholder="0"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Tinggi Fisik" name="heightCm">
                <InputNumber
                  min={0}
                  precision={2}
                  addonAfter="cm"
                  placeholder="0"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}
