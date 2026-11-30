import type { WarehouseZone } from '#types/model.type'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Popconfirm, Slider, Space, Tooltip, Upload } from 'antd'
import type { UploadProps } from 'antd'
import type { AxiosError } from 'axios'
import { Camera, Save, Settings2, Trash2, X } from 'lucide-react'
import { useCallback } from 'react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { RackPhotoLayout } from './rack_photo_layer'

const maximumFileSize = 10 * 1024 * 1024
const acceptedExtensions = /\.(jpe?g|png|webp)$/i
const baseCanvasWidth = 800
const baseCanvasHeight = 600

type Props = {
  zone?: WarehouseZone
  layout?: RackPhotoLayout
  isEditing: boolean
  disabled: boolean
  onChange: (layout: RackPhotoLayout | undefined) => void
  onEditingChange: (isEditing: boolean) => void
  onZoneChange: (zone: WarehouseZone) => void
}

function getErrorMessage(error: unknown) {
  return (
    (error as AxiosError<{ message?: string }>).response?.data?.message ?? 'Operasi foto rak gagal.'
  )
}

function getInitialLayout(file: File) {
  return new Promise<RackPhotoLayout>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      const scale = Math.min(
        baseCanvasWidth / image.naturalWidth,
        baseCanvasHeight / image.naturalHeight
      )
      const width = Math.max(Math.round(image.naturalWidth * scale), 40)
      const height = Math.max(Math.round(image.naturalHeight * scale), 40)
      URL.revokeObjectURL(url)
      resolve({
        xPosition: Math.round((baseCanvasWidth - width) / 2),
        yPosition: Math.round((baseCanvasHeight - height) / 2),
        width,
        height,
        opacity: 0.5,
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Foto rak tidak dapat dibaca.'))
    }
    image.src = url
  })
}

export function getRackPhotoLayout(zone?: WarehouseZone): RackPhotoLayout | undefined {
  if (!zone?.rackImagePath) return undefined

  return {
    xPosition: Number(zone.rackImageXPosition ?? 0),
    yPosition: Number(zone.rackImageYPosition ?? 0),
    width: Number(zone.rackImageWidth ?? 800),
    height: Number(zone.rackImageHeight ?? 600),
    opacity: Number(zone.rackImageOpacity ?? 0.5),
  }
}

