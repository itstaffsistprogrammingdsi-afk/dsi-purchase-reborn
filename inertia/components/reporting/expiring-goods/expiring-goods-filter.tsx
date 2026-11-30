import { router } from '@inertiajs/react'
import { Button, Card, Col, Form, Row, Space } from 'antd'
import { RefreshCcw, Search } from 'lucide-react'
import { useCallback } from 'react'
import { WarehouseSelect } from '~/components/selects/warehouse-select'
import { cleanParams, ExpiringGoodsFilter, expiringGoodsPageUrl } from './expiring_goods.types'

type Props = {
  filter: ExpiringGoodsFilter
}

export function ExpiringGoodsFilterCard({ filter }: Props) {
  const [form] = Form.useForm<ExpiringGoodsFilter>()

  const handleSearch = useCallback(async () => {
    const values = await form.validateFields()
    const params = cleanParams({
      warehouseId: values.warehouseId,
    })

    router.get(expiringGoodsPageUrl, params, {
      preserveState: true,
      replace: true,
    })
  }, [form])

  const handleReset = useCallback(() => {
    form.resetFields()
    router.get(expiringGoodsPageUrl, {}, { preserveState: false, replace: true })
  }, [form])

  return (
    <Card>
      <Form form={form} layout="vertical" initialValues={filter}>
        <Row gutter={[16, 0]} align="bottom">
          <Col xs={24} md={12} xl={8}>
            <Form.Item label="Gudang" name="warehouseId">
              <WarehouseSelect />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label=" ">
              <Space wrap>
                <Button type="primary" icon={<Search size={16} />} onClick={handleSearch}>
                  Filter
                </Button>
                <Button icon={<RefreshCcw size={16} />} onClick={handleReset}>
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Card>
  )
}
