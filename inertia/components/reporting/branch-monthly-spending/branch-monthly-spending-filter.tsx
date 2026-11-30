import { WarehouseType } from '#types/enum.type'
import { router } from '@inertiajs/react'
import { Button, Card, Col, Form, InputNumber, Row, Space } from 'antd'
import { RefreshCcw, Search } from 'lucide-react'
import { useCallback } from 'react'
import { WarehouseSelect } from '~/components/selects/warehouse-select'
import {
  BranchMonthlySpendingFilter,
  branchMonthlySpendingPageUrl,
  cleanParams,
} from './branch_monthly_spending.types'

type Props = {
  filter: BranchMonthlySpendingFilter
}

export function BranchMonthlySpendingFilterCard({ filter }: Props) {
  const [form] = Form.useForm<BranchMonthlySpendingFilter>()

  const handleSearch = useCallback(async () => {
    const values = await form.validateFields()
    const params = cleanParams({
      year: values.year,
      warehouseId: values.warehouseId,
    })

    router.get(branchMonthlySpendingPageUrl, params, {
      preserveState: true,
      replace: true,
    })
  }, [form])

  const handleReset = useCallback(() => {
    form.resetFields()
    router.get(
      branchMonthlySpendingPageUrl,
      { year: filter.year },
      { preserveState: false, replace: true }
    )
  }, [filter.year, form])

  return (
    <Card>
      <Form form={form} layout="vertical" initialValues={filter}>
        <Row gutter={[16, 0]} align="bottom">
          <Col xs={24} md={8} xl={4}>
            <Form.Item label="Tahun" name="year" rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} min={2020} max={2100} />
            </Form.Item>
          </Col>
          <Col xs={24} md={16} xl={8}>
            <Form.Item label="Gudang Cabang" name="warehouseId">
              <WarehouseSelect type={WarehouseType.branch} />
            </Form.Item>
          </Col>
          <Col xs={24} xl={8}>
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
