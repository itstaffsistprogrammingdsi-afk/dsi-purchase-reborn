import { StorageSessionStatus, WarehouseType } from '#types/enum.type'
import { Button, Card, Col, Row, Select, Space, Typography } from 'antd'
import { RefreshCcw, RotateCcw, Sheet } from 'lucide-react'
import { WarehouseSelect } from '../selects/warehouse-select'

const { Text } = Typography

type Props = {
  historyFilter: {
    warehouseId?: string
    status?: StorageSessionStatus
  }
  onChangeHistoryFilter: (
    updater: (current: { warehouseId?: string; status?: StorageSessionStatus }) => {
      warehouseId?: string
      status?: StorageSessionStatus
    }
  ) => void
  onExport: () => void
  onResetWorkspace: () => void
  onResetFilter: () => void
}

export function StorageHistoryFilterCard({
  historyFilter,
  onChangeHistoryFilter,
  onExport,
  onResetWorkspace,
  onResetFilter,
}: Props) {
  return (
    <Card>
      <Row gutter={[16, 16]} align="bottom">
        <Col xs={24} md={10} xl={8}>
          <Text type="secondary">Gudang</Text>
          <WarehouseSelect
            value={historyFilter.warehouseId}
            onChange={(value) =>
              onChangeHistoryFilter((current) => ({ ...current, warehouseId: value }))
            }
            type={WarehouseType.main}
          />
        </Col>
        <Col xs={24} md={8} xl={6}>
          <Text type="secondary">Status Session</Text>
          <Select
            allowClear
            value={historyFilter.status}
            placeholder="Semua status"
            onChange={(value) => onChangeHistoryFilter((current) => ({ ...current, status: value }))}
            options={Object.values(StorageSessionStatus).map((value) => ({
              value,
              label: value,
            }))}
            style={{ width: '100%' }}
          />
        </Col>
        <Col xs={24} xl={10}>
          <Space wrap>
            <Button color="primary" variant="outlined" icon={<Sheet size={16} />} onClick={onExport}>
              Export Excel
            </Button>
            <Button icon={<RotateCcw size={16} />} onClick={onResetWorkspace}>
              Reset
            </Button>
            <Button icon={<RefreshCcw size={16} />} onClick={onResetFilter}>
              Reset Filter
            </Button>
          </Space>
        </Col>
      </Row>
    </Card>
  )
}
