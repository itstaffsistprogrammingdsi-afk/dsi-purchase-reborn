import type { WarehouseFloorPlan } from '#types/model.type'
import { Rnd } from 'react-rnd'

export type FloorPlanLayout = Pick<
  WarehouseFloorPlan,
  'xPosition' | 'yPosition' | 'width' | 'height' | 'opacity'
>

type Props = {
  floorPlan: WarehouseFloorPlan
  layout: FloorPlanLayout
  isEditing: boolean
  onChange: (layout: FloorPlanLayout) => void
}

export function FloorPlanLayer({ floorPlan, layout, isEditing, onChange }: Props) {
  return (
    <Rnd
      lockAspectRatio
      size={{ width: layout.width, height: layout.height }}
      position={{ x: layout.xPosition, y: layout.yPosition }}
      disableDragging={!isEditing}
      enableResizing={isEditing}
      style={{
        zIndex: isEditing ? 3 : 0,
        pointerEvents: isEditing ? 'auto' : 'none',
        opacity: layout.opacity,
        border: isEditing ? '2px dashed #1677ff' : 'none',
        boxSizing: 'border-box',
      }}
      onDragStop={(_, position) => {
        onChange({
          ...layout,
          xPosition: Math.max(Math.round(position.x), 0),
          yPosition: Math.max(Math.round(position.y), 0),
        })
      }}
      onResizeStop={(_, __, ref, ___, position) => {
        onChange({
          ...layout,
          xPosition: Math.max(Math.round(position.x), 0),
          yPosition: Math.max(Math.round(position.y), 0),
          width: Math.round(ref.offsetWidth),
          height: Math.round(ref.offsetHeight),
        })
      }}
    >
      <img
        src={`/${floorPlan.imagePath.replace(/^\//, '')}`}
        alt={`Denah lantai ${floorPlan.floorNumber}`}
        draggable={false}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          objectFit: 'fill',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
    </Rnd>
  )
}
