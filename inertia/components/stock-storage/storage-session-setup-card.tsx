import { StorageConditionStatus } from '#types/enum.type'
import type { WarehouseLocation } from '#types/model.type'
import { LocaleDatePicker } from '~/components/date-picker/locale-date-picker'
import { Alert, Button, Card, Input, Radio, Space } from 'antd'
import { AlertCircle, CheckCircle2, MapPin, Play, ScanLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { InputRef } from 'antd'
import { formatCbm } from '../warehouse/location/capacity'

type Props = {
  activeSessionId?: string
  conditionStatus: StorageConditionStatus
  expiredDate?: string
  isCreatingSession: boolean
  isResolvingLocation: boolean
  onChangeConditionStatus: (value: StorageConditionStatus) => void
  onChangeExpiredDate: (value: string | undefined) => void
  onCreateSession: () => void
  onResolveLocation: (value: string) => boolean
  selectedLocation?: WarehouseLocation
}

export function StorageSessionSetupCard({
  activeSessionId,
  conditionStatus,
  expiredDate,
  isCreatingSession,
  isResolvingLocation,
  onChangeConditionStatus,
  onChangeExpiredDate,
  onCreateSession,
  onResolveLocation,
  selectedLocation,
}: Props) {
  const locationInputRef = useRef<InputRef>(null)
  const [locationScan, setLocationScan] = useState('')

  useEffect(() => {
    setLocationScan(selectedLocation?.code ?? '')
  }, [selectedLocation?.code])

  useEffect(() => {
    if (!activeSessionId) {
      window.setTimeout(() => locationInputRef.current?.focus(), 80)
    }
  }, [activeSessionId])

  const handleResolveLocation = () => {
    const didSubmit = onResolveLocation(locationScan)

    if (!didSubmit) {
      locationInputRef.current?.focus()
    }
  }

  return (
    <Card title="Lokasi & Kondisi">
      <Space vertical size="middle" style={{ width: '100%' }}>
        <Space.Compact block>
          <Input
            ref={locationInputRef}
            size="large"
            value={locationScan}
            prefix={<MapPin size={18} />}
            placeholder="Scan QR lokasi atau ketik kode lokasi"
            disabled={Boolean(activeSessionId)}
            onChange={(event) => setLocationScan(event.target.value)}
            onPressEnter={handleResolveLocation}
          />
          <Button
            size="large"
            icon={<ScanLine size={16} />}
            loading={isResolvingLocation}
            disabled={Boolean(activeSessionId)}
            onClick={handleResolveLocation}
          />
        </Space.Compact>

        {selectedLocation ? (
          <Alert
            type={Number(selectedLocation.overCapacityCbm ?? 0) > 0 ? 'warning' : 'success'}
            showIcon
            title={selectedLocation.code}
            description={
              <Space direction="vertical" size={2}>
                <span>Warehouse ID: {selectedLocation.zone?.warehouseId ?? '-'}</span>
                {Number(selectedLocation.capacityCbm ?? 0) > 0 ? (
                  <span>
                    Kapasitas {formatCbm(selectedLocation.capacityCbm)} · Terpakai{' '}
                    {formatCbm(selectedLocation.usedCbm)} · Tersedia{' '}
                    {formatCbm(selectedLocation.availableCbm)} · Kepadatan{' '}
                    {Number(selectedLocation.utilizationPercentage ?? 0)}%
                  </span>
                ) : (
                  <span>Dimensi fisik lokasi belum diatur.</span>
                )}
                {Number(selectedLocation.unmeasuredQuantity ?? 0) > 0 ? (
                  <span>
                    {Number(selectedLocation.unmeasuredQuantity).toLocaleString('id-ID')} barang
                    belum memiliki CBM.
                  </span>
                ) : null}
              </Space>
            }
          />
        ) : (
          <Alert type="info" showIcon title="Belum ada lokasi aktif" />
        )}

        <Radio.Group
          block
          optionType="button"
          buttonStyle="outline"
          value={conditionStatus}
          disabled={Boolean(activeSessionId)}
          onChange={(event) => onChangeConditionStatus(event.target.value)}
          options={[
            {
              label: (
                <Space size={8}>
                  <CheckCircle2 style={{ display: 'flex' }} size={16} color="#389e0d" />
                  <span style={{ color: '#389e0d', fontWeight: 600 }}>Good</span>
                </Space>
              ),
              value: StorageConditionStatus.good,
            },
            {
              label: (
                <Space size={8}>
                  <AlertCircle style={{ display: 'flex' }} size={16} color="#cf1322" />
                  <span style={{ color: '#cf1322', fontWeight: 600 }}>Bad</span>
                </Space>
              ),
              value: StorageConditionStatus.bad,
            },
          ]}
        />

        <LocaleDatePicker
          value={expiredDate}
          disabled={Boolean(activeSessionId)}
          placeholder="Expired date opsional"
          onChange={(value) => onChangeExpiredDate(value ?? undefined)}
        />

        {expiredDate ? (
          <Alert
            showIcon
            type="info"
            title="Expired date aktif"
            description="Tanggal expired ini akan diterapkan ke semua unit pada session ini saat submit."
          />
        ) : null}

        {conditionStatus === StorageConditionStatus.bad && !activeSessionId ? (
          <Alert
            showIcon
            type="warning"
            title="Mode bad aktif"
            description="Setiap QR yang discan wajib diisi detail kerusakan sebelum session bisa disubmit."
          />
        ) : null}

        <Button
          block
          size="large"
          type="primary"
          icon={<Play size={17} />}
          disabled={!selectedLocation || Boolean(activeSessionId)}
          loading={isCreatingSession}
          onClick={onCreateSession}
        >
          Mulai Session
        </Button>
      </Space>
    </Card>
  )
}
