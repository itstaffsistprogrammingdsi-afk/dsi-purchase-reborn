import { StorageConditionStatus, StorageSessionStatus } from '#types/enum.type'
import type { StorageSession, StorageSessionItem, WarehouseLocation } from '#types/model.type'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import dayjs from 'dayjs'
import { useCallback, useState } from 'react'
import axiosIns from '~/helpers/axios'
import { useMessage } from '~/context/message_provider'

type ScanError = {
  message?: string
}

export function useStorageSessionWorkflow() {
  const queryClient = useQueryClient()
  const { message } = useMessage()

  const [selectedLocation, setSelectedLocation] = useState<WarehouseLocation>()
  const [conditionStatus, setConditionStatus] = useState<StorageConditionStatus>(
    StorageConditionStatus.good
  )
  const [expiredDate, setExpiredDate] = useState<string>()
  const [activeSessionId, setActiveSessionId] = useState<string>()
  const [historyFilter, setHistoryFilter] = useState<{
    warehouseId?: string
    status?: StorageSessionStatus
  }>({ status: StorageSessionStatus.draft })

  const refreshSessionList = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['storage-sessions'] })
  }, [queryClient])

  const refreshActiveSession = useCallback(() => {
    if (activeSessionId) {
      queryClient.invalidateQueries({ queryKey: ['storage-session', activeSessionId] })
    }
  }, [activeSessionId, queryClient])

  const activeSessionQuery = useQuery({
    queryKey: ['storage-session', activeSessionId],
    queryFn: async () => {
      const response = await axiosIns.get<StorageSession>(
        `/api/storage-sessions/${activeSessionId}`
      )
      return response.data
    },
    enabled: Boolean(activeSessionId),
  })

  const draftSessionsQuery = useQuery({
    queryKey: ['storage-sessions', historyFilter],
    queryFn: async () => {
      const response = await axiosIns.get<StorageSession[]>('/api/storage-sessions', {
        params: { ...historyFilter },
      })
      return response.data
    },
  })

  const resolveLocationMutation = useMutation({
    mutationFn: async (value: string) => {
      const response = await axiosIns.get<WarehouseLocation>(
        `/api/warehouse-locations/scan/${encodeURIComponent(value)}`
      )
      return response.data
    },
    onSuccess: (location) => {
      setSelectedLocation(location)
      message.success(`Lokasi ${location.code} siap dipakai`)
    },
    onError: () => {
      message.error('Lokasi tidak ditemukan')
    },
  })

  const createSessionMutation = useMutation({
    mutationFn: async () => {
      if (!selectedLocation?.zone?.warehouseId) {
        throw new Error('Warehouse lokasi tidak ditemukan')
      }

      const response = await axiosIns.post<StorageSession>('/api/storage-sessions', {
        warehouseId: selectedLocation.zone.warehouseId,
        warehouseLocationId: selectedLocation.id,
        conditionStatus,
        expiredDate,
      })
      return response.data
    },
    onSuccess: (session) => {
      setActiveSessionId(session.id)
      refreshSessionList()
      message.success('Session penyimpanan dibuat')
    },
    onError: (error: Error | AxiosError<ScanError>) => {
      const axiosError = error as AxiosError<ScanError>
      message.error(axiosError.response?.data?.message ?? error.message ?? 'Gagal membuat session')
    },
  })

  const scanItemMutation = useMutation({
    mutationFn: async (qrValue: string) => {
      const response = await axiosIns.post<StorageSessionItem>(
        `/api/storage-sessions/${activeSessionId}/items`,
        { qrValue }
      )
      return response.data
    },
    onSuccess: (_, qrValue) => {
      refreshActiveSession()
      refreshSessionList()
      message.success(`${qrValue} masuk daftar simpan`)
    },
    onError: (error: AxiosError<ScanError>) => {
      message.error(error.response?.data?.message ?? 'QR barang tidak valid')
    },
  })

  const updateItemMutation = useMutation({
    mutationFn: async ({ itemId, conditionNotes }: { itemId: string; conditionNotes: string }) => {
      const response = await axiosIns.put<StorageSessionItem>(
        `/api/storage-sessions/${activeSessionId}/items/${itemId}`,
        { conditionNotes }
      )
      return response.data
    },
    onSuccess: () => {
      refreshActiveSession()
      refreshSessionList()
      message.success('Detail kerusakan disimpan')
    },
    onError: (error: AxiosError<ScanError>) => {
      message.error(error.response?.data?.message ?? 'Gagal menyimpan detail kerusakan')
    },
  })

  const deleteItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      await axiosIns.delete(`/api/storage-sessions/${activeSessionId}/items/${itemId}`)
    },
    onSuccess: () => {
      refreshActiveSession()
      refreshSessionList()
      message.success('Item dihapus dari session')
    },
  })

  const submitMutation = useMutation({
    mutationFn: async () => {
      await axiosIns.post(`/api/storage-sessions/${activeSessionId}/submit`)
    },
    onSuccess: () => {
      message.success('Barang berhasil disimpan ke stok')
      setActiveSessionId(undefined)
      setSelectedLocation(undefined)
      setConditionStatus(StorageConditionStatus.good)
      setExpiredDate(undefined)
      refreshSessionList()
    },
    onError: (error: AxiosError<ScanError>) => {
      message.error(error.response?.data?.message ?? 'Gagal submit penyimpanan')
    },
  })

  const resetWorkspace = useCallback(() => {
    setActiveSessionId(undefined)
    setSelectedLocation(undefined)
    setConditionStatus(StorageConditionStatus.good)
    setExpiredDate(undefined)
  }, [])

  const resetHistoryFilter = useCallback(() => {
    setHistoryFilter({ status: StorageSessionStatus.draft })
  }, [])

  const handleExport = useCallback(async () => {
    const query = new URLSearchParams()

    for (const [key, value] of Object.entries(historyFilter)) {
      if (value) {
        query.set(key, String(value))
      }
    }

    try {
      const res = await fetch(`/storage/excel?${query.toString()}`)
      if (!res.ok) {
        throw new Error('Gagal export storage')
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = `storage_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`
      a.click()

      window.URL.revokeObjectURL(url)
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gagal export storage')
    }
  }, [historyFilter, message])

  const handleSelectSession = useCallback((session: StorageSession) => {
    setActiveSessionId(session.id)
    setSelectedLocation(session.location)
    setConditionStatus(session.conditionStatus)
    setExpiredDate(session.expiredDate ?? undefined)
  }, [])

  const handleResolveLocation = useCallback(
    (value: string) => {
      const trimmedValue = value.trim()
      if (!trimmedValue) {
        return false
      }

      resolveLocationMutation.mutate(trimmedValue)
      return true
    },
    [resolveLocationMutation]
  )

  const handleScanItem = useCallback(
    (value: string) => {
      const trimmedValue = value.trim()

      if (!activeSessionId) {
        message.warning('Buat session penyimpanan dulu')
        return false
      }

      if (!trimmedValue) {
        return false
      }

      scanItemMutation.mutate(trimmedValue)
      return true
    },
    [activeSessionId, message, scanItemMutation]
  )

  return {
    activeSession: activeSessionQuery.data,
    activeSessionId,
    conditionStatus,
    expiredDate,
    historyFilter,
    scannedItems: activeSessionQuery.data?.items ?? [],
    selectedLocation,
    sessionHistory: draftSessionsQuery.data ?? [],
    setConditionStatus,
    setExpiredDate,
    setHistoryFilter,
    createSession: () => createSessionMutation.mutate(),
    deleteItem: (itemId: string) => deleteItemMutation.mutate(itemId),
    exportHistory: handleExport,
    isCreatingSession: createSessionMutation.isPending,
    isDeletingItem: deleteItemMutation.isPending,
    isLoadingSession: activeSessionQuery.isFetching,
    isResolvingLocation: resolveLocationMutation.isPending,
    isScanningItem: scanItemMutation.isPending,
    isSubmitting: submitMutation.isPending,
    isUpdatingItem: updateItemMutation.isPending,
    resetHistoryFilter,
    resetWorkspace,
    resolveLocation: handleResolveLocation,
    scanItem: handleScanItem,
    selectSession: handleSelectSession,
    submitSession: () => submitMutation.mutate(),
    updateConditionNotes: (itemId: string, conditionNotes: string) =>
      updateItemMutation.mutate({ itemId, conditionNotes }),
  }
}
