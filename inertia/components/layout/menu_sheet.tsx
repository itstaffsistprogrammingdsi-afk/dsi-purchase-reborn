import { Button, Drawer, Space } from 'antd'
import { Search } from 'lucide-react'
import SideMenu from './side_menu'

type Props = {
  open: boolean
  onClose: () => void
  onOpenSearch: () => void
}

export function MenuSheet({ open, onClose, onOpenSearch }: Props) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="bottom"
      height="86%"
      title={
        <Space>
          <strong>Menu</strong>
          <span style={{ color: '#8a7a8b', fontWeight: 400, fontSize: 12 }}>
            DSI Purchase
          </span>
        </Space>
      }
      className="dsi-menu-sheet"
      styles={{ body: { padding: 0 } }}
      destroyOnHidden
    >
      <div className="dsi-menu-sheet-content">
        <div style={{ padding: 12 }}>
          <Button
            block
            size="large"
            icon={<Search size={18} />}
            onClick={() => {
              onClose()
              onOpenSearch()
            }}
          >
            Cari menu atau aksi
          </Button>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <SideMenu collapsed={false} />
        </div>
      </div>
    </Drawer>
  )
}
