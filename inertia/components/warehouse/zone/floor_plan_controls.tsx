import type { WarehouseFloorPlan } from '#types/model.type'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Popconfirm, Slider, Space, Tooltip, Upload } from 'antd'
import type { UploadProps } from 'antd'
import type { AxiosError } from 'axios'
import { ImagePlus, Save, Settings2, Trash2, X } from 'lucide-react'
import { useCallback } from 'react'
import { useMessage } from '~/context/message_provider'
import axiosIns from '~/helpers/axios'
import type { FloorPlanLayout } from './floor_plan_layer'

const maximumFileSize = 10 * 1024 * 1024
const acceptedExtensions = /\.(jpe?g|png|webp)$/i
const baseCanvasWidth = 800
const baseCanvasHeight = 600

type Props = {
  warehouseId: string
  floorNumber: number
  floorPlan?: WarehouseFloorPlan | null
  layout?: FloorPlanLayout
  isEditing: boolean
  disabled: boolean
  onChange: (layout: FloorPlanLayout | undefined) => void
  onEditingChange: (isEditing: boolean) => void
}

function getErrorMessage(error: unknown) {
  return (
    (error as AxiosError<{ message?: string }>).response?.data?.message ?? 'Operasi denah gagal.'
  )
}

function getInitialLayout(file: File) {
  return new Promise<FloorPlanLayout>((resolve, reject) => {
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
      reject(new Error('Gambar denah tidak dapat dibaca.'))
    }
    image.src = url
  })
}

function getPersistedLayout(floorPlan: WarehouseFloorPlan): FloorPlanLayout {
  return {
    xPosition: Number(floorPlan.xPosition),
    yPosition: Number(floorPlan.yPosition),
    width: Number(floorPlan.width),
    height: Number(floorPlan.height),
    opacity: Number(floorPlan.opacity),
  }
}

export function FloorPlanControls({
  warehouseId,
  floorNumber,
  floorPlan,
  layout,
  isEditing,
  disabled,
  onChange,
  onEditingChange,
}: Props) {
  const queryClient = useQueryClient()
  const { message } = useMessage()
  const queryKey = ['warehouses', warehouseId, 'with_zones', floorNumber]

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const initialLayout = await getInitialLayout(file)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('xPosition', String(initialLayout.xPosition))
      formData.append('yPosition', String(initialLayout.yPosition))
      formData.append('width', String(initialLayout.width))
      formData.append('height', String(initialLayout.height))
      formData.append('opacity', String(initialLayout.opacity))

      const response = await axiosIns.post<WarehouseFloorPlan>(
        `/api/warehouses/${warehouseId}/floor-plans/${floorNumber}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return { floorPlan: response.data, layout: initialLayout }
    },
    onSuccess: async ({ layout: nextLayout }) => {
      onChange(nextLayout)
      await queryClient.invalidateQueries({ queryKey })
      onEditingChange(true)
      message.success('Denah berhasil diunggah. Silakan sesuaikan posisinya.')
    },
    onError: (error) => message.error(getErrorMessage(error)),
  })

  const saveMutation = useMutation({
    mutationFn: () =>
      axiosIns.put(`/api/warehouses/${warehouseId}/floor-plans/${floorNumber}`, layout),
    onSuccess: () => {
      onEditingChange(false)
      queryClient.invalidateQueries({ queryKey })
      message.success('Kalibrasi denah disimpan.')
    },
    onError: (error) => message.error(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: () => axiosIns.delete(`/api/warehouses/${warehouseId}/floor-plans/${floorNumber}`),
    onSuccess: () => {
      onChange(undefined)
      onEditingChange(false)
      queryClient.invalidateQueries({ queryKey })
      message.success('Denah berhasil dihapus.')
    },
    onError: (error) => message.error(getErrorMessage(error)),
  })

  const validateFile = useCallback<NonNullable<UploadProps['beforeUpload']>>(
    (file) => {
      if (!acceptedExtensions.test(file.name)) {
        message.error('Denah wajib berupa JPG, PNG, atau WebP.')
        return Upload.LIST_IGNORE
      }
      if (file.size > maximumFileSize) {
        message.error('Ukuran denah maksimal 10 MB.')
        return Upload.LIST_IGNORE
      }
      return true
    },
    [message]
  )

  return (
    <Space wrap size={8}>
      <Upload
        accept="image/jpeg,image/png,image/webp"
        showUploadList={false}
        beforeUpload={validateFile}
        customRequest={async ({ file, onSuccess, onError }) => {
          try {
            const result = await uploadMutation.mutateAsync(file as File)
            onSuccess?.(result.floorPlan)
          } catch (error) {
            onError?.(error as Error)
          }
        }}
      >
        <Tooltip title={floorPlan ? 'Ganti denah lantai' : 'Upload denah lantai'}>
          <Button
            aria-label={floorPlan ? 'Ganti denah lantai' : 'Upload denah lantai'}
            icon={<ImagePlus size={18} />}
            loading={uploadMutation.isPending}
            disabled={disabled || isEditing}
          />
        </Tooltip>
      </Upload>

      {floorPlan && layout ? (
        <>
          <Tooltip title={isEditing ? 'Batalkan pengaturan denah' : 'Atur denah'}>
            <Button
              aria-label={isEditing ? 'Batalkan pengaturan denah' : 'Atur denah'}
              color="cyan"
              variant="outlined"
              disabled={disabled}
              icon={isEditing ? <X size={18} /> : <Settings2 size={18} />}
              onClick={() => {
                if (isEditing) {
                  onChange(getPersistedLayout(floorPlan))
                }
                onEditingChange(!isEditing)
              }}
            />
          </Tooltip>

          {isEditing ? (
            <>
              <Tooltip title="Opacity denah">
                <Slider
                  aria-label="Opacity denah"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={layout.opacity}
                  style={{ width: 100, marginInline: 8 }}
                  onChange={(opacity) => onChange({ ...layout, opacity })}
                />
              </Tooltip>
              <Tooltip title="Simpan pengaturan denah">
                <Button
                  aria-label="Simpan pengaturan denah"
                  type="primary"
                  icon={<Save size={18} />}
                  loading={saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                />
              </Tooltip>
            </>
          ) : null}

          <Popconfirm
            title="Hapus denah lantai ini?"
            description="File denah akan dihapus permanen."
            okText="Hapus"
            okButtonProps={{ danger: true }}
            onConfirm={() => deleteMutation.mutate()}
          >
            <Tooltip title="Hapus denah">
              <Button
                aria-label="Hapus denah"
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
