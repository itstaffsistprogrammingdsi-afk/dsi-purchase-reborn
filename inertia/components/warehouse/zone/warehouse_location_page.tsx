import { Warehouse, WarehouseZone, WarehouseLocation } from '#types/model.type'
import { router } from '@inertiajs/react'
import { Card, Button, Space } from 'antd'
import { MapPin, ArrowLeft } from 'lucide-react'
import { Rnd } from 'react-rnd'

interface Props {
  zone: WarehouseZone
  warehouse: Warehouse
  locations: WarehouseLocation[]
}

export function WarehouseLocationsPage({ zone, warehouse, locations }: Props) {
  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeft />} onClick={() => window.history.back()}>
          Back
        </Button>
        <h2>
          {warehouse.name} - {zone.name} - Locations
        </h2>
      </Space>

      <Card title="Zone Layout">
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '600px',
            border: '1px solid #d9d9d9',
            backgroundColor: '#f5f5f5',
          }}
        >
          {locations.map((location) => (
            <Rnd
              key={location.id}
              default={{
                x: location.xPosition,
                y: location.yPosition,
                width: location.width,
                height: location.height,
              }}
              disableDragging
              enableResizing={false}
              style={{
                backgroundColor: location.isActive ? '#52c41a' : '#d9d9d9',
                border: '1px solid #000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              // onClick={() => router.get(`/warehouses/locations/${location.id}`)}
              cancel=".cancel"
            >
              <div style={{ textAlign: 'center', color: 'white', fontWeight: 'bold' }}>
                {location.code}
                {location.maxQuantity && <br />}
                {location.maxQuantity && <small>Max: {location.maxQuantity}</small>}
              </div>
            </Rnd>
          ))}
        </div>
      </Card>

      <Card title="Location List" style={{ marginTop: 16 }}>
        <Space vertical style={{ width: '100%' }}>
          {locations.map((location) => (
            <Card
              key={location.id}
              size="small"
              style={{ cursor: 'pointer' }}
              onClick={() => router.get(`/warehouses/locations/${location.id}`)}
            >
              <Space>
                <MapPin size={16} />
                <div>
                  <strong>{location.code}</strong>
                  <br />
                  Position: ({location.xPosition}, {location.yPosition}) | Size: {location.width}x
                  {location.height}
                  {location.maxQuantity && <br />}
                  {location.maxQuantity && `Max Quantity: ${location.maxQuantity}`}
                  <br />
                  Status: {location.isActive ? 'Active' : 'Inactive'}
                </div>
              </Space>
            </Card>
          ))}
        </Space>
      </Card>
    </div>
  )
}
