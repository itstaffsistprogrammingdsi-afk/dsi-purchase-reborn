import type { PaginatedResponse } from '#types/lucid.type'
import type { SupplierPurchase } from '#types/model.type'
import { Head, router, usePage } from '@inertiajs/react'
import { Button, Card, Col, Form, Input, Row, Space, Statistic, Table, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { RotateCcw, Search, Wallet } from 'lucide-react'
import { useCallback } from 'react'
import { PageTitle } from '~/components/common/page_title'
import { SupplierPaymentModal } from '~/components/payments/supplier_payment_modal'
import { AppLayout } from '../layout/app.layout'

type SummaryRow = {
  currency: string
  count: number
  outstanding: number
  paid: number
}

type PageProps = {
  purchases: PaginatedResponse<SupplierPurchase>
  summary: SummaryRow[]
  filter: { search: string }
}

const { Text } = Typography

export default function Page() {
  const { props } = usePage<PageProps>()
  const { purchases, summary, filter } = props
  const [form] = Form.useForm<{ search?: string }>()

  const reload = useCallback(() => {
    router.reload({ only: ['purchases', 'summary'] })
  }, [])

  const search = (values: { search?: string }) => {
    router.get('/payments', { search: values.search?.trim() || undefined }, { preserveState: true })
  }

  const reset = () => {
    form.resetFields()
    router.get('/payments', {}, { preserveState: true })
  }

  return (
    <AppLayout>
      <Head title="Pembayaran & Hutang" />
      <PageTitle
        title="Pembayaran & Hutang"
        subtitle="Pembelian yang belum lunas. Catat pembayaran langsung dari daftar tanpa membuka detail."
      />

      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        {summary.length === 0 ? (
          <Col span={24}>
            <Card>
              <Space>
                <Wallet size={20} />
                <Text>Tidak ada hutang supplier. Semua pembelian sudah lunas.</Text>
              </Space>
            </Card>
          </Col>
        ) : (
          summary.map((row) => (
            <Col xs={24} md={12} xl={8} key={row.currency}>
              <Card>
                <Statistic
                  title={`Sisa hutang ${row.currency}`}
                  value={row.outstanding}
                  precision={2}
                  prefix={row.currency}
                />
                <Text type="secondary">
                  {row.count} pembelian · sudah dibayar {row.currency}{' '}
                  {row.paid.toLocaleString('id-ID')}
                </Text>
              </Card>
            </Col>
          ))
        )}
      </Row>

      <Card>
        <Form form={form} layout="vertical" initialValues={filter} onFinish={search}>
          <Row gutter={[12, 0]} align="bottom">
            <Col xs={24} md={10}>
              <Form.Item label="Cari pembelian" name="search">
                <Input
                  allowClear
                  placeholder="Nomor pembelian atau nama supplier"
                  prefix={<Search size={16} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item>
                <Space>
                  <Button htmlType="submit" type="primary" icon={<Search size={16} />}>
                    Cari
                  </Button>
                  <Button onClick={reset} icon={<RotateCcw size={16} />}>
                    Reset
                  </Button>
                </Space>
              </Form.Item>
            </Col>
          </Row>
        </Form>

        <Table
          rowKey="id"
          size="small"
          scroll={{ x: 1100 }}
          dataSource={purchases.data}
          locale={{ emptyText: 'Tidak ada pembelian yang belum lunas.' }}
          pagination={{
            total: purchases.meta.total,
            current: purchases.meta.currentPage,
            pageSize: purchases.meta.perPage,
            onChange: (page) =>
              router.get(
                '/payments',
                { page, search: filter.search || undefined },
                { preserveState: true }
              ),
          }}
          columns={[
            {
              title: 'No. Pembelian',
              dataIndex: 'internalNumber',
              width: 170,
              render: (value) => <Text strong>{value}</Text>,
            },
            {
              title: 'Supplier',
              dataIndex: ['supplier', 'name'],
              render: (value) => value ?? '-',
            },
            {
              title: 'Batch',
              dataIndex: ['batch', 'batchNumber'],
              render: (value) => value ?? '-',
            },
            {
              title: 'Jatuh tempo',
              dataIndex: 'dueDate',
              render: (value) => {
                if (!value) return '-'
                const date = dayjs(value)
                if (!date.isValid()) return '-'
                const overdue = date.isBefore(dayjs(), 'day')
                return (
                  <Tag color={overdue ? 'red' : 'default'}>
                    {date.format('DD/MM/YYYY')}
                    {overdue ? ' · lewat' : ''}
                  </Tag>
                )
              },
            },
            {
              title: 'Total',
              dataIndex: 'totalAmount',
              align: 'right',
              render: (value, row) => `${row.currency} ${Number(value).toLocaleString('id-ID')}`,
            },
            {
              title: 'Dibayar',
              dataIndex: 'totalPaid',
              align: 'right',
              render: (value, row) => `${row.currency} ${Number(value).toLocaleString('id-ID')}`,
            },
            {
              title: 'Sisa',
              key: 'remaining',
              align: 'right',
              render: (_, row) => (
                <Text strong>
                  {row.currency}{' '}
                  {(Number(row.totalAmount) - Number(row.totalPaid)).toLocaleString('id-ID')}
                </Text>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (value) =>
                value === 'draft' ? <Tag color="gold">Draf</Tag> : <Tag color="green">Final</Tag>,
            },
            {
              title: 'Aksi',
              key: 'action',
              fixed: 'right',
              width: 190,
              render: (_, row) => <SupplierPaymentModal purchase={row} onSaved={reload} compact />,
            },
          ]}
        />
      </Card>
    </AppLayout>
  )
}
