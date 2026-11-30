import { useEffect, useState } from 'react'
import { Image, Upload } from 'antd'
import type { GetProp, UploadFile, UploadProps } from 'antd'
import { Plus } from 'lucide-react'
import { Image as ImageType, PurchaseInvoice } from '#types/model.type'
import { ImageOwnerType } from '#types/enum.type'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'

type FileType = Parameters<GetProp<UploadProps, 'beforeUpload'>>[0]

const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = (error) => reject(error)
  })

export function InvoiceImages({ invoice }: { invoice: PurchaseInvoice }) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewImage, setPreviewImage] = useState('')
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const { message } = useMessage()

  useEffect(() => {
    async function fetchImages() {
      try {
        const { data } = await axiosIns.get<ImageType[]>(`/api/images`, {
          params: { ownerType: ImageOwnerType.purchase_invoice, ownerId: invoice.id },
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
        message.error('Failed load images')
      }
    }
    fetchImages()
  }, [invoice.id, message])

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType)
    }

    setPreviewImage(file.url || (file.preview as string))
    setPreviewOpen(true)
  }

  const handleChange: UploadProps['onChange'] = ({ fileList: newFileList }) => {
    setFileList(newFileList)
  }

  const uploadButton = (
    <button style={{ border: 0, background: 'none' }} type="button">
      <Plus size={18} />
      <div style={{ marginTop: 8 }}>Upload</div>
    </button>
  )

  return (
    <>
      <Upload
        listType="picture-card"
        fileList={fileList}
        onPreview={handlePreview}
        onChange={handleChange}
        customRequest={async ({ file, onSuccess, onError }) => {
          try {
            const formData = new FormData()

            formData.append('file', file as File)
            formData.append('ownerType', ImageOwnerType.purchase_invoice)
            formData.append('ownerId', invoice.id)

            const { data } = await axiosIns.post<ImageType>(`/api/images`, formData, {
              headers: {
                'Content-Type': 'multipart/form-data',
              },
            })

            setFileList((prev) => [
              ...prev,
              {
                uid: data.id,
                name: data.path,
                status: 'done',
                url: data.path,
              },
            ])

            onSuccess?.(data)
          } catch (error) {
            message.error('Upload failed')
            onError?.(error as Error)
          }
        }}
        onRemove={async (file) => {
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
    </>
  )
}
