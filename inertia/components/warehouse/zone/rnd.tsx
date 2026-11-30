import type { WarehouseZone } from '#types/model.type'
import { Flex, Space, theme } from 'antd'
import { Rnd } from 'react-rnd'
import { Rows3Icon, ShapesIcon } from 'lucide-react'
import type { Layouts } from './warehouse_zone_page'

export function ZoneRnd({
  z,
  layouts,
  setLayouts,
  isActive,
  onClick,
  canDrag,
  canResize,
}: {
  z: WarehouseZone & { totalChild: number; totalItem: number }
  layouts: Layouts
  setLayouts: React.Dispatch<React.SetStateAction<Layouts>>
  isActive: boolean
  onClick: (z: WarehouseZone) => void
  canDrag: boolean
  canResize: boolean
}) {
  const {
    token: { colorPrimary },
  } = theme.useToken()

  return (
    <Rnd
      bounds="parent"
      dragGrid={[4, 4]}
      resizeGrid={[4, 4]}
      size={{
        width: layouts[z.id]?.width ?? z.width,
        height: layouts[z.id]?.height ?? z.height,
      }}
      position={{
        x: layouts[z.id]?.x ?? z.xPosition,
        y: layouts[z.id]?.y ?? z.yPosition,
      }}
      key={z.id}
      style={{
        backgroundColor: isActive ? colorPrimary : 'white',
        zIndex: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        borderRadius: '0.5rem',
        boxShadow: 'rgba(99, 99, 99, 0.2) 0px 2px 8px 0px',
      }}
      onDragStop={(_, d) => {
        const width = parseInt(d.node.style.width)
        const height = parseInt(d.node.style.height)
        setLayouts((prev) => ({
          ...prev,
          [z.id]: {
            ...prev[z.id],
            x: Math.round(d.x),
            y: Math.round(d.y),
            width: Math.round(width),
            height: Math.round(height),
          },
        }))
      }}
      onResizeStop={(_, __, ref, ___, position) => {
        const width = parseInt(ref.style.width)
        const height = parseInt(ref.style.height)
        setLayouts((prev) => ({
          ...prev,
          [z.id]: {
            x: Math.round(position.x),
            y: Math.round(position.y),
            width: Math.round(width),
            height: Math.round(height),
          },
        }))
      }}
      onClick={() => onClick(z)}
      disableDragging={!canDrag}
      enableResizing={canResize}
    >
      <div
        style={{
          color: isActive ? 'white' : colorPrimary,
          width: '100%',
          height: '100%',
          padding: '0.5rem',
        }}
      >
        <Flex
          vertical
          style={{ width: '100%', height: '100%' }}
          justify="space-between"
          align="center"
        >
          <span style={{ fontWeight: 'bold' }}>{z.code}</span>
          <Space style={{ fontSize: '0.9rem', fontWeight: 'initial' }} align="center">
            <span style={{ display: 'flex', alignItems: 'center' }}>
              <Rows3Icon size={16} />
              <span>{z.totalChild}</span>
            </span>
            <span style={{ display: 'flex', alignItems: 'center' }}>
              <ShapesIcon size={16} />
              {z.totalItem}
            </span>
          </Space>
        </Flex>
      </div>
    </Rnd>
  )
}
