import type { WarehouseLocation } from '#types/model.type'
import { Flex, Space, theme, Tooltip } from 'antd'
import { Rnd } from 'react-rnd'
import type { Layouts } from './warehouse_location_page'
import { Gauge, Shapes } from 'lucide-react'
import { formatCbm, formatDimensions } from './capacity'

export function LocRnd({
  loc,
  layouts,
  setLayouts,
  isActive,
  onClick,
  canDrag,
  canResize,
}: {
  loc: WarehouseLocation
  layouts: Layouts
  setLayouts: React.Dispatch<React.SetStateAction<Layouts>>
  isActive: boolean
  onClick: (z: WarehouseLocation) => void
  canDrag: boolean
  canResize: boolean
}) {
  const {
    token: { colorError, colorPrimary, colorWarning },
  } = theme.useToken()
  const utilization = Number(loc.utilizationPercentage ?? 0)
  const utilizationColor =
    utilization > 100 ? colorError : utilization >= 80 ? colorWarning : colorPrimary

  return (
    <Tooltip
      title={
        <Space direction="vertical" size={2}>
          <span>Dimensi: {formatDimensions(loc)}</span>
          <span>Kapasitas: {formatCbm(loc.capacityCbm)}</span>
          <span>Terpakai: {formatCbm(loc.usedCbm)}</span>
          <span>Sisa: {formatCbm(loc.availableCbm)}</span>
        </Space>
      }
    >
      <Rnd
        bounds="parent"
        dragGrid={[4, 4]}
        resizeGrid={[4, 4]}
        size={{
          width: layouts[loc.id]?.width ?? loc.width,
          height: layouts[loc.id]?.height ?? loc.height,
        }}
        position={{
          x: layouts[loc.id]?.x ?? loc.xPosition,
          y: layouts[loc.id]?.y ?? loc.yPosition,
        }}
        key={loc.id}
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
            [loc.id]: {
              ...prev[loc.id],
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
            [loc.id]: {
              x: Math.round(position.x),
              y: Math.round(position.y),
              width: Math.round(width),
              height: Math.round(height),
            },
          }))
        }}
        onClick={() => onClick(loc)}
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
            <span style={{ fontWeight: 'bold' }}>{loc.code}</span>
            <Space style={{ fontSize: '0.8rem', fontWeight: 'initial' }} align="center" size={8}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Shapes size={14} />
                {loc.totalItem ?? 0}
              </span>
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  color: isActive ? 'white' : utilizationColor,
                }}
              >
                <Gauge size={14} />
                {utilization}%
              </span>
            </Space>
          </Flex>
        </div>
      </Rnd>
    </Tooltip>
  )
}
