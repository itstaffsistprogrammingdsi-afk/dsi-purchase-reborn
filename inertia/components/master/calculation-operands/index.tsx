import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { Button, Card, Form, Input, Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { FormPopup } from './form'
import { Search } from 'lucide-react'
import { CalculationItem, CalculationOperand } from '#types/model.type'
import { CalcItemSelect } from '~/components/selects/calc-item-select'
import { CalcTemplateSelect } from '~/components/selects/calc-template-select'

export const masterUrl = '/master/calculation-operands'
export const masterName = 'Operand Kalkulasi'

export function CalculationOperandPage() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<Data>()

  const columns = useMemo(
    (): TableColumnsType<Data> => [
      { title: 'Posisi', dataIndex: 'position' },
      { title: 'Tipe', dataIndex: 'operandType' },
      {
        title: 'Referensi Item Lain',
        render: (_, r) => r.item && `${r.item?.name} (${r.item.code})`,
      },
      { title: 'Nilai Tetap', dataIndex: 'fixedValue' },
      { title: 'Nilai Persentase', dataIndex: 'percentageValue' },
    ],
    []
  )

  const handleClose = useCallback(async () => {
    setExistingData(undefined)
  }, [])

  return (
    <>
      <Card title={masterName} extra={<Filter />}>
        <Table
          size="small"
          rowKey={'id'}
          columns={columns}
          dataSource={data?.data ?? []}
          onRow={(r) => ({ onClick: () => {
              setExistingData(r)
            },
            style: { cursor: 'pointer' },
          })}
          style={{ marginBottom: '1rem' }}
          pagination={{
            total: data?.meta.total,
            current: data?.meta.currentPage,
            pageSize: data?.meta.perPage,
          }}
          onChange={(pagination) => {
            router.get(
              masterUrl,
              {
                page: pagination.current,
              },
              {
                preserveState: true,
                replace: true,
              }
            )
          }}
        />
        <FormPopup existingData={existingData} onClose={handleClose} />
      </Card>
    </>
  )
}

function Filter() {
  const [form] = Form.useForm()
  const { templateId, itemId } = usePage<{ templateId: string }>().props

  const handleSearch = useCallback(() => {
    const nameVal = form.getFieldValue('name')

    router.get(
      masterUrl,
      {
        name: nameVal,
      },
      {
        preserveState: true,
        replace: true,
      }
    )
  }, [form])

  const handleClear = useCallback(() => {
    router.get(
      masterUrl,
      {},
      {
        preserveState: true,
        replace: true,
      }
    )
  }, [])

  return (
    <>
      <Form form={form} initialValues={{ templateId, itemId }}>
        <Space>
          <Form.Item noStyle name={'templateId'} validateStatus={!templateId ? 'error' : undefined}>
            <CalcTemplateSelect
              onChange={(v) => {
                router.get(masterUrl, { template_id: v })
              }}
            />
          </Form.Item>
          <Form.Item noStyle name={'itemId'} validateStatus={!itemId ? 'error' : undefined}>
            <CalcItemSelect
              templateId={templateId}
              onChange={(v) => {
                router.get(masterUrl, { item_id: v, template_id: templateId })
              }}
            />
          </Form.Item>
          <Space.Compact block>
            <Form.Item noStyle name={'name'}>
              <Input onClear={handleClear} allowClear placeholder="Cari..." />
            </Form.Item>
            <Button type="primary" onClick={handleSearch} icon={<Search size={18} />} />
          </Space.Compact>
        </Space>
      </Form>
    </>
  )
}

type Data = CalculationOperand & {
  item?: CalculationItem | null
}

type PageProps = {
  data: PaginatedResponse<Data> | null
}
