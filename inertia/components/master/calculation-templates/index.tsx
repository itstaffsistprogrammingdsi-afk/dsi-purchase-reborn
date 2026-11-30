import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { Button, Card, Form, Input, Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { FormPopup } from './form'
import { Check, Search } from 'lucide-react'
import { CalculationTemplate } from '#types/model.type'

export const masterUrl = '/master/calculation-templates'
export const masterName = 'Template Kalkulasi'

export function CalculationTemplatePage() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<CalculationTemplate>()

  const columns = useMemo(
    (): TableColumnsType<CalculationTemplate> => [
      { title: 'Nama', dataIndex: 'name' },
      { title: 'Versi', dataIndex: 'version' },
      { title: 'Aktif?', dataIndex: 'isActive', render: (v) => v && <Check /> },
      { title: 'Deskripsi', dataIndex: 'description' },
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
          dataSource={data.data}
          onRow={(r) => ({ onClick: () => {
              setExistingData(r)
            },
            style: { cursor: 'pointer' },
          })}
          style={{ marginBottom: '1rem' }}
          pagination={{
            total: data.meta.total,
            current: data.meta.currentPage,
            pageSize: data.meta.perPage,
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
      <Form form={form}>
        <Space.Compact block>
          <Form.Item noStyle name={'name'}>
            <Input onClear={handleClear} allowClear placeholder="Cari..." />
          </Form.Item>
          <Button type="primary" onClick={handleSearch} icon={<Search size={18} />} />
        </Space.Compact>
      </Form>
    </>
  )
}

type PageProps = {
  data: PaginatedResponse<CalculationTemplate>
}
