import { ProductStock } from '#types/response.type'
import { useQuery } from '@tanstack/react-query'
import { Card, Col, Pagination, Row } from 'antd'
import { useState } from 'react'
import axiosIns from '~/helpers/axios'
import { PageTitle } from '../common/page_title'
import type { PaginatedResponse } from '#types/lucid.type'

const { Meta } = Card

export function StockPage() {
  const [page, setPage] = useState(1)
  const perPage = 24
  const { data, isFetching } = useQuery({
    queryKey: ['stocks', 'group_by_product', page, perPage],
    queryFn: () =>
      axiosIns.get<PaginatedResponse<ProductStock>>('/api/products/stocks', {
        params: { page, perPage },
      }),
  })
  return (
    <>
      <PageTitle title="Stok Produk" subtitle="Daftar stok global" />
      <Row gutter={[16, 16]}>
        {data?.data.data.map((d) => (
          <Col key={d.productId} span={4}>
            <Card
              hoverable
              // style={{ width: 240 }}
              cover={
                <div
                  style={{
                    backgroundImage: `url(${d.path})`,
                    height: '10rem',
                    backgroundPosition: 'center',
                    backgroundSize: 'cover',
                  }}
                />
              }
            >
              <Meta
                title={d.name}
                description={<span style={{ fontSize: '1.5rem' }}>{d.totalStock}</span>}
              />
            </Card>
          </Col>
        ))}
      </Row>
      <Row justify="center" style={{ marginTop: 24 }}>
        <Pagination
          current={data?.data.meta.currentPage ?? page}
          pageSize={data?.data.meta.perPage ?? perPage}
          total={data?.data.meta.total ?? 0}
          showSizeChanger={false}
          showTotal={(total) => `Total ${total} produk`}
          disabled={isFetching}
          onChange={setPage}
        />
      </Row>
    </>
  )
}
