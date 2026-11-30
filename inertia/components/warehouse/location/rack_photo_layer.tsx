import { Rnd } from 'react-rnd'

export type RackPhotoLayout = {
  xPosition: number
  yPosition: number
  width: number
  height: number
  opacity: number
}

type Props = {
  imagePath: string
  zoneName: string
  layout: RackPhotoLayout
  isEditing: boolean
  onChange: (layout: RackPhotoLayout) => void
}

export function RackPhotoLayer({ imagePath, zoneName, layout, isEditing, onChange }: Props) {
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
        src={`/${imagePath.replace(/^\//, '')}`}
        alt={`Foto tampak depan ${zoneName}`}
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
