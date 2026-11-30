import axiosIns from '~/helpers/axios'
import { REFERENCES } from '~/lib/measure-core'
import { useEffect, useState } from 'react'

export type MeasurementReferenceOption = {
  id: string
  name: string
  kind: 'rect' | 'line'
  widthMm?: number
  heightMm?: number
  lengthMm?: number
  isFavorite?: boolean
  isVerified?: boolean
}

const fallback: MeasurementReferenceOption[] = REFERENCES.map((reference) => ({
  id: reference.id,
  name: reference.label,
  kind: reference.kind === 'line' ? 'line' : 'rect',
  widthMm: 'widthMm' in reference ? reference.widthMm : undefined,
  heightMm: 'heightMm' in reference ? reference.heightMm : undefined,
  lengthMm: 'lengthMm' in reference ? reference.lengthMm : undefined,
}))

export function useMeasurementReferences(open: boolean) {
  const [references, setReferences] = useState<MeasurementReferenceOption[]>(fallback)

  useEffect(() => {
    if (!open) return
    let active = true
    axiosIns
      .get('/api/measure/references')
      .then(({ data }) => {
        if (!active || !Array.isArray(data)) return
        const mapped: MeasurementReferenceOption[] = data
          .filter((item) => item.isActive !== false)
          .map((item) => ({
            id: String(item.id),
            name: String(item.name),
            kind: item.kind === 'line' ? 'line' : 'rect',
            widthMm: item.widthMm === null ? undefined : Number(item.widthMm),
            heightMm: item.heightMm === null ? undefined : Number(item.heightMm),
            lengthMm: item.lengthMm === null ? undefined : Number(item.lengthMm),
            isFavorite: Boolean(item.isFavorite),
            isVerified: Boolean(item.isVerified),
          }))
        if (!mapped.some((item) => item.id === 'custom')) {
          mapped.push({
            id: 'custom',
            name: 'Ukuran custom',
            kind: 'rect',
          })
        }
        if (mapped.length) setReferences(mapped)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [open])

  return references
}
