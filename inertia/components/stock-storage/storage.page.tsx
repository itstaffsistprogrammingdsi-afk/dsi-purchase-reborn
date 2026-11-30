import { Col, Row, Space } from 'antd'
import { PageTitle } from '../common/page_title'
import { StorageHistoryFilterCard } from './storage-history-filter-card'
import { StorageSessionHistoryCard } from './storage-session-history-card'
import { StorageSessionItemsCard } from './storage-session-items-card'
import { StorageSessionSetupCard } from './storage-session-setup-card'
import { useStorageSessionWorkflow } from './use_storage_session_workflow'

export function StoragePage() {
  const {
    activeSession,
    activeSessionId,
    conditionStatus,
    expiredDate,
    historyFilter,
    scannedItems,
    selectedLocation,
    sessionHistory,
    setConditionStatus,
    setExpiredDate,
    setHistoryFilter,
    createSession,
    deleteItem,
    exportHistory,
    isCreatingSession,
    isDeletingItem,
    isLoadingSession,
    isResolvingLocation,
    isScanningItem,
    isSubmitting,
    isUpdatingItem,
    resetHistoryFilter,
    resetWorkspace,
    resolveLocation,
    scanItem,
    selectSession,
    submitSession,
    updateConditionNotes,
  } = useStorageSessionWorkflow()

  return (
    <Space vertical size="middle" style={{ width: '100%' }}>
      <PageTitle
        title="Penyimpanan"
        subtitle="Scan lokasi, lalu scan QR piece atau bundle carton."
      />

      <StorageHistoryFilterCard
        historyFilter={historyFilter}
        onChangeHistoryFilter={(updater) => setHistoryFilter((current) => updater(current))}
        onExport={exportHistory}
        onResetWorkspace={resetWorkspace}
        onResetFilter={resetHistoryFilter}
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={7}>
          <Space vertical size="middle" style={{ width: '100%' }}>
            <StorageSessionSetupCard
              activeSessionId={activeSessionId}
              conditionStatus={conditionStatus}
              expiredDate={expiredDate}
              isCreatingSession={isCreatingSession}
              isResolvingLocation={isResolvingLocation}
              onChangeConditionStatus={setConditionStatus}
              onChangeExpiredDate={setExpiredDate}
              onCreateSession={createSession}
              onResolveLocation={resolveLocation}
              selectedLocation={selectedLocation}
            />
            <StorageSessionHistoryCard sessions={sessionHistory} onSelectSession={selectSession} />
          </Space>
        </Col>

        <Col xs={24} xl={17}>
          <StorageSessionItemsCard
            activeSession={activeSession}
            activeSessionId={activeSessionId}
            isDeletingItem={isDeletingItem}
            isLoadingSession={isLoadingSession}
            isScanningItem={isScanningItem}
            isSubmitting={isSubmitting}
            isUpdatingItem={isUpdatingItem}
            onDeleteItem={deleteItem}
            onSubmitSession={submitSession}
            onUpdateConditionNotes={updateConditionNotes}
            onScanPiece={scanItem}
            scannedItems={scannedItems}
          />
        </Col>
      </Row>
    </Space>
  )
}
