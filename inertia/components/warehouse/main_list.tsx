import { WarehouseType } from '#types/enum.type'
import { Warehouse } from '#types/model.type'
import { router } from '@inertiajs/react'
import { useQuery } from '@tanstack/react-query'
import { Card, Space } from 'antd'
import { WarehouseIcon } from 'lucide-react'
import axiosIns from '~/helpers/axios'

export function MainList() {
  const { data } = useQuery({ queryKey: ['warehouses', 'main'],
    queryFn: () => axiosIns.get<Array<Warehouse>>(`/api/warehouses?type=${WarehouseType.main}`),
  })

  return (
    <>
      <Card title="Gudang Utama">
        <Space>
          {data?.data.map((d, i) => (
            <Space
              vertical
              align="center"
              style={{ cursor: 'pointer' }}
              onClick={() => {
                router.get(`/warehouses/${d.id}`)
              }}
            >
              <WarehouseIcon key={i} size={32} />
              <span>{d.name}</span>
            </Space>
          ))}
        </Space>
      </Card>
    </>
  )
}
