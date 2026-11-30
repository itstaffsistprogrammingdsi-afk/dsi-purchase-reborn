import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Space,
  Switch,
  Upload,
  UploadFile,
} from 'antd'
import { Plus, Save, Trash2, Upload as UploadI } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import { Product } from '#types/model.type'
import { ProductCategorySelect } from '~/components/selects/product-category-select'
import { ProductTypeSelect } from '~/components/selects/product-type-select'
import useIsMobile from '~/hooks/use_is_mobile'
import imageCompression from 'browser-image-compression'
import { MoneyInput } from '~/components/input/money-input'
import { UnitSelect } from '~/components/selects/unit-select'
import axiosIns from '~/helpers/axios'

export function FormPopup({ existingData, onClose }: Props) {
  const { basicOperationMsg, message } = useMessage()
  const [open, setOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [form] = Form.useForm<FormType>()
  const cbmPerUnit = Form.useWatch('cbmPerUnit', form)
  const length = Form.useWatch('lengthCm', form)
  const width = Form.useWatch('widthCm', form)
  const height = Form.useWatch('heightCm', form)
  const frontImage = Form.useWatch('frontImage', form)
  const sideImage = Form.useWatch('sideImage', form)
  const isComposite = Form.useWatch('isComposite', form)
  const isMobile = useIsMobile()

  const handleOpen = useCallback(() => {
    setOpen(true)
    if (!existingData) {
      form.setFieldsValue({ isComposite: false, components: [] })
    }
  }, [existingData, form])

  const handleClose = useCallback(() => {
    setOpen(false)
    form.resetFields()
    onClose?.()
  }, [form, onClose])

  const handleValidationError = useCallback(
    (errors: { name?: string; code?: string }) => {
      const nameError = errors.name ? 'Nama produk sudah digunakan.' : undefined
      const codeError = errors.code ? 'Kode produk sudah digunakan.' : undefined

      form.setFields([
        { name: 'name', errors: nameError ? [nameError] : [] },
        { name: 'code', errors: codeError ? [codeError] : [] },
      ])

      const firstError = nameError ?? codeError
      if (firstError) {
        message.destroy()
        message.error(firstError)
      }
    },
    [form, message]
  )

  const handleSave = useCallback(async () => {
    const formVal = await form.validateFields()
    const { isComposite: compositeEnabled, ...formPayload } = formVal
    const frontFile = formVal.frontImage?.[0]?.originFileObj
    const sideFile = formVal.sideImage?.[0]?.originFileObj
    const [compressedFront, compressedSide] = await Promise.all([
      frontFile ? imageCompression(frontFile, { maxSizeMB: 2, maxWidthOrHeight: 2200 }) : null,
      sideFile ? imageCompression(sideFile, { maxSizeMB: 2, maxWidthOrHeight: 2200 }) : null,
    ])

    const payload: any = {
      ...existingData,
      ...formPayload,
      components: compositeEnabled ? formVal.components : [],
      frontImage: compressedFront,
      sideImage: compressedSide,
    }

    if (existingData) {
      router.put('/master/products/' + existingData.id + window.location.search, payload, {
        ...basicOperationMsg('update', 'Produk', {
          onSuccess: () => {
            handleClose()
          },
          onError: handleValidationError,
        }),
      })
    } else {
      router.post('/master/products', payload, {
        ...basicOperationMsg('menyimpan', 'Produk', {
          onSuccess: () => {
            handleClose()
          },
          onError: handleValidationError,
        }),
      })
    }
  }, [basicOperationMsg, existingData, form, handleClose, handleValidationError])

  const handleDelete = useCallback(async () => {
    if (!existingData) return

    setIsDeleting(true)
    message.loading('Mohon tunggu...')

    try {
      await axiosIns.delete('/master/products/' + existingData.id)
      message.destroy()
      message.success('Berhasil menghapus Produk')
      handleClose()
      router.reload()
    } catch (error: any) {
      message.destroy()
      message.error(error.response?.data?.message ?? 'Gagal menghapus Produk')
    } finally {
      setIsDeleting(false)
    }
  }, [existingData, handleClose, message])

  useEffect(() => {
    if (existingData) {
      handleOpen()
      form.setFieldsValue({
        ...existingData,
        isComposite: Boolean(existingData.components?.length),
        components: existingData.components?.map((component) => ({
          ...component,
          quantityPerUnit: Number(component.quantityPerUnit),
        })),
        frontImage: existingData.frontImage
          ? [
              {
                uid: existingData.frontImage.id,
                name: existingData.frontImage.path.split('/').pop() ?? 'Foto front',
                status: 'done',
                url: `/${existingData.frontImage.path.replace(/^\//, '')}`,
              },
            ]
          : [],
        sideImage: existingData.sideImage
          ? [
              {
                uid: existingData.sideImage.id,
                name: existingData.sideImage.path.split('/').pop() ?? 'Foto side',
                status: 'done',
                url: `/${existingData.sideImage.path.replace(/^\//, '')}`,
              },
            ]
          : [],
      })
    }
  }, [existingData, form, handleOpen])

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
      <Button
        onClick={handleOpen}
        variant="outlined"
        color="primary"
        type="primary"
        icon={<Plus size={16} />}
      >
        Tambah Produk
      </Button>
      <Modal
        title={existingData ? 'Ubah Produk' : 'Tambah Produk'}
        open={open}
        onCancel={handleClose}
        width={isMobile ? 'calc(100vw - 24px)' : '60%'}
        centered={!isMobile}
        style={isMobile ? { top: 12, paddingBottom: 12 } : undefined}
        styles={{
          body: {
            maxHeight: isMobile ? 'calc(100dvh - 190px)' : '70vh',
            overflowY: 'auto',
            overflowX: 'hidden',
          },
        }}
        footer={
          <Space
            orientation={isMobile ? 'vertical' : 'horizontal'}
            size={8}
            style={{ width: isMobile ? '100%' : undefined }}
          >
            {existingData && (
              <Popconfirm
                title="Hapus produk ini?"
                description="Produk hanya dapat dihapus jika belum memiliki data transaksi atau data terkait."
                okText="Hapus"
                cancelText="Batal"
                okButtonProps={{ danger: true, loading: isDeleting }}
                onConfirm={handleDelete}
              >
                <Button danger block={isMobile} icon={<Trash2 size={18} />} loading={isDeleting}>
                  Hapus
                </Button>
              </Popconfirm>
            )}
            <Button type="primary" block={isMobile} icon={<Save size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
      >
        <Form layout="vertical" form={form}>
          <Form.Item label="CBM / Unit" name={'cbmPerUnit'} hidden>
            <Input />
          </Form.Item>
          <Row wrap gutter={[{ xs: 0, sm: 16 }, 0]} justify={'start'}>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Nama" name={'name'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Kode" name={'code'} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Nama Dagang" name={'tradeName'}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Kategori" name={'categoryId'} rules={[{ required: true }]}>
                <ProductCategorySelect />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Tipe/Jenis" name={'typeId'} rules={[{ required: true }]}>
                <ProductTypeSelect />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Satuan Produk" name={'unitId'}>
                <UnitSelect />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Peruntukan" name={'allocation'}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Panjang" name={'lengthCm'}>
                <InputNumber min={0.01} precision={2} style={{ width: '100%' }} suffix="cm" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Lebar" name={'widthCm'}>
                <InputNumber min={0.01} precision={2} style={{ width: '100%' }} suffix="cm" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Tinggi" name={'heightCm'}>
                <InputNumber min={0.01} precision={2} style={{ width: '100%' }} suffix="cm" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Harga Dasar" name={'basePrice'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Harga Ambilan Cabang" name={'branchPickupPrice'}>
                <MoneyInput />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item label="Deskripsi" name={'description'}>
                <Input.TextArea />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Divider titlePlacement="start">Bill of Materials (BOM)</Divider>
              <Form.Item
                label="Penerimaan supplier dipisah per komponen"
                name="isComposite"
                valuePropName="checked"
              >
                <Switch checkedChildren="Ya" unCheckedChildren="Tidak" />
              </Form.Item>
              {isComposite ? (
                <Form.List
                  name="components"
                  rules={[
                    {
                      validator: async (_, components) => {
                        if (!components?.length) {
                          throw new Error('Tambahkan minimal satu komponen BOM')
                        }
                      },
                    },
                  ]}
                >
                  {(fields, { add, remove }, { errors }) => (
                    <Space orientation="vertical" style={{ width: '100%' }}>
                      {fields.map(({ key, name, ...restField }) => (
                        <Card key={key} size="small">
                          <Row gutter={[12, 0]} align="middle">
                            <Col xs={24} md={6}>
                              <Form.Item
                                {...restField}
                                label="Kode Komponen"
                                name={[name, 'code']}
                                rules={[{ required: true }]}
                              >
                                <Input placeholder="Contoh: TUTUP-A" />
                              </Form.Item>
                            </Col>
                            <Col xs={24} md={9}>
                              <Form.Item
                                {...restField}
                                label="Nama Komponen"
                                name={[name, 'name']}
                                rules={[{ required: true }]}
                              >
                                <Input placeholder="Contoh: Tutup Botol A" />
                              </Form.Item>
                            </Col>
                            <Col xs={20} md={7}>
                              <Form.Item
                                {...restField}
                                label="Kebutuhan per Produk"
                                name={[name, 'quantityPerUnit']}
                                rules={[{ required: true }]}
                              >
                                <InputNumber min={1} precision={0} style={{ width: '100%' }} />
                              </Form.Item>
                            </Col>
                            <Col xs={4} md={2}>
                              <Button
                                danger
                                aria-label="Hapus komponen"
                                icon={<Trash2 size={16} />}
                                onClick={() => remove(name)}
                              />
                            </Col>
                          </Row>
                        </Card>
                      ))}
                      <Button
                        type="dashed"
                        icon={<Plus size={16} />}
                        onClick={() => add({ quantityPerUnit: 1 })}
                      >
                        Tambah Komponen
                      </Button>
                      <Form.ErrorList errors={errors} />
                    </Space>
                  )}
                </Form.List>
              ) : null}
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Berat">
                <InputNumber style={{ width: '100%' }} suffix="Kg" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Bentuk" name={'shape'}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="Warna" name={'color'}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item label="CBM / Unit">{Number(cbmPerUnit ?? 0).toFixed(6)}</Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Foto Front"
                name="frontImage"
                valuePropName="fileList"
                getValueFromEvent={(e) => {
                  if (Array.isArray(e)) return e
                  return e?.fileList
                }}
                rules={[{ required: !existingData?.frontImage, message: 'Foto front wajib diisi' }]}
              >
                <Upload
                  accept="image/*"
                  maxCount={1}
                  beforeUpload={() => false}
                  listType="picture-card"
                >
                  {!frontImage?.length && (
                    <Space orientation="vertical" size={4} align="center">
                      <UploadI size={18} />
                      <span>Pilih Front</span>
                    </Space>
                  )}
                </Upload>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Foto Side"
                name="sideImage"
                valuePropName="fileList"
                getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList)}
                rules={[{ required: !existingData?.sideImage, message: 'Foto side wajib diisi' }]}
              >
                <Upload
                  accept="image/*"
                  maxCount={1}
                  beforeUpload={() => false}
                  listType="picture-card"
                >
                  {!sideImage?.length && (
                    <Space orientation="vertical" size={4} align="center">
                      <UploadI size={18} />
                      <span>Pilih Side</span>
                    </Space>
                  )}
                </Upload>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

type Props = {
  existingData: Product | undefined
  onClose?: () => void
}

type FormType = Omit<Product, 'components'> & {
  isComposite: boolean
  components: Array<{ code: string; name: string; quantityPerUnit: number }>
  frontImage: UploadFile[]
  sideImage: UploadFile[]
}
