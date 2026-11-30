import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Col, Form, Modal, Row, Space, Upload } from 'antd'
import type { UploadFile, UploadProps } from 'antd'
import imageCompression from 'browser-image-compression'
import { Camera, Plus } from 'lucide-react'
import { useState } from 'react'
import { MoneyInput } from '~/components/input/money-input'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

type PhotoKey = 'frontImage' | 'sideImage' | 'backImage' | 'leftImage' | 'topImage' | 'bottomImage'

type AddItemForm = Record<PhotoKey, UploadFile[]> & {
  qty: number
  pricePerUnit: number
}

type Props = {
  purchaseId: string
  onSaved: PurchaseMutationCallback
}

const photoFields: Array<{ name: PhotoKey; label: string; required?: boolean }> = [
  { name: 'frontImage', label: 'Depan', required: true },
  { name: 'backImage', label: 'Belakang' },
  { name: 'leftImage', label: 'Kiri' },
  { name: 'sideImage', label: 'Kanan', required: true },
  { name: 'topImage', label: 'Atas' },
  { name: 'bottomImage', label: 'Bawah' },
]

const uploadProps: UploadProps = {
  beforeUpload: () => false,
  maxCount: 1,
  accept: 'image/*',
  capture: 'environment',
  listType: 'picture-card',
}

export function AddPurchaseItem({ purchaseId, onSaved }: Props) {
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<AddItemForm>()
  const { message } = useMessage()
  const upload = useMutation({
    mutationFn: async (values: AddItemForm) => {
      const files = await Promise.all(
        photoFields.map(async (field) => {
          const file = values[field.name]?.[0]?.originFileObj
          return file ? imageCompression(file, { maxSizeMB: 2, maxWidthOrHeight: 2200 }) : undefined
        })
      )
      const [front, back, left, side, top, bottom] = files
      if (!front || !side) throw new Error('Foto depan dan kanan wajib diisi')

      const data = new FormData()
      const payloads: Array<[PhotoKey, File | undefined]> = [
        ['frontImage', front],
        ['backImage', back],
        ['leftImage', left],
        ['sideImage', side],
        ['topImage', top],
        ['bottomImage', bottom],
      ]
      for (const [key, file] of payloads) {
        if (file) data.append(key, file)
      }
      data.append('qty', String(values.qty))
      data.append('pricePerUnit', String(values.pricePerUnit))
      return axiosIns.post(`/api/purchase-ai/${purchaseId}/items`, data)
    },
    onSuccess: () => {
      message.success('Foto diunggah dan masuk antrean AI')
      form.resetFields()
      setOpen(false)
      onSaved()
    },
    onError: (error) =>
      message.error(
        error instanceof Error && !('response' in error) ? error.message : getApiError(error)
      ),
  })

  return (
    <>
      <Button type="primary" icon={<Plus size={16} />} onClick={() => setOpen(true)}>
        Tambah Produk
      </Button>
      <Modal
        title="Foto produk — semua sisi"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={upload.isPending}
        okText="Upload & Analisis"
        width={900}
        destroyOnHidden
      >
        <Alert
          type="warning"
          showIcon
          title="Foto depan dan kanan wajib. Belakang, kiri, atas, dan bawah opsional — semakin lengkap, semakin akurat hasil AI."
          description="Letakkan penggaris Joyko 30 cm sejajar dengan produk pada setiap foto."
          style={{ marginBottom: 16 }}
        />
        <Form
          form={form}
          layout="vertical"
          initialValues={{ qty: 1, pricePerUnit: 0 }}
          onFinish={(values) => upload.mutate(values)}
        >
          <Row gutter={[16, 8]}>
            {photoFields.map((field) => (
              <Col xs={12} md={8} key={field.name}>
                <PhotoField {...field} />
              </Col>
            ))}
            <Col xs={12} md={8}>
              <Form.Item label="Qty" name="qty" rules={[{ required: true }]}>
                <MoneyInput min={1} precision={0} />
              </Form.Item>
            </Col>
            <Col xs={12} md={8}>
              <Form.Item label="Harga satuan" name="pricePerUnit" rules={[{ required: true }]}>
                <MoneyInput min={0} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

function PhotoField({
  name,
  label,
  required,
}: {
  name: PhotoKey
  label: string
  required?: boolean
}) {
  return (
    <Form.Item
      label={`${label}${required ? ' (wajib)' : ' (opsional)'}`}
      name={name}
      valuePropName="fileList"
      getValueFromEvent={(event) => event?.fileList}
      rules={
        required ? [{ required: true, message: `Foto ${label.toLowerCase()} wajib diisi.` }] : []
      }
    >
      <Upload {...uploadProps}>
        <Space orientation="vertical">
          <Camera size={20} />
          Ambil foto
        </Space>
      </Upload>
    </Form.Item>
  )
}
