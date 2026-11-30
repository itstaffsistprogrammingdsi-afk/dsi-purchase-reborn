import { Button, Form, Input, Select, Space } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { Plus } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import { AxiosResponse } from 'axios'
import { Unit } from '#types/model.type'

export function UnitSelect({ value, onChange, onLabelChange }: Props) {
  const [search, setSearch] = useState<string>('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['units', search],
    queryFn: async () => {
      const response = await axiosIns.get<Unit[]>('/api/product-units', {
        params: { search },
      })
      return response.data.map((d) => ({ value: d.id, label: `${d.name}` }))
    },
    placeholderData: [],
    // enabled: Boolean(search),
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-units', value],
    queryFn: async () => {
      const response = await axiosIns.get<Unit & {}>(`/api/product-units/${value}`)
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

  const debouncedSearch = useDebounce((val: string) => {
    setSearch(val)
  }, 300)

  const handleCreateSuccess = useCallback(
    (name: string) => {
      setSearch(name)
      refetch()
    },
    [refetch]
  )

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
      notFoundContent={search && <span>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Ketik untuk mencari satuan ..."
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
  const { basicApiOperationMsg } = useMessage()

  const { mutate } = useMutation({
    mutationFn: (payload) => axiosIns.post<Unit>('/api/product-units', payload),
    ...basicApiOperationMsg('menyimpan', 'Unit', {
      onSuccess: (d: AxiosResponse<Unit>) => {
        onCreateSuccess(d.data.name)
      },
    }),
  })

  const handleCreate = useCallback(async () => {
    const formVal = await form.validateFields()
    mutate(formVal)
  }, [form, mutate])

  return (
    <>
      <div style={{ padding: '0 0.8rem' }}>
        <Form form={form}>
          <Form.Item label="Buat satuan baru?" layout="vertical">
            <Space.Compact block>
              <Form.Item noStyle name={'name'} rules={[{ required: true }]}>
                <Input placeholder="Nama satuan" />
              </Form.Item>
              <Button onClick={handleCreate} icon={<Plus size={18} />} type="primary" />
            </Space.Compact>
          </Form.Item>
        </Form>
      </div>
    </>
  )
}

type NewFormProps = {
  onCreateSuccess: (name: string) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  onLabelChange?: (label: string) => void
}
