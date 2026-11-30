import { Select } from 'antd'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { WarehouseLocation } from '#types/model.type'

export function WarehouseLocationSelect({ value, onChange, zoneId }: Props) {
  const [search, setSearch] = useState<string>('')

  const { data, isLoading } = useQuery({ queryKey: ['warehouses', search, zoneId],
    queryFn: async () => {
      const response = await axiosIns.get<WarehouseLocation[]>('/api/warehouse-locations', {
        params: { search, zoneId },
      })
      return response.data.map((d) => ({ value: d.id,
        label: `${d.code}`,
      }))
    },
    placeholderData: [],
    enabled: Boolean(zoneId),
  })

  const { data: selected } = useQuery({ queryKey: ['selected-warehouse-locations', value],
    queryFn: async () => {
      const response = await axiosIns.get<WarehouseLocation & {}>(
        `/api/warehouse-locations/${value}`
      )
      return {
        value: response.data.id,
        label: response.data.code,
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
      }}
      notFoundContent={search && <span>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Ketik untuk mencari gudang ..."
      loading={isLoading}
      style={{ width: '100%', minWidth: '14rem' }}
    />
  )
}

type Props = {
  value?: string | undefined
  onChange?: (value: string) => void
  zoneId?: string
}
