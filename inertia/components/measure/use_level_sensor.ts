import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type LevelStatus = 'unsupported' | 'needs-permission' | 'active' | 'denied' | 'waiting'

type OrientationEventConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

function angularDifference(a: number, b: number) {
  return ((a - b + 540) % 360) - 180
}

export function useLevelSensor(threshold = 2) {
  const [status, setStatus] = useState<LevelStatus>('waiting')
  const [beta, setBeta] = useState<number | null>(null)
  const [gamma, setGamma] = useState<number | null>(null)
  const [offset, setOffset] = useState<{ beta: number; gamma: number } | null>(null)
  const listening = useRef(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('DeviceOrientationEvent' in window)) {
      setStatus('unsupported')
      return
    }
    const constructor = window.DeviceOrientationEvent as OrientationEventConstructor
    setStatus(constructor.requestPermission ? 'needs-permission' : 'active')
  }, [])

  useEffect(() => {
    if (status !== 'active' || listening.current) return
    listening.current = true

    const handler = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return
      setBeta(event.beta)
      setGamma(event.gamma)
    }

    window.addEventListener('deviceorientation', handler, true)
    return () => {
      window.removeEventListener('deviceorientation', handler, true)
      listening.current = false
    }
  }, [status])

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setStatus('unsupported')
      return false
    }
    const constructor = window.DeviceOrientationEvent as OrientationEventConstructor
    if (!constructor.requestPermission) {
      setStatus('active')
      return true
    }
    try {
      const permission = await constructor.requestPermission()
      setStatus(permission === 'granted' ? 'active' : 'denied')
      return permission === 'granted'
    } catch {
      setStatus('denied')
      return false
    }
  }, [])

  const calibrate = useCallback(() => {
    if (beta === null || gamma === null) return
    setOffset({ beta, gamma })
  }, [beta, gamma])

  const resetCalibration = useCallback(() => setOffset(null), [])

  const reading = useMemo(() => {
    if (beta === null || gamma === null) {
      return { deviation: null, pitch: null, roll: null, level: false, label: 'Menunggu sensor' }
    }

    let pitch: number
    let roll: number
    if (offset) {
      pitch = angularDifference(beta, offset.beta)
      roll = angularDifference(gamma, offset.gamma)
    } else {
      // Tanpa kalibrasi: HP datar untuk foto atas (0°) atau tegak untuk
      // foto depan/samping (90°). Roll harus mendekati 0°.
      const flat = Math.abs(angularDifference(beta, 0)) < 45
      pitch = angularDifference(beta, flat ? 0 : 90)
      roll = angularDifference(gamma, 0)
    }

    const deviation = Math.max(Math.abs(pitch), Math.abs(roll))
    const level = deviation <= threshold
    return {
      deviation: Number(deviation.toFixed(1)),
      pitch: Number(pitch.toFixed(1)),
      roll: Number(roll.toFixed(1)),
      level,
      label: level
        ? 'Lurus'
        : deviation <= threshold * 2
          ? 'Hampir lurus'
          : 'Miring — perbaiki posisi HP',
    }
  }, [beta, gamma, offset, threshold])

  return {
    status,
    beta,
    gamma,
    offset,
    ...reading,
    canMeasure: status === 'active' && reading.deviation !== null,
    requestPermission,
    calibrate,
    resetCalibration,
  }
}
