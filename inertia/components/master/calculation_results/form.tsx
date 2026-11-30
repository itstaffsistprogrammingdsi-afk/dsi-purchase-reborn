import { Button, Col, Form, Modal, Popconfirm, Row, Space } from 'antd'
import { Calculator, Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { masterName, masterUrl } from '.'
import { CalculationResult } from '#types/model.type'
import { CalculationOwner } from '#types/enum.type'
import { ProductSelect } from '~/components/selects/product-select'
import { CalcTemplateSelect } from '~/components/selects/calc-template-select'

export function FormPopup({ existingData, onClose }: Props) {
  const { basicOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<CalculationResult>()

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
    const payload: CalculationResult = {
      ...existingData,
      ...formVal,
      ownerType: CalculationOwner.products,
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
            <Link href={`/calculation-results/detail/${existingData?.id}`}>
              <Button
                disabled={!existingData}
                color="primary"
                variant="outlined"
                icon={<Calculator size={18} />}
              >
                Detail
              </Button>
            </Link>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form}>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Produk" name={'ownerId'} rules={[{ required: true }]}>
                <ProductSelect />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                label="Template Perhitungan"
                name={'templateId'}
                rules={[{ required: true }]}
              >
                <CalcTemplateSelect />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  existingData: CalculationResult | undefined
  onClose?: () => void
}
