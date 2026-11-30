import { Button, Col, Form, Input, Modal, Row, Select, Space } from 'antd'
import { Plus, Save } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { LocationType } from '#types/enum.type'
import { Location } from '#types/model.type'

export function LocationForm({ existingData, onClose }: Props) {
  const { basicOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<Location>()

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose?.()
  }, [form, onClose])

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()
    const payload: Location = {
      ...existingData,
      ...formVal,
    }
    if (existingData) {
      router.put(`/master/locations/${existingData.id}`, payload, {
        ...basicOperationMsg('update', 'Lokasi', {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    } else {
      router.post('/master/locations', payload, {
        ...basicOperationMsg('menyimpan', 'Lokasi', {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    }
  }, [form, handleClose, existingData])

  useEffect(() => {
    if (existingData) {
      handleOpen()
      form.setFieldsValue(existingData)
    }
  }, [existingData, form, handleOpen])

  return (
    <>
      <Button
        onClick={handleOpen}
        variant="outlined"
        color="primary"
        type="primary"
        icon={<Plus size={16} />}
      >
        Tambah Lokasi
      </Button>
      <Modal
        title="Tambah Lokasi"
        open={open}
        onCancel={handleClose}
        footer={
          <Space>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form}>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={12}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Tipe Lokasi" name={'type'} rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Import Movement', value: LocationType.import_movement },
                    { label: 'Local Movement', value: LocationType.local_movement },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Alamat" name={'address'}>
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
  existingData: Location | undefined
  onClose?: () => void
}
