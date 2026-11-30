import type { PurchaseBatch, SupplierPurchase } from '#types/model.type'
import type { PaginatedResponse } from '#types/lucid.type'
import { Head, router, usePage } from '@inertiajs/react'
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Row,
  Select,
  Table,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { PageTitle } from '~/components/common/page_title'
import { CountrySelect } from '~/components/selects/country-select'
import { useMessage } from '~/context/message_provider'
import useIsMobile from '~/hooks/use_is_mobile'
import { AppLayout } from '../layout/app.layout'

type BatchRow = PurchaseBatch & { purchases?: SupplierPurchase[] }
type PageProps = { batches: PaginatedResponse<BatchRow> }

const { Text, Title } = Typography

function batchProgress(batch: BatchRow) {
  const targetCbm = Number(batch.targetCbm)
  const totalCbm = Number(batch.grandTotalCbm)

  return {
    complete: targetCbm > 0 && totalCbm >= targetCbm,
    label: targetCbm > 0 ? `${Math.round((totalCbm / targetCbm) * 100)}%` : 'Aktif',
  }
}

function BatchStatus({ batch }: { batch: BatchRow }) {
  const progress = batchProgress(batch)
  return <Tag color={progress.complete ? 'success' : 'processing'}>{progress.label}</Tag>
}

export default function Page() {
  return (
    <AppLayout>
      <PurchaseBatchPageContent />
    </AppLayout>
  )
}

function PurchaseBatchPageContent() {
  const { props } = usePage<PageProps>()
  const useCompactLayout = useIsMobile(992)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BatchRow>()
  const [form] = Form.useForm()
  const { message } = useMessage()
  const { data, meta } = props.batches

  const edit = (batch?: BatchRow) => {
    setEditing(batch)
    form.setFieldsValue(
      batch
        ? { ...batch, departureDate: batch.departureDate?.slice(0, 10) }
        : { purchaseType: 'import', departureDate: dayjs().format('YYYY-MM-DD'), targetCbm: 0 }
    )
    setOpen(true)
  }

  const changePage = (page: number) => {
    router.get('/purchase-batches', { page }, { preserveState: true })
  }

  return (
    <>
      <Head title="Keberangkatan" />
      <div className="purchase-batches-page">
        <PageTitle
          title="Keberangkatan"
          subtitle="Satu keberangkatan dapat menampung beberapa pembelian toko"
        />
        <Card
          className="purchase-batches-list-card"
          title="Daftar keberangkatan"
          extra={
            <Button
              className="purchase-batches-create-button"
              type="primary"
              icon={<Plus size={16} />}
              onClick={() => edit()}
            >
              Tambah Keberangkatan
            </Button>
          }
        >
          {useCompactLayout ? (
            <div className="purchase-batches-mobile-list">
              {data.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Belum ada keberangkatan" />
              ) : (
                data.map((batch) => (
                  <Card
                    key={batch.id}
                    className="purchase-batch-mobile-card"
                    size="small"
                    hoverable
                    onClick={() => edit(batch)}
                  >
                    <div className="purchase-batch-mobile-heading">
                      <div>
                        <Title level={5}>{batch.batchNumber}</Title>
                        <Text type="secondary">
                          {batch.departureDate || 'Tanggal belum dipilih'}
                        </Text>
                      </div>
                      <BatchStatus batch={batch} />
                    </div>
                    <div className="purchase-batch-mobile-details">
                      <Text type="secondary">Tipe</Text>
                      <Text>{batch.purchaseType}</Text>
                      <Text type="secondary">Negara</Text>
                      <Text>{batch.country || '-'}</Text>
                      <Text type="secondary">Pembelian</Text>
                      <Text>{batch.purchases?.length ?? 0}</Text>
                      <Text type="secondary">CBM</Text>
                      <Text strong>
                        {batch.grandTotalCbm ?? 0} / {batch.targetCbm ?? 0}
                      </Text>
                    </div>
                  </Card>
                ))
              )}

              {meta.total > meta.perPage && (
                <Pagination
                  className="purchase-batches-mobile-pagination"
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
              className="purchase-batches-desktop-table"
              rowKey="id"
              dataSource={data}
              scroll={{ x: 800 }}
              onRow={(row) => ({ onClick: () => edit(row), style: { cursor: 'pointer' } })}
              columns={[
                { title: 'Batch', dataIndex: 'batchNumber' },
                { title: 'Tanggal', dataIndex: 'departureDate' },
                { title: 'Tipe', dataIndex: 'purchaseType' },
                { title: 'Negara', dataIndex: 'country' },
                { title: 'Pembelian', render: (_, row) => row.purchases?.length ?? 0 },
                {
                  title: 'CBM',
                  render: (_, row) => `${row.grandTotalCbm ?? 0} / ${row.targetCbm ?? 0}`,
                },
                { title: 'Status', render: (_, row) => <BatchStatus batch={row} /> },
              ]}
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
      <Modal
        title={editing ? 'Ubah Keberangkatan' : 'Tambah Keberangkatan'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) =>
            router.post(
              '/purchase-batches/save',
              { ...values, id: editing?.id },
              {
                onSuccess: () => {
                  setOpen(false)
                  form.resetFields()
                },
                onError: (errors) => {
                  if (errors.batchNumber) {
                    message.error('Nomor batch sudah digunakan. Gunakan nomor batch lain.')
                    return
                  }

                  const firstError = Object.values(errors)[0]
                  message.error(
                    firstError
                      ? `Data belum dapat disimpan: ${firstError}`
                      : 'Data belum dapat disimpan. Periksa kembali isian wajib.'
                  )
                },
              }
            )
          }
        >
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Nomor batch" name="batchNumber" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Tanggal berangkat" name="departureDate">
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Tipe" name="purchaseType" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'import', label: 'Impor' },
                    { value: 'local', label: 'Lokal' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Negara" name="country">
                <CountrySelect />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Target CBM" name="targetCbm">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Kurs" name="exchangeRate">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}
