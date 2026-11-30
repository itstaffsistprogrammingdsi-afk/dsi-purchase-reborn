import { Warehouse, WarehouseZone, WarehouseLocation } from '#types/model.type'
import { Card, Button, Space, Descriptions } from 'antd'
import { ArrowLeft } from 'lucide-react'

interface Props {
  location: WarehouseLocation
  zone: WarehouseZone
  warehouse: Warehouse
}

export function WarehouseLocationShowPage({ location, zone, warehouse }: Props) {
  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeft />} onClick={() => window.history.back()}>
          Back
        </Button>
        <h2>
          {warehouse.name} - {zone.name} - {location.code}
        </h2>
      </Space>

      <Card title="Location Details">
        <Descriptions bordered column={2}>
          <Descriptions.Item label="Code">{location.code}</Descriptions.Item>
          <Descriptions.Item label="Zone">
            {zone.name} ({zone.type})
          </Descriptions.Item>
          <Descriptions.Item label="Warehouse">{warehouse.name}</Descriptions.Item>
          <Descriptions.Item label="Position">
            ({location.xPosition}, {location.yPosition})
          </Descriptions.Item>
          <Descriptions.Item label="Size">
            {location.width} x {location.height}
          </Descriptions.Item>
          <Descriptions.Item label="Max Quantity">
            {location.maxQuantity || 'N/A'}
          </Descriptions.Item>
          <Descriptions.Item label="Status">
            {location.isActive ? 'Active' : 'Inactive'}
          </Descriptions.Item>
          <Descriptions.Item label="Created">
            {new Date(location.createdAt).toLocaleDateString()}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Location Layout" style={{ marginTop: 16 }}>
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '400px',
            border: '1px solid #d9d9d9',
            backgroundColor: '#f5f5f5',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: location.xPosition,
              top: location.yPosition,
              width: location.width,
              height: location.height,
              backgroundColor: location.isActive ? '#52c41a' : '#d9d9d9',
              border: '2px solid #000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              color: 'white',
            }}
          >
            {location.code}
          </div>
        </div>
      </Card>
    </div>
  )
}
