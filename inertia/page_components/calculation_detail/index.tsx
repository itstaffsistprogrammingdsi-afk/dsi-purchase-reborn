import { router, usePage } from '@inertiajs/react'
import { Button, Card, Space, Table } from 'antd'
import { CalculationItem, CalculationResult, CalculationTemplate } from '#types/model.type'
import { useMemo } from 'react'
import { CalculationItemType } from '#types/enum.type'
import { FixedInput } from './fixed_input'
import { RefreshCcw } from 'lucide-react'

export const masterUrl = '/calculation-results'
export const masterName = 'Hasil Kalakulasi'

export function CalcDetailTable() {
  const { props } = usePage<PageProps>()
  const { calcItems, data, calcResult, calcTemplate, ownerName } = props

  const columns = useMemo(() => buildColumns(calcItems ?? [], calcResult), [calcItems, calcResult])

  return (
    <Card title={`Detail Kalkulasi - ${calcTemplate?.name} - ${ownerName}`}>
      <Table
        scroll={{ x: true }}
        columns={columns}
        dataSource={[{ ...data, key: '1' }]}
        pagination={false}
        bordered
      />
    </Card>
  )
}

function buildColumns(items: CalculationItem[], calcRes: CalculationResult) {
  const sorted = [...items].sort((a, b) => a.orderIndex - b.orderIndex)

  const map = new Map<string, any>()

  const roots: any[] = []

  // create nodes
  sorted.forEach((item) => {
    map.set(item.id, {
      title: item.name,
      key: item.code,
      dataIndex: item.code,
      children: [],
      render: (v: any) => {
        if (item.calcType === CalculationItemType.fixed_input) {
          return (
            <FixedInput itemId={item.id} ownerId={calcRes.ownerId} ownerType={calcRes.ownerType} />
          )
        }
        if (typeof v === 'string' && v.startsWith('err: ')) {
          return (
            <Space vertical>
              <span style={{ color: 'red' }}>{v}</span>
              <Button
                onClick={() => {
                  router.reload()
                }}
                variant="outlined"
                color="primary"
                icon={<RefreshCcw size={16} />}
              />
            </Space>
          )
        }

        return v
      },
    })
  })

  // build tree
  sorted.forEach((item) => {
    const node = map.get(item.id)

    if (item.parentId) {
      const parent = map.get(item.parentId)
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  })

  // remove empty children
  function clean(nodes: any[]) {
    nodes.forEach((n) => {
      if (n.children.length === 0) {
        delete n.children
      } else {
        clean(n.children)
      }
    })
  }

  clean(roots)

  return roots
}

type PageProps = {
  calcItems: CalculationItem[] | null
  data: { [key: string]: string | number }
  calcResult: CalculationResult
  calcTemplate: CalculationTemplate | null
  ownerName: string
}
