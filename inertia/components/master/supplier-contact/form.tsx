import { Button, Col, Form, Input, message, Modal, Popconfirm, Row, Space } from 'antd'
import { Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { masterName, masterUrl, PageProps } from '.'
import { SupplierContact } from '#types/model.type'

export function FormPopup({ existingData, onClose }: Props) {
  const { basicOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<SupplierContact>()
  const { props } = usePage<PageProps>()
  const { supplier } = props

  const handleOpen = useCallback(() => {
    if (!supplier) {
      message.info('Mohon pilih supplier terlebih dahulu')
      return
    }
    setOpen(true)
  }, [supplier])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose?.()
  }, [form, onClose])

  const handleSave = useCallback(async () => {
    if (!supplier) {
      console.error('no data!')
      return
    }

    const formVal = await form.validateFields()
    const payload: SupplierContact = {
      ...existingData,
      ...formVal,
      supplierId: supplier.id,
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
  }, [existingData, form, handleClose, supplier])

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
        title={`${existingData ? 'Ubah' : 'Tambah'} ${masterName}: ${supplier?.name}`}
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
        <Form layout="vertical" form={form}>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Deskripsi" name={'description'}>
                <Input.TextArea />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Phone" name={'phone'}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  existingData: SupplierContact | undefined
  onClose?: () => void
}