export function RackPhotoControls({
  zone,
  layout,
  isEditing,
  disabled,
  onChange,
  onEditingChange,
  onZoneChange,
}: Props) {
  const queryClient = useQueryClient()
  const { message } = useMessage()

  const refreshZones = useCallback(() => {
    if (zone) {
      queryClient.invalidateQueries({
        queryKey: ['warehouses', zone.warehouseId, 'with_zones'],
      })
    }
  }, [queryClient, zone])

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!zone) throw new Error('Pilih rak terlebih dahulu.')

      const initialLayout = await getInitialLayout(file)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('xPosition', String(initialLayout.xPosition))
      formData.append('yPosition', String(initialLayout.yPosition))
      formData.append('width', String(initialLayout.width))
      formData.append('height', String(initialLayout.height))
      formData.append('opacity', String(initialLayout.opacity))

      const response = await axiosIns.post<WarehouseZone>(
        `/api/warehouse-zones/${zone.id}/rack-photo`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return { zone: response.data, layout: initialLayout }
    },
    onSuccess: ({ zone: updatedZone, layout: nextLayout }) => {
      onZoneChange(updatedZone)
      onChange(nextLayout)
      onEditingChange(true)
      refreshZones()
      message.success('Foto rak berhasil diunggah. Silakan sesuaikan posisinya.')
    },
    onError: (error) => message.error(getErrorMessage(error)),
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!zone || !layout) throw new Error('Foto rak belum tersedia.')
      const response = await axiosIns.put<WarehouseZone>(
        `/api/warehouse-zones/${zone.id}/rack-photo`,
        layout
      )
      return response.data
    },
    onSuccess: (updatedZone) => {
      onZoneChange(updatedZone)
      onEditingChange(false)
      refreshZones()
      message.success('Kalibrasi foto rak disimpan.')
    },
    onError: (error) => message.error(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!zone) throw new Error('Pilih rak terlebih dahulu.')
      const response = await axiosIns.delete<WarehouseZone>(
        `/api/warehouse-zones/${zone.id}/rack-photo`
      )
      return response.data
    },
    onSuccess: (updatedZone) => {
      onZoneChange(updatedZone)
      onChange(undefined)
      onEditingChange(false)
      refreshZones()
      message.success('Foto rak berhasil dihapus.')
    },
    onError: (error) => message.error(getErrorMessage(error)),
  })

  const validateFile = useCallback<NonNullable<UploadProps['beforeUpload']>>(
    (file) => {
      if (!acceptedExtensions.test(file.name)) {
        message.error('Foto rak wajib berupa JPG, PNG, atau WebP.')
        return Upload.LIST_IGNORE
      }
      if (file.size > maximumFileSize) {
        message.error('Ukuran foto rak maksimal 10 MB.')
        return Upload.LIST_IGNORE
      }
      return true
    },
    [message]
  )

  const hasPhoto = Boolean(zone?.rackImagePath && layout)

  return (
    <Space wrap size={8}>
      <Upload
        accept="image/jpeg,image/png,image/webp"
        showUploadList={false}
        beforeUpload={validateFile}
        customRequest={async ({ file, onSuccess, onError }) => {
          try {
            const result = await uploadMutation.mutateAsync(file as File)
            onSuccess?.(result.zone)
          } catch (error) {
            onError?.(error as Error)
          }
        }}
      >
        <Tooltip title={hasPhoto ? 'Ganti foto rak' : 'Upload foto rak'}>
          <Button
            aria-label={hasPhoto ? 'Ganti foto rak' : 'Upload foto rak'}
            icon={<Camera size={18} />}
            loading={uploadMutation.isPending}
            disabled={!zone || disabled || isEditing}
          />
        </Tooltip>
      </Upload>

      {hasPhoto && zone && layout ? (
        <>
          <Tooltip title={isEditing ? 'Batalkan pengaturan foto' : 'Atur foto rak'}>
            <Button
              aria-label={isEditing ? 'Batalkan pengaturan foto' : 'Atur foto rak'}
              color="cyan"
              variant="outlined"
              disabled={disabled}
              icon={isEditing ? <X size={18} /> : <Settings2 size={18} />}
              onClick={() => {
                if (isEditing) onChange(getRackPhotoLayout(zone))
                onEditingChange(!isEditing)
              }}
            />
          </Tooltip>

          {isEditing ? (
            <>
              <Tooltip title="Opacity foto rak">
                <Slider
                  aria-label="Opacity foto rak"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={layout.opacity}
                  style={{ width: 100, marginInline: 8 }}
                  onChange={(opacity) => onChange({ ...layout, opacity })}
                />
              </Tooltip>
              <Tooltip title="Simpan pengaturan foto">
                <Button
                  aria-label="Simpan pengaturan foto rak"
                  type="primary"
                  icon={<Save size={18} />}
                  loading={saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                />
              </Tooltip>
            </>
          ) : null}

          <Popconfirm
            title="Hapus foto rak ini?"
            description="File foto akan dihapus permanen."
            okText="Hapus"
            okButtonProps={{ danger: true }}
            onConfirm={() => deleteMutation.mutate()}
          >
            <Tooltip title="Hapus foto rak">
              <Button
                aria-label="Hapus foto rak"
                danger
                icon={<Trash2 size={18} />}
                loading={deleteMutation.isPending}
                disabled={disabled || isEditing}
              />
            </Tooltip>
          </Popconfirm>
        </>
      ) : null}
    </Space>
  )
}
