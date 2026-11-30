import { Button, Form, Input, Select, Space } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { Plus } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import { AxiosResponse } from 'axios'
import { Person } from '#types/model.type'
import { PersonCategory } from '#types/enum.type'

export function PersonSelect({ value, onChange, onLabelChange, category }: Props) {
  const [search, setSearch] = useState<string>('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['persons', search, category],
    queryFn: async () => {
      const response = await axiosIns.get<Person[]>('/api/persons', {
        params: { search, category },
      })
      return response.data.map((d) => ({ value: d.id, label: `${d.name}` }))
    },
    placeholderData: [],
    enabled: Boolean(search),
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-persons', value],
    queryFn: async () => {
      const response = await axiosIns.get<Person & {}>(`/api/persons/${value}`)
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
    (name: string) => {
      setSearch(name)
      refetch()
    },
    [refetch]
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
      notFoundContent={search && <span>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Ketik untuk mencari ..."
      loading={isLoading}
      style={{ width: '100%', minWidth: '14rem' }}
      popupRender={(menu) => (
        <>
          {menu}
          {data.length < 1 && <NewForm onCreateSuccess={handleCreateSuccess} category={category} />}
        </>
      )}
    />
  )
}

function NewForm({ onCreateSuccess, category }: NewFormProps) {
  const [form] = Form.useForm()
  const { basicApiOperationMsg } = useMessage()

  const categoryName = category == PersonCategory.forwarder ? 'Forwarder' : 'PIC'

  const { mutate } = useMutation({
    mutationFn: (payload) =>
      axiosIns.post<Person>('/api/persons', payload, { params: { category } }),
    ...basicApiOperationMsg('menyimpan', categoryName, {
      onSuccess: (d: AxiosResponse<Person>) => {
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
          <Form.Item label={`Buat ${categoryName} baru?`} layout="vertical">
            <Space.Compact block>
              <Form.Item noStyle name={'name'} rules={[{ required: true }]}>
                <Input placeholder={`Nama ${categoryName}`} />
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
  category: PersonCategory
  onCreateSuccess: (name: string) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  onLabelChange?: (label: string) => void
  category: PersonCategory
}
