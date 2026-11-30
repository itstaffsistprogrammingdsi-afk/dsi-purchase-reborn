import { StockUnitStatus, type StorageConditionStatus } from '#types/enum.type'
import type { StockUnit } from '#types/model.type'
import { router } from '@inertiajs/react'
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  InputNumber,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { TableColumnsType } from 'antd'
import dayjs from 'dayjs'
import { ArrowLeft, MapPin, RotateCcw, Search } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { PageTitle } from '~/components/common/page_title'
import type { InboundStockUnitFilter, InboundStockUnitPageProps } from '~/pages/inbound/stock-units'

const { Text } = Typography

const statusLabels: Record<StockUnitStatus, string> = {
  [StockUnitStatus.issued]: 'Belum Disimpan',
  [StockUnitStatus.stored]: 'Tersimpan',
  [StockUnitStatus.allocated]: 'Dialokasikan',
  [StockUnitStatus.shipped]: 'Dikirim',
  [StockUnitStatus.cancelled]: 'Dibatalkan',
}

const statusColors: Record<StockUnitStatus, string> = {
  [StockUnitStatus.issued]: 'default',
  [StockUnitStatus.stored]: 'green',
  [StockUnitStatus.allocated]: 'blue',
  [StockUnitStatus.shipped]: 'purple',
  [StockUnitStatus.cancelled]: 'red',
}

const conditionLabels: Record<StorageConditionStatus, string> = {
  good: 'Baik',
  bad: 'Rusak',
}

function currentPosition(unit: StockUnit) {
  if (unit.status === StockUnitStatus.shipped) {
    const outbound = unit.outboundUnit?.outboundItem?.outbound
    return {
      primary: outbound?.destinationWarehouse?.name ?? 'Dalam pengiriman',
      secondary: outbound?.outboundNumber,
    }
  }

  if (unit.location) {
    const zone = unit.location.zone
    return {
      primary: `${zone?.code || zone?.name || 'Zona'} / ${unit.location.code}`,
      secondary: unit.warehouse?.name,
    }
  }

  if (unit.status === StockUnitStatus.issued) {
    return {
      primary: 'Belum disimpan',
      secondary: unit.warehouse?.name,
    }
  }

  return {
    primary: '-',
    secondary: unit.warehouse?.name,
  }
}

function cleanFilter(filter: Partial<InboundStockUnitFilter> & { page?: number }) {
  return Object.fromEntries(
    Object.entries(filter).filter(([, value]) => value !== undefined && value !== '')
  )
}

