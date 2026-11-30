import type { AiPurchaseItem } from '#types/model.type'
import type { SharedProps } from '@adonisjs/inertia/types'
import { usePage } from '@inertiajs/react'
import { Alert, Button, Space, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { Camera, Ruler } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import {
  isArMeasureSupported,
  isNativeApp,
  measureWithCamera,
  type MeasureSupport,
} from '~/helpers/native'
import { useMessage } from '~/context/message_provider'
import { getApiError } from './purchase-ai-utils'
import { PhotoMeasureModal, type PhotoMeasurementValues } from './photo-measure-modal'
import { ManualMeasureModal, type ManualMeasurementValues } from './manual-measure-modal'

type Props = {
  item: AiPurchaseItem
  purchaseId: string
  readonly?: boolean
  onSaved: () => void
}

const methodLabels: Record<string, string> = {
  ai: 'Estimasi AI',
  arcore: 'Diukur ARCore',
  manual_photo: 'Diukur di Foto',
  manual: 'Input Manual',
}

export function ItemMeasurement({ item, purchaseId, readonly, onSaved }: Props) {
  const {
    props: {
      auth: { user: _user },
    },
  } = usePage<SharedProps>()
  const { message } = useMessage()
  const prediction = item.editedResult ?? item.aiResult
  const measurement = item.measurement
  const [support, setSupport] = useState<MeasureSupport | null>(null)
  const [arBusy, setArBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined

    const check = async (attempt = 0) => {
      const result = await isArMeasureSupported()
      if (!active) return
      setSupport(result)
      if (!result.supported && /memeriksa/i.test(result.reason ?? '') && attempt < 5) {
        timer = setTimeout(() => check(attempt + 1), 1000)
      }
    }

    check()
    return () => {
      active = false
      if (timer) clearTimeout(timer)
    }
  }, [])

  const imageUrl = useMemo(() => {
    const path =
      item.frontImage?.path ??
      item.sideImage?.path ??
      item.backImage?.path ??
      item.leftImage?.path ??
      item.topImage?.path ??
      item.bottomImage?.path
    return path ? `/${path}` : null
  }, [item])

  const legacyMeasurement = prediction?.measurementMethod
    ? {
        lengthCm: prediction.lengthCm,
        widthCm: prediction.widthCm,
        heightCm: prediction.heightCm,
        accuracyCm: prediction.measurementAccuracyCm,
        method: prediction.measurementMethod,
        measuredAt: prediction.measuredAt,
        measuredBy: prediction.measuredBy,
        device: prediction.measurementDevice,
      }
    : null

  const activeMeasurement = measurement ?? legacyMeasurement
  const measured = Boolean(activeMeasurement && activeMeasurement.method !== 'ai')
  const method = activeMeasurement?.method
  const aiValues = [item.aiResult?.lengthCm, item.aiResult?.widthCm, item.aiResult?.heightCm]
  const currentValues = measured
    ? [activeMeasurement?.lengthCm, activeMeasurement?.widthCm, activeMeasurement?.heightCm]
    : aiValues
  const hasCurrent = currentValues.some((value) => typeof value === 'number' && value > 0)
  const hasAi = aiValues.some((value) => typeof value === 'number' && value > 0)
  const differs =
    measured &&
    hasAi &&
    currentValues.some((value, index) => {
      const aiValue = aiValues[index]
      if (typeof value !== 'number' || typeof aiValue !== 'number' || !aiValue) return false
      return Math.abs(value - aiValue) / aiValue > 0.3
    })

  const saveMeasurements = async (
    values: { lengthCm?: number; widthCm?: number; heightCm?: number },
    measurementMethod: 'arcore' | 'manual_photo' | 'manual',
    accuracyCm: number,
    device?: string
  ) => {
    await axiosIns.put(`/api/purchase-ai/${purchaseId}/items/${item.id}/measurement`, {
      ...values,
      accuracyCm,
      method: measurementMethod,
      device,
    })
  }

  const handleArMeasure = async () => {
    setError(null)
    setArBusy(true)
    try {
      const result = await measureWithCamera()
      await saveMeasurements(result, 'arcore', result.accuracyCm, result.device)
      message.success('Ukuran dari kamera tersimpan')
      onSaved()
    } catch (measureError) {
      const text = measureError instanceof Error ? measureError.message : 'Pengukuran kamera gagal'
      if (!/batal|cancel/i.test(text)) setError(text)
    } finally {
      setArBusy(false)
    }
  }

  const handleManualSave = async (values: ManualMeasurementValues) => {
    setError(null)
    setSaving(true)
    try {
      await saveMeasurements(values, 'manual', 0, 'Input manual')
      message.success('Ukuran manual tersimpan')
      setManualOpen(false)
      onSaved()
    } catch (saveError) {
      setError(
        saveError instanceof Error && !('response' in saveError)
          ? saveError.message
          : getApiError(saveError)
      )
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoSave = async (values: PhotoMeasurementValues) => {
    setError(null)
    setSaving(true)
    try {
      await saveMeasurements(values, 'manual_photo', values.accuracyCm, 'Foto + penggaris')
      message.success('Ukuran dari foto tersimpan')
      setPhotoOpen(false)
      onSaved()
    } catch (saveError) {
      setError(
        saveError instanceof Error && !('response' in saveError)
          ? saveError.message
          : getApiError(saveError)
      )
    } finally {
      setSaving(false)
    }
  }

  const showArButton = isNativeApp() && support?.supported && !readonly
  const showArUnavailable = isNativeApp() && support && !support.supported && !readonly

  return (
    <div style={{ borderTop: '1px solid #f0e9f1', marginTop: 12, paddingTop: 12 }}>
      <Space orientation="vertical" size={8} style={{ width: '100%' }}>
        <Space wrap>
          <Typography.Text strong>Dimensi</Typography.Text>
          {measured ? (
            <Tag color={method === 'arcore' ? 'purple' : 'blue'} style={{ marginInlineEnd: 0 }}>
              {methodLabels[method ?? 'manual_photo']}
              {activeMeasurement?.accuracyCm
                ? ` · ±${activeMeasurement.accuracyCm.toLocaleString('id-ID')} cm`
                : ''}
            </Tag>
          ) : (
            <Tag style={{ marginInlineEnd: 0 }}>{prediction ? 'Estimasi AI' : 'Belum diukur'}</Tag>
          )}
          {activeMeasurement?.measuredAt && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(activeMeasurement.measuredAt).format('DD/MM/YYYY HH:mm')}
            </Typography.Text>
          )}
        </Space>

        <Typography.Text type="secondary">
          {hasCurrent ? formatDimensions(currentValues) : 'Belum ada dimensi'}
          {hasAi && !measured ? ' · hasil AI, bisa diverifikasi' : ''}
        </Typography.Text>
        {measured && hasAi && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            AI: {formatDimensions(aiValues)}
          </Typography.Text>
        )}
        {!prediction && !measured && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            AI masih memproses. Anda tetap bisa mengukur sekarang; hasilnya akan dibandingkan
            setelah AI selesai.
          </Typography.Text>
        )}
        {differs && (
          <Alert
            type="warning"
            showIcon
            title="Selisih ukur dengan estimasi AI cukup besar. Periksa kembali sebelum finalisasi."
          />
        )}
        {error && <Alert type="error" showIcon title={error} />}
        {showArUnavailable && (
          <Alert
            type="warning"
            showIcon
            title="ARCore tidak tersedia di HP ini"
            description={`${support?.reason ?? 'Perangkat belum mendukung ARCore.'} Gunakan Ukur di Foto + Penggaris; hasilnya tetap bisa dipakai untuk pembelian.`}
          />
        )}

        {!readonly && (
          <Space wrap>
            {showArButton && (
              <Button
                type="primary"
                icon={<Camera size={16} />}
                loading={arBusy}
                onClick={handleArMeasure}
              >
                Ukur dengan Kamera
              </Button>
            )}
            {imageUrl && (
              <Button icon={<Ruler size={16} />} onClick={() => setPhotoOpen(true)}>
                Ukur di Foto + Penggaris
              </Button>
            )}
            <Button onClick={() => setManualOpen(true)}>Input manual</Button>
          </Space>
        )}
      </Space>

      <ManualMeasureModal
        open={manualOpen}
        initialValues={{
          lengthCm: activeMeasurement?.lengthCm ?? prediction?.lengthCm ?? undefined,
          widthCm: activeMeasurement?.widthCm ?? prediction?.widthCm ?? undefined,
          heightCm: activeMeasurement?.heightCm ?? prediction?.heightCm ?? undefined,
        }}
        saving={saving}
        onCancel={() => setManualOpen(false)}
        onSave={handleManualSave}
      />

      <PhotoMeasureModal
        open={photoOpen}
        imageUrl={imageUrl}
        initialValues={{
          lengthCm: activeMeasurement?.lengthCm ?? prediction?.lengthCm,
          widthCm: activeMeasurement?.widthCm ?? prediction?.widthCm,
          heightCm: activeMeasurement?.heightCm ?? prediction?.heightCm,
        }}
        saving={saving}
        onCancel={() => setPhotoOpen(false)}
        onSave={handlePhotoSave}
      />
    </div>
  )
}

function formatDimensions(values: Array<number | null | undefined>) {
  return values
    .map((value) => (typeof value === 'number' && value > 0 ? value.toLocaleString('id-ID') : '—'))
    .join(' × ')
    .concat(' cm')
}
