import { PaginatedResponse } from '#types/lucid.type'
import { router, usePage } from '@inertiajs/react'
import { Button, Card, Form, Image, Input, Space, Table, TableColumnsType, Tag } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { FormPopup } from './form'
import { Product } from '#types/model.type'
import { PageTitle } from '~/components/common/page_title'
import { Search } from 'lucide-react'

export const masterUrl = '/master/products'

export function ProductMasterPage() {
  const { props } = usePage<PageProps>()
  const { data } = props
  const [existingData, setExistingData] = useState<Product>()

  const columns = useMemo(
    (): TableColumnsType<Product> => [
      { title: 'Nama', dataIndex: 'name' },
      {
        title: 'Foto Front / Side',
        render: (_, product) => (
          <Space>
            {product.frontImage ? <Image width={70} src={`/${product.frontImage.path}`} /> : <Tag color="warning">Front kosong</Tag>}
            {product.sideImage ? <Image width={70} src={`/${product.sideImage.path}`} /> : <Tag color="warning">Side kosong</Tag>}
          </Space>
        ),
      },
      { title: 'Status Foto', render: (_, product) => product.frontImage && product.sideImage ? <Tag color="success">Lengkap</Tag> : <Tag color="warning">Belum lengkap</Tag> },
      { title: 'Kode', dataIndex: 'code' },
      { title: 'Nama Dagang', dataIndex: 'tradeName' },
      { title: 'Deskripsi', dataIndex: 'description' },
      { title: 'Kategori', dataIndex: ['category', 'name'] },
      { title: 'Tipe', dataIndex: ['type', 'name'] },
      { title: 'Satuan', dataIndex: ['unit', 'name'] },
      { title: 'Peruntukan', dataIndex: 'allocation' },
      { title: 'CBM per unit', dataIndex: 'cbmPerUnit' },
    ],
    []
  )

  const handleClose = useCallback(async () => {
    setExistingData(undefined)
  }, [])

  return (
    <>
      <PageTitle title="Master Produk" subtitle="Master data produk" />
      <Card size="small" extra={<Filter />}>
        <Table
          bordered
          size="small"
          rowKey={'id'}
          columns={columns}
          dataSource={data.data}
          scroll={{ x: true }}
          onRow={(r) => ({
            onClick: () => {
              setExistingData(r)
            },
            style: { cursor: 'pointer' },
          })}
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
                name: props.name,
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

type ProductRecord = Product & {
  imagePath: string
}

function Filter() {
  const { props } = usePage<PageProps>()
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
    <Form form={form} initialValues={{ name: props.name }}>
      <Space.Compact block>
        <Form.Item noStyle name={'name'}>
          <Input onClear={handleClear} allowClear placeholder="Cari nama produk..." />
        </Form.Item>
        <Button type="primary" onClick={handleSearch} icon={<Search size={18} />} />
      </Space.Compact>
    </Form>
  )
}

export type PageProps = {
  data: PaginatedResponse<ProductRecord>
  name?: string
}
