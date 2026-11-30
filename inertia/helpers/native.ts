export type MeasureSupport = {
  supported: boolean
  installed?: boolean
  reason?: string
  device?: string
}

export type MeasureResult = {
  lengthCm: number
  widthCm: number
  heightCm: number
  accuracyCm: number
  method: 'arcore'
  measuredAt?: string
  device?: string
  arcoreVersion?: string
}

type NativeCapacitor = {
  isNativePlatform?: () => boolean
  Plugins?: Record<string, Record<string, (...args: unknown[]) => Promise<unknown>>>
}

export function getCapacitor(): NativeCapacitor | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as Window & { Capacitor?: NativeCapacitor }).Capacitor
}

export function isNativeApp() {
  return Boolean(getCapacitor()?.isNativePlatform?.())
}

function measurePlugin() {
  return getCapacitor()?.Plugins?.DsiMeasure
}

export async function isArMeasureSupported(): Promise<MeasureSupport> {
  if (!isNativeApp()) {
    return {
      supported: false,
      reason: 'ARCore hanya tersedia di aplikasi Android DSI Purchase.',
    }
  }

  const plugin = measurePlugin()
  if (!plugin?.isSupported) {
    return {
      supported: false,
      reason: 'Plugin pengukuran tidak ditemukan di APK ini.',
    }
  }

  try {
    return (await plugin.isSupported()) as MeasureSupport
  } catch (error) {
    return {
      supported: false,
      reason: error instanceof Error ? error.message : 'ARCore tidak dapat diperiksa.',
    }
  }
}

export async function getAppVersion(): Promise<{ version: string; build: number } | null> {
  const plugin = measurePlugin()
  if (!isNativeApp() || !plugin?.getAppVersion) return null
  return (await plugin.getAppVersion()) as { version: string; build: number }
}

export async function measureWithCamera(): Promise<MeasureResult> {
  if (!isNativeApp()) throw new Error('Pengukuran kamera hanya tersedia di aplikasi Android.')
  const plugin = measurePlugin()
  if (!plugin?.measure) throw new Error('Plugin pengukuran tidak tersedia.')

  const result = (await plugin.measure({ mode: 'box' })) as MeasureResult
  return result
}
