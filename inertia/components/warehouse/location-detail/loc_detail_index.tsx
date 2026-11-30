import { StorageConditionStatus } from '#types/enum.type'
import type { Product, Stock, StockUnit, WarehouseLocation } from '#types/model.type'
import { useQuery } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Col,
  Image,
  Progress,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
  TableColumnsType,
  Typography,
} from 'antd'
import { Download, ShoppingBasketIcon } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { InternalTransferForm } from './internal_transfer_form'
import { useMessage } from '~/context/message_provider'
import { formatCbm, formatDimensions } from '../location/capacity'

type Props = {
  activeLocation: WarehouseLocation | undefined
}

type StockWithProduct = Stock & {
  product?: Product
}

export function LocDetailIndex({ activeLocation }: Props) {
  const [downloadingQr, setDownloadingQr] = useState(false)
  const { message } = useMessage()

  const { data: stockUnits } = useQuery({
    queryKey: ['stock-units', activeLocation?.id],
    enabled: Boolean(activeLocation),
    queryFn: async () => {
      const response = await axiosIns.get<Array<StockUnit>>('/api/stock-units', {
        params: {
          warehouseLocationId: activeLocation?.id,
          status: 'stored',
          limit: 999,
          withProduct: true,
        },
      })
      return response.data
    },
  })

  const conditionSummary = useMemo(() => {
    return (stockUnits ?? []).reduce(
      (summary, unit) => {
        if (unit.conditionStatus === StorageConditionStatus.bad) {
          summary.bad += 1
        } else {
          summary.good += 1
        }

        return summary
      },
      { good: 0, bad: 0 }
    )
  }, [stockUnits])

  const groupedStocks = useMemo(() => {
    const grouped = new Map<
      string,
      StockWithProduct & {
        goodQty: number
        badQty: number
      }
    >()

    for (const unit of stockUnits ?? []) {
      const existing = grouped.get(unit.productId)

      if (!existing) {
        grouped.set(unit.productId, {
          productId: unit.productId,
          warehouseId: unit.warehouseId,
          warehouseLocationId: unit.warehouseLocationId ?? activeLocation?.id ?? '',
          quantity: '1',
          product: unit.product,
          goodQty: unit.conditionStatus === StorageConditionStatus.bad ? 0 : 1,
          badQty: unit.conditionStatus === StorageConditionStatus.bad ? 1 : 0,
        })
        continue
      }

      existing.quantity = String(Number(existing.quantity) + 1)

      if (unit.conditionStatus === StorageConditionStatus.bad) {
        existing.badQty += 1
      } else {
        existing.goodQty += 1
      }
    }

    return Array.from(grouped.values())
  }, [activeLocation?.id, stockUnits])

  const capacityCbm = Number(activeLocation?.capacityCbm ?? 0)
  const usedCbm = Number(activeLocation?.usedCbm ?? 0)
  const availableCbm = Number(activeLocation?.availableCbm ?? 0)
  const overCapacityCbm = Number(activeLocation?.overCapacityCbm ?? 0)
  const utilizationPercentage = Number(activeLocation?.utilizationPercentage ?? 0)
  const unmeasuredQuantity = Number(activeLocation?.unmeasuredQuantity ?? 0)

  const columns = useMemo(
    (): TableColumnsType<(typeof groupedStocks)[number]> => [
      {
        title: 'Foto',
        dataIndex: ['product', 'mainImage', 'path'],
        render: (v) => <Image height="4rem" src={'/' + v} fallback="/fallback_img.png" />,
      },
      { title: 'Produk', dataIndex: ['product', 'name'] },
      {
        title: 'Qty',
        dataIndex: 'quantity',
        render: (v) => <Tag style={{ fontSize: '1.1rem' }}>{Number(v)}</Tag>,
      },
      {
        title: 'Good',
        dataIndex: 'goodQty',
        render: (value) =>
          value > 0 ? (
            <Tag style={{ fontSize: '1.1rem' }} color="green">
              {value}
            </Tag>
          ) : (
            0
          ),
      },
      {
        title: 'Bad',
        dataIndex: 'badQty',
        render: (value) =>
          value > 0 ? (
            <Tag style={{ fontSize: '1.1rem' }} color="red">
              {value}
            </Tag>
          ) : (
            0
          ),
      },
      {
        title: 'Status',
        render: (_, row) => {
          if (row.badQty > 0 && row.goodQty > 0) {
            return <Tag color="orange">Mixed</Tag>
          }

          if (row.badQty > 0) {
            return <Tag color="red">Bad Only</Tag>
          }

          return <Tag color="green">Good Only</Tag>
        },
      },
    ],
    []
  )

  const handleDownloadQr = useCallback(async () => {
    if (!activeLocation) {
      return
    }

    setDownloadingQr(true)

    try {
      const res = await fetch(`/api/warehouse-locations/${activeLocation.id}/qr`)

      if (!res.ok) {
        const error = await res.json().catch(() => null)
        throw new Error(error?.message || 'Gagal mengunduh QR lokasi')
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = `warehouse_location_${activeLocation.code.replace(/[\\/]/g, '-')}.pdf`
      a.click()

      window.URL.revokeObjectURL(url)
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gagal mengunduh QR lokasi')
    } finally {
      setDownloadingQr(false)
    }
  }, [activeLocation, message])

  return (
    <>
      <Card
        title={
          <Space align="center">
            <ShoppingBasketIcon style={{ display: 'flex' }} />
            <span>{activeLocation?.code}</span>
          </Space>
        }
      >
        <Typography.Text copyable style={{ marginBottom: '1rem' }}>
          {activeLocation?.id}
        </Typography.Text>
        <br />
        <Card size="small" type="inner" title="Kapasitas Fisik" style={{ margin: '1rem 0' }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <Statistic
                title="Dimensi (P × L × T)"
                value={formatDimensions(activeLocation ?? {})}
              />
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Statistic title="Kapasitas" value={formatCbm(capacityCbm)} />
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Statistic title="Terpakai" value={formatCbm(usedCbm)} />
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Statistic title="Tersedia" value={formatCbm(availableCbm)} />
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Typography.Text type="secondary">Kepadatan volume</Typography.Text>
              <Progress
                percent={Math.min(utilizationPercentage, 100)}
                status={utilizationPercentage > 100 ? 'exception' : 'normal'}
                format={() => `${utilizationPercentage}%`}
              />
            </Col>
          </Row>

          {capacityCbm <= 0 ? (
            <Alert
              type="info"
              showIcon
              title="Dimensi fisik belum diatur"
              description="Edit lokasi dan isi panjang, lebar, serta tinggi agar kapasitas dan kepadatan dapat dihitung."
              style={{ marginTop: 16 }}
            />
          ) : null}

          {overCapacityCbm > 0 ? (
            <Alert
              type="error"
              showIcon
              title="Kapasitas lokasi terlampaui"
              description={`Volume stok melebihi kapasitas sebesar ${formatCbm(overCapacityCbm)}.`}
              style={{ marginTop: 16 }}
            />
          ) : null}

          {unmeasuredQuantity > 0 ? (
            <Alert
              type="warning"
              showIcon
              title={`${unmeasuredQuantity.toLocaleString('id-ID')} barang belum memiliki CBM`}
              description="Nilai pemakaian dan kepadatan baru menghitung produk yang sudah memiliki CBM per unit."
              style={{ marginTop: 16 }}
            />
          ) : null}
        </Card>
        <Space size="middle" wrap style={{ marginBottom: '1rem' }}>
          <Statistic title="Total Good Unit" value={conditionSummary.good} />
          <Statistic title="Total Bad Unit" value={conditionSummary.bad} />
        </Space>
        <Table
          size="small"
          rowKey={'productId'}
          pagination={false}
          dataSource={groupedStocks}
          columns={columns}
        />
        <Space style={{ marginTop: '1rem' }} wrap>
          <InternalTransferForm activeLocation={activeLocation} stocks={groupedStocks} />
          <Button
            type="default"
            icon={<Download size={18} />}
            disabled={!activeLocation}
            loading={downloadingQr}
            onClick={handleDownloadQr}
          >
            Download QR Lokasi
          </Button>
        </Space>
      </Card>
    </>
  )
}
