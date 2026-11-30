import { Form, Select, Button, Modal, Space, Row, Col, Input } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { Warehouse } from '#types/model.type'
import { WarehouseType } from '#types/enum.type'
import { useMessage } from '~/context/message_provider'
import { AxiosResponse } from 'axios'
import { Plus, Save } from 'lucide-react'

export function WarehouseSelect({
  value,
  onChange,
  onLabelChange,
  type,
  disabled,
  defaultFirst,
}: Props) {
  const [search, setSearch] = useState<string>('')
  const [_val, _setVal] = useState<string | undefined>(value)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['warehouses', search, type],
    queryFn: async () => {
      const response = await axiosIns.get<Warehouse[]>('/api/warehouses', {
        params: { search, type },
      })
      return response.data.map((d) => ({ value: d.id, label: `${d.name}` }))
    },
    placeholderData: [],
    // enabled: Boolean(search),
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-warehouses', value],
    queryFn: async () => {
      const response = await axiosIns.get<Warehouse & {}>(`/api/warehouses/${value}`)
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
    (p: Warehouse) => {
      _setVal(p.id)
      onChange?.(p.id)
      refetch()
    },
    [onChange, refetch]
  )

  useEffect(() => {
    if (defaultFirst && mergedData.length > 0) {
      const first = mergedData[0]
      onChange?.(first.value)
      onLabelChange?.(first.label)
    }
  }, [defaultFirst, mergedData, onChange, onLabelChange])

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
      placeholder="Ketik untuk mencari gudang ..."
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
    mutationFn: (payload: FormData) => axiosIns.post<Warehouse>('/api/warehouses', payload),
    ...basicApiOperationMsg('menyimpan', 'Gudang', {
      onSuccess: (d: AxiosResponse<Warehouse>) => {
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
          Buat Gudang Baru
        </Button>
      </div>
      <Modal
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        title="Buat Gudang Baru"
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
              <Form.Item label="Tipe" name={'type'} rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: WarehouseType.main, label: 'Gudang Utama' },
                    { value: WarehouseType.branch, label: 'Gudang Cabang' },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item label="Lokasi" name={'location'}>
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
  onCreateSuccess: (p: Warehouse) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  onLabelChange?: (label: string) => void
  type?: WarehouseType
  disabled?: boolean
  defaultFirst?: boolean
}
