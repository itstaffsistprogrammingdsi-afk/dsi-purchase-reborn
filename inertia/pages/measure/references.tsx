import { Head, router } from '@inertiajs/react'
import {
  Alert,
  Button,
  Card,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Segmented,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd'
import { ArrowLeft, CheckCircle2, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AppLayout } from '../layout/app.layout'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import { getApiError } from '~/components/purchase-ai/purchase-ai-utils'

export type MeasurementReferenceDto = {
  id: string
  name: string
  kind: 'rect' | 'line'
  widthMm: number | string | null
  heightMm: number | string | null
  lengthMm: number | string | null
  thicknessMm: number | string | null
  calibrationAxes: string[] | null
  isFlat: boolean
  isVerified: boolean
  isFavorite: boolean
  isActive: boolean
  notes: string | null
  lastUsedAt: string | null
}

type Props = {
  references: MeasurementReferenceDto[]
  isAdmin: boolean
}

type FormValues = {
  name: string
  kind: 'rect' | 'line'
  widthMm?: number
  heightMm?: number
  lengthMm?: number
  thicknessMm?: number
  notes?: string
  isFlat: boolean
  isFavorite: boolean
  isVerified: boolean
}

export default function Page({ references, isAdmin }: Props) {
  return (
    <AppLayout>
      <Head title="Barang Pembanding" />
      <ReferenceMasterPage references={references} isAdmin={isAdmin} />
    </AppLayout>
  )
}

export function ReferenceMasterPage({ references, isAdmin }: Props) {
  const { message } = useMessage()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<MeasurementReferenceDto | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm<FormValues>()
  const kind = Form.useWatch('kind', form) ?? 'rect'

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue({
      name: '',
      kind: 'rect',
      widthMm: undefined,
      heightMm: undefined,
      lengthMm: undefined,
      thicknessMm: undefined,
      notes: '',
      isFlat: true,
      isFavorite: false,
      isVerified: false,
    })
    setOpen(true)
  }

  const openEdit = (reference: MeasurementReferenceDto) => {
    setEditing(reference)
    form.setFieldsValue({
      name: reference.name,
      kind: reference.kind,
      widthMm: reference.widthMm ? Number(reference.widthMm) : undefined,
      heightMm: reference.heightMm ? Number(reference.heightMm) : undefined,
      lengthMm: reference.lengthMm ? Number(reference.lengthMm) : undefined,
      thicknessMm: reference.thicknessMm ? Number(reference.thicknessMm) : undefined,
      notes: reference.notes ?? '',
      isFlat: reference.isFlat,
      isFavorite: reference.isFavorite,
      isVerified: reference.isVerified,
    })
    setOpen(true)
  }

  const submit = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      const payload = {
        ...values,
        calibrationAxes: values.kind === 'line' ? ['length'] : ['width', 'height'],
      }
      if (editing) {
        await axiosIns.put(`/api/measure/references/${editing.id}`, payload)
        message.success('Pembanding diperbarui')
      } else {
        await axiosIns.post('/api/measure/references', payload)
        message.success('Pembanding ditambahkan')
      }
      setOpen(false)
      router.reload({ only: ['references'] })
    } catch (error) {
      message.error(getApiError(error))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (reference: MeasurementReferenceDto) => {
    try {
      await axiosIns.delete(`/api/measure/references/${reference.id}`)
      message.success('Pembanding dihapus')
      router.reload({ only: ['references'] })
    } catch (error) {
      message.error(getApiError(error))
    }
  }

  const toggleFavorite = async (reference: MeasurementReferenceDto) => {
    try {
      await axiosIns.post(`/api/measure/references/${reference.id}/favorite`)
      router.reload({ only: ['references'] })
    } catch (error) {
      message.error(getApiError(error))
    }
  }

  return (
    <div className="reference-page">
      <div className="reference-header">
        <Button type="text" icon={<ArrowLeft size={18} />} onClick={() => router.visit('/measure')}>
          Kembali
        </Button>
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            Barang Pembanding
          </Typography.Title>
          <Typography.Text type="secondary">
            Objek yang ukurannya diketahui untuk kalibrasi foto.
          </Typography.Text>
        </div>
        <Button type="primary" size="large" icon={<Plus size={18} />} onClick={openCreate}>
          Tambah
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        title="Preset sudah tersedia untuk pemakaian cepat"
        description="Kartu ATM/KTP, A4, uang RMB, dan penggaris 30 cm. Pembanding kustom bisa ditambahkan sendiri."
      />

      {references.length === 0 ? (
        <Empty description="Belum ada pembanding">
          <Button type="primary" onClick={openCreate}>
            Tambah pembanding
          </Button>
        </Empty>
      ) : (
        <div className="reference-grid">
          {references.map((reference) => (
            <Card key={reference.id} size="small" className="reference-card">
              <div className="reference-card-head">
                <div>
                  <Typography.Text strong>{reference.name}</Typography.Text>
                  <div className="reference-dim">
                    {reference.kind === 'line'
                      ? `${Number(reference.lengthMm)} mm`
                      : `${Number(reference.widthMm)} × ${Number(reference.heightMm)} mm`}
                    {reference.thicknessMm ? ` · tebal ${Number(reference.thicknessMm)} mm` : ''}
                  </div>
                </div>
                <Space size={2}>
                  {reference.isVerified && (
                    <Tag color="green" icon={<CheckCircle2 size={12} />}>
                      Verified
                    </Tag>
                  )}
                  {reference.isFavorite && <Tag color="gold">Favorit</Tag>}
                </Space>
              </div>
              {reference.notes && (
                <Typography.Text type="secondary" className="reference-notes">
                  {reference.notes}
                </Typography.Text>
              )}
              <Space wrap size={4} className="reference-actions">
                <Button
                  size="small"
                  type={reference.isFavorite ? 'primary' : 'default'}
                  icon={<Star size={14} />}
                  onClick={() => toggleFavorite(reference)}
                >
                  Favorit
                </Button>
                <Button
                  size="small"
                  icon={<Pencil size={14} />}
                  onClick={() => openEdit(reference)}
                >
                  Edit
                </Button>
                <Popconfirm
                  title="Hapus pembanding?"
                  okText="Hapus"
                  cancelText="Batal"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => remove(reference)}
                >
                  <Button size="small" danger type="text" icon={<Trash2 size={14} />}>
                    Hapus
                  </Button>
                </Popconfirm>
              </Space>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? 'Edit pembanding' : 'Tambah pembanding'}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
        width={520}
      >
        <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item label="Nama" name="name" rules={[{ required: true }]}>
            <Input size="large" placeholder="Contoh: Kartu nama tamu" />
          </Form.Item>
          <Form.Item label="Tipe" name="kind">
            <Segmented
              block
              options={[
                { label: 'Persegi (kartu/A4)', value: 'rect' },
                { label: 'Garis (penggaris)', value: 'line' },
              ]}
            />
          </Form.Item>
          {kind === 'line' ? (
            <Form.Item label="Panjang (mm)" name="lengthMm" rules={[{ required: true }]}>
              <InputNumber min={1} max={10000} style={{ width: '100%' }} addonAfter="mm" />
            </Form.Item>
          ) : (
            <div className="reference-form-row">
              <Form.Item label="Panjang (mm)" name="widthMm" rules={[{ required: true }]}>
                <InputNumber min={1} max={10000} style={{ width: '100%' }} addonAfter="mm" />
              </Form.Item>
              <Form.Item label="Lebar (mm)" name="heightMm" rules={[{ required: true }]}>
                <InputNumber min={1} max={10000} style={{ width: '100%' }} addonAfter="mm" />
              </Form.Item>
            </div>
          )}
          <Form.Item label="Tebal (mm, opsional)" name="thicknessMm">
            <InputNumber min={0} step={0.1} style={{ width: '100%' }} addonAfter="mm" />
          </Form.Item>
          <Form.Item label="Catatan" name="notes">
            <Input.TextArea rows={2} />
          </Form.Item>
          <div className="reference-switches">
            <Form.Item label="Datar/kaku" name="isFlat" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item label="Favorit" name="isFavorite" valuePropName="checked">
              <Switch />
            </Form.Item>
            {isAdmin && (
              <Form.Item label="Terverifikasi" name="isVerified" valuePropName="checked">
                <Switch />
              </Form.Item>
            )}
          </div>
          <Button type="primary" size="large" block loading={saving} htmlType="submit">
            Simpan pembanding
          </Button>
        </Form>
      </Modal>
    </div>
  )
}
