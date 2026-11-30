import {
  Button,
  Col,
  Collapse,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Typography,
  Upload,
} from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { useDebounce } from '~/hooks/use_debounce'
import { ChevronDown, Plus, Save, UploadIcon } from 'lucide-react'
import { useMessage } from '~/context/message_provider'
import type { Product } from '#types/model.type'
import type { AxiosResponse } from 'axios'
import { ProductCategorySelect } from './product-category-select'
import { ProductTypeSelect } from './product-type-select'
import { UnitSelect } from './unit-select'
import imageCompression from 'browser-image-compression'
import { MoneyInput } from '~/components/input/money-input'

const { Text } = Typography

type ProductOption = Product & { value: string; label: string }

function buildProductLabel(product?: Partial<Product> | null) {
  if (!product) {
    return ''
  }

  return [product.name, product.unit?.name].filter(Boolean).join(' - ')
}

function toProductOption(product: Product): ProductOption {
  return {
    ...product,
    value: product.id,
    label: buildProductLabel(product),
  }
}

export function ProductSelect({
  value,
  onChange,
  onLabelChange,
  onDataChange,
  disabled,
  allowClear,
  suggestedProducts,
  suggestionsLoading,
}: Props) {
  const [search, setSearch] = useState<string>('')
  const [_val, _setVal] = useState<string | undefined>(value)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['products', search],
    queryFn: async () => {
      const response = await axiosIns.get<Product[]>('/api/products', {
        params: { search: search.trim(), withMainImage: true, withUnit: true },
      })
      return response.data.map(toProductOption)
    },
    placeholderData: [],
    enabled: suggestedProducts === undefined || Boolean(search),
  })

  const { data: selected } = useQuery({
    queryKey: ['selected-products', _val],
    queryFn: async () => {
      const response = await axiosIns.get<Product>(`/api/products/${_val}`, {
        params: { withMainImage: true, withUnit: true },
      })
      return toProductOption(response.data)
    },
    enabled: Boolean(_val),
  })

  const suggestedData = useMemo(() => suggestedProducts?.map(toProductOption), [suggestedProducts])

  const mergedData = useMemo(() => {
    const baseData = search ? data : (suggestedData ?? data)
    if (!selected) return baseData

    const exists = baseData.some((item) => item.value === selected.value)
    return exists ? baseData : [selected, ...baseData]
  }, [data, search, selected, suggestedData])

  const debouncedSearch = useDebounce((val: string) => {
    setSearch(val)
  }, 300)

  const handleCreateSuccess = useCallback(
    (p: Product) => {
      _setVal(p.id)
      onChange?.(p.id)
      onDataChange?.(p)
      refetch()
    },
    [onChange, onDataChange, refetch]
  )

  useEffect(() => {
    _setVal(value)
  }, [value])

  return (
    <Select
      showSearch={{ filterOption: false, onSearch: debouncedSearch }}
      value={_val}
      allowClear={allowClear}
      defaultActiveFirstOption={false}
      suffixIcon={null}
      onChange={(d) => {
        _setVal(d)
        onChange?.(d)
        const existing = mergedData.find((item) => item.value === d)
        if (existing) {
          onLabelChange?.(existing.label)
          onDataChange?.(existing)
        }
      }}
      notFoundContent={
        <span style={{ color: 'red' }}>
          {search ? 'Data tidak ditemukan' : 'Tidak ada produk master yang mirip'}
        </span>
      }
      options={mergedData}
      placeholder="Ketik untuk mencari Produk ..."
      loading={isLoading || suggestionsLoading}
      disabled={disabled}
      style={{ width: '100%', minWidth: 0, maxWidth: '100%' }}
      labelRender={({ value: selectedValue, label }) => {
        const product = mergedData.find((item) => item.value === selectedValue)
        return (
          <Space size={8} style={{ minWidth: 0, maxWidth: '100%' }}>
            <ProductThumbnail product={product} size={24} />
            <span
              style={{
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {product ? buildProductLabel(product) : label}
            </span>
          </Space>
        )
      }}
      popupRender={(menu) => (
        <>
          {menu}
          {mergedData.length < 1 && <NewForm onCreateSuccess={handleCreateSuccess} />}
        </>
      )}
      optionRender={(option) => (
        <Row align={'middle'} gutter={[8, 8]}>
          <Col flex="5rem">
            <ProductThumbnail product={option.data} size={64} />
          </Col>
          <Col flex="auto">
            <Space size={0} vertical style={{ width: '100%' }}>
              <b>{buildProductLabel(option.data)}</b>
              <Space wrap>
                <span>{option.data.tradeName}</span>
                <span>({option.data.code})</span>
                <span>{option.data.category?.name}</span>
              </Space>
            </Space>
          </Col>
        </Row>
      )}
    />
  )
}

function ProductThumbnail({ product, size }: { product?: Partial<Product>; size: number }) {
  const path = product?.mainImage?.path ?? product?.frontImage?.path
  return (
    <img
      src={path ? `/${path.replace(/^\//, '')}` : '/fallback_img.png'}
      alt={product?.name ? `Foto ${product.name}` : 'Foto produk'}
      width={size}
      height={size}
      onError={(event) => {
        event.currentTarget.onerror = null
        event.currentTarget.src = '/fallback_img.png'
      }}
      style={{ display: 'block', borderRadius: 6, objectFit: 'cover' }}
    />
  )
}

function NewForm({ onCreateSuccess }: NewFormProps) {
  const [form] = Form.useForm()
  const [open, setOpen] = useState(false)
  const { basicApiOperationMsg } = useMessage()

  const cbmPerUnit = Form.useWatch('cbmPerUnit', form)
  const length = Form.useWatch('lengthCm', form)
  const width = Form.useWatch('widthCm', form)
  const height = Form.useWatch('heightCm', form)

  const { mutate } = useMutation({
    mutationFn: (payload: FormData) => axiosIns.post<Product>('/api/products', payload),
    ...basicApiOperationMsg('menyimpan', 'Product', {
      onSuccess: (d: AxiosResponse<Product>) => {
        onCreateSuccess(d.data)
        setOpen(false)
        form.resetFields()
      },
    }),
  })

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()
    const formData = new FormData()
    const [frontImage, sideImage] = await Promise.all([
      imageCompression(formVal.frontImage[0].originFileObj as File, {
        maxSizeMB: 2,
        maxWidthOrHeight: 2200,
      }),
      imageCompression(formVal.sideImage[0].originFileObj as File, {
        maxSizeMB: 2,
        maxWidthOrHeight: 2200,
      }),
    ])
    formData.append('frontImage', frontImage)
    formData.append('sideImage', sideImage)

    Object.entries(formVal).forEach(([key, value]) => {
      if (key === 'frontImage' || key === 'sideImage') return
      if (value === undefined || value === null) return
      formData.append(key, String(value))
    })

    mutate(formData)
  }, [form, mutate])

  useEffect(() => {
    if (length && width && height) {
      const cbm = Number(((length * width * height) / 1_000_000).toFixed(6))
      form.setFieldValue('cbmPerUnit', cbm)
    } else {
      form.setFieldValue('cbmPerUnit', null)
    }
  }, [length, width, height, form])

  return (
    <>
      <div style={{ padding: '0.8rem 0 0.8rem 0.8rem' }}>
        <Button
          type="primary"
          onClick={() => {
            setOpen(true)
          }}
          icon={<Plus size={18} />}
        >
          Buat Produk Baru
        </Button>
      </div>
      <Modal
        destroyOnHidden
        open={open}
        onCancel={() => setOpen(false)}
        title="Buat Produk Baru"
        footer={
          <Space>
            <Button type="primary" icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form}>
          <Form.Item label="CBM / Unit" name={'cbmPerUnit'} hidden>
            <Input />
          </Form.Item>
          <Row wrap gutter={[16, 0]} justify={'start'}>
            <Col span={24}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Kategori" name={'categoryId'} rules={[{ required: true }]}>
                <ProductCategorySelect />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                label="Foto Front"
                name="frontImage"
                valuePropName="fileList"
                getValueFromEvent={(e) => {
                  if (Array.isArray(e)) return e
                  return e?.fileList
                }}
                rules={[{ required: true, message: 'Foto front wajib diisi' }]}
              >
                <Upload
                  accept="image/*"
                  maxCount={1}
                  beforeUpload={() => false}
                  listType="picture-card"
                  capture="environment"
                >
                  <Space orientation="vertical" size={4} align="center">
                    <UploadIcon size={18} />
                    <span>Pilih Front</span>
                  </Space>
                </Upload>
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                label="Foto Side"
                name="sideImage"
                valuePropName="fileList"
                getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList)}
                rules={[{ required: true, message: 'Foto side wajib diisi' }]}
              >
                <Upload
                  accept="image/*"
                  maxCount={1}
                  beforeUpload={() => false}
                  listType="picture-card"
                  capture="environment"
                >
                  <Space orientation="vertical" size={4} align="center">
                    <UploadIcon size={18} />
                    <span>Pilih Side</span>
                  </Space>
                </Upload>
              </Form.Item>
            </Col>
            <Col span={24}>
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
                    key: 'product-options',
                    label: <Text strong>Detail opsional</Text>,
                    children: (
                      <Row wrap gutter={[16, 0]}>
                        <Col span={24}>
                          <Form.Item label="Kode" name={'code'}>
                            <Input />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item label="Nama Dagang" name={'tradeName'}>
                            <Input />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item label="Tipe" name={'typeId'}>
                            <ProductTypeSelect />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item label="Satuan Produk" name={'unitId'}>
                            <UnitSelect />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item label="Peruntukan" name={'allocation'}>
                            <Input />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item label="Deskripsi" name={'description'}>
                            <Input.TextArea />
                          </Form.Item>
                        </Col>
                        <Col span={8}>
                          <Form.Item label="Panjang" name={'lengthCm'}>
                            <MoneyInput suffix="cm" min={0.01} precision={2} />
                          </Form.Item>
                        </Col>
                        <Col span={8}>
                          <Form.Item label="Lebar" name={'widthCm'}>
                            <MoneyInput suffix="cm" min={0.01} precision={2} />
                          </Form.Item>
                        </Col>
                        <Col span={8}>
                          <Form.Item label="Tinggi" name={'heightCm'}>
                            <MoneyInput suffix="cm" min={0.01} precision={2} />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item label="Harga" name={'basePrice'}>
                            <MoneyInput style={{ width: '100%' }} min={0} />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item label="Harga Ambilan Cabang" name={'branchPickupPrice'}>
                            <MoneyInput style={{ width: '100%' }} min={0} />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item label="CBM / Unit">
                            {Number(cbmPerUnit ?? 0).toFixed(6)}
                          </Form.Item>
                        </Col>
                      </Row>
                    ),
                  },
                ]}
              />
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type NewFormProps = {
  onCreateSuccess: (p: Product) => void
}

type Props = {
  value?: string | undefined
  onChange?: (value: string | undefined) => void
  onLabelChange?: (label: string) => void
  onDataChange?: (d: Product) => void
  disabled?: boolean
  allowClear?: boolean
  suggestedProducts?: Product[]
  suggestionsLoading?: boolean
}