export function InboundStockUnitMonitor({
  inboundItem,
  data,
  filter,
  summary,
}: InboundStockUnitPageProps) {
  const [form] = Form.useForm<InboundStockUnitFilter>()
  const pageUrl = `/inbound/items/${inboundItem.id}/stock-units`
  const detail = inboundItem.purchaseDetail
  const inbound = inboundItem.inbound

  useEffect(() => {
    form.setFieldsValue(filter)
  }, [filter, form])

  const columns = useMemo(
    (): TableColumnsType<StockUnit> => [
      {
        title: 'Piece',
        dataIndex: 'pieceNo',
        width: 85,
        render: (value) => <Text strong>#{value}</Text>,
      },
      {
        title: 'QR Value',
        dataIndex: 'qrValue',
        width: 250,
        render: (value) => <Text copyable>{value}</Text>,
      },
      {
        title: 'Status',
        dataIndex: 'status',
        width: 145,
        render: (value: StockUnitStatus) => (
          <Tag color={statusColors[value]}>{statusLabels[value]}</Tag>
        ),
      },
      {
        title: 'Posisi Terakhir',
        width: 230,
        render: (_, unit) => {
          const position = currentPosition(unit)
          return (
            <Space align="start">
              <MapPin size={15} style={{ marginTop: 3 }} />
              <Space vertical size={0}>
                <Text>{position.primary}</Text>
                {position.secondary && <Text type="secondary">{position.secondary}</Text>}
              </Space>
            </Space>
          )
        },
      },
      {
        title: 'Kondisi',
        dataIndex: 'conditionStatus',
        width: 100,
        render: (value: StorageConditionStatus | null) =>
          value ? (
            <Tag color={value === 'good' ? 'green' : 'red'}>{conditionLabels[value]}</Tag>
          ) : (
            '-'
          ),
      },
      {
        title: 'Bundle',
        dataIndex: ['bundle', 'qrValue'],
        width: 180,
        render: (value) => value || '-',
      },
      {
        title: 'Disimpan Oleh',
        width: 155,
        render: (_, unit) => unit.storer?.fullName || unit.storer?.username || '-',
      },
      {
        title: 'Update Terakhir',
        dataIndex: 'updatedAt',
        width: 165,
        render: (value) => dayjs(value).format('DD MMM YYYY HH:mm'),
      },
    ],
    []
  )

  const submitFilter = (values: InboundStockUnitFilter) => {
    router.get(pageUrl, cleanFilter({ ...values, page: 1 }), {
      preserveState: true,
      replace: true,
    })
  }

  const resetFilter = () => {
    form.resetFields()
    router.get(pageUrl, {}, { preserveState: true, replace: true })
  }

  return (
    <Space vertical size="middle" style={{ width: '100%' }}>
      <PageTitle
        title="Monitor Stok per Piece"
        subtitle={`${inbound?.inboundNumber ?? 'Inbound'} • ${detail?.product?.name ?? 'Produk'} • ${detail?.code ?? 'Tanpa kode'}`}
        extra={
          <Button icon={<ArrowLeft size={16} />} onClick={() => router.visit('/inbound')}>
            Kembali ke Inbound
          </Button>
        }
      />

      <Row gutter={[12, 12]}>
        <Col xs={12} md={4}>
          <Card size="small">
            <Statistic title="QR Dibuat" value={summary.total} />
          </Card>
        </Col>
        {Object.values(StockUnitStatus).map((status) => (
          <Col xs={12} md={4} key={status}>
            <Card size="small">
              <Statistic
                title={statusLabels[status]}
                value={summary[status]}
                valueStyle={{ color: status === StockUnitStatus.cancelled ? '#cf1322' : undefined }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Card size="small" title="Filter Piece">
        <Form
          form={form}
          layout="inline"
          initialValues={filter}
          onFinish={submitFilter}
          style={{ rowGap: 12 }}
        >
          <Form.Item name="pieceFrom" label="Nomor Piece">
            <InputNumber min={1} precision={0} placeholder="Dari, mis. 50" />
          </Form.Item>
          <span style={{ lineHeight: '32px', marginRight: 8 }}>—</span>
          <Form.Item name="pieceTo">
            <InputNumber min={1} precision={0} placeholder="Sampai, mis. 100" />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Select
              allowClear
              placeholder="Semua status"
              style={{ width: 170 }}
              options={Object.values(StockUnitStatus).map((status) => ({
                value: status,
                label: statusLabels[status],
              }))}
            />
          </Form.Item>
          <Form.Item name="limit" hidden>
            <InputNumber />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<Search size={16} />}>
                Terapkan
              </Button>
              <Button icon={<RotateCcw size={16} />} onClick={resetFilter}>
                Reset
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card
        size="small"
        title="Daftar Stock Unit"
        extra={
          <Text type="secondary">
            Received Qty: {Number(inboundItem.receivedQty).toLocaleString('id-ID')}
          </Text>
        }
      >
        <Table
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={data.data}
          scroll={{ x: 1300 }}
          locale={{
            emptyText: (
              <Empty description="Belum ada QR piece atau tidak ada data yang cocok dengan filter" />
            ),
          }}
          pagination={{
            total: data.meta.total,
            current: data.meta.currentPage,
            pageSize: data.meta.perPage,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50, 100],
            showTotal: (total, range) => `${range[0]}–${range[1]} dari ${total} piece`,
          }}
          onChange={(pagination) => {
            router.get(
              pageUrl,
              cleanFilter({
                ...filter,
                page: pagination.current,
                limit: pagination.pageSize,
              }),
              {
                preserveState: true,
                replace: true,
              }
            )
          }}
        />
      </Card>
    </Space>
  )
}
