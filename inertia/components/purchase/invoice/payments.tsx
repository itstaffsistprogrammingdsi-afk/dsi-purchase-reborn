import { Space, Table, TableColumnsType } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { PurchaseInvoice, PurchasePayment } from '#types/model.type'
import { PaymentForm } from './payment-form'
import { MoneyDisplay } from '~/components/display/money-display'
import { useQuery } from '@tanstack/react-query'
import axiosIns from '~/helpers/axios'
import { isoToDateOnly } from '~/helpers/common.helper'
import Decimal from 'decimal.js'

type Props = {
  invoice?: PurchaseInvoice
}

export function Payments({ invoice }: Props) {
  const [existingPayment, setExistingPayment] = useState<PurchasePayment>()

  const {
    data: payments,
    refetch,
    isFetching,
  } = useQuery({ enabled: Boolean(invoice),
    queryKey: ['purchase_payments', invoice?.id],
    queryFn: () =>
      axiosIns.get<Array<PurchasePayment>>(
        `/api/purchase-payments?purchaseInvoiceId=${invoice?.id}`
      ),
  })

  const columns = useMemo(
    (): TableColumnsType<PurchasePayment> => [
      {
        title: 'Nomor Payment',
        dataIndex: 'paymentNumber',
        key: 'paymentNumber',
      },
      {
        title: 'Tanggal Payment',
        dataIndex: 'paymentDate',
        key: 'paymentDate',
        render: (value) => isoToDateOnly(value),
      },
      {
        title: 'Metode',
        dataIndex: 'method',
        key: 'method',
        render: (value) => {
          const methods = {
            cash: 'Cash',
            bank_transfer: 'Bank Transfer',
            credit: 'Credit',
            other: 'Other',
          }
          return methods[value as keyof typeof methods] || value
        },
      },
      {
        title: 'Mata Uang',
        dataIndex: 'currency',
        key: 'currency',
      },
      {
        title: 'Catatan',
        dataIndex: 'notes',
        key: 'notes',
      },
      {
        title: 'Jumlah',
        dataIndex: 'amount',
        key: 'amount',
        render: (value) => <MoneyDisplay val={value} />,
      },
    ],
    []
  )

  const handlePaymentClose = useCallback(() => {
    setExistingPayment(undefined)
    refetch()
  }, [refetch])

  return (
    <Space vertical style={{ width: '100%' }}>
      <PaymentForm
        headerData={invoice}
        existingPayment={existingPayment}
        onClose={handlePaymentClose}
      />
      <Table
        rowKey={'id'}
        size="small"
        loading={isFetching}
        columns={columns}
        dataSource={payments?.data}
        pagination={false}
        scroll={{ x: true }}
        onRow={(record) => ({ onClick: () => {
            setExistingPayment(record)
          },
          style: { cursor: 'pointer' },
        })}
        summary={(records) => {
          let totalPayment = new Decimal(0)
          for (const e of records) {
            totalPayment = totalPayment.plus(e.amount)
          }
          return (
            <Table.Summary>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={5}>
                  Total
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5}>
                  <b>
                    <MoneyDisplay val={totalPayment.toString()} />
                  </b>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            </Table.Summary>
          )
        }}
      />
    </Space>
  )
}
