import { StorageConditionStatus } from '#types/enum.type'
import type { StorageSession, StorageSessionItem } from '#types/model.type'
import {
  Alert,
  Button,
  Card,
  Empty,
  Input,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  type InputRef,
  type TableColumnsType,
} from 'antd'
import { AlertCircle, CheckCircle2, PackageCheck, ScanLine, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'

const { Text } = Typography

type DisplayItem = StorageSessionItem & { scanQuantity: number }

type Props = {
  activeSession?: StorageSession
  activeSessionId?: string
  isDeletingItem: boolean
  isScanningItem: boolean
  isSubmitting: boolean
  isUpdatingItem: boolean
  isLoadingSession: boolean
  onDeleteItem: (itemId: string) => void
  onSubmitSession: () => void
  onUpdateConditionNotes: (itemId: string, conditionNotes: string) => void
  onScanPiece: (value: string) => boolean
  scannedItems: StorageSessionItem[]
}

export function StorageSessionItemsCard({
  activeSession,
  activeSessionId,
  isDeletingItem,
  isScanningItem,
  isSubmitting,
  isUpdatingItem,
  isLoadingSession,
  onDeleteItem,
  onSubmitSession,
  onUpdateConditionNotes,
  onScanPiece,
  scannedItems,
}: Props) {
  const pieceInputRef = useRef<InputRef>(null)
  const [pieceScan, setPieceScan] = useState('')
  const isBadSession = activeSession?.conditionStatus === StorageConditionStatus.bad
  const displayItems = useMemo(() => {
    const groups = new Map<string, DisplayItem>()
    for (const item of scannedItems) {
      const key = item.scanGroupId ?? item.id
      const existing = groups.get(key)
      if (existing) existing.scanQuantity += 1
      else groups.set(key, { ...item, scanQuantity: 1 })
    }
    return [...groups.values()]
  }, [scannedItems])
  const missingConditionNotesCount = displayItems.filter(
    (item) => !item.conditionNotes?.trim()
  ).length

  useEffect(() => {
    setPieceScan('')

    if (!activeSessionId) {
      return
    }

    const focusTimeout = window.setTimeout(() => pieceInputRef.current?.focus(), 50)
    return () => window.clearTimeout(focusTimeout)
  }, [activeSessionId])

  useEffect(() => {
    if (!activeSessionId || isScanningItem) {
      return
    }

    const focusTimeout = window.setTimeout(() => pieceInputRef.current?.focus(), 50)
    return () => window.clearTimeout(focusTimeout)
  }, [activeSessionId, isScanningItem])

  const handleScanPiece = () => {
    const didSubmit = onScanPiece(pieceScan)

    if (didSubmit) {
      setPieceScan('')
    }

    pieceInputRef.current?.focus()
  }

  const columns = useMemo((): TableColumnsType<DisplayItem> => {
    const baseColumns: TableColumnsType<DisplayItem> = [
      {
        title: 'QR Barang',
        dataIndex: 'qrValue',
        render: (_, item) => <Text strong>{item.scannedCode ?? item.qrValue}</Text>,
      },
      {
        title: 'Produk',
        render: (_, item) => item.product?.name ?? item.stockUnit?.product?.name ?? '-',
      },
      {
        title: 'Purchase Detail',
        render: (_, item) =>
          item.purchaseDetail?.code ?? item.stockUnit?.purchaseDetail?.code ?? '-',
      },
      { title: 'Qty Piece', dataIndex: 'scanQuantity' },
    ]

    if (isBadSession) {
      baseColumns.push({
        title: 'Detail Kerusakan',
        width: 280,
        render: (_, item) => (
          <Input.TextArea
            autoSize={{ minRows: 1, maxRows: 3 }}
            defaultValue={item.conditionNotes ?? ''}
            placeholder="Wajib diisi untuk stock bad"
            onBlur={(event) => onUpdateConditionNotes(item.id, event.target.value)}
          />
        ),
      })
    }

    baseColumns.push({
      title: 'Aksi',
      width: 80,
      render: (_, item) => (
        <Button
          danger
          size="small"
          icon={<Trash2 size={15} />}
          loading={isDeletingItem}
          onClick={() => onDeleteItem(item.id)}
        />
      ),
    })

    return baseColumns
  }, [isBadSession, isDeletingItem, onDeleteItem, onUpdateConditionNotes])

  return (
    <Card
      title="Scan Barang"
      extra={
        activeSession ? (
          <Tag color={isBadSession ? 'red' : 'green'}>
            <Space size={6}>
              {isBadSession ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
              <span>{activeSession.conditionStatus.toUpperCase()}</span>
            </Space>
          </Tag>
        ) : null
      }
    >
      <Space vertical size="middle" style={{ width: '100%' }}>
        <Space.Compact block>
          <Input
            ref={pieceInputRef}
            size="large"
            value={pieceScan}
            prefix={<PackageCheck size={18} />}
            placeholder="Scan QR barang"
            disabled={!activeSessionId || isScanningItem}
            onChange={(event) => setPieceScan(event.target.value)}
            onPressEnter={handleScanPiece}
          />
          <Button
            icon={<ScanLine size={16} />}
            loading={isScanningItem}
            disabled={!activeSessionId}
            onClick={handleScanPiece}
            size="large"
          />
        </Space.Compact>

        {isBadSession ? (
          <Alert
            showIcon
            type={missingConditionNotesCount > 0 ? 'warning' : 'success'}
            message={
              missingConditionNotesCount > 0
                ? `${missingConditionNotesCount} item bad belum punya detail kerusakan`
                : 'Semua item bad sudah punya detail kerusakan'
            }
            description="Isi detail kerusakan di setiap baris sebelum submit penyimpanan."
          />
        ) : null}

        <Space wrap size={12}>
          <Statistic title="Piece" value={scannedItems.length} />
          <Statistic title="Scan Group" value={displayItems.length} />
          <Statistic title="Session" value={activeSession?.sessionNumber ?? '-'} />
          <Statistic
            title="Expired Date"
            value={
              activeSession?.expiredDate
                ? dayjs(activeSession.expiredDate).format('DD-MM-YYYY')
                : '-'
            }
          />
          {isBadSession ? (
            <Statistic
              title="Note Belum Isi"
              value={missingConditionNotesCount}
              styles={{
                content: { color: missingConditionNotesCount > 0 ? '#cf1322' : '#389e0d' },
              }}
            />
          ) : null}
        </Space>

        <Table
          rowKey="id"
          size="small"
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (total, range) => `${range[0]}–${range[1]} dari ${total} scan group`,
          }}
          columns={columns}
          dataSource={displayItems}
          loading={isLoadingSession || isUpdatingItem}
          locale={{ emptyText: <Empty description="Belum ada QR discan" /> }}
          scroll={{ x: true }}
        />

        <Button
          block
          size="large"
          type="primary"
          icon={<CheckCircle2 size={17} />}
          disabled={
            !activeSessionId ||
            scannedItems.length < 1 ||
            (isBadSession && missingConditionNotesCount > 0)
          }
          loading={isSubmitting}
          onClick={onSubmitSession}
        >
          Submit Penyimpanan
        </Button>
      </Space>
    </Card>
  )
}
