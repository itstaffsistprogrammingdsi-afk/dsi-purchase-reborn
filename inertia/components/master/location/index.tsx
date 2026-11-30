import { PaginatedResponse } from '#types/lucid.type'
import { Location } from '#types/model.type'
import { usePage } from '@inertiajs/react'
import { Card, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { LocationForm } from './form'
import { PageTitle } from '~/components/common/page_title'

export function LocationMasterPage() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<Location>()

  const columns = useMemo(
    (): TableColumnsType<Location> => [
      { title: 'Nama', dataIndex: 'name' },
      { title: 'Tipe', dataIndex: 'type' },
      { title: 'Alamat', dataIndex: 'address' },
    ],
    []
  )

  const handleClose = useCallback(async () => {
    setExistingData(undefined)
  }, [])

  return (
    <>
      <PageTitle title="Master Lokasi" subtitle="Lokasi pergerakan pembelian" />
      <Card size="small">
        <Table
          size="small"
          rowKey={'id'}
          columns={columns}
          dataSource={data.data}
          onRow={(r) => ({ onClick: () => {
              setExistingData(r)
            },
            style: { cursor: 'pointer' },
          })}
        />
        <LocationForm existingData={existingData} onClose={handleClose} />
      </Card>
    </>
  )
}

type PageProps = {
  data: PaginatedResponse<Location>
}
