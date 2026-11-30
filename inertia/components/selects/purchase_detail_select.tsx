import { Col, Row, Select } from 'antd'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { PurchaseDetailWithRelation } from '#types/model.type'

export function PurchaseDetailSelect({
  value,
  onChange,
  batchNumber,
  onValueChange,
  allowWithoutBatch,
  availableForInbound,
}: Props) {
  const [search, setSearch] = useState<string>('')

  const { data: purchaseDetails = [], isFetching } = useQuery({
    queryKey: ['purchase_details', search, batchNumber, availableForInbound],
    queryFn: async () => {
      const response = await axiosIns.get<PurchaseDetailWithRelation[]>('/api/purchase-details', {
        params: {
          search,
          batchNumber,
          withPurchase: true,
          withSupplierPurchase: true,
          withProduct: true,
          withUnit: true,
          availableForInbound,
        },
      })
      return response.data.map((d) => ({
        ...d,
        value: d.id,
        label: purchaseReference(d),
      }))
    },
    placeholderData: [],
  })

  const { data: selected } = useQuery({
    queryKey: ['selected_purchase_details', value],
    queryFn: async () => {
      const res = await axiosIns.get<PurchaseDetailWithRelation>(`/api/purchase-details/${value}`)
      return {
        ...res.data,
        value: res.data.id,
        label: purchaseReference(res.data),
      }
    },
    enabled: Boolean(value),
  })

  const mergedData = useMemo(() => {
    if (!selected) return purchaseDetails

    const exists = purchaseDetails.some((item) => item.value === selected.value)
    return exists ? purchaseDetails : [selected, ...purchaseDetails]
  }, [purchaseDetails, selected])

  const debouncedSearch = useDebounce((val: string) => {
    setSearch(val)
  }, 300)

  return (
    <Select
      disabled={!batchNumber && !allowWithoutBatch}
      showSearch={{ filterOption: false, onSearch: debouncedSearch }}
      value={value}
      defaultActiveFirstOption={false}
      suffixIcon={null}
      onChange={(d) => {
        onChange?.(d)
        const existing = mergedData.find((e) => e.value == d)
        if (existing) {
          onValueChange?.(existing)
        }
      }}
      notFoundContent={search && <span>Data tidak ditemukan</span>}
      options={mergedData}
      placeholder="Cari nomor item pembelian atau nama produk ..."
      loading={isFetching}
      style={{ width: '30rem', minWidth: 0, maxWidth: '100%' }}
      labelRender={({ label }) => (
        <span
          title={String(label ?? '')}
          style={{
            display: 'block',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
      )}
      optionRender={(option) => (
        <Row align="middle" gutter={8} key={option.value} wrap={false} style={{ maxWidth: '100%' }}>
          <Col flex="4rem">
            <img
              alt=""
              src={option.data.product?.mainImage?.path}
              style={{ display: 'block', width: '4rem', height: '4rem', objectFit: 'cover' }}
            />
          </Col>
          <Col flex="auto" style={{ minWidth: 0 }}>
            <div
              title={purchaseReference(option.data)}
              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {purchaseReference(option.data)}
            </div>
            <div style={{ display: 'flex', gap: 4, minWidth: 0 }}>
              <span
                title={option.data.product?.name}
                style={{
                  flex: 1,
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {option.data.product?.name ?? '-'}
              </span>
              <span>({option.data.qty})</span>
              <span>{option.data.unit?.name}</span>
            </div>
          </Col>
        </Row>
      )}
    />
  )
}

function purchaseReference(detail: PurchaseDetailWithRelation) {
  const numbers = [detail.supplierPurchase?.internalNumber, detail.purchase?.purchaseNumber].filter(
    (number): number is string => Boolean(number)
  )
  const detailNumber = detail.purchaseDetailNumber ? `/${detail.purchaseDetailNumber}` : ''

  return numbers.length ? `${numbers.join(' • ')}${detailNumber}` : 'Tanpa nomor pembelian'
}

type Props = {
  value?: string | undefined
  batchNumber?: string | undefined
  onChange?: (value: string) => void
  onValueChange?: (value: PurchaseDetailWithRelation) => void
  allowWithoutBatch?: boolean
  availableForInbound?: boolean
}
