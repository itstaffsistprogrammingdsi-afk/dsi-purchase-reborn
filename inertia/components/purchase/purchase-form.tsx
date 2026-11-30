import { Button, Form, Input, InputNumber, message, Popconfirm, Space } from 'antd'
import { Save, Sheet, Trash, Zap } from 'lucide-react'
import { CountrySelect } from '../selects/country-select'
import { CountryISO } from '#types/country.enum'
import { MoneyInput } from '../input/money-input'
import { Purchase } from '#types/model.type'
import { router, usePage } from '@inertiajs/react'
import { PageProps } from './purchase-page'
import { useCallback, useEffect } from 'react'
import { useMessage } from '~/context/message_provider'
import { PurchaseType } from '#types/enum.type'

export function PurchaseForm() {
  const { basicOperationMsg, message } = useMessage()
  const [purchaseForm] = Form.useForm<Purchase>()
  const { props } = usePage<PageProps>()
  const { purchase } = props

  const handleSave = useCallback(async () => {
    const purchaseFormValues = await purchaseForm.validateFields()
    const payload = {
      ...purchase,
      ...purchaseFormValues,
    }
    router.post('/purchase/save', payload, {
      ...basicOperationMsg('menyimpan', 'Pembelian', {
        onError: (e) => {
          if (e.batchNumber == 'The batchNumber has already been taken') {
            message.warning('Batch Number sudah ada, mohon ganti yang lain.')
          }
        },
      }),
    })
  }, [basicOperationMsg, purchase, purchaseForm])

  const handleExport = useCallback(async () => {
    if (!purchase) {
      console.error('no purchase data')
      return
    }
    const res = await fetch(`/purchase/${purchase.id}/excel`)

    const blob = await res.blob()
    const url = window.URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = `purchase_${purchase.purchaseNumber}.xlsx`
    a.click()

    window.URL.revokeObjectURL(url)
  }, [purchase])

  const handleDelete = useCallback(() => {
    if (!purchase) {
      console.error('no purchase data')
      return
    }
    router.delete(`/purchase/${purchase.id}`, {
      ...basicOperationMsg('menghapus', 'Pembelian', {
        onError: (errors) => {
          if (errors.deletePurchase) {
            message.destroy()
            message.error(errors.deletePurchase)
          }
        },
      }),
    })
  }, [basicOperationMsg, message, purchase])

  useEffect(() => {
    if (purchase) {
      purchaseForm.setFieldsValue(purchase)
    }
  }, [purchase, purchaseForm])

  return (
    <>
      <Form
        form={purchaseForm}
        layout="inline"
        initialValues={{ purchaseType: PurchaseType.import, country: CountryISO.CHN }}
      >
        <Space wrap size={[0, 8]}>
          <Form.Item label="Nomor Pembelian">{purchase?.purchaseNumber ?? '-'}</Form.Item>
          <Form.Item label="Nomor Batch" name={'batchNumber'} rules={[{ required: true }]}>
            <Input placeholder="input nomor batch" />
          </Form.Item>
          <Form.Item label="Tipe Pembelian" name={'purchaseType'} hidden>
            <Input />
          </Form.Item>
          {/* <Form.Item label="Tipe Pembelian" name={'purchaseType'}>
            <Select
              options={[
                { value: PurchaseType.import, label: 'Import' },
                { value: PurchaseType.local, label: 'Lokal' },
              ]}
            />
          </Form.Item> */}

          <Form.Item label="Negara" name={'country'}>
            <CountrySelect />
          </Form.Item>
          <Form.Item label="Kurs" name={'exchangeRate'}>
            <MoneyInput />
          </Form.Item>
          <Form.Item label="Target CBM" name={'targetCbm'}>
            <InputNumber style={{ minWidth: '10rem' }} />
          </Form.Item>
          <Form.Item>
            <Button
              color="primary"
              variant="outlined"
              icon={<Zap size={18} />}
              disabled={!purchase}
              onClick={() => {
                if (purchase) {
                  router.get(`/purchase-simple/${purchase.id}`)
                }
              }}
            >
              Lanjutkan di Pembelian Cepat
            </Button>
          </Form.Item>
          <Form.Item>
            <Button
              onClick={handleExport}
              color="primary"
              variant="outlined"
              icon={<Sheet size={18} />}
              disabled={!purchase}
            >
              Export
            </Button>
          </Form.Item>
          <Form.Item>
            <Button onClick={handleSave} type="primary" icon={<Save size={18} />}>
              Simpan
            </Button>
          </Form.Item>

          <Form.Item>
            <Popconfirm
              title="Hapus pembelian ini?"
              description="Pembelian hanya dapat dihapus jika belum diproses ke inbound, penyimpanan, atau proses lanjutan lainnya."
              onConfirm={handleDelete}
              okText="Ya"
              cancelText="Tidak"
            >
              <Button disabled={Boolean(!purchase)} danger icon={<Trash size={18} />}>
                Hapus
              </Button>
            </Popconfirm>
          </Form.Item>
        </Space>
      </Form>
    </>
  )
}
