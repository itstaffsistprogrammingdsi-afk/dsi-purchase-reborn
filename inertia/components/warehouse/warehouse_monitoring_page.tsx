import { Col, Row } from 'antd'
import { WarehouseZonesPage } from './zone/warehouse_zone_page'
import { WarehouseLocationPage } from './location/warehouse_location_page'
import { useState } from 'react'
import { WarehouseLocation, WarehouseZone } from '#types/model.type'
import { LocDetailIndex } from './location-detail/loc_detail_index'

export function WarehouseMonitoringPage() {
  const [selectedZone, setSelectedZone] = useState<WarehouseZone>()
  const [selectedLocation, setSelectedLocation] = useState<WarehouseLocation>()

  return (
    <>
      <Row gutter={[16, 16]}>
        <Col md={24} lg={14}>
          <WarehouseZonesPage
            onChange={(z) => {
              setSelectedZone(z)
              setSelectedLocation(undefined)
            }}
            value={selectedZone}
          />
        </Col>
        <Col md={24} lg={10}>
          <WarehouseLocationPage
            activeZone={selectedZone}
            value={selectedLocation}
            onChange={(z) => {
              setSelectedLocation(z)
            }}
          />
        </Col>
        <Col span={24}>
          <LocDetailIndex activeLocation={selectedLocation} />
        </Col>
      </Row>
    </>
  )
}
