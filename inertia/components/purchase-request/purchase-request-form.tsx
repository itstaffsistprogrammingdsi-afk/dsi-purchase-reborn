import { UserRole, WarehouseType } from '#types/enum.type'
import type { SharedProps } from '@adonisjs/inertia/types'
import { usePage } from '@inertiajs/react'
import type { FormInstance } from 'antd'
import { Alert, Button, Card, Col, Form, Input, InputNumber, Row, Space } from 'antd'
import { CheckCircle2, FilePlus2, Plus, Save, Send, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { DivisionSelect } from '../selects/division-select'
import { ProductSelect } from '../selects/product-select'
import { WarehouseSelect } from '../selects/warehouse-select'
import type { PurchaseRequestFormType, PurchaseRequestStatus } from './types'

type Props = {
  form: FormInstance<PurchaseRequestFormType>
  isSaving: boolean
  isApproving: boolean
  editingRequestNumber?: string
  isApproved: boolean
  onCreateNew: () => void
  onApprove: () => void
  onSubmit: (status: PurchaseRequestStatus) => void
}

export function PurchaseRequestForm({
  form,
  isSaving,
  isApproving,
  editingRequestNumber,
  isApproved,
  onCreateNew,
  onApprove,
  onSubmit,
}: Props) {
  const {
    props: {
      auth: { user },
    },
  } = usePage<SharedProps>()
  const items = Form.useWatch('items', form)
  const isBranchWarehouseStaff = user?.role === UserRole.branch_warehouse_staff

  useEffect(() => {
    if (!isBranchWarehouseStaff || !items?.length || isApproved) {
      return
    }

    const nextItems = items.map((item) => ({
      ...item,
      approvedQty: item.requestedQty,
    }))

    const hasChanges = nextItems.some(
      (item, index) => item.approvedQty !== items[index]?.approvedQty
    )

    if (hasChanges) {
      form.setFieldValue('items', nextItems)
    }
  }, [form, isApproved, isBranchWarehouseStaff, items])

  return (
    <Card
      title={
        editingRequestNumber
          ? `${isApproved ? 'Approved' : 'Edit'} Purchase Request ${editingRequestNumber}`
          : 'Form Purchase Request'
      }
      extra={
        editingRequestNumber && (
          <Button icon={<FilePlus2 size={18} />} onClick={onCreateNew}>
            Baru
          </Button>
        )
      }
    >
      <Form
        form={form}
        layout="vertical"
        disabled={isApproved}
        initialValues={{
          status: 'draft',
          items: [{ requestedQty: 1, approvedQty: 1 }],
        }}
      >
        <Form.Item name="id" hidden>
          <Input />
        </Form.Item>

        <Form.Item
          label="Gudang Sumber"
          hidden
          name="sourceWarehouseId"
          rules={[{ required: true }]}
        >
          <WarehouseSelect type={WarehouseType.main} defaultFirst />
        </Form.Item>

        <Row gutter={[16, 0]}>
          <Col xs={24} md={12}>
            <Form.Item
              label="Gudang Request"
              name="requesterWarehouseId"
              rules={[{ required: true }]}
            >
              <WarehouseSelect type={WarehouseType.branch} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              label="Divisi Request"
              name="requesterDivisionId"
              rules={[{ required: true }]}
            >
              <DivisionSelect />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item label="Catatan" name="notes">
              <Input.TextArea rows={1} />
            </Form.Item>
          </Col>
        </Row>

        <Form.List name="items">
          {(fields, { add, remove }) => (
            <Space vertical style={{ width: '100%' }} size="middle">
              {isApproved && (
                <Alert
                  showIcon
                  type="success"
                  title="Purchase request sudah approved dan tidak bisa diedit."
                />
              )}
              {fields.map((field) => (
                <Card
                  key={field.key}
                  size="small"
                  title={`Item ${field.name + 1}`}
                  extra={
                    <Button
                      danger
                      icon={<Trash2 size={16} />}
                      disabled={isApproved || fields.length === 1}
                      onClick={() => remove(field.name)}
                    />
                  }
                >
                  <Row gutter={[16, 0]}>
                    <Col xs={24} md={24}>
                      <Form.Item
                        label="Produk"
                        name={[field.name, 'productId']}
                        rules={[{ required: true }]}
                      >
                        <ProductSelect disabled={isApproved} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        label="Qty Request"
                        name={[field.name, 'requestedQty']}
                        rules={[{ required: true }, { type: 'number', min: 1 }]}
                      >
                        <InputNumber min={1} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        label="Qty Approved"
                        name={[field.name, 'approvedQty']}
                        rules={[{ required: true }, { type: 'number', min: 1 }]}
                      >
                        <InputNumber
                          min={1}
                          disabled={isBranchWarehouseStaff}
                          style={{ width: '100%' }}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item label="Catatan Item" name={[field.name, 'notes']}>
                        <Input />
                      </Form.Item>
                    </Col>
                  </Row>
                </Card>
              ))}
              <Button
                icon={<Plus size={18} />}
                disabled={isApproved}
                onClick={() =>
                  add({
                    requestedQty: 1,
                    approvedQty: isBranchWarehouseStaff ? 1 : undefined,
                  })
                }
              >
                Tambah Item
              </Button>
            </Space>
          )}
        </Form.List>

        <Space style={{ marginTop: '1rem' }} wrap>
          <Button
            loading={isSaving}
            disabled={isApproved}
            icon={<Save size={18} />}
            onClick={() => onSubmit('draft')}
          >
            Simpan Draft
          </Button>
          <Button
            loading={isSaving}
            disabled={isApproved}
            type="primary"
            icon={<Send size={18} />}
            onClick={() => onSubmit('submitted')}
          >
            Submit
          </Button>
          {editingRequestNumber && !isApproved && !isBranchWarehouseStaff && (
            <Button
              loading={isApproving}
              type="primary"
              color="green"
              variant="solid"
              icon={<CheckCircle2 size={18} />}
              onClick={onApprove}
            >
              Approve
            </Button>
          )}
        </Space>
      </Form>
    </Card>
  )
}
