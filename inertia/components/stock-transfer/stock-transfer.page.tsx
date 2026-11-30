import { Stock, WarehouseLocation } from '#types/model.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  InputNumber,
  Row,
  Space,
  Statistic,
  Table,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { ArrowRightLeftIcon, Send } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'
import { ProductSelect } from '../selects/product-select'
import { WarehouseSelect } from '../selects/warehouse-select'
import { WarehouseLocationSelect } from '../selects/warehouse_location_select'
import { WarehouseZoneSelect } from '../selects/warehouse_zone_select'

type StockWithLocation = Stock & {
  location?: WarehouseLocation
}

type FormType = {
  productId: string
  fromWarehouseId: string
  toWarehouseId: string
  toWarehouseZoneId: string
  toLocationId: string
  quantity: number
}

type AllocationRow = {
  key: string
  locationCode: string
  availableQty: number
  transferQty: number
}

export function StockTransferPage() {
  const { basicApiOperationMsg } = useMessage()
  const [form] = Form.useForm<FormType>()
  const queryClient = useQueryClient()
  const productId = Form.useWatch('productId', form)
  const fromWarehouseId = Form.useWatch('fromWarehouseId', form)
  const toWarehouseId = Form.useWatch('toWarehouseId', form)
  const toWarehouseZoneId = Form.useWatch('toWarehouseZoneId', form)
  const quantity = Form.useWatch('quantity', form)

  const { data: sourceStocks = [], isFetching } = useQuery({
    queryKey: ['stocks', 'inter-warehouse-source', fromWarehouseId, productId],
    queryFn: async () => {
      const response = await axiosIns.get<StockWithLocation[]>('/api/stocks', {
        params: {
          warehouseId: fromWarehouseId,
          productId,
          withLocation: true,
          limit: 999,
        },
      })

      return response.data
        .filter((stock) => Number(stock.quantity) > 0)
        .sort((a, b) => Number(b.quantity) - Number(a.quantity))
    },
    enabled: Boolean(fromWarehouseId && productId),
    initialData: [],
  })

  const availableQty = useMemo(
    () => sourceStocks.reduce((total, stock) => total + Number(stock.quantity), 0),
    [sourceStocks]
  )

  const allocationRows = useMemo(() => {
    let remainingQty = Number(quantity ?? 0)

    return sourceStocks.reduce<AllocationRow[]>((rows, stock) => {
      if (remainingQty <= 0) {
        return rows
      }

      const available = Number(stock.quantity)
      const transferQty = Math.min(available, remainingQty)
      remainingQty -= transferQty

      rows.push({
        key: stock.warehouseLocationId,
        locationCode: stock.location?.code ?? stock.warehouseLocationId,
        availableQty: available,
        transferQty,
      })

      return rows
    }, [])
  }, [quantity, sourceStocks])

  const columns = useMemo(
    (): TableColumnsType<AllocationRow> => [
      { title: 'Lokasi Asal', dataIndex: 'locationCode' },
      { title: 'Stok Tersedia', dataIndex: 'availableQty' },
      { title: 'Qty Diambil', dataIndex: 'transferQty' },
    ],
    []
  )

  const { mutate: transfer, isPending } = useMutation({
    mutationFn: (payload: FormType) =>
      axiosIns.post('/api/stock-movements/inter-warehouse', {
        productId: payload.productId,
        fromWarehouseId: payload.fromWarehouseId,
        toWarehouseId: payload.toWarehouseId,
        toLocationId: payload.toLocationId,
        quantity: payload.quantity,
      }),
    ...basicApiOperationMsg('menyimpan', 'transfer antar gudang', {
      onSuccess: () => {
        form.resetFields()
        queryClient.invalidateQueries({ queryKey: ['stocks'] })
      },
    }),
  })

  const handleSubmit = useCallback(async () => {
    const values = await form.validateFields()
    transfer(values)
  }, [form, transfer])

  return (
    <>
      <Divider>Transfer Antar Gudang</Divider>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={
              <Space align="center">
                <ArrowRightLeftIcon size={18} />
                <span>Form Transfer</span>
              </Space>
            }
          >
            <Form form={form} layout="vertical">
              <Row gutter={[16, 0]}>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Gudang Asal"
                    name="fromWarehouseId"
                    rules={[{ required: true }]}
                  >
                    <WarehouseSelect
                      onChange={() => {
                        form.setFieldsValue({ quantity: undefined })
                      }}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Produk" name="productId" rules={[{ required: true }]}>
                    <ProductSelect
                      onChange={() => {
                        form.setFieldsValue({ quantity: undefined })
                      }}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Gudang Tujuan"
                    name="toWarehouseId"
                    rules={[
                      { required: true },
                      {
                        validator: (_, value) => {
                          if (!value || value !== fromWarehouseId) {
                            return Promise.resolve()
                          }
                          return Promise.reject(
                            new Error('Gudang tujuan harus berbeda dari gudang asal')
                          )
                        },
                      },
                    ]}
                  >
                    <WarehouseSelect
                      onChange={() => {
                        form.setFieldsValue({
                          toWarehouseZoneId: undefined,
                          toLocationId: undefined,
                        })
                      }}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Zona/Layer Tujuan"
                    name="toWarehouseZoneId"
                    rules={[{ required: true }]}
                  >
                    <WarehouseZoneSelect warehouseId={toWarehouseId} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Lokasi Tujuan" name="toLocationId" rules={[{ required: true }]}>
                    <WarehouseLocationSelect zoneId={toWarehouseZoneId} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Qty"
                    name="quantity"
                    rules={[{ required: true }, { type: 'number', min: 1, max: availableQty }]}
                  >
                    <InputNumber
                      disabled={!fromWarehouseId || !productId || availableQty < 1}
                      min={1}
                      max={availableQty}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
              </Row>
              {fromWarehouseId && productId && availableQty < 1 && !isFetching && (
                <Alert type="warning" showIcon title="Stok produk tidak tersedia di gudang asal." />
              )}
              <Button
                style={{ marginTop: '1rem' }}
                loading={isPending}
                type="primary"
                icon={<Send size={18} />}
                onClick={handleSubmit}
              >
                Transfer
              </Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="Ringkasan Pengambilan">
            <Statistic title="Total Stok Gudang Asal" value={availableQty} loading={isFetching} />
            <Table
              style={{ marginTop: '1rem' }}
              size="small"
              rowKey="key"
              pagination={false}
              dataSource={allocationRows}
              columns={columns}
            />
          </Card>
        </Col>
      </Row>
    </>
  )
}
