import { MovementType, StockMovementRefType } from '#types/enum.type'
import { router } from '@inertiajs/react'
import { Button, Card, Col, DatePicker, Form, Row, Select, Space } from 'antd'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { RefreshCcw, Search, Sheet } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { ProductSelect } from '~/components/selects/product-select'
import { WarehouseSelect } from '~/components/selects/warehouse-select'
import {
  cleanParams,
  MovementFilter,
  movementLabels,
  stockMovementPageUrl,
} from './stock_movement.types'

const { RangePicker } = DatePicker

type FilterFormValues = MovementFilter & {
  dateRange?: [Dayjs | undefined, Dayjs | undefined]
}

type Props = {
  filter: MovementFilter
}

export function StockMovementFilter({ filter }: Props) {
  const [form] = Form.useForm<FilterFormValues>()

  const initialDateRange = useMemo(() => {
    if (!filter.dateFrom && !filter.dateTo) return undefined
    return [
      filter.dateFrom ? dayjs(filter.dateFrom) : undefined,
      filter.dateTo ? dayjs(filter.dateTo) : undefined,
    ]
  }, [filter.dateFrom, filter.dateTo])

  const getFilterParams = useCallback(async () => {
    const values = await form.validateFields()
    const dateRange = values.dateRange

    return cleanParams({ productId: values.productId,
      warehouseId: values.warehouseId,
      movementType: values.movementType,
      referenceType: values.referenceType,
      dateFrom: dateRange?.[0]?.format('YYYY-MM-DD'),
      dateTo: dateRange?.[1]?.format('YYYY-MM-DD'),
    })
  }, [form])

  const handleSearch = useCallback(async () => {
    const params = await getFilterParams()

    router.get(stockMovementPageUrl, params, {
      preserveState: true,
      replace: true,
    })
  }, [getFilterParams])

  const handleReset = useCallback(() => {
    form.resetFields()
    router.get(stockMovementPageUrl, {}, { preserveState: false, replace: true })
  }, [form])

  const handleExport = useCallback(async () => {
    const params = await getFilterParams()
    const query = new URLSearchParams()

    for (const [key, value] of Object.entries(params)) {
      query.set(key, String(value))
    }

    const res = await fetch(`/stock-movements/excel?${query.toString()}`)
    const blob = await res.blob()
    const url = window.URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = `stock_movements_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`
    a.click()

    window.URL.revokeObjectURL(url)
  }, [getFilterParams])

  return (
    <Card>
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          ...filter,
          dateRange: initialDateRange,
        }}
      >
        <Row gutter={[16, 0]} align="bottom">
          <Col xs={24} md={12} xl={12}>
            <Form.Item label="Produk" name="productId">
              <ProductSelect />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Form.Item label="Gudang" name="warehouseId">
              <WarehouseSelect />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={5}>
            <Form.Item label="Movement" name="movementType">
              <Select
                allowClear
                options={Object.values(MovementType).map((value) => ({ value,
                  label: movementLabels[value],
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={5}>
            <Form.Item label="Referensi" name="referenceType">
              <Select
                allowClear
                options={Object.values(StockMovementRefType).map((value) => ({ value,
                  label: value,
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Form.Item label="Tanggal" name="dateRange">
              <RangePicker style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={6}>
            <Form.Item label=" ">
              <Space wrap>
                <Button type="primary" icon={<Search size={16} />} onClick={handleSearch}>
                  Filter
                </Button>
                <Button
                  color="primary"
                  variant="outlined"
                  icon={<Sheet size={16} />}
                  onClick={handleExport}
                >
                  Export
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
