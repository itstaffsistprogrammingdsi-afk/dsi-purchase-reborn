import type { PurchaseRequestItem } from '#types/model.type'
import { useQuery } from '@tanstack/react-query'
import { Select } from 'antd'
import { useMemo } from 'react'
import axiosIns from '~/helpers/axios'

type Props = {
  purchaseDetailId: string
  value?: string | null
  disabled?: boolean
  onChange?: (value?: string) => void
  onDataChange?: (item?: PurchaseRequestItem) => void
}

export function PurchaseRequestItemSelect(props: Props) {
  const { purchaseDetailId, value, disabled, onChange, onDataChange } = props
  const { data = [], isLoading } = useQuery({
    queryKey: ['purchase_request_items', 'fulfillable', purchaseDetailId],
    queryFn: async () => {
      const response = await axiosIns.get<PurchaseRequestItem[]>(
        '/api/purchase-requests/items/fulfillable',
        { params: { purchaseDetailId } }
      )
      return response.data
    },
  })

  const options = useMemo(
    () =>
      data.map((item) => ({
        value: item.id,
        label: [
          item.purchaseRequest?.requestNumber,
          item.purchaseRequest?.requesterWarehouse?.name,
          item.purchaseRequest?.requesterDivision?.name,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    [data]
  )

  return (
    <Select
      allowClear
      showSearch
      optionFilterProp="label"
      value={value ?? undefined}
      options={options}
      loading={isLoading}
      disabled={disabled}
      placeholder="Pilih PR approved (opsional)"
      onChange={(selectedId) => {
        onChange?.(selectedId)
        onDataChange?.(data.find((item) => item.id === selectedId))
      }}
    />
  )
}
