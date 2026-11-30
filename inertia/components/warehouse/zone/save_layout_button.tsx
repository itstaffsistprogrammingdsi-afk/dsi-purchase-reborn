import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Tooltip } from 'antd'
import { useCallback } from 'react'
import axiosIns from '~/helpers/axios'
import { Layouts } from './warehouse_zone_page'
import { useMessage } from '~/context/message_provider'
import { LayoutDashboard } from 'lucide-react'

interface Props {
  warehouseId: string
  layouts: Layouts
}

export function SaveLayoutButton({ warehouseId, layouts }: Props) {
  const { basicApiOperationMsg } = useMessage()
  const queryClient = useQueryClient()

  const { mutate, isPending } = useMutation({ mutationFn: (payload: any) =>
      axiosIns.put(`/api/warehouses/${warehouseId}/zones/layout`, payload),
    ...basicApiOperationMsg('menyimpan', 'zona', {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['warehouses', warehouseId, 'with_zones'] })
      },
    }),
  })

  const handleSave = useCallback(() => {
    const payload = Object.entries(layouts).map(([zoneId, val]) => ({ id: zoneId,
      x_position: val.x,
      y_position: val.y,
      width: val.width,
      height: val.height,
    }))

    mutate({ zones: payload })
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
        />
      </Tooltip>
    </>
  )
}
