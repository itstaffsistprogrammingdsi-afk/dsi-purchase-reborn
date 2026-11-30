import type { PurchaseBatch, Supplier, SupplierPurchase } from '#types/model.type'
import { router } from '@inertiajs/react'
import { useMutation } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Form,
  Input,
  Row,
  Segmented,
  Select,
  Space,
  Steps,
  Tag,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import { ArrowLeft, Save, Sparkles } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { PageTitle } from '~/components/common/page_title'
import { StickyActionBar } from '~/components/layout/sticky_action_bar'
import { SupplierCombobox } from '~/components/selects/supplier_combobox'
import { useMessage } from '~/context/message_provider'
import useIsMobile from '~/hooks/use_is_mobile'
import axiosIns from '~/helpers/axios'
import type { DraftPurchaseForm } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'
import { CurrencySelect } from '../selects/currency-select'
import { LocaleDatePicker } from '../date-picker/locale-date-picker'

const { Text } = Typography

const DRAFT_KEY = 'dsi.purchase-ai.form-draft'
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
const DEFAULT_TERM_DAYS = 30
const SUPPORTED_CURRENCIES = ['IDR', 'CNY', 'USD']
const currencyNames: Record<string, string> = {
  IDR: 'Rupiah',
  CNY: 'Yuan',
  USD: 'Dolar AS',
}

type FormValues = DraftPurchaseForm & {
  supplierKey?: string
}

type Props = { batches: PurchaseBatch[] }

const stepItems = [
  { title: 'Data invoice' },
  { title: 'Unggah dan cek hasil AI' },
  { title: 'Finalisasi' },
]

