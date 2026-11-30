import type { Warehouse, WarehouseFloorPlan, WarehouseZone } from '#types/model.type'
import { usePage } from '@inertiajs/react'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, Select, Space, Spin } from 'antd'
import axiosIns from '~/helpers/axios'
import { ZoneForm } from './form'
import { SaveLayoutButton } from './save_layout_button'
import { useEffect, useMemo, useState } from 'react'
import { Expand, Layers2Icon, Move, WarehouseIcon } from 'lucide-react'
import { ZoneRnd } from './rnd'
import { FloorPlanLayer } from './floor_plan_layer'
import type { FloorPlanLayout } from './floor_plan_layer'
import { FloorPlanControls } from './floor_plan_controls'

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
  onChange: (z: WarehouseZone | undefined) => void
  value: WarehouseZone | undefined
}

export function WarehouseZonesPage({ onChange, value }: Props) {
  const [canDrag, setCanDrag] = useState(false)
  const [canResize, setCanResize] = useState(false)
  const [floorNumber, setFloorNumber] = useState(1)
  const [isFloorPlanEditing, setIsFloorPlanEditing] = useState(false)
  const [floorPlanLayout, setFloorPlanLayout] = useState<FloorPlanLayout>()

  const {
    props: { warehouseId },
  } = usePage<{ warehouseId: string }>()

  const [layouts, setLayouts] = useState<Layouts>({})

  const { data, isFetching } = useQuery({
    queryKey: ['warehouses', warehouseId, 'with_zones', floorNumber],
    queryFn: () =>
      axiosIns.get<{
        warehouse: Warehouse
        zones: Array<WarehouseZone & { totalChild: number; totalItem: number }>
        floorPlan: WarehouseFloorPlan | null
      }>(`/api/warehouses/${warehouseId}/with-zones`, { params: { floorNumber } }),
  })

  const warehouse = data?.data.warehouse
  const zones = useMemo(() => data?.data.zones ?? [], [data?.data.zones])
  const floorPlan = data?.data.floorPlan

  useEffect(() => {
    const map: Layouts = {}
    for (const z of zones) {
      map[z.id] = {
        x: z.xPosition,
        y: z.yPosition,
        width: z.width,
        height: z.height,
      }
    }
    setLayouts(map)
  }, [zones])

  useEffect(() => {
    setIsFloorPlanEditing(false)
    setFloorPlanLayout(
      floorPlan
        ? {
            xPosition: Number(floorPlan.xPosition),
            yPosition: Number(floorPlan.yPosition),
            width: Number(floorPlan.width),
            height: Number(floorPlan.height),
            opacity: Number(floorPlan.opacity),
          }
        : undefined
    )
  }, [floorPlan])

  const canvasSize = useMemo(() => {
    let maxX = 0
    let maxY = 0

    for (const l of Object.values(layouts)) {
      maxX = Math.max(maxX, l.x + l.width)
      maxY = Math.max(maxY, l.y + l.height)
    }

    const zoneWidth = maxX + 100
    const zoneHeight = maxY + 100
    const floorPlanWidth = floorPlanLayout ? floorPlanLayout.xPosition + floorPlanLayout.width : 0
    const floorPlanHeight = floorPlanLayout ? floorPlanLayout.yPosition + floorPlanLayout.height : 0

    return {
      width: Math.max(zoneWidth, floorPlanWidth, 800),
      height: Math.max(zoneHeight, floorPlanHeight, 600),
    }
  }, [floorPlanLayout, layouts])

  return (
    <div>
      <Card
        title={
          <Space align="center">
            <WarehouseIcon style={{ display: 'flex' }} />
            <span>{warehouse?.name}</span>
          </Space>
        }
        extra={
          <Space wrap>
            <Select
              prefix={<Layers2Icon />}
              value={floorNumber}
              disabled={isFloorPlanEditing}
              onChange={(v) => {
                setFloorNumber(v)
                setCanDrag(false)
                setCanResize(false)
                setIsFloorPlanEditing(false)
                onChange(undefined)
              }}
              options={[{ value: 1 }, { value: 2 }, { value: 3 }]}
            />
            <Button
              disabled={!value || canDrag || isFloorPlanEditing}
              icon={<Expand size={18} />}
              variant="outlined"
              color="magenta"
              onClick={() => {
                setCanResize(!canResize)
              }}
            />
            <Button
              disabled={!value || canResize || isFloorPlanEditing}
              icon={<Move size={18} />}
              variant="outlined"
              color="volcano"
              onClick={() => {
                setCanDrag(!canDrag)
              }}
            />
            <ZoneForm
              warehouseId={warehouseId}
              activeZone={value}
              clearActiveZone={() => {
                onChange(undefined)
              }}
              canDrag={canDrag || isFloorPlanEditing}
              canResize={canResize || isFloorPlanEditing}
              floorNumber={floorNumber}
            />
            <SaveLayoutButton warehouseId={warehouseId} layouts={layouts} />
            <FloorPlanControls
              warehouseId={warehouseId}
              floorNumber={floorNumber}
              floorPlan={floorPlan}
              layout={floorPlanLayout}
              isEditing={isFloorPlanEditing}
              disabled={canDrag || canResize}
              onChange={setFloorPlanLayout}
              onEditingChange={setIsFloorPlanEditing}
            />
          </Space>
        }
      >
        <b>Top View</b>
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
            {floorPlan && floorPlanLayout ? (
              <FloorPlanLayer
                floorPlan={floorPlan}
                layout={floorPlanLayout}
                isEditing={isFloorPlanEditing}
                onChange={setFloorPlanLayout}
              />
            ) : null}
            {isFetching && <Spin />}
            {zones.map((z) => (
              <ZoneRnd
                z={z}
                layouts={layouts}
                isActive={z.id === value?.id}
                setLayouts={setLayouts}
                key={z.id}
                onClick={onChange}
                canDrag={canDrag && !isFloorPlanEditing}
                canResize={canResize && !isFloorPlanEditing}
              />
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}

/* <Card title="Zones" style={{ marginTop: 16 }}>
        <List
          dataSource={warehouse.zones}
          renderItem={(zone) => (
            <List.Item
              actions={[
                <Button type="link" onClick={() => router.get(`/warehouses/zones/${zone.id}`)}>
                  View Locations
                </Button>,
              ]}
            >
              <List.Item.Meta
                avatar={<MapPin size={20} />}
                title={zone.name}
                description={`Type: ${zone.type} | Position: (${zone.xPosition}, ${zone.yPosition}) | Size: ${zone.width}x${zone.height}`}
              />
            </List.Item>
          )}
        />
        <Button
          type="primary"
          onClick={() => router.get(`/warehouses/${warehouse.id}/zones`)}
          style={{ marginTop: 16 }}
        >
          View All Zones
        </Button>
      </Card> */
