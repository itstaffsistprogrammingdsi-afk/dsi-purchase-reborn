import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { Button, Card, Form, Input, Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { FormPopup } from './form'
import { Check, Search } from 'lucide-react'
import { CalcTemplateSelect } from '~/components/selects/calc-template-select'
import { CalculationItem } from '#types/model.type'

export const masterUrl = '/master/calculation-items'
export const masterName = 'Item Kalkulasi'

export function CalculationItemPage() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<Data>()

  const columns = useMemo(
    (): TableColumnsType<Data> => [
      { title: 'Nomor Urut', dataIndex: 'orderIndex' },
      { title: 'Code', dataIndex: 'code' },
      { title: 'Nama', dataIndex: 'name' },
      { title: 'Tipe Kalkulasi', dataIndex: 'calcType' },
      { title: 'Operator', dataIndex: 'operator' },
      { title: 'Nilai Tetap', dataIndex: 'fixedValue' },
      { title: 'Nilai Persentase', dataIndex: 'percentageValue' },
      { title: 'Hasil Kalkulasi Template Lain', dataIndex: ['templateRef', 'name'] },
      { title: 'Deskripsi', dataIndex: 'description' },
      { title: 'Parent', render: (_, r) => r.parent && `${r.parent?.name} (${r.parent?.code})` },
      { title: 'Hasil Akhir', dataIndex: 'isResult', render: (v) => (v ? <Check /> : '') },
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
  const { templateId } = usePage().props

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
      <Form form={form} initialValues={{ templateId }}>
        <Space>
          <Form.Item noStyle name={'templateId'} validateStatus={!templateId ? 'error' : undefined}>
            <CalcTemplateSelect
              onChange={(v) => {
                router.get(masterUrl, { template_id: v })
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

type Data = CalculationItem & {
  parent?: CalculationItem | null
}

type PageProps = {
  data: PaginatedResponse<Data> | null
}
