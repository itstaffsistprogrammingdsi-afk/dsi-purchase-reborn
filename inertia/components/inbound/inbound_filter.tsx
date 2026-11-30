import { InboundSourceType, WarehouseType } from '#types/enum.type'
import { Button, DatePicker, Form, Input, Modal, Row, Col, Select } from 'antd'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { Filter, RefreshCcw, Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { WarehouseSelect } from '~/components/selects/warehouse-select'

const { RangePicker } = DatePicker

export type InboundFilterValues = {
  warehouseId?: string
  sourceType?: InboundSourceType
  inboundNumber?: string
  purchaseNumber?: string
  productName?: string
  dateFrom?: string
  dateTo?: string
}

type FilterFormValues = {
  warehouseId?: string
  sourceType?: InboundSourceType
  inboundNumber?: string
  purchaseNumber?: string
  productName?: string
  receivedRange?: [Dayjs | undefined, Dayjs | undefined]
}

type Props = {
  filter: InboundFilterValues
  onChange: (filter: InboundFilterValues) => void
}

export function InboundFilter({ filter, onChange }: Props) {
  const [form] = Form.useForm<FilterFormValues>()
  const [open, setOpen] = useState(false)

  const initialReceivedRange = useMemo(() => {
    if (!filter.dateFrom && !filter.dateTo) return undefined
    return [
      filter.dateFrom ? dayjs(filter.dateFrom) : undefined,
      filter.dateTo ? dayjs(filter.dateTo) : undefined,
    ] as [Dayjs | undefined, Dayjs | undefined]
  }, [filter.dateFrom, filter.dateTo])

  const applyFilter = useCallback(async () => {
    const values = await form.validateFields()
    const [dateFrom, dateTo] = values.receivedRange ?? []

    onChange(
      cleanParams({
        warehouseId: values.warehouseId,
        sourceType: values.sourceType,
        inboundNumber: values.inboundNumber,
        purchaseNumber: values.purchaseNumber,
        productName: values.productName,
        dateFrom: dateFrom?.format('YYYY-MM-DD'),
        dateTo: dateTo?.format('YYYY-MM-DD'),
      })
    )
    setOpen(false)
  }, [form, onChange])

  const resetFilter = useCallback(() => {
    form.resetFields()
    onChange({})
    setOpen(false)
  }, [form, onChange])

  return (
    <>
      <Button icon={<Filter size={16} />} onClick={() => setOpen(true)}>
        Filter
      </Button>
      <Modal
        destroyOnHidden
        title="Filter Inbound"
        open={open}
        onCancel={() => setOpen(false)}
        footer={
          <>
            <Button icon={<RefreshCcw size={16} />} onClick={resetFilter}>
              Reset
            </Button>
            <Button type="primary" icon={<Search size={16} />} onClick={applyFilter}>
              Filter
            </Button>
          </>
        }
      >
        <Form
          layout="vertical"
          form={form}
          initialValues={{
            ...filter,
            receivedRange: initialReceivedRange,
          }}
        >
          <Row gutter={[16, 0]}>
            <Col xs={24} md={12}>
              <Form.Item label="Nomor Inbound" name="inboundNumber">
                <Input allowClear placeholder="Cari nomor inbound" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Nomor Pembelian" name="purchaseNumber">
                <Input allowClear placeholder="Cari nomor pembelian" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Nama Produk" name="productName">
                <Input allowClear placeholder="Cari nama produk" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Gudang" name="warehouseId">
                <WarehouseSelect type={WarehouseType.main} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Sumber" name="sourceType">
                <Select
                  allowClear
                  placeholder="Pilih sumber"
                  options={Object.values(InboundSourceType).map((value) => ({
                    value,
                    label:
                      value === InboundSourceType.purchase
                        ? 'Purchase'
                        : value === InboundSourceType.transfer
                          ? 'Transfer'
                          : 'Adjustment',
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Tanggal Terima" name="receivedRange">
                <RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

function cleanParams(values: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ) as InboundFilterValues
}
