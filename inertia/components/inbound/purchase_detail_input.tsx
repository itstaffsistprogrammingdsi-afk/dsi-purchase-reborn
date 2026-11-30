import { Descriptions, Form, Image, Input, Space } from 'antd'
import { useState } from 'react'
import { PurchaseDetailSelect } from '../selects/purchase_detail_select'
import { PurchaseDetailWithRelation } from '#types/model.type'

export function PurchaseDetailInput({ value, onChange }: Props) {
  const [batchNumber, setBatchNumber] = useState<string>()

  return (
    <>
      <Form layout="vertical">
        <Space>
          <Form.Item label="Nomor Batch">
            <Input value={batchNumber} onChange={(e) => setBatchNumber(e.currentTarget.value)} />
          </Form.Item>
          <Form.Item label="Item Pembelian">
            <PurchaseDetailSelect batchNumber={batchNumber} onValueChange={onChange} />
          </Form.Item>
        </Space>
      </Form>
      <Descriptions
        layout="vertical"
        items={[
          {
            label: 'Image',
            children: (
              <Image
                height={'8rem'}
                src={value?.product?.mainImage?.path}
                fallback="/fallback_img.png"
              />
            ),
          },
          { label: 'Produk', children: value?.product?.name },
          { label: 'Jumlah Pembelian', children: `${value?.qty ?? '-'}` },
        ]}
      />
    </>
  )
}

type Props = {
  value: PurchaseDetailWithRelation | undefined
  onChange: (d: PurchaseDetailWithRelation) => void
}
