import type { SupplierPurchase, SupplierPurchaseAttachment } from '#types/model.type'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Col, Form, Input, Row, Upload, Typography } from 'antd'
import type { UploadFile, UploadProps } from 'antd'
import { Paperclip, Save, UploadCloud } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { PurchaseMutationCallback } from './purchase-ai-types'
import { getApiError } from './purchase-ai-utils'

const acceptedExtensions = /\.(jpe?g|png|webp|pdf|docx?|xlsx?|csv|txt)$/i
const maximumFileSize = 10 * 1024 * 1024

type AdditionalInfoForm = {
  additionalNote?: string
}

type Props = {
  purchase: SupplierPurchase
  onSaved: PurchaseMutationCallback
}

function toUploadFile(attachment: SupplierPurchaseAttachment): UploadFile {
  return {
    uid: attachment.id,
    name: attachment.name,
    size: Number(attachment.size),
    type: attachment.mimeType ?? undefined,
    status: 'done',
    url: `/${attachment.path.replace(/^\//, '')}`,
    response: attachment,
  }
}

export function PurchaseAdditionalInfo({ purchase, onSaved }: Props) {
  const { message } = useMessage()
  const [form] = Form.useForm<AdditionalInfoForm>()
  const [fileList, setFileList] = useState<UploadFile[]>(() =>
    (purchase.attachments ?? []).map(toUploadFile)
  )
  const saveNote = useMutation({
    mutationFn: (values: AdditionalInfoForm) =>
      axiosIns.put(`/api/purchase-ai/${purchase.id}/additional-info`, values),
    onSuccess: () => {
      message.success('Note tambahan disimpan')
      onSaved()
    },
    onError: (error) => message.error(getApiError(error)),
  })

  const handleUploadChange = useCallback<NonNullable<UploadProps['onChange']>>(
    ({ fileList: nextFileList }) => {
      setFileList(
        nextFileList.map((file) => {
          const attachment = file.response as SupplierPurchaseAttachment | undefined
          return attachment?.id ? toUploadFile(attachment) : file
        })
      )
    },
    []
  )

  const validateFile = useCallback<NonNullable<UploadProps['beforeUpload']>>(
    (file) => {
      if (!acceptedExtensions.test(file.name)) {
        message.error('Format lampiran tidak didukung')
        return Upload.LIST_IGNORE
      }

      if (file.size > maximumFileSize) {
        message.error('Ukuran lampiran maksimal 10 MB')
        return Upload.LIST_IGNORE
      }

      return true
    },
    [message]
  )

  return (
    <Card title="Informasi Tambahan" extra={<Paperclip size={18} />}>
      <Row gutter={[24, 16]}>
        <Col xs={24} lg={12}>
          <Form
            form={form}
            layout="vertical"
            initialValues={{ additionalNote: purchase.additionalNote ?? undefined }}
            onFinish={(values) => saveNote.mutate(values)}
          >
            <Form.Item label="Note Tambahan (Opsional)" name="additionalNote">
              <Input.TextArea
                autoSize={{ minRows: 5, maxRows: 10 }}
                maxLength={5000}
                showCount
                placeholder="Tambahkan keterangan, catatan bukti, atau informasi lainnya..."
              />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              icon={<Save size={17} />}
              loading={saveNote.isPending}
            >
              Simpan Note
            </Button>
          </Form>
        </Col>

        <Col xs={24} lg={12} className="purchase-additional-attachments">
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            Lampiran Tambahan (Opsional)
          </Typography.Title>
          <Upload
            multiple
            maxCount={10}
            accept="image/jpeg,image/png,image/webp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
            fileList={fileList}
            listType="picture-card"
            beforeUpload={validateFile}
            onChange={handleUploadChange}
            onPreview={(file) => {
              if (file.url) window.open(file.url, '_blank', 'noopener,noreferrer')
            }}
            customRequest={async ({ file, onSuccess, onError }) => {
              const formData = new FormData()
              formData.append('file', file as File)

              try {
                const { data } = await axiosIns.post<SupplierPurchaseAttachment>(
                  `/api/purchase-ai/${purchase.id}/attachments`,
                  formData,
                  { headers: { 'Content-Type': 'multipart/form-data' } }
                )
                message.success('Lampiran berhasil ditambahkan')
                onSuccess?.(data)
                onSaved()
              } catch (error) {
                message.error(getApiError(error))
                onError?.(error as Error)
              }
            }}
            onRemove={async (file) => {
              const attachment = file.response as SupplierPurchaseAttachment | undefined
              const attachmentId = attachment?.id ?? (file.url ? file.uid : undefined)
              if (!attachmentId) return true

              try {
                await axiosIns.delete(`/api/purchase-ai/${purchase.id}/attachments/${attachmentId}`)
                message.success('Lampiran dihapus')
                onSaved()
                return true
              } catch (error) {
                message.error(getApiError(error))
                return false
              }
            }}
          >
            {fileList.length < 10 ? (
              <button
                type="button"
                aria-label="Tambah lampiran"
                style={{ border: 0, background: 'none', cursor: 'pointer' }}
              >
                <UploadCloud size={24} />
                <div style={{ marginTop: 6 }}>Tambah</div>
              </button>
            ) : null}
          </Upload>
          <Typography.Text type="secondary">
            Gambar, PDF, Office, CSV, atau TXT. Maksimal 10 file, masing-masing 10 MB.
          </Typography.Text>
        </Col>
      </Row>
    </Card>
  )
}
