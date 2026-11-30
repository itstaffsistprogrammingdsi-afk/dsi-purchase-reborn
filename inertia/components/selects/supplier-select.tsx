import { Button, Col, Form, Input, Modal, Row, Select, Space } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { Supplier } from '#types/model.type'
import { useDebounce } from '~/hooks/use_debounce'
import { Plus, Save } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import { AxiosResponse } from 'axios'
import { CurrencySelect } from './currency-select'

export function SupplierSelect({ value, onChange, onLabelChange, allowClear = false }: Props) {
  const [search, setSearch] = useState<string>('')
  const [_val, _setVal] = useState<string | undefined>(value)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['suppliers', search],
    queryFn: async () => {
      const response = await axiosIns.get<Supplier[]>('/api/suppliers', {
        params: { search },
      })
      return response.data.map((d) => ({ value: d.id, label: `${d.name}`, ...d }))
    },
    placeholderData: [],
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-suppliers', _val],
    queryFn: async () => {
      const response = await axiosIns.get<Supplier & {}>(`/api/suppliers/${_val}`)
      return {
        value: response.data.id,
        label: response.data.name,
        ...response.data,
      }
    },
    enabled: Boolean(_val),
  })

  const mergedData = useMemo(() => {
    if (!selected) return data

    const exists = data.some((item) => item.value === selected.value)
    return exists ? data : [selected, ...data]
  }, [data, selected])

  const debouncedSearch = useDebounce((val: string) => {
    setSearch(val)
  }, 300)

  const handleCreateSuccess = useCallback(
    (supplier: Supplier) => {
      setSearch(supplier.name)
      _setVal(supplier.id)
      onChange?.(supplier.id)
      onLabelChange?.(supplier.name)
      refetch()
    },
    [onChange, onLabelChange, refetch]
  )

  useEffect(() => {
    _setVal(value)
  }, [value])

  return (
    <Select
      allowClear={allowClear}
      showSearch={{ filterOption: false, onSearch: debouncedSearch }}
      value={_val}
      defaultActiveFirstOption={false}
      suffixIcon={null}
      onChange={(d) => {
        _setVal(d)
        onChange?.(d)

        if (!d) {
          onLabelChange?.('')
          return
        }

        const existing = data.find((e) => e.value == d)
        if (existing) {
          onLabelChange?.(existing.label)
        }
      }}
      notFoundContent={search && <span style={{ color: 'red' }}>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Ketik untuk mencari supplier ..."
      loading={isLoading}
      style={{ width: '100%', minWidth: '14rem' }}
      popupRender={(menu) => (
        <>
          {menu}
          {data.length < 1 && <NewForm onCreateSuccess={handleCreateSuccess} />}
        </>
      )}
      optionRender={(option) => (
        <Space wrap>
          <span>{option.data.name}</span>
          <span>({option.data.code})</span>
        </Space>
      )}
    />
  )
}

function NewForm({ onCreateSuccess }: NewFormProps) {
  const [form] = Form.useForm()
  const [open, setOpen] = useState(false)
  const { basicApiOperationMsg } = useMessage()

  const { mutate } = useMutation({
    mutationFn: (payload) => axiosIns.post<Supplier>('/api/suppliers', payload),
    ...basicApiOperationMsg('menyimpan', 'Supplier', {
      onSuccess: (d: AxiosResponse<Supplier>) => {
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
        <Button type="primary" onClick={() => setOpen(true)} icon={<Plus size={18} />}>
          Buat Supplier Baru
        </Button>
      </div>
      <Modal
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        title="Buat Supplier Baru"
        footer={
          <Space>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form} initialValues={{ currency: 'CNY' }}>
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
            <Col span={24}>
              <Form.Item label="Alamat" name={'address'}>
                <Input.TextArea />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Kota" name={'city'}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Mata Uang" name={'currency'}>
                <CurrencySelect />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type NewFormProps = {
  onCreateSuccess: (supplier: Supplier) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value?: string) => void
  onLabelChange?: (label: string) => void
  allowClear?: boolean
}
