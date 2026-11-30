import type { WarehouseLocation, WarehouseZone } from '#types/model.type'
import { usePage } from '@inertiajs/react'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, Space, Spin } from 'antd'
import axiosIns from '~/helpers/axios'
import { useEffect, useMemo, useState } from 'react'
import { LocationForm } from './form'
import { Columns3Icon, Expand, Move } from 'lucide-react'
import { SaveLayoutButton } from './save_layout_button'
import { LocRnd } from './rnd'
import { RackPhotoLayer } from './rack_photo_layer'
import type { RackPhotoLayout } from './rack_photo_layer'
import { getRackPhotoLayout, RackPhotoControls } from './rack_photo_controls'

export type Layouts = Record<
  string,
  {
    x: number
    y: number
    width: number
    height: number
  }
>

type Props = {
  activeZone: WarehouseZone | undefined
  onChange: (z: WarehouseLocation | undefined) => void
  value: WarehouseLocation | undefined
}

export function WarehouseLocationPage({ activeZone, onChange, value }: Props) {
  const [canDrag, setCanDrag] = useState(false)
  const [canResize, setCanResize] = useState(false)
  const [isRackPhotoEditing, setIsRackPhotoEditing] = useState(false)
  const [rackPhotoZone, setRackPhotoZone] = useState<WarehouseZone>()
  const [rackPhotoLayout, setRackPhotoLayout] = useState<RackPhotoLayout>()

  const {
    props: { warehouseId },
  } = usePage<{ warehouseId: string }>()

  const [layouts, setLayouts] = useState<Layouts>({})

  const { data, isFetching } = useQuery({
    queryKey: ['warehouse_locations', activeZone?.id],
    queryFn: () =>
      axiosIns.get<Array<WarehouseLocation>>(`/api/warehouse-locations`, {
        params: { zoneId: activeZone?.id, withTotalItems: true },
      }),
    enabled: Boolean(activeZone),
  })

  const locations = useMemo(() => data?.data ?? [], [data?.data])

  useEffect(() => {
    setCanDrag(false)
    setCanResize(false)
    setIsRackPhotoEditing(false)
    setRackPhotoZone(activeZone)
    setRackPhotoLayout(getRackPhotoLayout(activeZone))
  }, [activeZone])

  useEffect(() => {
    const map: Layouts = {}
    for (const location of locations) {
      map[location.id] = {
        x: location.xPosition,
        y: location.yPosition,
        width: location.width,
        height: location.height,
      }
    }
    setLayouts(map)
  }, [locations])

  const canvasSize = useMemo(() => {
    let maxX = 0
    let maxY = 0

    for (const l of Object.values(layouts)) {
      maxX = Math.max(maxX, l.x + l.width)
      maxY = Math.max(maxY, l.y + l.height)
    }

    const locationWidth = maxX + 100
    const locationHeight = maxY + 100
    const rackPhotoWidth = rackPhotoLayout ? rackPhotoLayout.xPosition + rackPhotoLayout.width : 0
    const rackPhotoHeight = rackPhotoLayout ? rackPhotoLayout.yPosition + rackPhotoLayout.height : 0

    return {
      width: Math.max(locationWidth, rackPhotoWidth, 800),
      height: Math.max(locationHeight, rackPhotoHeight, 600),
    }
  }, [layouts, rackPhotoLayout])

  return (
    <div>
      <Card
        title={
          <Space align="center">
            <Columns3Icon style={{ display: 'flex' }} />
            {activeZone && (
              <span>
                {activeZone.name} - {activeZone.code}
              </span>
            )}
          </Space>
        }
        extra={
          <Space wrap>
            <Button
              disabled={!value || canDrag || isRackPhotoEditing}
              icon={<Expand size={18} />}
              variant="outlined"
              color="magenta"
              onClick={() => {
                setCanResize(!canResize)
              }}
            />
            <Button
              disabled={!value || canResize || isRackPhotoEditing}
              icon={<Move size={18} />}
              variant="outlined"
              color="volcano"
              onClick={() => {
                setCanDrag(!canDrag)
              }}
            />
            <LocationForm
              zoneId={activeZone?.id ?? ''}
              clearActiveLocation={() => {
                onChange(undefined)
              }}
              activeLocation={value}
              canDrag={canDrag || isRackPhotoEditing}
              canResize={canResize || isRackPhotoEditing}
              warehouseId={activeZone?.warehouseId}
            />
            <SaveLayoutButton warehouseId={warehouseId} layouts={layouts} zoneId={activeZone?.id} />
            <RackPhotoControls
              zone={rackPhotoZone}
              layout={rackPhotoLayout}
              isEditing={isRackPhotoEditing}
              disabled={canDrag || canResize}
              onChange={setRackPhotoLayout}
              onEditingChange={setIsRackPhotoEditing}
              onZoneChange={setRackPhotoZone}
            />
          </Space>
        }
      >
        <b>Front View</b>
        <div style={{ overflow: 'auto', width: '100%', height: '600px' }}>
          <div
            style={{
              position: 'relative',
              width: canvasSize.width,
              height: canvasSize.height,
              border: '1px solid #d9d9d9',
              backgroundColor: '#f5f5f5',
            }}
          >
            {rackPhotoZone?.rackImagePath && rackPhotoLayout ? (
              <RackPhotoLayer
                imagePath={rackPhotoZone.rackImagePath}
                zoneName={rackPhotoZone.name}
                layout={rackPhotoLayout}
                isEditing={isRackPhotoEditing}
                onChange={setRackPhotoLayout}
              />
            ) : null}
            {!activeZone && (
              <span style={{ fontSize: '1.5rem', padding: '2rem' }}>
                - Belum memilih zona gudang -
              </span>
            )}
            {Boolean(data?.data && locations.length < 1) && (
              <span style={{ fontSize: '1.5rem', padding: '2rem' }}>
                Layer tidak memiliki kolom
              </span>
            )}
            {isFetching && <Spin />}
            {locations.map((z) => (
              <LocRnd
                loc={z}
                layouts={layouts}
                isActive={z.id === value?.id}
                setLayouts={setLayouts}
                key={z.id}
                onClick={onChange}
                canDrag={canDrag && !isRackPhotoEditing}
                canResize={canResize && !isRackPhotoEditing}
              />
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
