import { useMutation } from '@tanstack/react-query'
import { Button, Tooltip } from 'antd'
import { useCallback } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { Layouts } from './warehouse_location_page'
import { LayoutDashboard } from 'lucide-react'

interface Props {
  warehouseId: string
  layouts: Layouts
  zoneId: string | undefined
}

export function SaveLayoutButton({ warehouseId, layouts, zoneId }: Props) {
  const { basicApiOperationMsg } = useMessage()
  const { mutate, isPending } = useMutation({ mutationFn: (payload: any) =>
      axiosIns.put(`/api/warehouses/${warehouseId}/locations/layout`, payload),
    ...basicApiOperationMsg('menyimpan', 'layout lokasi'),
  })

  const handleSave = useCallback(() => {
    const payload = Object.entries(layouts).map(([locationId, val]) => ({ id: locationId,
      x_position: val.x,
      y_position: val.y,
      width: val.width,
      height: val.height,
    }))

    mutate({ locations: payload })
  }, [layouts, mutate])

  return (
    <>
      <Tooltip title="Simpan Layout">
        <Button
          color="purple"
          variant="outlined"
          loading={isPending}
          onClick={handleSave}
          icon={<LayoutDashboard size={18} />}
          disabled={!zoneId}
        />
      </Tooltip>
    </>
  )
}
