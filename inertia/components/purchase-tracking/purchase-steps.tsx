import { useCallback, useMemo } from 'react'
import { PurchaseDetailRecord } from './purchase-tracking'
import { Steps, StepsProps } from 'antd'
import dayjs from 'dayjs'

export function PurchaseSteps({ data, onStepClick }: Props) {
  const handleStepClick = useCallback(
    (movementId: string) => {
      onStepClick(data.id, movementId)
    },
    [data.id, onStepClick]
  )

  const items = useMemo(
    (): StepsProps['items'] =>
      data.movements.map((d) => ({ title: d.location.name,
        content: dayjs(d.date).format('DD-MM-YYYY'),
      })),
    [data.movements]
  )

  return (
    <Steps
      orientation="horizontal"
      type="inline"
      current={data.movements.length}
      size="small"
      items={items}
      styles={{ itemTitle: { overflowWrap: 'break-word', whiteSpace: 'normal' } }}
      onChange={(current) => {
        const movement = data.movements[current]
        handleStepClick(movement.id)
      }}
    />
  )
}

type Props = {
  data: PurchaseDetailRecord
  onStepClick: (detailId: string, movementId: string) => void
}
