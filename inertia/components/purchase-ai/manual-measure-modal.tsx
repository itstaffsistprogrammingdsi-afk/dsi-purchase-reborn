import { Button, Form, InputNumber, Modal, Space } from 'antd'
import { useEffect } from 'react'

export type ManualMeasurementValues = {
  lengthCm: number
  widthCm: number
  heightCm: number
}

type Props = {
  open: boolean
  initialValues?: Partial<ManualMeasurementValues>
  saving?: boolean
  onCancel: () => void
  onSave: (values: ManualMeasurementValues) => void
}

export function ManualMeasureModal({ open, initialValues, saving, onCancel, onSave }: Props) {
  const [form] = Form.useForm<ManualMeasurementValues>()

  useEffect(() => {
    if (open) form.setFieldsValue(initialValues as ManualMeasurementValues)
  }, [open, initialValues, form])

  return (
    <Modal
      open={open}
      title="Input ukuran manual"
      onCancel={onCancel}
      destroyOnHidden
      footer={
        <Space>
          <Button onClick={onCancel}>Batal</Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            Simpan ukuran
          </Button>
        </Space>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values) => onSave(values)}
        initialValues={{ lengthCm: 0, widthCm: 0, heightCm: 0 }}
      >
        <Space orientation="vertical" size={8} style={{ width: '100%' }}>
          {(['lengthCm', 'widthCm', 'heightCm'] as const).map((name, index) => (
            <Form.Item
              key={name}
              label={['Panjang', 'Lebar', 'Tinggi'][index]}
              name={name}
              rules={[
                { required: true, message: 'Isi ukuran.' },
                { type: 'number', min: 0.1, message: 'Ukuran harus lebih dari 0 cm.' },
              ]}
            >
              <InputNumber
                min={0.1}
                max={1000}
                step={0.1}
                addonAfter="cm"
                style={{ width: '100%' }}
              />
            </Form.Item>
          ))}
        </Space>
      </Form>
    </Modal>
  )
}
