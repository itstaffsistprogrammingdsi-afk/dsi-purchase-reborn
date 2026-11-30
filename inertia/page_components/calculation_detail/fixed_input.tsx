import { Button, Form, InputNumber, Modal, Space } from 'antd'
import { Edit, Save } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { SaveCalcInputReq } from '#types/request.type'
import { useMessage } from '~/context/message_provider'
import { CalculationOwner } from '#types/enum.type'
import { CalculationInput } from '#types/model.type'
import { router } from '@inertiajs/react'

export function FixedInput({ itemId, ownerId, ownerType, onClose }: Props) {
  const { basicApiOperationMsg } = useMessage()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm<{ value: number }>()

  const handleOpen = useCallback(() => {
    setOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose?.()
  }, [form, onClose])

  const { data, refetch } = useQuery({ queryKey: ['calc-input', itemId, ownerId],
    queryFn: () =>
      axiosIns.get<CalculationInput | null>(`/api/calculation-inputs/${ownerId}/${itemId}`),
  })

  const { mutate: save } = useMutation({ mutationFn: (p: SaveCalcInputReq) => axiosIns.post('/api/calculation-inputs', p),
    ...basicApiOperationMsg('menyimpan', 'Input', {
      onSuccess: () => {
        handleClose()
        refetch()
        router.reload()
      },
    }),
  })

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()
    save({ itemId, ownerId, ownerType, value: formVal.value })
  }, [form, itemId, ownerId, save, ownerType])

  return (
    <>
      <Space vertical>
        {data?.data?.value ?? <span style={{ color: 'red' }}>Belum input</span>}
        <Button
          onClick={handleOpen}
          variant="outlined"
          color="primary"
          type="primary"
          icon={<Edit size={16} />}
        />
      </Space>
      <Modal
        title="Fixed Input"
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
        <Form layout="vertical" form={form} initialValues={{ value: data?.data?.value }}>
          <Form.Item label="Fixed Input" name={'value'} rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  ownerId: string
  itemId: string
  ownerType: CalculationOwner
  onClose?: () => void
}
