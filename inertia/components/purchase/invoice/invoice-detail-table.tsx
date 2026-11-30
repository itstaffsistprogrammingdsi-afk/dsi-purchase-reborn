import { Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { PurchaseInvoice, PurchaseInvoiceDetail } from '#types/model.type'
import { InvoiceDetailForm } from './invoice-detail-form'
import { MoneyDisplay } from '~/components/display/money-display'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'

type Props = {
  invoice?: PurchaseInvoice
}

export function InvoiceDetailTable({ invoice }: Props) {
  const [existingDetail, setExistingDetail] = useState<PurchaseInvoiceDetail>()

  const {
    data: details,
    refetch,
    isFetching,
  } = useQuery({ enabled: Boolean(invoice),
    queryKey: ['purchase_invoice_details', invoice?.id],
    queryFn: () =>
      axiosIns.get<Array<PurchaseInvoiceDetail>>(
        `/api/purchase-invoice-details?purchaseInvoiceId=${invoice?.id}&withRelation=true`
      ),
  })

  const columns = useMemo(
    (): TableColumnsType<PurchaseInvoiceDetail> => [
      {
        title: 'Produk',
        dataIndex: ['product', 'name'],
        key: 'product',
      },
      {
        title: 'Qty',
        dataIndex: 'qty',
        key: 'qty',
      },
      {
        title: 'Satuan',
        dataIndex: ['unit', 'name'],
        key: 'unitId',
      },
      {
        title: 'Total CBM',
        dataIndex: 'totalCbm',
      },
      {
        title: 'Harga Satuan',
        dataIndex: 'pricePerUnit',
        key: 'pricePerUnit',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Total Harga Satuan',
        dataIndex: 'totalUnitPrice',
        key: 'totalUnitPrice',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Harga Mould',
        dataIndex: 'mouldPrice',
        key: 'mouldPrice',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Mould Qty',
        dataIndex: 'mouldQty',
        key: 'mouldQty',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Total Harga Mould',
        dataIndex: 'totalMouldPrice',
        key: 'totalMouldPrice',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Diskon',
        dataIndex: 'discount',
        key: 'discount',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Ongkir',
        dataIndex: 'shippingCost',
        key: 'shippingCost',
        render: (value) => <MoneyDisplay val={value} />,
      },
      {
        title: 'Total Harga',
        dataIndex: 'totalPrice',
        key: 'totalPrice',
        render: (value) => <MoneyDisplay val={value} />,
      },
    ],
    []
  )

  const handleDetailClose = useCallback(() => {
    setExistingDetail(undefined)
    refetch()
  }, [refetch])

  return (
    <Space vertical style={{ width: '100%' }}>
      <InvoiceDetailForm
        headerData={invoice}
        existingDetail={existingDetail}
        onClose={handleDetailClose}
      />
      <Table
        rowKey={'id'}
        size="small"
        loading={isFetching}
        columns={columns}
        dataSource={details?.data}
        pagination={false}
        scroll={{ x: true }}
        onRow={(record) => ({ onClick: () => {
            setExistingDetail(record)
          },
          style: { cursor: 'pointer' },
        })}
        summary={() => (
          <Table.Summary>
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={11}>
                Total
              </Table.Summary.Cell>
              <Table.Summary.Cell index={11}>
                <b>
                  <MoneyDisplay val={invoice?.totalAmount} />
                </b>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />
    </Space>
  )
}
