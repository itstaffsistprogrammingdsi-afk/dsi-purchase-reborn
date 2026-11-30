import { Button, Col, Form, InputNumber, Modal, Popconfirm, Row, Select, Space } from 'antd'
import { Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { masterName, masterUrl } from '.'
import { CalculationOperandType } from '#types/enum.type'
import { MoneyInput } from '~/components/input/money-input'
import { CalculationOperand } from '#types/model.type'
import { CalcItemSelect } from '~/components/selects/calc-item-select'

export function FormPopup({ existingData, onClose }: Props) {
  const { basicOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<CalculationOperand>()
  const operandType = Form.useWatch('operandType', form)
  const { templateId, itemId } = usePage<{ templateId: string; itemId: string }>().props

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose?.()
  }, [form, onClose])

  const handleSave = useCallback(async () => {
    if (!itemId) {
      console.error('No item id')
      return
    }

    const formVal = await form.validateFields()
    const payload: CalculationOperand = {
      ...existingData,
      ...formVal,
      itemId,
    }
    if (existingData) {
      router.put(
        `${masterUrl}/${existingData.id}?template_id=${templateId}&item_id=${itemId}`,
        payload,
        {
          ...basicOperationMsg('update', masterName, {
            onSuccess: () => {
              handleClose()
            },
          }),
        }
      )
    } else {
      router.post(`${masterUrl}?template_id=${templateId}&item_id=${itemId}`, payload, {
        ...basicOperationMsg('menyimpan', masterName, {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    }
  }, [form, handleClose, existingData, itemId, templateId])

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

  const canRef = useMemo((): boolean => {
    if (operandType === CalculationOperandType.item) return true
    return false
  }, [operandType])

  const canFixedValue = useMemo((): boolean => {
    if (operandType === CalculationOperandType.fixed) return true
    return false
  }, [operandType])

  const canPercentageValue = useMemo((): boolean => {
    if (operandType === CalculationOperandType.percentage) return true
    return false
  }, [operandType])

  const handleValuesChange = useCallback(
    (c: Partial<CalculationOperand>, _: Partial<CalculationOperand>) => {
      if (c.operandType) {
        form.resetFields(['operandRef', 'fixedValue', 'percentageValue'])
      }
    },
    [form]
  )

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
        disabled={!itemId}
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
        <Form
          layout="vertical"
          form={form}
          initialValues={{ version: 1, isActive: true }}
          onValuesChange={handleValuesChange}
        >
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={12}>
              <Form.Item label="Tipe" name={'operandType'} rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Nilai Tetap', value: CalculationOperandType.fixed },
                    {
                      label: 'Nilai Persentase',
                      value: CalculationOperandType.percentage,
                    },
                    { label: 'Referensi Item', value: CalculationOperandType.item },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Referensi Item Lain" name={'operandRef'}>
                <CalcItemSelect disabled={!canRef} templateId={templateId} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Nilai Tetap" name={'fixedValue'}>
                <MoneyInput disabled={!canFixedValue} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Nilai Persen (%)" name={'percentageValue'}>
                <InputNumber disabled={!canPercentageValue} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Posisi" name={'position'} rules={[{ required: true }]}>
                <InputNumber />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  existingData: CalculationOperand | undefined
  onClose?: () => void
}
