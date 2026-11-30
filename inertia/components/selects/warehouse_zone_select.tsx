import { Select } from 'antd'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { WarehouseZone } from '#types/model.type'

export function WarehouseZoneSelect({ value, onChange, warehouseId }: Props) {
  const [search, setSearch] = useState<string>('')

  const { data, isLoading } = useQuery({ queryKey: ['warehouses', search, warehouseId],
    queryFn: async () => {
      const response = await axiosIns.get<WarehouseZone[]>('/api/warehouse-zones', {
        params: { search, warehouseId },
      })
      return response.data.map((d) => ({ value: d.id,
        label: `${d.name}`,
      }))
    },
    placeholderData: [],
    enabled: Boolean(warehouseId),
  })

  const { data: selected } = useQuery({ queryKey: ['selected-warehouse-zones', value],
    queryFn: async () => {
      const response = await axiosIns.get<WarehouseZone & {}>(`/api/warehouse-zones/${value}`)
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
  warehouseId?: string
}
