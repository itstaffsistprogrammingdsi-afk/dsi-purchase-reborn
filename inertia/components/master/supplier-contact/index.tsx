import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { Button, Card, Form, Input, Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { FormPopup } from './form'
import { Supplier, SupplierContact } from '#types/model.type'
import { Search } from 'lucide-react'
import { SupplierSelect } from '~/components/selects/supplier-select'

export const masterUrl = '/master/supplier-contacts'
export const masterName = 'Kontak Supplier'

export function SupplierContactMasterPage() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<SupplierContact>()

  const columns = useMemo(
    (): TableColumnsType<SupplierContact> => [
      { title: 'Nama', dataIndex: 'name' },
      { title: 'Deskripsi', dataIndex: 'description' },
      { title: 'Phone', dataIndex: 'phone' },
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

  const handleSupplierChange = useCallback((supplierId: string) => {
    router.get(
      masterUrl,
      {
        supplierId,
      },
      {
        preserveState: true,
        replace: true,
      }
    )
  }, [])

  return (
    <>
      <Form form={form} layout="inline">
        <Space>
          <Form.Item name="supplier_id" label="Supplier">
            <SupplierSelect onChange={handleSupplierChange} />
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

export type PageProps = {
  data: PaginatedResponse<SupplierContact> | null | undefined
  supplier: Supplier | null
}
