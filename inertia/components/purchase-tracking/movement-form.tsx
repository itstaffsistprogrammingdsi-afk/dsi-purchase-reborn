import { Button, Col, Form, Image, Modal, Row, Space, Upload } from 'antd'
import type { GetProp, UploadFile, UploadProps } from 'antd'
import { LocaleDatePicker } from '../date-picker/locale-date-picker'
import { LocationSelect } from '../selects/location-select'
import { MapPinPlus, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Image as ImageType, PurchaseDetailMovement } from '#types/model.type'
import { router } from '@inertiajs/react'
import { useMessage } from '~/context/message_provider'
import dayjs from 'dayjs'
import { PurchaseDetailRecord } from './purchase-tracking'
import axiosIns from '~/helpers/axios'
import { ImageOwnerType } from '#types/enum.type'

type FileType = Parameters<GetProp<UploadProps, 'beforeUpload'>>[0]

const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = (error) => reject(error)
  })

export function MovementForm({ open, onClose, headerData, existingData }: Props) {
  const { basicOperationMsg, message } = useMessage()
  const [form] = Form.useForm<PurchaseDetailMovement>()
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewImage, setPreviewImage] = useState('')
  const [fileList, setFileList] = useState<UploadFile[]>([])

  const handleClose = useCallback(() => {
    onClose()
    form.resetFields()
    setFileList([])
    router.reload()
  }, [form, onClose])

  const uploadMovementImage = useCallback(async (movementId: string, file: File) => {
    const formData = new FormData()

    formData.append('file', file)
    formData.append('ownerType', ImageOwnerType.purchase_detail_movement)
    formData.append('ownerId', movementId)

    return axiosIns.post<ImageType>(`/api/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }, [])

  const uploadPendingImages = useCallback(
    async (movementId: string) => {
      const pendingFiles = fileList.filter((file) => file.originFileObj && !file.url)

      await Promise.all(
        pendingFiles.map((file) => uploadMovementImage(movementId, file.originFileObj as File))
      )
    },
    [fileList, uploadMovementImage]
  )

  const handleSave = useCallback(async () => {
    if (!headerData) {
      console.warn('no head data')
      return
    }

    const formVal = await form.validateFields()
    if (fileList.length < 1) {
      message.error('Minimal upload 1 gambar bukti pergerakan')
      return
    }

    const movementId = existingData?.id ?? crypto.randomUUID()
    const payload: PurchaseDetailMovement = {
      ...existingData,
      ...formVal,
      id: movementId,
      purchaseDetailId: headerData.id,
    }

    try {
      await uploadPendingImages(movementId)
    } catch (error) {
      message.error('Upload bukti pergerakan gagal')
      return
    }

    if (existingData) {
      router.put('/purchase-tracking/movement', payload, {
        ...basicOperationMsg('menyimpan', 'Purchase Movement', {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    } else {
      router.post('/purchase-tracking/movement', payload, {
        ...basicOperationMsg('menyimpan', 'Purchase Movement', {
          onSuccess: () => {
            handleClose()
          },
        }),
      })
    }
  }, [
    headerData,
    form,
    fileList.length,
    existingData,
    message,
    uploadPendingImages,
    basicOperationMsg,
    handleClose,
  ])

  const handleDelete = useCallback(() => {
    if (!existingData) {
      console.warn('no existing data')
      return
    }

    router.delete(`/purchase-tracking/movement/${existingData.id}`, {
      ...basicOperationMsg('menghapus', 'Purchase Movement', {
        onSuccess: () => {
          handleClose()
        },
      }),
    })
  }, [basicOperationMsg, existingData, handleClose])

  useEffect(() => {
    if (existingData) {
      form.setFieldsValue(existingData)
    }
  }, [existingData, form])

  useEffect(() => {
    async function fetchImages() {
      if (!open || !existingData?.id) {
        setFileList([])
        return
      }

      try {
        const { data } = await axiosIns.get<ImageType[]>(`/api/images`, {
          params: {
            ownerType: ImageOwnerType.purchase_detail_movement,
            ownerId: existingData.id,
          },
        })

        setFileList(
          data.map((image) => ({
            uid: image.id,
            name: image.path,
            status: 'done',
            url: '/' + image.path,
          }))
        )
      } catch (error) {
        message.error('Failed load movement proof images')
      }
    }

    fetchImages()
  }, [existingData?.id, message, open])

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType)
    }

    setPreviewImage(file.url || (file.preview as string))
    setPreviewOpen(true)
  }

  const handleUploadChange: UploadProps['onChange'] = ({ fileList: newFileList }) => {
    setFileList(
      newFileList.map((file) => {
        const image = file.response as ImageType | undefined

        if (!image?.id) {
          return file
        }

        return {
          uid: image.id,
          name: image.path,
          status: 'done',
          url: '/' + image.path,
        }
      })
    )
  }

  const uploadButton = (
    <button style={{ border: 0, background: 'none' }} type="button">
      <Plus size={18} />
      <div style={{ marginTop: 8 }}>Upload</div>
    </button>
  )

  return (
    <>
      <Modal
        title={`${existingData ? 'Ubah' : 'Tambah'} pergerakan barang`}
        open={open}
        footer={
          <Space>
            <Button
              disabled={!existingData}
              danger
              icon={<Trash2 size={18} />}
              onClick={handleDelete}
            >
              Hapus
            </Button>
            <Button type="primary" icon={<MapPinPlus size={18} />} onClick={handleSave}>
              Simpan
            </Button>
          </Space>
        }
        onCancel={handleClose}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" initialValues={{ date: dayjs().format('YYYY-MM-DD') }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Lokasi" name={'locationId'} rules={[{ required: true }]}>
                <LocationSelect />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Tanggal" name={'date'} rules={[{ required: true }]}>
                <LocaleDatePicker />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="Bukti pergerakan"
            required
            validateStatus={fileList.length < 1 ? 'error' : undefined}
            help={fileList.length < 1 ? 'Minimal upload 1 gambar bukti pergerakan' : undefined}
          >
            <Upload
              listType="picture-card"
              fileList={fileList}
              onPreview={handlePreview}
              onChange={handleUploadChange}
              customRequest={async ({ file, onSuccess, onError }) => {
                if (!existingData?.id) {
                  onSuccess?.('ok')
                  return
                }

                try {
                  const { data } = await uploadMovementImage(existingData.id, file as File)
                  const uploadFile = file as File & { uid?: string }

                  setFileList((prev) =>
                    prev.map((item) =>
                      item.uid === uploadFile.uid
                        ? {
                            uid: data.id,
                            name: data.path,
                            status: 'done',
                            url: '/' + data.path,
                          }
                        : item
                    )
                  )

                  onSuccess?.(data)
                } catch (error) {
                  message.error('Upload failed')
                  onError?.(error as Error)
                }
              }}
              onRemove={async (file) => {
                if (existingData && fileList.length <= 1) {
                  message.error('Minimal harus ada 1 gambar bukti pergerakan')
                  return false
                }

                if (!file.url) {
                  setFileList((prev) => prev.filter((item) => item.uid !== file.uid))
                  return true
                }

                try {
                  await axiosIns.delete(`/api/images/${file.uid}`)

                  setFileList((prev) => prev.filter((item) => item.uid !== file.uid))

                  return true
                } catch (error) {
                  message.error('Delete failed')
                  return false
                }
              }}
            >
              {fileList.length >= 8 ? null : uploadButton}
            </Upload>
          </Form.Item>
        </Form>

        {previewImage && (
          <Image
            styles={{
              root: { display: 'none' },
            }}
            preview={{
              open: previewOpen,
              onOpenChange: (visible) => setPreviewOpen(visible),
              afterOpenChange: (visible) => !visible && setPreviewImage(''),
            }}
            src={previewImage}
          />
        )}
      </Modal>
    </>
  )
}

type Props = {
  open: boolean
  onClose: () => void
  headerData: PurchaseDetailRecord | undefined
  existingData: PurchaseDetailMovement | undefined
}
