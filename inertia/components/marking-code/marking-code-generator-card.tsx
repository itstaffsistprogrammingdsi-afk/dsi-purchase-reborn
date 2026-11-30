import {
  Button,
  Card,
  Col,
  Form,
  InputNumber,
  Row,
  Select,
  Space,
  Statistic,
  Typography,
} from 'antd'
import { Save } from 'lucide-react'
import {
  enumToOptions,
  MarkingCodeCityCode,
  MarkingCodeShipmentMethod,
  type MarkingCodeFormValues,
} from './marking_code.types'

type Props = {
  form: ReturnType<typeof Form.useForm<MarkingCodeFormValues>>[0]
  previewCode: string
  itemCount: number
  computedTotalCbm: number
  displayedCartonQty: number
  isPending: boolean
  disabled?: boolean
  onSave: () => void
}

export function MarkingCodeGeneratorCard({
  form,
  previewCode,
  itemCount,
  computedTotalCbm,
  displayedCartonQty,
  isPending,
  disabled,
  onSave,
}: Props) {
  return (
    <Card
      size="small"
      title="Generator"
      extra={
        <Button
          type="primary"
          icon={<Save size={16} />}
          loading={isPending}
          disabled={disabled}
          onClick={onSave}
        >
          Simpan
        </Button>
      }
    >
      <Space vertical size={16} style={{ width: '100%' }}>
        <Row gutter={[12, 12]}>
          <Col span={8}>
            <Statistic title="Item" value={itemCount} />
          </Col>
          <Col span={8}>
            <Statistic title="Default CBM" value={computedTotalCbm} precision={4} />
          </Col>
          <Col span={8}>
            <Statistic title="Karton" value={displayedCartonQty} />
          </Col>
        </Row>

        <Typography.Text copyable strong>
          {previewCode}
        </Typography.Text>

        <Form
          form={form}
          disabled={disabled}
          layout="vertical"
          initialValues={{
            shipmentMethod: MarkingCodeShipmentMethod.SEA,
          }}
        >
          <Row gutter={[12, 0]}>
            <Col span={12}>
              <Form.Item label="Kode Kota" name="cityCode" rules={[{ required: true }]}>
                <Select
                  placeholder="Pilih kode kota"
                  options={enumToOptions(MarkingCodeCityCode)}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Shipment" name="shipmentMethod" rules={[{ required: true }]}>
                <Select options={enumToOptions(MarkingCodeShipmentMethod)} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Kemasan Karton" name="cartonQty">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Space>
    </Card>
  )
}
