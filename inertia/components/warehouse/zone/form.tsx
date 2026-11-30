import { WarehouseZoneType } from '#types/enum.type'
import { WarehouseZone } from '#types/model.type'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Col, Form, Input, Modal, Popconfirm, Row, Space, Tooltip } from 'antd'
import { Pencil, Plus, Save, Trash } from 'lucide-react'
import { useCallback, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
type Props = {
  warehouseId: string
  activeZone: WarehouseZone | undefined
  clearActiveZone: () => void
  canDrag: boolean
  canResize: boolean
  floorNumber: number
}

export function ZoneForm({
  warehouseId,
  activeZone,
  clearActiveZone,
  canDrag,
  canResize,
  floorNumber,
}: Props) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<WarehouseZone>()
  const queryClient = useQueryClient()
  const { basicApiOperationMsg } = useMessage()
  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
  }, [form])

  const { mutate: create } = useMutation({
    mutationFn: (p: WarehouseZone) => axiosIns.post(`/api/warehouses/${warehouseId}/zone`, p),
    ...basicApiOperationMsg('menyimpan', 'Zona', {
      onSuccess: () => {
        handleClose()
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
      },
    }),
  })

  const { mutate: update } = useMutation({
    mutationFn: (p: WarehouseZone) => axiosIns.put(`/api/warehouse-zones/${p.id}`, p),
    ...basicApiOperationMsg('menyimpan', 'Zona', {
      onSuccess: () => {
        handleClose()
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
      },
    }),
  })

  const { mutate: destroy } = useMutation({
    mutationFn: (id: string) => axiosIns.delete(`/api/warehouse-zones/${id}`),
    ...basicApiOperationMsg('menghapus', 'Zona', {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
      },
    }),
  })

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()
    const payload: WarehouseZone = {
      ...formVal,
      warehouseId,
      floorNumber,
    }

    if (activeZone) {
      update({ ...activeZone, ...payload })
    } else {
      create(payload)
    }
  }, [activeZone, create, form, update, warehouseId, floorNumber])

  const handleDelete = useCallback(async () => {
    if (!activeZone) {
      console.warn('no active zone')
      return
    }
    destroy(activeZone.id)
  }, [activeZone, destroy])

  return (
    <>
      <Space>
        <Popconfirm title="Hapus Zona/Layer?" onConfirm={handleDelete}>
          <Button
            color="danger"
            variant="outlined"
            icon={<Trash size={18} />}
            disabled={!activeZone || canDrag || canResize}
          />
        </Popconfirm>
        <Tooltip title="Edit Zona/Layer">
          <Button
            color="blue"
            variant="outlined"
            onClick={() => {
              if (activeZone) {
                setOpen(true)
                form.setFieldsValue(activeZone)
              }
            }}
            icon={<Pencil size={18} />}
            disabled={!activeZone || canDrag || canResize}
          />
        </Tooltip>
        <Tooltip title="Tambah Zona/Layer">
          <Button
            color="green"
            variant="outlined"
            onClick={() => {
              clearActiveZone()
              setOpen(true)
            }}
            icon={<Plus size={18} />}
            disabled={!warehouseId || canDrag || canResize}
          />
        </Tooltip>
      </Space>
      <Modal
        title="Tambah Layer"
        open={open}
        onCancel={handleClose}
        footer={
          <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
            Simpan
          </Button>
        }
      >
        <Form layout="vertical" form={form} initialValues={{ type: WarehouseZoneType.layer }}>
          <Form.Item hidden name={'type'}>
            <Input />
          </Form.Item>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            {/* <Col span={24}>
              <Form.Item label="Tipe" name={'type'} rules={[{ required: true }]}>
                <Select
                  style={{ width: '100%' }}
                  options={[
                    { value: WarehouseZoneType.rack, label: 'Rak' },
                    { value: WarehouseZoneType.layer, label: 'Layer' },
                    { value: WarehouseZoneType.aisle, label: 'Lorong' },
                    { value: WarehouseZoneType.floor, label: 'Lantai' },
                    { value: WarehouseZoneType.inbound, label: 'Inbound' },
                    { value: WarehouseZoneType.outbound, label: 'Outbound' },
                    { value: WarehouseZoneType.staging, label: 'Staging' },
                  ]}
                />
              </Form.Item>
            </Col> */}
            <Col span={24}>
              <Form.Item label="Kode" name={'code'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}
