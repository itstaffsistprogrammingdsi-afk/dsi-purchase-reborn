import { CountryISO } from '#types/country.enum'
import { PersonCategory, PurchaseType, WarehouseType } from '#types/enum.type'
import type { Product, PurchaseBatch, PurchaseDetail } from '#types/model.type'
import { router, usePage } from '@inertiajs/react'
import {
  Button,
  Card,
  Col,
  Collapse,
  Flex,
  Form,
  Image,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd'
import {
  ArrowLeft,
  ChevronDown,
  FilePlus2,
  PackagePlus,
  Plus,
  Save,
  Trash2,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { MoneyInput } from '~/components/input/money-input'
import { CountrySelect } from '~/components/selects/country-select'
import { CurrencySelect } from '~/components/selects/currency-select'
import { DivisionSelect } from '~/components/selects/division-select'
import { PersonSelect } from '~/components/selects/person-select'
import { ProductSelect } from '~/components/selects/product-select'
import { SupplierSelect } from '~/components/selects/supplier-select'
import { WarehouseSelect } from '~/components/selects/warehouse-select'
import { useMessage } from '~/context/message_provider'
import { PurchaseDestinations } from '~/components/purchase-ai/purchase-destinations'
import { LocaleDatePicker } from '~/components/date-picker/locale-date-picker'

const { Text, Title } = Typography

type SimplePurchaseSourceDetail = PurchaseDetail & {
  product?: Product
}

const EMPTY_DETAILS: SimplePurchaseSourceDetail[] = []

type SimplePurchaseDetail = {
  id?: string
  productId?: string
  qty?: number
  responsiblePersonId?: string | null
  targetWarehouseId?: string | null
  targetDivisionId?: string | null
  supplierId?: string
  currency?: string
  forwarderId?: string
  pricePerUnit?: number
  totalUnitPrice?: number
  mouldPrice?: number
  mouldQty?: number
  totalMouldPrice?: number
  discount?: number
  shippingCost?: number
  totalPrice?: number
  code?: string | null
  cbmPerUnit?: number
  totalCbm?: number
  __productUnitName?: string
  __productImagePath?: string
}

type SimplePurchaseValues = {
  purchaseBatchId?: string
  supplierId?: string
  supplierInvoiceNumber?: string
  invoiceDate?: string
  dueDate?: string
  currency: string
  purchaseType: PurchaseType
  country: CountryISO
  exchangeRate?: number
  targetCbm?: number
  details: SimplePurchaseDetail[]
}

type PageProps = {
  purchase?: {
    id: string
    purchaseNumber?: string
    purchaseType: PurchaseType
    country?: CountryISO | string
    exchangeRate?: number | null
    targetCbm?: number
    batchNumber?: string
    purchaseBatchId?: string | null
    supplierId?: string | null
    supplierInvoiceNumber?: string | null
    invoiceDate?: string | null
    dueDate?: string | null
  }
  details?: SimplePurchaseSourceDetail[]
  batches?: PurchaseBatch[]
}

const emptyDetail = (): SimplePurchaseDetail => ({
  qty: 1,
  currency: 'CNY',
})

function omitEmptyOptionalValues(detail: SimplePurchaseDetail) {
  return Object.fromEntries(
    Object.entries(detail).filter(
      ([, value]) => value !== null && value !== undefined && value !== ''
    )
  )
}

export function PurchaseSimpleForm() {
  const { props } = usePage<PageProps>()
  const purchase = props.purchase
  const details = props.details ?? EMPTY_DETAILS
  const batches = props.batches ?? []
  const [form] = Form.useForm<SimplePurchaseValues>()
  const [saving, setSaving] = useState(false)
  const { message } = useMessage()
  const watchedDetails = Form.useWatch('details', form) ?? []
  const watchedPurchaseType = Form.useWatch('purchaseType', form)

  const estimatedTotal = useMemo(
    () => watchedDetails.reduce((total, detail) => total + Number(detail?.totalPrice ?? 0), 0),
    [watchedDetails]
  )

  useEffect(() => {
    form.setFieldsValue({
      purchaseBatchId:
        purchase?.purchaseBatchId ??
        batches.find((batch) => batch.batchNumber === purchase?.batchNumber)?.id,
      supplierId: purchase?.supplierId ?? undefined,
      supplierInvoiceNumber: purchase?.supplierInvoiceNumber ?? undefined,
      invoiceDate: purchase?.invoiceDate?.slice(0, 10),
      dueDate: purchase?.dueDate?.slice(0, 10),
      currency: (purchase as { currency?: string })?.currency ?? 'CNY',
      purchaseType: (purchase?.purchaseType as PurchaseType) ?? PurchaseType.import,
      country: (purchase?.country as CountryISO) ?? CountryISO.CHN,
      exchangeRate: purchase?.exchangeRate ?? undefined,
      targetCbm: purchase?.targetCbm,
      details:
        details.length > 0
          ? details.map((detail) => ({
              ...detail,
              __productUnitName: detail.unit?.name,
              __productImagePath: detail.product?.mainImage?.path,
            }))
          : [emptyDetail()],
    })
  }, [details, form, purchase])

  const recalculateDetails = useCallback(
    (_changed: Partial<SimplePurchaseValues>, values: SimplePurchaseValues) => {
      if (_changed.purchaseType) form.setFieldValue('purchaseBatchId', undefined)
      const nextDetails = (values.details ?? []).map((detail) => {
        const qty = Number(detail?.qty ?? 0)
        const pricePerUnit = Number(detail?.pricePerUnit ?? 0)
        const mouldQty = Number(detail?.mouldQty ?? 0)
        const mouldPrice = Number(detail?.mouldPrice ?? 0)
        const discount = Number(detail?.discount ?? 0)
        const shippingCost = Number(detail?.shippingCost ?? 0)
        const totalUnitPrice = qty * pricePerUnit
        const totalMouldPrice = mouldQty * mouldPrice

        return {
          ...detail,
          totalUnitPrice,
          totalMouldPrice,
          totalPrice: totalUnitPrice + totalMouldPrice + shippingCost - discount,
          totalCbm: Number(detail?.cbmPerUnit ?? 0) * qty,
        }
      })

      form.setFieldValue('details', nextDetails)
    },
    [form]
  )

  const handleSave = useCallback(async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)

      // Keep server-required header fields present even if a collapsed panel has
      // not registered its controls yet (for example during the initial render).
      const purchaseType = values.purchaseType ?? purchase?.purchaseType ?? PurchaseType.import
      const country = values.country ?? purchase?.country ?? CountryISO.CHN

      router.post(
        '/purchase-simple/save',
        {
          ...values,
          purchaseType,
          country,
          id: purchase?.id,
          details: values.details.map(
            ({ __productUnitName: _unitName, __productImagePath: _imagePath, ...detail }) =>
              omitEmptyOptionalValues(detail)
          ),
        },
        {
          preserveScroll: true,
          onError: (errors) => {
            setSaving(false)
            if (errors.purchaseBatchId) {
              message.error(`Keberangkatan tidak valid: ${errors.purchaseBatchId}`)
              return
            }
            const firstError = Object.values(errors)[0]
            message.error(
              firstError
                ? `Data belum dapat disimpan: ${firstError}`
                : 'Data belum dapat disimpan. Periksa kembali isian wajib.'
            )
          },
          onSuccess: () => {
            setSaving(false)
            message.success('Pembelian berhasil disimpan.')
          },
          onFinish: () => setSaving(false),
        }
      )
    } catch {
      message.warning('Lengkapi isian wajib yang ditandai merah.')
    }
  }, [form, message, purchase?.id])

  return (
    <>
      <Form
        className="purchase-simple-form"
        form={form}
        layout="vertical"
        initialValues={{
          purchaseType: PurchaseType.import,
          country: CountryISO.CHN,
          details: [emptyDetail()],
          currency: 'CNY',
        }}
        onValuesChange={recalculateDetails}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault()
            handleSave()
          }
        }}
      >
        <Card className="purchase-simple-card" bordered={false}>
          <Flex align="flex-start" justify="space-between" gap={16} wrap>
            <div>
              <Space size={8}>
                <Zap size={22} aria-hidden="true" />
                <Title level={3} style={{ margin: 0 }}>
                  Pembelian Cepat
                </Title>
              </Space>
              <div>
                <Text type="secondary">
                  Masukkan data pembelian secara manual, tambahkan barang, lalu simpan sekali.
                </Text>
              </div>
            </div>
            <Space wrap>
              <Button
                icon={<ArrowLeft size={17} aria-hidden="true" />}
                onClick={() => router.visit('/purchase')}
              >
                Kembali ke Daftar Pembelian
              </Button>
              {purchase?.purchaseNumber && (
                <>
                  <Tag color="purple" bordered={false}>
                    {purchase.purchaseNumber}
                  </Tag>
                  <Button
                    icon={<FilePlus2 size={18} aria-hidden="true" />}
                    onClick={() => router.get('/purchase-simple')}
                  >
                    Pembelian baru
                  </Button>
                </>
              )}
            </Space>
          </Flex>

          <Row gutter={[16, 0]} style={{ marginTop: 24 }}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Keberangkatan"
                name="purchaseBatchId"
                rules={[{ required: true, message: 'Pilih keberangkatan' }]}
              >
                <Select
                  size="large"
                  autoFocus
                  options={batches
                    .filter((batch) => batch.purchaseType === watchedPurchaseType)
                    .map((batch) => ({ value: batch.id, label: batch.batchNumber }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Supplier"
                name="supplierId"
                rules={[{ required: true, message: 'Pilih supplier' }]}
              >
                <SupplierSelect />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Nomor invoice supplier" name="supplierInvoiceNumber">
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Collapse
            ghost
            expandIconPosition="end"
            expandIcon={({ isActive }) => (
              <ChevronDown
                size={18}
                aria-hidden="true"
                style={{ transform: isActive ? 'rotate(180deg)' : undefined }}
              />
            )}
            items={[
              {
                key: 'purchase-options',
                // Keep the form fields registered even while the panel is collapsed.
                // Collapse lazily mounts item content, which otherwise omits required
                // values (such as purchaseType) from validateFields()/the submit payload.
                forceRender: true,
                label: <Text strong>Pengaturan pembelian</Text>,
                children: (
                  <Row gutter={[16, 0]}>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item label="Tipe pembelian" name="purchaseType">
                        <Select
                          size="large"
                          options={[
                            { label: 'Import', value: PurchaseType.import },
                            { label: 'Lokal', value: PurchaseType.local },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item label="Negara" name="country">
                        <CountrySelect size="large" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item
                        label="Mata uang"
                        name="currency"
                        rules={[{ required: true, message: 'Pilih mata uang' }]}
                      >
                        <CurrencySelect size="large" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item label="Tanggal invoice" name="invoiceDate">
                        <LocaleDatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item label="Jatuh tempo" name="dueDate">
                        <LocaleDatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item label="Kurs" name="exchangeRate">
                        <MoneyInput size="large" placeholder="0" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12} lg={6}>
                      <Form.Item label="Target CBM" name="targetCbm">
                        <InputNumber size="large" min={0} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
            ]}
          />
        </Card>

        <Form.List
          name="details"
          rules={[
            {
              validator: async (_, value) => {
                if (!value?.length) {
                  throw new Error('Tambahkan minimal satu barang')
                }
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <Space vertical size={16} style={{ width: '100%' }}>
              <Flex align="center" justify="space-between" gap={12} wrap>
                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    Barang dibeli
                  </Title>
                  <Text type="secondary">Produk dan jumlah adalah isian wajib.</Text>
                </div>
                <Button
                  size="large"
                  icon={<Plus size={18} aria-hidden="true" />}
                  onClick={() => add(emptyDetail())}
                >
                  Tambah barang
                </Button>
              </Flex>

              {fields.map((field, index) => (
                <PurchaseItemCard
                  key={field.key}
                  fieldName={field.name}
                  index={index}
                  canRemove={fields.length > 1}
                  form={form}
                  onRemove={() => remove(field.name)}
                />
              ))}

              <Form.ErrorList errors={errors} />

              <Button
                className="purchase-simple-add-item"
                size="large"
                type="dashed"
                icon={<PackagePlus size={19} aria-hidden="true" />}
                onClick={() => add(emptyDetail())}
              >
                Tambah barang berikutnya
              </Button>
            </Space>
          )}
        </Form.List>

        <div className="purchase-simple-save-bar">
          <Flex align="center" justify="space-between" gap={16} wrap>
            <Space vertical size={0}>
              <Text type="secondary">{watchedDetails.length} barang</Text>
              <Text strong>Total harga tercatat: {formatNumber(estimatedTotal)}</Text>
            </Space>
            <Button
              className="purchase-simple-save-button"
              type="primary"
              size="large"
              icon={<Save size={19} aria-hidden="true" />}
              loading={saving}
              onClick={handleSave}
            >
              Simpan pembelian
            </Button>
          </Flex>
        </div>
      </Form>
      {purchase?.id ? (
        <PurchaseDestinations
          purchaseId={purchase.id}
          details={details}
          apiPrefix="/api/purchase-simple"
          enablePurchaseRequest={false}
          onSaved={() => router.reload({ only: ['purchase', 'details'] })}
        />
      ) : null}
    </>
  )
}

function PurchaseItemCard({ fieldName, index, canRemove, form, onRemove }: PurchaseItemCardProps) {
  const productId = Form.useWatch(['details', fieldName, 'productId'], form)
  const productImagePath = Form.useWatch(['details', fieldName, '__productImagePath'], form)

  return (
    <Card
      className="purchase-simple-card purchase-simple-item-card"
      bordered={false}
      title={
        <Space>
          <span className="purchase-simple-item-number">{index + 1}</span>
          <span>Barang {index + 1}</span>
        </Space>
      }
      extra={
        <Button
          danger
          type="text"
          aria-label={`Hapus barang ${index + 1}`}
          icon={<Trash2 size={18} aria-hidden="true" />}
          disabled={!canRemove}
          onClick={onRemove}
        />
      }
    >
      <Form.Item name={[fieldName, '__productImagePath']} hidden>
        <Input />
      </Form.Item>

      {productId && (
        <Flex justify="center" style={{ marginBottom: 16 }}>
          <Image
            width={88}
            height={88}
            src={productImagePath ? `/${productImagePath}` : '/fallback_img.png'}
            fallback="/fallback_img.png"
            alt={`Gambar produk barang ${index + 1}`}
            style={{ objectFit: 'cover', borderRadius: 8 }}
          />
        </Flex>
      )}

      <Row gutter={[16, 0]}>
        <Col xs={24} md={18}>
          <Form.Item
            label="Produk"
            name={[fieldName, 'productId']}
            rules={[{ required: true, message: 'Pilih produk' }]}
          >
            <ProductSelect
              onDataChange={(product) => {
                const qty = Number(form.getFieldValue(['details', fieldName, 'qty']) ?? 1)
                form.setFieldValue(
                  ['details', fieldName, 'cbmPerUnit'],
                  product.cbmPerUnit ?? undefined
                )
                form.setFieldValue(
                  ['details', fieldName, 'totalCbm'],
                  Number(product.cbmPerUnit ?? 0) * qty
                )
                form.setFieldValue(['details', fieldName, '__productUnitName'], product.unit?.name)
                form.setFieldValue(
                  ['details', fieldName, '__productImagePath'],
                  product.mainImage?.path
                )
              }}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={6}>
          <Form.Item
            label="Jumlah"
            name={[fieldName, 'qty']}
            rules={[{ required: true, message: 'Isi jumlah' }]}
          >
            <InputNumber size="large" min={1} inputMode="numeric" style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item name={[fieldName, 'cbmPerUnit']} hidden>
        <Input />
      </Form.Item>
      <Form.Item name={[fieldName, 'totalCbm']} hidden>
        <Input />
      </Form.Item>
      <Form.Item name={[fieldName, 'id']} hidden>
        <Input />
      </Form.Item>

      <Collapse
        ghost
        expandIconPosition="end"
        expandIcon={({ isActive }) => (
          <ChevronDown
            size={18}
            aria-hidden="true"
            style={{ transform: isActive ? 'rotate(180deg)' : undefined }}
          />
        )}
        items={[
          {
            key: 'item-options',
            label: <Text strong>Detail opsional</Text>,
            children: (
              <>
                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item label="Mata uang" name={[fieldName, 'currency']}>
                      <CurrencySelect size="large" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item label="Gudang tujuan" name={[fieldName, 'targetWarehouseId']}>
                      <WarehouseSelect type={WarehouseType.branch} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item label="Divisi tujuan" name={[fieldName, 'targetDivisionId']}>
                      <DivisionSelect />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item label="PIC" name={[fieldName, 'responsiblePersonId']}>
                      <PersonSelect category={PersonCategory.goods_pic} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item label="Forwarder" name={[fieldName, 'forwarderId']}>
                      <PersonSelect category={PersonCategory.forwarder} />
                    </Form.Item>
                  </Col>
                  <Col xs={24}>
                    <Form.Item label="Kode barang" name={[fieldName, 'code']}>
                      <Input size="large" autoComplete="off" />
                    </Form.Item>
                  </Col>
                </Row>

                <Title level={5}>Harga</Title>
                <Row gutter={[16, 0]}>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Harga satuan" name={[fieldName, 'pricePerUnit']}>
                      <MoneyInput size="large" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Total harga satuan" name={[fieldName, 'totalUnitPrice']}>
                      <MoneyInput size="large" disabled />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Harga mould" name={[fieldName, 'mouldPrice']}>
                      <MoneyInput size="large" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Jumlah mould" name={[fieldName, 'mouldQty']}>
                      <InputNumber min={0} size="large" style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Total harga mould" name={[fieldName, 'totalMouldPrice']}>
                      <MoneyInput size="large" disabled />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Diskon" name={[fieldName, 'discount']}>
                      <MoneyInput size="large" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Ongkir" name={[fieldName, 'shippingCost']}>
                      <MoneyInput size="large" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Grand total" name={[fieldName, 'totalPrice']}>
                      <MoneyInput size="large" disabled />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} lg={8}>
                    <Form.Item label="Satuan produk" name={[fieldName, '__productUnitName']}>
                      <Input size="large" disabled />
                    </Form.Item>
                  </Col>
                </Row>
              </>
            ),
          },
        ]}
      />
    </Card>
  )
}

type PurchaseItemCardProps = {
  fieldName: number
  index: number
  canRemove: boolean
  form: ReturnType<typeof Form.useForm<SimplePurchaseValues>>[0]
  onRemove: () => void
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value)
}
