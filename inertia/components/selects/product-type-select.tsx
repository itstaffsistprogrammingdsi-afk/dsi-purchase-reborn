import { Button, Col, Collapse, Form, Input, Modal, Row, Select, Space, Typography } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { ChevronDown, Plus, Save } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import { AxiosResponse } from 'axios'
import { ProductType } from '#types/model.type'

const { Text } = Typography

export function ProductTypeSelect({ value, onChange, onLabelChange }: Props) {
  const [search, setSearch] = useState<string>('')
  const [_val, _setVal] = useState<string | undefined>(value)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['product-types', search],
    queryFn: async () => {
      const response = await axiosIns.get<ProductType[]>('/api/product-types', {
        params: { search },
      })
      return response.data.map((d) => ({ value: d.id, label: `${d.name}` }))
    },
    placeholderData: [],
    // enabled: Boolean(search),
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-product-types', _val],
    queryFn: async () => {
      const response = await axiosIns.get<ProductType & {}>(`/api/product-types/${_val}`)
      return {
        value: response.data.id,
        label: response.data.name,
      }
    },
    enabled: Boolean(_val),
  })

  const mergedData = useMemo(() => {
    if (!selected) return data

    const exists = data.some((item) => item.value === selected.value)
    return exists ? data : [selected, ...data]
  }, [data, selected])

  const handleCreateSuccess = useCallback(
    (productType: ProductType) => {
      setSearch(productType.name)
      _setVal(productType.id)
      onChange?.(productType.id)
      onLabelChange?.(productType.name)
      refetch()
    },
    [onChange, onLabelChange, refetch]
  )

  const debouncedSearch = useDebounce((val: string) => {
    setSearch(val)
  }, 300)

  useEffect(() => {
    _setVal(value)
  }, [value])

  return (
    <Select
      showSearch={{ filterOption: false, onSearch: debouncedSearch }}
      value={_val}
      defaultActiveFirstOption={false}
      suffixIcon={null}
      onChange={(d) => {
        _setVal(d)
        onChange?.(d)
        const existing = data.find((e) => e.value == d)
        if (existing) {
          onLabelChange?.(existing.label)
        }
      }}
      notFoundContent={search && <span>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Ketik untuk mencari tipe produk ..."
      loading={isLoading}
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
    mutationFn: (payload) => axiosIns.post<ProductType>('/api/product-types', payload),
    ...basicApiOperationMsg('menyimpan', 'Tipe Produk', {
      onSuccess: (d: AxiosResponse<ProductType>) => {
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
          Buat Tipe Produk Baru
        </Button>
      </div>
      <Modal
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        title="Buat Tipe Produk Baru"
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
              <Collapse
                ghost
                expandIconPosition="end"
                expandIcon={({ isActive }) => (
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    style={{ transform: isActive ? 'rotate(180deg)' : undefined }}
                  />
                )}
                items={[
                  {
                    key: 'product-type-options',
                    label: <Text strong>Detail opsional</Text>,
                    children: (
                      <Form.Item label="Deskripsi" name={'description'}>
                        <Input.TextArea />
                      </Form.Item>
                    ),
                  },
                ]}
              />
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type NewFormProps = {
  onCreateSuccess: (productType: ProductType) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  onLabelChange?: (label: string) => void
}
