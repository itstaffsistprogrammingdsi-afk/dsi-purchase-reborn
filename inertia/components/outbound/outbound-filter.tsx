import { Button, Col, Modal, Row, Select, Space } from 'antd'
import { WarehouseSelect } from '../selects/warehouse-select'
import { FilterIcon, RefreshCcw } from 'lucide-react'
import { OutboundStatus, WarehouseType } from '#types/enum.type'
import { OutboundFilter } from './outbound.page'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { PurchaseRequest } from '#types/model.type'
import { useState } from 'react'

type Props = {
  filter: OutboundFilter
  setFilter: React.Dispatch<React.SetStateAction<OutboundFilter>>
}

export function Filter({ filter, setFilter }: Props) {
  const [open, setOpen] = useState(false)

  const { data: purchaseRequests = [] } = useQuery({ queryKey: ['purchase-requests', 'outbound-filter-options'],
    queryFn: async () => {
      const response = await axiosIns.get<PurchaseRequest[]>('/api/purchase-requests', {
        params: { limit: 100 },
      })
      return response.data
    },
    initialData: [],
  })

  return (
    <>
      <Button icon={<FilterIcon size={16} />} onClick={() => setOpen(true)}>
        Filter
      </Button>
      <Modal open={open} onCancel={() => setOpen(false)} footer={false}>
        <Row gutter={[16, 16]} align="bottom">
          <Col span={24}>
            <div style={{ marginBottom: 8 }}>Status</div>
            <Select
              allowClear
              placeholder="Semua status"
              value={filter.status}
              onChange={(value) => setFilter((current) => ({ ...current, status: value }))}
              options={Object.values(OutboundStatus).map((value) => ({ value,
                label: value,
              }))}
              style={{ width: '100%' }}
            />
          </Col>
          <Col span={24}>
            <div style={{ marginBottom: 8 }}>Gudang Tujuan</div>
            <WarehouseSelect
              type={WarehouseType.branch}
              value={filter.destinationWarehouseId}
              onChange={(value) =>
                setFilter((current) => ({ ...current, destinationWarehouseId: value }))
              }
            />
          </Col>
          <Col span={24}>
            <div style={{ marginBottom: 8 }}>Purchase Request</div>
            <Select
              allowClear
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="Semua PR"
              value={filter.purchaseRequestId}
              onChange={(value) =>
                setFilter((current) => ({ ...current, purchaseRequestId: value }))
              }
              options={purchaseRequests.map((item) => ({ value: item.id,
                label: `${item.requestNumber} - ${item.requesterWarehouse?.name ?? ''}`,
              }))}
              style={{ width: '100%' }}
            />
          </Col>
          <Col xs={24} xl={4}>
            <Space wrap>
              <Button icon={<RefreshCcw size={16} />} onClick={() => setFilter({})}>
                Reset
              </Button>
            </Space>
          </Col>
        </Row>
      </Modal>
    </>
  )
}
