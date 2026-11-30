import {
  Button,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
} from 'antd'
import { Parentheses, Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
// import { basicOperationMsg } from '~/helpers/common.helper'
import { masterName, masterUrl } from '.'
import { CalculationItemOperator, CalculationItemType } from '#types/enum.type'
import { MoneyInput } from '~/components/input/money-input'
import { CalculationItem } from '#types/model.type'
import { CalcItemSelect } from '~/components/selects/calc-item-select'
import { CalcTemplateSelect } from '~/components/selects/calc-template-select'
import { useMessage } from '~/context/message_provider'

export function FormPopup({ existingData, onClose }: Props) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<CalculationItem>()
  const calcType = Form.useWatch('calcType', form)
  const { templateId } = usePage<{ templateId: string }>().props
  const { basicOperationMsg } = useMessage()

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose?.()
  }, [form, onClose])

  const handleSave = useCallback(async () => {
    if (!templateId) {
      console.error('No template id')
      return
    }

    const formVal = await form.validateFields()
    const payload: CalculationItem = {
      ...existingData,
      ...formVal,
      templateId,
      operator: formVal.operator ?? null,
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
  }, [basicOperationMsg, existingData, form, handleClose, templateId])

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
  }, [basicOperationMsg, existingData, handleClose])

  const canOperator = useMemo((): boolean => {
    if (calcType === CalculationItemType.aggregate) return true
    if (calcType === CalculationItemType.formula) return true
    return false
  }, [calcType])

  const canFixedValue = useMemo((): boolean => {
    if (calcType === CalculationItemType.fixed_value) return true
    return false
  }, [calcType])

  const canPercentageValue = useMemo((): boolean => {
    if (calcType === CalculationItemType.percentage_value) return true
    return false
  }, [calcType])

  const canCalcResRef = useMemo((): boolean => {
    if (calcType === CalculationItemType.calc_result) return true
    return false
  }, [calcType])

  const handleValuesChange = useCallback(
    (c: Partial<CalculationItem>, _: Partial<CalculationItem>) => {
      if (c.calcType) {
        form.resetFields(['operator', 'fixedValue', 'percentageValue'])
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
        disabled={!templateId}
      >
        Tambah {masterName}
      </Button>
      <Modal
        title={existingData ? `Ubah ${masterName}` : `Tambah ${masterName}`}
        open={open}
        onCancel={handleClose}
        width={'70%'}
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
            <Link
              href="/master/calculation-operands"
              data={{ template_id: existingData?.templateId, item_id: existingData?.id }}
            >
              <Button
                disabled={!existingData}
                color="primary"
                variant="outlined"
                icon={<Parentheses size={18} />}
              >
                Operand
              </Button>
            </Link>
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
            <Col span={6}>
              <Form.Item label="Code" name={'code'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Tipe Kalkulasi" name={'calcType'} rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: 'Nilai Tetap', value: CalculationItemType.fixed_value },
                    { label: 'Nilai Persentase', value: CalculationItemType.percentage_value },
                    { label: 'Input Nilai Tetap', value: CalculationItemType.fixed_input },
                    {
                      label: 'Input Nilai Persentase',
                      value: CalculationItemType.percentage_input,
                    },
                    { label: 'Formula', value: CalculationItemType.formula },
                    { label: 'Aggregate', value: CalculationItemType.aggregate },
                    {
                      label: 'Referensi Hasil Kalkulasi Lain',
                      value: CalculationItemType.calc_result,
                    },
                    {
                      label: 'Display Group',
                      value: CalculationItemType.group_display,
                    },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Operator" name={'operator'}>
                <Select
                  disabled={!canOperator}
                  options={[
                    { label: 'Tambah (+)', value: CalculationItemOperator.addition },
                    { label: 'Kurang (-)', value: CalculationItemOperator.subtraction },
                    { label: 'Kali (*)', value: CalculationItemOperator.multiplication },
                    { label: 'Bagi (/)', value: CalculationItemOperator.division },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Space wrap>
                <Form.Item label="Nilai Tetap" name={'fixedValue'}>
                  <MoneyInput disabled={!canFixedValue} />
                </Form.Item>
                <Form.Item label="Nilai Persen (%)" name={'percentageValue'}>
                  <InputNumber disabled={!canPercentageValue} />
                </Form.Item>
                <Form.Item label="Hasil Kalkulasi Template Lain" name={'templateRefId'}>
                  <CalcTemplateSelect disabled={!canCalcResRef} />
                </Form.Item>
                <Form.Item label="Parent" name={'parentId'}>
                  <CalcItemSelect templateId={templateId} />
                </Form.Item>
                <Form.Item label="Hasil Akhir" name={'isResult'}>
                  <Switch />
                </Form.Item>
                <Form.Item label="Nomor Urut" name={'orderIndex'} rules={[{ required: true }]}>
                  <InputNumber />
                </Form.Item>
              </Space>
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
  existingData: CalculationItem | undefined
  onClose?: () => void
}
