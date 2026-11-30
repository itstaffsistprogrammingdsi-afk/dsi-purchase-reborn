import type { SupplierPurchase } from '#types/model.type'
import type { PaginatedResponse } from '#types/lucid.type'
import { Head, router, usePage } from '@inertiajs/react'
import { Button, Card, Empty, Pagination, Space, Table, Tag, Typography } from 'antd'
import { Plus } from 'lucide-react'
import { PageTitle } from '~/components/common/page_title'
import useIsMobile from '~/hooks/use_is_mobile'
import { AppLayout } from '../layout/app.layout'

type PageProps = { purchases: PaginatedResponse<SupplierPurchase> }

const { Text, Title } = Typography

function paymentStatusTag(status: SupplierPurchase['paymentStatus']) {
  return (
    <Tag color={status === 'paid' ? 'success' : status === 'partial' ? 'processing' : 'default'}>
      {status}
    </Tag>
  )
}

function purchaseStatusTag(status: SupplierPurchase['status']) {
  return <Tag color={status === 'finalized' ? 'success' : 'gold'}>{status}</Tag>
}

export default function Page() {
  const { props } = usePage<PageProps>()
  const useCompactLayout = useIsMobile(992)
  const { data, meta } = props.purchases

  const openPurchase = (purchase: SupplierPurchase) => {
    router.visit(`/purchase-ai/${purchase.id}`)
  }

  const changePage = (page: number) => {
    router.get('/purchase-ai/list', { page }, { preserveState: true })
  }

  return (
    <AppLayout>
      <Head title="Pembelian" />
      <div className="purchases-page">
        <PageTitle
          title="Pembelian"
          subtitle="Satu toko, satu invoice, banyak produk dan pembayaran"
        />
        <Card
          className="purchases-list-card"
          title="Daftar pembelian"
          extra={
            <Button
              className="purchases-create-button"
              type="primary"
              icon={<Plus size={16} />}
              onClick={() => router.visit('/purchase-ai')}
            >
              Input Pembelian via Foto Baru
            </Button>
          }
        >
          {useCompactLayout ? (
            <div className="purchases-mobile-list">
              {data.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Belum ada pembelian" />
              ) : (
                data.map((purchase) => (
                  <Card
                    key={purchase.id}
                    className="purchase-mobile-card"
                    size="small"
                    hoverable
                    onClick={() => openPurchase(purchase)}
                  >
                    <div className="purchase-mobile-heading">
                      <Title level={5}>{purchase.internalNumber}</Title>
                      <div className="purchase-mobile-subheading">
                        <Text type="secondary" ellipsis>
                          {purchase.supplier?.name || 'Supplier belum dipilih'}
                        </Text>
                        <Space size={[0, 6]} wrap>
                          {paymentStatusTag(purchase.paymentStatus)}
                          {purchaseStatusTag(purchase.status)}
                        </Space>
                      </div>
                    </div>

                    <div className="purchase-mobile-details">
                      <Text type="secondary">Invoice supplier</Text>
                      <Text>{purchase.supplierInvoiceNumber || '-'}</Text>
                      <Text type="secondary">Keberangkatan</Text>
                      <Text>{purchase.batch?.batchNumber || '-'}</Text>
                      <Text type="secondary">Total</Text>
                      <Text strong>
                        {purchase.currency} {Number(purchase.totalAmount).toLocaleString('id-ID')}
                      </Text>
                    </div>
                  </Card>
                ))
              )}

              {meta.total > meta.perPage && (
                <Pagination
                  className="purchases-mobile-pagination"
                  simple={{ readOnly: true }}
                  current={meta.currentPage}
                  pageSize={meta.perPage}
                  total={meta.total}
                  onChange={changePage}
                />
              )}
            </div>
          ) : (
            <Table
              className="purchases-desktop-table"
              rowKey="id"
              dataSource={data}
              scroll={{ x: 900 }}
              columns={[
                { title: 'Nomor internal', dataIndex: 'internalNumber' },
                { title: 'Supplier/Toko', dataIndex: ['supplier', 'name'] },
                {
                  title: 'Invoice supplier',
                  dataIndex: 'supplierInvoiceNumber',
                  render: (value) => value || '-',
                },
                {
                  title: 'Keberangkatan',
                  dataIndex: ['batch', 'batchNumber'],
                  render: (value) => value || '-',
                },
                {
                  title: 'Total',
                  render: (_, row) =>
                    `${row.currency} ${Number(row.totalAmount).toLocaleString('id-ID')}`,
                },
                {
                  title: 'Pembayaran',
                  render: (_, row) => paymentStatusTag(row.paymentStatus),
                },
                {
                  title: 'Status',
                  render: (_, row) => purchaseStatusTag(row.status),
                },
              ]}
              onRow={(row) => ({
                onClick: () => openPurchase(row),
                style: { cursor: 'pointer' },
              })}
              pagination={{
                total: meta.total,
                current: meta.currentPage,
                pageSize: meta.perPage,
              }}
              onChange={(pagination) => changePage(pagination.current ?? 1)}
            />
          )}
        </Card>
      </div>
    </AppLayout>
  )
}
