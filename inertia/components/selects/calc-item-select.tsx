import { Select } from 'antd'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { CalculationItem } from '#types/model.type'

export function CalcItemSelect({ value, onChange, onLabelChange, templateId, disabled }: Props) {
  const [search, setSearch] = useState<string>('')

  const { data, isLoading } = useQuery({ queryKey: ['calculation-items', search, templateId],
    queryFn: async () => {
      const response = await axiosIns.get<CalculationItem[]>('/api/calculation-items', {
        params: { search, templateId },
      })
      return response.data.map((d) => ({ value: d.id,
        label: `${d.name} (${d.code})`,
      }))
    },
    placeholderData: [],
  })

  const { data: selected } = useQuery({ queryKey: ['selected-calculation-items', value],
    queryFn: async () => {
      const response = await axiosIns.get<CalculationItem & {}>(`/api/calculation-items/${value}`)
      return {
        value: response.data.id,
        label: `${response.data.name} (${response.data.code})`,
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
      placeholder="Ketik untuk mencari Item Kalkulasi ..."
      loading={isLoading}
      style={{ width: '100%', minWidth: '14rem' }}
      disabled={disabled}
    />
  )
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  onLabelChange?: (label: string) => void
  templateId?: string | undefined
  disabled?: boolean
}
