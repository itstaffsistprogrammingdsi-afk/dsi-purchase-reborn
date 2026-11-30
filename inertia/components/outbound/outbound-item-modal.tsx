import { Outbound } from '#types/model.type'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Form, Input, InputNumber, Modal, Space } from 'antd'
import { Save } from 'lucide-react'
import { useCallback } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { ProductSelect } from '../selects/product-select'

type AddItemForm = {
  productId: string
  plannedQty?: number
  varianceReason?: string
  notes?: string
}

type Props = {
  open: boolean
  outboundId?: string
  onCancel: () => void
  onSaved: () => void
}

export function OutboundItemModal({ open, outboundId, onCancel, onSaved }: Props) {
  const { basicApiOperationMsg } = useMessage()
  const [form] = Form.useForm<AddItemForm>()
  const queryClient = useQueryClient()

  const { mutate: addItem, isPending: loading } = useMutation({ mutationFn: (payload: AddItemForm) =>
      axiosIns.post<Outbound>(`/api/outbounds/${outboundId}/items`, payload),
    ...basicApiOperationMsg('menambah', 'item outbound', {
      onSuccess: () => {
        form.resetFields()
        queryClient.invalidateQueries({ queryKey: ['outbounds'] })
        if (outboundId) {
          queryClient.invalidateQueries({ queryKey: ['outbounds', outboundId] })
        }
        onSaved()
      },
    }),
  })

  const handleSave = useCallback(async () => {
    const values = await form.validateFields()
    addItem(values)
  }, [addItem, form])

  return (
    <Modal
      destroyOnHidden
      open={open}
      title="Tambah Item Tanpa PR"
      onCancel={onCancel}
      footer={
        <Space>
          <Button onClick={onCancel}>Batal</Button>
          <Button type="primary" icon={<Save size={16} />} loading={loading} onClick={handleSave}>
            Simpan
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item label="Produk" name="productId" rules={[{ required: true }]}>
          <ProductSelect />
        </Form.Item>
        <Form.Item label="Rencana Qty" name="plannedQty" rules={[{ type: 'number', min: 0 }]}>
          <InputNumber min={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          label="Alasan"
          name="varianceReason"
          rules={[{ required: true, message: 'Alasan wajib untuk item tanpa PR' }]}
        >
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item label="Catatan" name="notes">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
