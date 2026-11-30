import { Head, router } from '@inertiajs/react'
import { Button, Card, Form, Input, message, Space } from 'antd'
import { Download, Lock, Send, User } from 'lucide-react'
import { useCallback } from 'react'

export function LoginPage() {
  const [form] = Form.useForm<FormType>()

  const [messageApi, contextHolder] = message.useMessage()

  const handleLogin = useCallback(async () => {
    const formVals = await form.validateFields()
    router.post('/login', formVals, {
      onStart: () => {
        messageApi.loading('Mohon tunggu..', 0)
      },
      onSuccess: () => {
        messageApi.destroy()
        messageApi.success('Berhasil login')
      },
      onError: () => {
        messageApi.destroy()
        messageApi.error('Gagal login')
      },
    })
  }, [form, messageApi])

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {contextHolder}
      <Head title="Login" />
      <Card style={{ zIndex: 100 }}>
        <Space vertical>
          <div
            style={{
              fontWeight: 'bold',
              marginBottom: '1rem',
              fontSize: '1.4rem',
              textAlign: 'center',
              color: '#533455',
            }}
          >
            Login DSI Purchase
          </div>
          <Form form={form}>
            <Form.Item name="username" rules={[{ required: true }]}>
              <Input prefix={<User size={18} />} placeholder="Username" />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true }]}>
              <Input.Password prefix={<Lock size={18} />} placeholder="Password" />
            </Form.Item>
            <Form.Item>
              <Button block type="primary" icon={<Send size={18} />} onClick={handleLogin}>
                Log in
              </Button>
            </Form.Item>
          </Form>
          <Button block icon={<Download size={18} />} href="/downloads/dsi-purchase.apk" download>
            Unduh APK Android
          </Button>
          <div style={{ textAlign: 'center', fontSize: 12, color: '#8a7a8b' }}>
            Aplikasi internal DSI Purchase · Android
          </div>
        </Space>
      </Card>
    </div>
  )
}

type FormType = Partial<{
  username: string
  password: string
}>
