import { Button, Col, Form, Input, Modal, Popconfirm, Row, Space } from 'antd'
import { Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { Supplier } from '#types/model.type'
import { masterName, masterUrl } from '.'
import { CurrencySelect } from '~/components/selects/currency-select'

export function FormPopup({ existingData, onClose }: Props) {
  const { basicOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<Supplier>()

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
    const payload: Supplier = {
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
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form} initialValues={{ currency: 'CNY' }}>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Kode" name={'code'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Deskripsi" name={'description'}>
                <Input.TextArea />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Alamat" name={'address'}>
                <Input.TextArea />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Kota" name={'city'}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Mata Uang" name={'currency'}>
                <CurrencySelect />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  existingData: Supplier | undefined
  onClose?: () => void
}
