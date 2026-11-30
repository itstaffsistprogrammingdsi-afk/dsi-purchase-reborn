import type { Supplier } from '#types/model.type'
import { Select, Tag } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { Plus, Truck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'

/**
 * Satu combobox untuk supplier terdaftar DAN toko baru.
 * Nilai disimpan sebagai "id:<uuid>" atau "new:<nama toko>".
 * Backend Input Pembelian via Foto sudah mendukung `supplierId` maupun `supplierName`,
 * jadi tidak perlu endpoint baru.
 */
export function SupplierCombobox({ value, onChange, onPick, onSupplierLoaded, allowClear }: Props) {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce((val: string) => setSearch(val), 300)

  const { data = [], isFetching } = useQuery({
    queryKey: ['supplier-combobox', search],
    queryFn: async () =>
      (await axiosIns.get<Supplier[]>('/api/suppliers', { params: { search } })).data,
    placeholderData: (previous) => previous ?? [],
  })

  const selectedId = value?.startsWith('id:') ? value.slice(3) : undefined
  const { data: selected } = useQuery({
    queryKey: ['supplier-combobox-selected', selectedId],
    queryFn: async () => (await axiosIns.get<Supplier>(`/api/suppliers/${selectedId}`)).data,
    enabled: Boolean(selectedId),
  })

  useEffect(() => {
    if (selected) onSupplierLoaded?.(selected)
  }, [selected, onSupplierLoaded])

  const options = useMemo(() => {
    const rows = data.map((supplier) => ({
      value: `id:${supplier.id}`,
      label: supplier.name,
      supplier,
    }))

    if (selected && !rows.some((row) => row.value === `id:${selected.id}`)) {
      rows.unshift({ value: `id:${selected.id}`, label: selected.name, supplier: selected })
    }

    const typed = search.trim()
    const exact = data.some((supplier) => supplier.name.toLowerCase() === typed.toLowerCase())
    if (typed && !exact) {
      rows.push({
        value: `new:${typed}`,
        label: `Tambah "${typed}" sebagai supplier baru`,
        supplier: undefined,
      })
    }

    return rows
  }, [data, search, selected])

  return (
    <Select
      allowClear={allowClear}
      showSearch={{ filterOption: false, onSearch: debouncedSearch }}
      value={value}
      options={options}
      placeholder="Ketik nama supplier atau toko baru…"
      loading={isFetching}
      style={{ width: '100%' }}
      virtual={false}
      listHeight={280}
      placement="bottomLeft"
      popupMatchSelectWidth
      getPopupContainer={(trigger) =>
        (trigger.closest('.dsi-supplier-field') as HTMLElement | null) ?? document.body
      }
      notFoundContent={
        search.trim() ? null : (
          <span style={{ color: '#8a7a8b' }}>Ketik untuk mencari supplier.</span>
        )
      }
      onChange={(next?: string) => {
        onChange?.(next)
        const picked = options.find((option) => option.value === next)
        onPick?.({
          supplier: picked?.supplier,
          newName: next?.startsWith('new:') ? next.slice(4) : undefined,
        })
      }}
      optionRender={(option) => {
        const supplier = option.data.supplier as Supplier | undefined
        if (!supplier) {
          return (
            <span
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#533455' }}
            >
              <Plus size={16} />
              {option.data.label}
            </span>
          )
        }
        const isLocal = supplier.currency === 'IDR'
        return (
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingBlock: 2 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Truck size={16} color="#8a7a8b" />
              <span>{supplier.name}</span>
              {supplier.code && <Tag style={{ marginInlineEnd: 0 }}>{supplier.code}</Tag>}
              {supplier.city && (
                <span style={{ color: '#8a7a8b', fontSize: 12 }}>{supplier.city}</span>
              )}
            </span>
            <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4, paddingLeft: 24 }}>
              <Tag color={isLocal ? 'blue' : 'purple'} style={{ marginInlineEnd: 0 }}>
                {isLocal ? 'Lokal' : 'Impor'}
              </Tag>
              <Tag style={{ marginInlineEnd: 0 }}>{supplier.currency ?? 'IDR'}</Tag>
              <Tag style={{ marginInlineEnd: 0 }} title="Termin default; dapat diubah di form">
                Termin 30 hari
              </Tag>
            </span>
          </span>
        )
      }}
    />
  )
}

type Props = {
  value?: string
  onChange?: (value?: string) => void
  onPick?: (picked: { supplier?: Supplier; newName?: string }) => void
  onSupplierLoaded?: (supplier: Supplier) => void
  allowClear?: boolean
}
