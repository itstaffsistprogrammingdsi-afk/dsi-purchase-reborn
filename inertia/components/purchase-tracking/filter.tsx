import { router, usePage } from '@inertiajs/react'
import { Button, Col, Form, Input, Row, Select, Space } from 'antd'
import { RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect } from 'react'
import type { FilterType, PageProps } from './purchase-tracking'

export function Filter() {
  const { props } = usePage<PageProps>()
  const { filter, locations } = props
  const [form] = Form.useForm<FilterType>()

  const handleFilter = useCallback(() => {
    router.get('/purchase-tracking', form.getFieldsValue(), {
      preserveState: true,
      replace: true,
    })
  }, [form])

  const handleReset = useCallback(() => {
    form.setFieldsValue({ locationId: undefined, name: undefined, batch: undefined })
    router.get('/purchase-tracking', {}, { preserveState: true, replace: true })
  }, [form])

  useEffect(() => {
    form.setFieldsValue({
      locationId: filter.locationId,
      name: filter.name,
      batch: filter.batch,
    })
  }, [filter, form])

  return (
    <Form form={form} layout="vertical" initialValues={filter} onFinish={handleFilter}>
      <Row gutter={[12, 0]} align="bottom">
        <Col xs={24} md={8} xl={7}>
          <Form.Item label="Lokasi terakhir" name="locationId">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Semua lokasi"
              options={locations.map((location) => ({
                value: location.id,
                label: location.name || 'Lokasi tanpa nama',
              }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={6} xl={6}>
          <Form.Item label="Produk" name="name">
            <Input placeholder="Cari nama produk" allowClear />
          </Form.Item>
        </Col>
        <Col xs={24} md={5} xl={5}>
          <Form.Item label="Batch" name="batch">
            <Input placeholder="Cari batch" allowClear />
          </Form.Item>
        </Col>
        <Col xs={24} md={5} xl={6}>
          <Form.Item>
            <Space wrap>
              <Button htmlType="submit" type="primary" icon={<Search size={18} />}>
                Tampilkan
              </Button>
              <Button onClick={handleReset} icon={<RotateCcw size={18} />}>
                Reset
              </Button>
            </Space>
          </Form.Item>
        </Col>
      </Row>
    </Form>
  )
}