export function CreatePurchaseForm({ batches }: Props) {
  const [form] = Form.useForm<FormValues>()
  const purchaseType = Form.useWatch('purchaseType', form) ?? 'import'
  const currency = Form.useWatch('currency', form)
  const invoiceDate = Form.useWatch('invoiceDate', form)
  const dueDate = Form.useWatch('dueDate', form)
  const purchaseBatchId = Form.useWatch('purchaseBatchId', form)
  const supplierInvoiceNumber = Form.useWatch('supplierInvoiceNumber', form)
  const { message } = useMessage()
  const mobile = useIsMobile(900)

  const [initial] = useState(() => {
    const saved = readLocalDraft()
    const defaults = buildDefaults(batches)
    return {
      values: saved ? { ...defaults, ...saved, savedAt: undefined } : defaults,
      restored: Boolean(saved),
    }
  })
  const [restoredDraft, setRestoredDraft] = useState(initial.restored)
  const [supplierLabel, setSupplierLabel] = useState(() =>
    initial.values.supplierKey?.startsWith('new:') ? initial.values.supplierKey.slice(4) : ''
  )

  const create = useMutation({
    mutationFn: (values: DraftPurchaseForm) =>
      axiosIns.post<SupplierPurchase>('/api/purchase-ai', values),
    onSuccess: ({ data }) => {
      window.localStorage.removeItem(DRAFT_KEY)
      message.success('Draft pembelian dibuat. Lanjut tambahkan foto produk.')
      router.visit(`/purchase-ai/${data.id}`)
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const batchOptions = useMemo(
    () =>
      batches
        .filter((batch) => batch.purchaseType === purchaseType)
        .map((batch) => ({ value: batch.id, label: batch.batchNumber })),
    [batches, purchaseType]
  )

  const batchLabel = batches.find((batch) => batch.id === purchaseBatchId)?.batchNumber

  const persistDraft = useCallback((values: FormValues) => {
    const { savedAt: _ignored, ...rest } = values
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...rest, savedAt: Date.now() }))
  }, [])

  const handleSupplierPicked = useCallback(
    ({ supplier, newName }: { supplier?: Supplier; newName?: string }) => {
      const key = supplier ? `id:${supplier.id}` : newName ? `new:${newName}` : undefined
      form.setFieldValue('supplierKey', key)
      setSupplierLabel(supplier?.name ?? newName ?? '')

      if (!supplier) return

      const supplierCurrency = SUPPORTED_CURRENCIES.includes(
        (supplier.currency ?? '').toUpperCase()
      )
        ? supplier.currency!.toUpperCase()
        : undefined
      const nextType = supplierCurrency === 'IDR' ? 'local' : 'import'
      const nextInvoiceDate = form.getFieldValue('invoiceDate') || dayjs().format('YYYY-MM-DD')
      const latestBatch = batches.find((batch) => batch.purchaseType === nextType)

      form.setFieldsValue({
        purchaseType: nextType,
        currency: supplierCurrency ?? (nextType === 'local' ? 'IDR' : 'CNY'),
        dueDate: dayjs(nextInvoiceDate).add(DEFAULT_TERM_DAYS, 'day').format('YYYY-MM-DD'),
        purchaseBatchId: nextType === 'import' ? latestBatch?.id : undefined,
      })
      persistDraft(form.getFieldsValue(true))
    },
    [batches, form, persistDraft]
  )

  const handleSupplierLoaded = useCallback((supplier: Supplier) => {
    setSupplierLabel(supplier.name)
  }, [])

  const handleValuesChange = (changed: Partial<FormValues>) => {
    if (changed.purchaseType) {
      const nextType = changed.purchaseType
      const latestBatch = batches.find((batch) => batch.purchaseType === nextType)
      const currentCurrency = form.getFieldValue('currency')
      form.setFieldsValue({
        purchaseBatchId: nextType === 'import' ? latestBatch?.id : undefined,
        currency:
          nextType === 'local'
            ? 'IDR'
            : currentCurrency === 'IDR' || !currentCurrency
              ? 'CNY'
              : currentCurrency,
      })
    }

    if (changed.invoiceDate && !form.isFieldTouched('dueDate')) {
      form.setFieldValue(
        'dueDate',
        dayjs(changed.invoiceDate).add(DEFAULT_TERM_DAYS, 'day').format('YYYY-MM-DD')
      )
    }

    persistDraft({ ...form.getFieldsValue(true), ...changed })
  }

  const handleFinish = (values: FormValues) => {
    if (!values.supplierKey) {
      message.error('Pilih supplier atau tambahkan toko baru terlebih dahulu.')
      return
    }

    const isNewSupplier = values.supplierKey.startsWith('new:')
    const payload: DraftPurchaseForm = {
      purchaseType: values.purchaseType,
      currency: values.currency,
      purchaseBatchId: values.purchaseType === 'import' ? values.purchaseBatchId : undefined,
      supplierId: isNewSupplier ? undefined : values.supplierKey.slice(3),
      supplierName: isNewSupplier ? values.supplierKey.slice(4) : undefined,
      supplierInvoiceNumber: values.supplierInvoiceNumber?.trim() || undefined,
      invoiceDate: values.invoiceDate,
      dueDate: values.dueDate,
    }
    create.mutate(payload)
  }

  const saveDraftNow = () => {
    persistDraft(form.getFieldsValue(true))
    message.success('Draft tersimpan di perangkat ini')
  }

  const resetDraft = () => {
    window.localStorage.removeItem(DRAFT_KEY)
    form.setFieldsValue(buildDefaults(batches))
    setSupplierLabel('')
    setRestoredDraft(false)
  }

  const summaryItems = [
    { key: 'supplier', label: 'Supplier', children: supplierLabel || 'Belum dipilih' },
    {
      key: 'type',
      label: 'Tipe',
      children: purchaseType === 'local' ? 'Lokal' : 'Impor',
    },
    {
      key: 'currency',
      label: 'Mata uang',
      children: currency ? `${currency} – ${currencyNames[currency] ?? currency}` : '-',
    },
    ...(purchaseType === 'import'
      ? [{ key: 'batch', label: 'Batch', children: batchLabel || 'Belum dipilih' }]
      : []),
    {
      key: 'invoiceNumber',
      label: 'Nomor invoice',
      children: supplierInvoiceNumber?.trim() ? (
        supplierInvoiceNumber
      ) : (
        <Tag color="gold" style={{ marginInlineEnd: 0 }}>
          Boleh menyusul
        </Tag>
      ),
    },
    {
      key: 'invoiceDate',
      label: 'Tanggal invoice',
      children: formatDate(invoiceDate),
    },
    { key: 'dueDate', label: 'Jatuh tempo', children: formatDate(dueDate) },
  ]

  return (
    <Space
      orientation="vertical"
      size="large"
      className="dsi-page-with-sticky"
      style={{ width: '100%', maxWidth: 1240, margin: '0 auto' }}
    >
      <PageTitle
        title="Input Pembelian via Foto (AI)"
        subtitle="Langkah 1 dari 3 — isi data invoice. Setelah draft dibuat, tambahkan foto produk dari berbagai sisi dan periksa hasil AI."
        extra={
          <Button icon={<ArrowLeft size={17} />} onClick={() => router.visit('/purchase')}>
            Kembali
          </Button>
        }
      />

      <Steps size="small" current={0} items={stepItems} responsive />

      {restoredDraft && (
        <Alert
          type="info"
          showIcon
          title="Draft lokal dipulihkan"
          description="Isian terakhir di perangkat ini dimuat kembali. Draft hanya tersimpan di browser, belum di server."
          action={
            <Button size="small" onClick={resetDraft}>
              Mulai baru
            </Button>
          }
        />
      )}

      <Row gutter={[20, 20]} align="top">
        <Col xs={24} xl={16}>
          <Card>
            <Alert
              style={{ marginBottom: 20 }}
              type="info"
              showIcon
              title="Nomor invoice supplier boleh menyusul, tetapi wajib sebelum finalisasi."
            />
            <Form
              form={form}
              layout="vertical"
              className="dsi-ai-form"
              initialValues={initial.values}
              onValuesChange={handleValuesChange}
              onFinish={handleFinish}
            >
              <Row gutter={[20, 0]}>
                <Col span={24}>
                  <Form.Item
                    label="Supplier / toko"
                    name="supplierKey"
                    rules={[
                      { required: true, message: 'Pilih supplier atau tambahkan toko baru.' },
                    ]}
                    extra="Ketik untuk mencari. Tipe, mata uang, dan jatuh tempo terisi otomatis dari supplier; semua tetap bisa diubah."
                  >
                    <div className="dsi-supplier-field">
                      <SupplierCombobox
                        allowClear
                        onPick={handleSupplierPicked}
                        onSupplierLoaded={handleSupplierLoaded}
                      />
                    </div>
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    label="Tipe pembelian"
                    name="purchaseType"
                    rules={[{ required: true }]}
                    extra="Lokal memakai IDR."
                  >
                    <Segmented
                      block
                      options={[
                        { value: 'local', label: 'Lokal' },
                        { value: 'import', label: 'Impor' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    label="Mata uang"
                    name="currency"
                    rules={[{ required: true }]}
                    extra={
                      purchaseType === 'local'
                        ? 'Pembelian lokal memakai IDR.'
                        : 'Mengikuti mata uang supplier jika tersedia.'
                    }
                  >
                    <CurrencySelect style={{ width: '100%' }} />
                  </Form.Item>
                </Col>

                {purchaseType === 'import' && batchOptions.length === 0 && (
                  <Col span={24}>
                    <Alert
                      type="warning"
                      showIcon
                      style={{ marginBottom: 12 }}
                      title="Belum ada batch keberangkatan impor"
                      description="Buat batch terlebih dahulu, lalu kembali ke form ini. Draft lokal Anda tetap tersimpan."
                      action={
                        <Button size="small" onClick={() => router.visit('/purchase-batches')}>
                          Buka Batch
                        </Button>
                      }
                    />
                  </Col>
                )}

                {purchaseType === 'import' && (
                  <Col span={24}>
                    <Form.Item
                      label="Batch keberangkatan"
                      name="purchaseBatchId"
                      rules={[{ required: true, message: 'Pilih batch untuk pembelian impor.' }]}
                      extra="Kelompok pengiriman impor (kapal/kontainer). Default: batch terbaru; ubah jika belum sesuai."
                    >
                      <Select
                        allowClear
                        options={batchOptions}
                        placeholder="Pilih batch keberangkatan"
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                )}

                <Col xs={24} md={12}>
                  <Form.Item
                    label={
                      <Space size={6} wrap>
                        <span>Nomor invoice supplier</span>
                        <Tag color="gold" style={{ marginInlineEnd: 0 }}>
                          boleh menyusul, wajib sebelum finalisasi
                        </Tag>
                      </Space>
                    }
                    name="supplierInvoiceNumber"
                  >
                    <Input placeholder="Contoh: INV/2026/0012" />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    label="Tanggal invoice"
                    name="invoiceDate"
                    rules={[{ required: true, message: 'Isi tanggal invoice.' }]}
                  >
                    <LocaleDatePicker style={{ width: '100%' }} />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    label="Jatuh tempo"
                    name="dueDate"
                    extra="Default termin 30 hari dari tanggal invoice; ubah sesuai kesepakatan supplier."
                  >
                    <LocaleDatePicker style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ marginBlock: 8 }} />

              <StickyActionBar>
                <Text type="secondary" className="dsi-draft-hint" style={{ fontSize: 12 }}>
                  Draft tersimpan otomatis di browser ini.
                </Text>
                <Space>
                  <Button className="dsi-hide-mobile" onClick={() => router.visit('/purchase')}>
                    Batal
                  </Button>
                  <Button icon={<Save size={17} />} onClick={saveDraftNow}>
                    Simpan draft
                  </Button>
                  <Button
                    htmlType="submit"
                    type="primary"
                    size="large"
                    icon={<Sparkles size={18} />}
                    loading={create.isPending}
                  >
                    Buat Draft &amp; Lanjut
                  </Button>
                </Space>
              </StickyActionBar>
            </Form>
          </Card>
        </Col>

        {!mobile && (
          <Col xs={24} xl={8}>
            <Card className="dsi-ai-summary" title="Ringkasan">
              <Descriptions column={1} size="small" items={summaryItems} />
              <Divider style={{ marginBlock: 12 }} />
              <Text type="secondary" style={{ fontSize: 12 }}>
                Ringkasan ini baru data invoice. Produk dan pembayaran ditambahkan setelah draft
                dibuat.
              </Text>
            </Card>
          </Col>
        )}
      </Row>
    </Space>
  )
}

function buildDefaults(batches: PurchaseBatch[]): FormValues {
  const today = dayjs()
  const latestImportBatch = batches.find((batch) => batch.purchaseType === 'import')
  return {
    purchaseType: 'import',
    currency: 'CNY',
    purchaseBatchId: latestImportBatch?.id,
    invoiceDate: today.format('YYYY-MM-DD'),
    dueDate: today.add(DEFAULT_TERM_DAYS, 'day').format('YYYY-MM-DD'),
  }
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = dayjs(value)
  return date.isValid() ? date.format('DD/MM/YYYY') : '-'
}

function readLocalDraft(): FormValues | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as FormValues & { savedAt?: number }
    if (!parsed.savedAt || Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      window.localStorage.removeItem(DRAFT_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}
