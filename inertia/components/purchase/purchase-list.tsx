import { Purchase } from '#types/model.type'
import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Pagination,
  Row,
  Space,
  Table,
  TableColumnsType,
  Tag,
  theme,
} from 'antd'
import { RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo } from 'react'
import useIsMobile from '~/hooks/use_is_mobile'

function getPurchaseEditorUrl(purchase: Purchase) {
  if (purchase.inputSource === 'ai') return `/purchase-ai/${purchase.id}`
  if (purchase.inputSource === 'simple' || purchase.canonicalSupplierPurchaseId) {
    return `/purchase-simple/${purchase.id}`
  }
  return `/purchase/${purchase.id}`
}

export function PurchaseList() {
  const { props } = usePage<PageProps>()
  const { purchases, filter } = props
  const [form] = Form.useForm<PurchaseFilter>()
  const mobile = useIsMobile(900)
  const {
    token: { colorBgContainer, borderRadiusSM },
  } = theme.useToken()

  const columns = useMemo(
    (): TableColumnsType<Purchase> => [
      { title: 'Batch', dataIndex: 'batchNumber' },
      { title: 'Supplier', dataIndex: ['supplier', 'name'], render: (value) => value ?? '-' },
      {
        title: 'Tipe',
        dataIndex: 'purchaseType',
        render: (value) => (value === 'import' ? 'Impor' : value === 'local' ? 'Lokal' : value),
      },
      { title: 'Negara', dataIndex: 'country' },
      { title: 'No. Pembelian', dataIndex: 'purchaseNumber' },
      {
        title: 'Sumber Input',
        key: 'inputSource',
        render: (_, purchase) =>
          purchase.inputSource === 'ai' ? (
            <Tag color="purple">Via Foto (AI)</Tag>
          ) : purchase.inputSource === 'legacy' ? (
            <Tag>Data Lama</Tag>
          ) : (
            <Tag color="blue">Input Cepat</Tag>
          ),
      },
      {
        title: 'Status',
        dataIndex: 'status',
        render: (value) =>
          value === 'draft' ? (
            <Tag color="gold">Draf</Tag>
          ) : value === 'finalized' ? (
            <Tag color="green">Final</Tag>
          ) : value === 'cancelled' ? (
            <Tag color="red">Batal</Tag>
          ) : (
            '-'
          ),
      },
      {
        title: 'Pembayaran',
        dataIndex: 'paymentStatus',
        render: (value) =>
          value === 'unpaid' ? (
            <Tag color="red">Belum dibayar</Tag>
          ) : value === 'partial' ? (
            <Tag color="gold">Sebagian</Tag>
          ) : value === 'paid' ? (
            <Tag color="green">Lunas</Tag>
          ) : (
            '-'
          ),
      },
    ],
    []
  )

  const handleFilter = useCallback(() => {
    router.get('/purchase', form.getFieldsValue(), {
      preserveState: true,
      replace: true,
    })
  }, [form])

  const handleReset = useCallback(() => {
    form.resetFields()
    router.get('/purchase', {}, { preserveState: true, replace: true })
  }, [form])

  useEffect(() => {
    form.setFieldsValue(filter)
  }, [filter, form])

  return (
    <div
      style={{
        padding: '1rem',
        background: colorBgContainer,
        borderRadius: borderRadiusSM,
      }}
    >
      <Form form={form} layout="vertical" initialValues={filter} onFinish={handleFilter}>
        <Row gutter={[12, 0]} align="bottom">
          <Col xs={24} md={8} xl={6}>
            <Form.Item label="Nomor batch" name="batchNumber">
              <Input allowClear placeholder="Cari nomor batch" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8} xl={6}>
            <Form.Item label="Supplier" name="supplier">
              <Input allowClear placeholder="Cari nama supplier" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8} xl={6}>
            <Form.Item>
              <Space wrap>
                <Button htmlType="submit" type="primary" icon={<Search size={18} />}>
                  Cari
                </Button>
                <Button onClick={handleReset} icon={<RotateCcw size={18} />}>
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Col>
        </Row>
      </Form>
      {mobile ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(purchases.data ?? []).length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Belum ada pembelian" />
          ) : (
            (purchases.data ?? []).map((purchase) => (
              <Card
                key={purchase.id}
                size="small"
                hoverable
                onClick={() => router.get(getPurchaseEditorUrl(purchase))}
                style={{ cursor: 'pointer' }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block' }}>{purchase.purchaseNumber ?? '-'}</strong>
                    <span style={{ color: '#8a7a8b', fontSize: 12 }}>
                      {purchase.batchNumber ?? 'Tanpa batch'} ·{' '}
                      {purchase.supplier?.name ?? 'Supplier belum tercatat'}
                    </span>
                  </div>
                  {purchase.status && (
                    <Tag
                      color={purchase.status === 'draft' ? 'gold' : 'green'}
                      style={{ marginInlineEnd: 0 }}
                    >
                      {purchase.status === 'draft' ? 'Draf' : 'Final'}
                    </Tag>
                  )}
                </div>
                <Space wrap size={4} style={{ marginTop: 8 }}>
                  <Tag style={{ marginInlineEnd: 0 }}>
                    {purchase.purchaseType === 'import' ? 'Impor' : 'Lokal'}
                  </Tag>
                  <Tag color={purchase.inputSource === 'ai' ? 'purple' : 'blue'}>
                    {purchase.inputSource === 'ai'
                      ? 'Via Foto (AI)'
                      : purchase.inputSource === 'legacy'
                        ? 'Data Lama'
                        : 'Input Cepat'}
                  </Tag>
                  {purchase.paymentStatus === 'unpaid' && <Tag color="red">Belum dibayar</Tag>}
                  {purchase.paymentStatus === 'partial' && <Tag color="gold">Dibayar sebagian</Tag>}
                  {purchase.paymentStatus === 'paid' && <Tag color="green">Lunas</Tag>}
                </Space>
              </Card>
            ))
          )}
          {purchases.metadata.total > purchases.metadata.perPage && (
            <Pagination
              style={{ alignSelf: 'center', marginTop: 8 }}
              current={purchases.metadata.currentPage}
              pageSize={purchases.metadata.perPage}
              total={purchases.metadata.total}
              onChange={(page) =>
                router.get(
                  '/purchase',
                  { page, ...form.getFieldsValue() },
                  { preserveState: true, replace: true }
                )
              }
            />
          )}
        </div>
      ) : (
        <Table
          rowKey={'id'}
          size="small"
          scroll={{ x: 1100 }}
          onRow={(purchase) => ({
            onClick: () => router.get(getPurchaseEditorUrl(purchase)),
            style: { cursor: 'pointer' },
          })}
          columns={columns}
          dataSource={purchases.data ?? []}
          pagination={{
            total: purchases.metadata.total,
            current: purchases.metadata.currentPage,
            pageSize: purchases.metadata.perPage,
            simple: { readOnly: true },
          }}
          onChange={(pagination) => {
            router.get(
              '/purchase',
              {
                page: pagination.current,
                ...form.getFieldsValue(),
              },
              {
                preserveState: true,
                replace: true,
              }
            )
          }}
        />
      )}
    </div>
  )
}

type PageProps = {
  purchases: PaginatedResponse<Purchase>
  filter: PurchaseFilter
}

type PurchaseFilter = {
  batchNumber?: string
  supplier?: string
}
