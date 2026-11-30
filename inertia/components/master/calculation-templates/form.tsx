import { Button, Col, Form, Input, InputNumber, Modal, Popconfirm, Row, Space, Switch } from 'antd'
import { Plus, Save, Tally5, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { masterName, masterUrl } from '.'
import { CalculationTemplate } from '#types/model.type'

export function FormPopup({ existingData, onClose }: Props) {
  const { basicOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<CalculationTemplate>()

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
    const payload: CalculationTemplate = {
      ...existingData,
      ...formVal,
    }
    if (existingData) {
      router.put(`${masterUrl}/${existingData.id}`, payload, {
        ...basicOperationMsg('update', masterName, {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    } else {
      router.post(masterUrl, payload, {
        ...basicOperationMsg('menyimpan', masterName, {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    }
  }, [form, handleClose, existingData])

  const handleDelete = useCallback(() => {
    if (!existingData) {
      console.error('no data!')
      return
    }

    router.delete(`${masterUrl}/${existingData.id}`, {
      ...basicOperationMsg('menghapus', masterName, {
        onSuccess: () => {
          handleClose()
        },
      }),
    })
  }, [existingData, handleClose])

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
        Tambah {masterName}
      </Button>
      <Modal
        title={existingData ? `Ubah ${masterName}` : `Tambah ${masterName}`}
        open={open}
        onCancel={handleClose}
        footer={
          <Space>
            <Popconfirm
              title="Hapus data ini?"
              onConfirm={handleDelete}
              okText="Ya"
              cancelText="Tidak"
            >
              <Button danger icon={<Trash2 size={18} />}>
                Hapus
              </Button>
            </Popconfirm>
            <Link href="/master/calculation-items" data={{ template_id: existingData?.id }}>
              <Button
                disabled={!existingData}
                color="primary"
                variant="outlined"
                icon={<Tally5 size={18} />}
              >
                Items
              </Button>
            </Link>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form} initialValues={{ version: 1, isActive: true }}>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Versi" name={'version'}>
                <InputNumber />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Aktif?" name={'isActive'}>
                <Switch />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Deskripsi" name={'description'}>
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
  existingData: CalculationTemplate | undefined
  onClose?: () => void
}
