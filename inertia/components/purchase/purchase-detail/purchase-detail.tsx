import { QRCode, Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { PurchaseDetailForm } from './purchase-detail-form'
import { PurchaseDetail } from '#types/model.type'
import { router, usePage } from '@inertiajs/react'
import { PageProps } from '../purchase-page'
import { MoneyDisplay } from '~/components/display/money-display'

export function PurchaseDetailList() {
  const { props } = usePage<PageProps>()
  const { purchaseDetails } = props
  const [existingDetail, setExistingDetail] = useState<PurchaseDetail>()

  const columns = useMemo(
    (): TableColumnsType<PurchaseDetail> => [
      {
        title: 'Nomor',
        render: (_, r) =>
          Boolean(props?.purchase?.purchaseNumber) &&
          `${props.purchase.purchaseNumber}/${r.purchaseDetailNumber}`,
      },
      { title: 'Nama Barang', dataIndex: ['product', 'name'] },
      {
        title: 'Kode',
        dataIndex: ['code'],
        render: (v) => (
          <Space vertical>
            <span>{v}</span>
            {v && <QRCode value={v} size={86} />}
          </Space>
        ),
      },
      {
        title: 'Gambar',
        dataIndex: ['product', 'mainImage', 'path'],
        render: (v) => v && <img height={100} src={`/${v}`} />,
      },
      { title: 'Total CBM', dataIndex: 'totalCbm' },
      { title: 'PIC', dataIndex: ['pic', 'name'] },
      { title: 'Kode Pembayaran', dataIndex: 'paymentNumber' },
      { title: 'Gudang Tujuan', dataIndex: ['warehouse', 'name'] },
      { title: 'Divisi Tujuan', dataIndex: ['division', 'name'] },
      { title: 'Nomor Invoice', dataIndex: 'invoiceNumber' },
      { title: 'Supplier', dataIndex: ['supplier', 'name'] },
      { title: 'Currency', dataIndex: 'currency' },
      { title: 'Qty', dataIndex: 'qty' },
      { title: 'Satuan', dataIndex: ['unit', 'name'] },
      {
        title: 'Harga Satuan',
        dataIndex: 'pricePerUnit',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Total Harga Satuan',
        dataIndex: 'totalUnitPrice',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Harga Mould',
        dataIndex: 'mouldPrice',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Mould Qty',
        dataIndex: 'mouldQty',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Total Harga Mould',
        dataIndex: 'totalMouldPrice',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Diskon',
        dataIndex: 'discount',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Ongkir',
        dataIndex: 'shippingCost',
        render: (v) => <MoneyDisplay val={v} />,
      },
      {
        title: 'Total Harga',
        dataIndex: 'totalPrice',
        render: (v) => <MoneyDisplay val={v} />,
      },
      { title: 'Forwarder', dataIndex: ['forwarder', 'name'] },
    ],
    [props?.purchase?.purchaseNumber]
  )

  const handleDetailClose = useCallback(async () => {
    setExistingDetail(undefined)
  }, [])

  return (
    <>
      <Space vertical style={{ width: '100%' }}>
        <PurchaseDetailForm existingDetail={existingDetail} onClose={handleDetailClose} />
        <Table
          onRow={(r) => ({
            onClick: () => {
              setExistingDetail(r)
            },
            style: { cursor: 'pointer' },
          })}
          rowKey={'id'}
          size="small"
          columns={columns}
          dataSource={purchaseDetails?.data ?? []}
          pagination={
            purchaseDetails
              ? {
                  total: purchaseDetails.meta.total,
                  current: purchaseDetails.meta.currentPage,
                  pageSize: purchaseDetails.meta.perPage,
                  showSizeChanger: false,
                }
              : false
          }
          onChange={(pagination) => {
            if (!props.purchase) return

            router.get(
              `/purchase/${props.purchase.id}`,
              { page: pagination.current },
              {
                only: ['purchaseDetails'],
                preserveScroll: true,
                preserveState: true,
                replace: true,
              }
            )
          }}
          scroll={{ x: true }}
        />
      </Space>
    </>
  )
}
