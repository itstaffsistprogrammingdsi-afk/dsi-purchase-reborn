import { Button, Col, Form, Input, Modal, Row, Select, Space } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { Plus, Save } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import { AxiosResponse } from 'axios'
import { Division } from '#types/model.type'

export function DivisionSelect({ value, onChange, onLabelChange, disabled }: Props) {
  const [search, setSearch] = useState<string>('')
  const [_val, _setVal] = useState<string | undefined>(value)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['divisions', search],
    queryFn: async () => {
      const response = await axiosIns.get<Division[]>('/api/divisions', {
        params: { search },
      })
      return response.data.map((d) => ({ value: d.id, label: `${d.name}` }))
    },
    placeholderData: [],
    // enabled: Boolean(search),
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-divisions', value],
    queryFn: async () => {
      const response = await axiosIns.get<Division & {}>(`/api/divisions/${value}`)
      return {
        value: response.data.id,
        label: response.data.name,
      }
    },
    enabled: Boolean(value),
  })

  const mergedData = useMemo(() => {
    if (!selected) return data

    const exists = data.some((item) => item.value === selected.value)
    return exists ? data : [selected, ...data]
  }, [data, selected])

  const handleCreateSuccess = useCallback(
    (p: Division) => {
      _setVal(p.id)
      onChange?.(p.id)
      refetch()
    },
    [onChange, refetch]
  )

  const debouncedSearch = useDebounce((val: string) => {
    setSearch(val)
  }, 300)

  return (
    <Select
      showSearch={{ filterOption: false, onSearch: debouncedSearch }}
      value={value}
      defaultActiveFirstOption={false}
      suffixIcon={null}
      onChange={(d) => {
        onChange?.(d)
        const existing = data.find((e) => e.value == d)
        if (existing) {
          onLabelChange?.(existing.label)
        }
      }}
      notFoundContent={search && <span style={{ color: 'red' }}>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Ketik untuk mencari divisi ..."
      loading={isLoading}
      disabled={disabled}
      style={{ width: '100%', minWidth: '14rem' }}
      popupRender={(menu) => (
        <>
          {menu}
          {data.length < 1 && <NewForm onCreateSuccess={handleCreateSuccess} />}
        </>
      )}
    />
  )
}

function NewForm({ onCreateSuccess }: NewFormProps) {
  const [form] = Form.useForm()
  const [open, setOpen] = useState(false)
  const { basicApiOperationMsg } = useMessage()

  const { mutate } = useMutation({
    mutationFn: (payload: FormData) => axiosIns.post<Division>('/api/divisions', payload),
    ...basicApiOperationMsg('menyimpan', 'Divisi', {
      onSuccess: (d: AxiosResponse<Division>) => {
        onCreateSuccess(d.data)
        setOpen(false)
        form.resetFields()
      },
    }),
  })

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()

    mutate(formVal)
  }, [form, mutate])

  return (
    <>
      <div style={{ padding: '0.8rem 0 0.8rem 0.8rem' }}>
        <Button
          type="primary"
          onClick={() => {
            setOpen(true)
          }}
          icon={<Plus size={18} />}
        >
          Buat Divisi Baru
        </Button>
      </div>
      <Modal
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        title="Buat Divisi Baru"
        footer={
          <Space>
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
              <Form.Item label="Kode" name={'code'} rules={[{ required: true }]}>
                <Input />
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

type NewFormProps = {
  onCreateSuccess: (p: Division) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  onLabelChange?: (label: string) => void
  disabled?: boolean
}
