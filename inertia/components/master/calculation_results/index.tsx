import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { Card, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { FormPopup } from './form'
import { CalculationResultWithRelations } from '#types/response.type'

export const masterUrl = '/calculation-results'
export const masterName = 'Hasil Kalakulasi'

export function ProductCogsList() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<CalculationResultWithRelations>()

  const columns = useMemo(
    (): TableColumnsType<CalculationResultWithRelations> => [
      { title: 'Template', render: (_, r) => r.templateName },
      { title: 'Owner', render: (_, r) => r.ownerName },
      {
        title: 'Hasil',
        dataIndex: 'value',
        render: (v) => (v ? v : <span style={{ color: 'red' }}>Belum terkalkulasi</span>),
      },
    ],
    []
  )

  const handleClose = useCallback(async () => {
    setExistingData(undefined)
  }, [])

  return (
    <>
      <Card>
        {/* <Filter /> */}
        <Table
          size="small"
          rowKey={'id'}
          columns={columns}
          dataSource={data?.data ?? []}
          onRow={(r) => ({
            onClick: () => {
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

// function Filter() {
//   const [form] = Form.useForm()

//   const handleSearch = useCallback(() => {
//     const nameVal = form.getFieldValue('name')

//     router.get(
//       masterUrl,
//       {
//         name: nameVal,
//       },
//       {
//         preserveState: true,
//         replace: true,
//       }
//     )
//   }, [form])

//   const handleClear = useCallback(() => {
//     router.get(
//       masterUrl,
//       {},
//       {
//         preserveState: true,
//         replace: true,
//       }
//     )
//   }, [])

//   return (
//     <>
//       <Form form={form}>
//         <Space.Compact block>
//           <Form.Item noStyle name={'name'}>
//             <Input onClear={handleClear} allowClear placeholder="Cari..." />
//           </Form.Item>
//           <Button type="primary" onClick={handleSearch} icon={<Search size={18} />} />
//         </Space.Compact>
//       </Form>
//     </>
//   )
// }

type PageProps = {
  data: PaginatedResponse<CalculationResultWithRelations>
}
