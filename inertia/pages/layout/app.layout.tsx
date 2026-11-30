import { Avatar, Breadcrumb, Button, ConfigProvider, Layout, Popover, Space, theme } from 'antd'
import idID from 'antd/locale/id_ID'
import dayjs from 'dayjs'
import 'dayjs/locale/id'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { LogOut, Menu as MenuIcon, Search, ShoppingCart, User2 } from 'lucide-react'
import SideMenu, { findNavTrail, recordRecentPage } from '~/components/layout/side_menu'
import { BottomNav } from '~/components/layout/bottom_nav'
import { MenuSheet } from '~/components/layout/menu_sheet'
import { CommandPalette } from '~/components/layout/command_palette'
import { UpdateNotice } from '~/components/layout/update_notice'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '~/helpers/query_client'
import { router, usePage } from '@inertiajs/react'
import type { SharedProps } from '@adonisjs/inertia/types'
import useIsMobile from '~/hooks/use_is_mobile'
import { MessageProvider } from '~/context/message_provider'
import { snakeToTitleCase } from '~/helpers/common.helper'

const { Header, Content, Sider } = Layout
const SIDEBAR_KEY = 'dsi.sidebar.collapsed'

dayjs.locale('id')

export function AppLayout({ children }: Props) {
  const {
    url,
    props: {
      auth: { user },
    },
  } = usePage<SharedProps>()
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(SIDEBAR_KEY) === '1'
  })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const mobile = useIsMobile(900)

  const {
    token: { borderRadiusLG, colorBgLayout },
  } = theme.useToken()

  const handleLogout = useCallback(() => {
    router.post('/logout')
  }, [])

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current
      window.localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      return next
    })
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
    recordRecentPage(url)
  }, [url])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((current) => !current)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const breadcrumbItems = useMemo(() => {
    const trail = findNavTrail(url)
    if (!trail) return []
    return [
      { title: 'DSI Purchase' },
      { title: trail.group.label },
      ...(trail.branch ? [{ title: trail.branch.title }] : []),
      { title: trail.leaf.title },
    ]
  }, [url])

  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        locale={idID}
        theme={{
          token: { colorPrimary: '#533455', borderRadius: 8 },
          components: {
            Menu: {
              itemSelectedBg: '#f4ecf5',
              itemSelectedColor: '#533455',
              itemHoverBg: '#faf7fa',
              itemHeight: 38,
              itemBorderRadius: 8,
              groupTitleColor: '#8a7a8b',
              groupTitleFontSize: 11,
              groupTitleLineHeight: 1.8,
            },
          },
        }}
      >
        <MessageProvider>
          <Layout>
            <Header
              style={{
                background: '#533455',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 100,
                gap: 12,
                paddingInline: 16,
              }}
            >
              <Space size={8}>
                {mobile && (
                  <Button
                    type="text"
                    aria-label="Buka menu navigasi"
                    icon={<MenuIcon size={22} color="#fff" />}
                    onClick={() => setMobileMenuOpen(true)}
                  />
                )}
                <Button
                  size="large"
                  icon={<ShoppingCart strokeWidth={3} size={24} />}
                  onClick={() => router.visit('/dashboard')}
                  aria-label="Buka ringkasan"
                  title="Ke ringkasan"
                  style={{ color: '#533455' }}
                >
                  <b style={{ fontSize: mobile ? '1rem' : '1.4rem' }}>
                    {mobile ? 'DSI' : 'DSI Purchase'}
                  </b>
                </Button>
              </Space>

              <Space size={8}>
                {!mobile && (
                  <Button
                    icon={<Search size={17} />}
                    onClick={() => setPaletteOpen(true)}
                    aria-label="Cari menu atau aksi (Ctrl+K)"
                    style={{
                      background: 'rgba(255,255,255,0.14)',
                      borderColor: 'rgba(255,255,255,0.28)',
                      color: '#fff',
                    }}
                  >
                    <Space size={8}>
                      <span>Cari menu…</span>
                      <span
                        aria-hidden
                        style={{
                          fontSize: 11,
                          padding: '1px 6px',
                          borderRadius: 4,
                          border: '1px solid rgba(255,255,255,0.35)',
                          color: 'rgba(255,255,255,0.9)',
                        }}
                      >
                        Ctrl K
                      </span>
                    </Space>
                  </Button>
                )}

                <Popover
                  trigger={'click'}
                  content={
                    <Button onClick={handleLogout} danger icon={<LogOut size={18} />}>
                      Keluar
                    </Button>
                  }
                  placement="bottomRight"
                >
                  <Space style={{ cursor: 'pointer' }} styles={{ item: { lineHeight: 'normal' } }}>
                    <Space vertical size={0} align="end">
                      <Space>
                        {user?.fullName && (
                          <span style={{ color: 'white', fontWeight: 'bold' }}>
                            {user.fullName}
                          </span>
                        )}
                        {!mobile && (
                          <span style={{ color: 'white', fontWeight: 'bold' }}>
                            ({user?.username})
                          </span>
                        )}
                      </Space>
                      {!mobile && (
                        <span style={{ color: 'white' }}>{snakeToTitleCase(user?.role)}</span>
                      )}
                    </Space>
                    <Avatar icon={<User2 size={18} />} />
                  </Space>
                </Popover>
              </Space>
            </Header>

            <Layout>
              {!mobile && (
                <Sider
                  collapsed={collapsed}
                  style={{
                    background: '#fff',
                    position: 'sticky',
                    top: 64,
                    height: 'calc(100vh - 64px)',
                    overflow: 'hidden',
                  }}
                  collapsedWidth={72}
                  width={280}
                  trigger={null}
                >
                  <SideMenu collapsed={collapsed} onToggle={toggleCollapsed} />
                </Sider>
              )}

              <Content
                className="dsi-app-content"
                style={{ padding: mobile ? 12 : 20, background: colorBgLayout }}
              >
                <UpdateNotice />
                {!mobile && breadcrumbItems.length > 0 && (
                  <Breadcrumb
                    items={breadcrumbItems}
                    style={{ marginBottom: 12 }}
                    aria-label="Breadcrumb navigasi"
                  />
                )}
                <div
                  style={{
                    minHeight: 'calc(100vh - 7.5rem)',
                    borderRadius: borderRadiusLG,
                  }}
                >
                  {children}
                </div>
              </Content>
            </Layout>

            <MenuSheet
              open={mobileMenuOpen}
              onClose={() => setMobileMenuOpen(false)}
              onOpenSearch={() => setPaletteOpen(true)}
            />

            {mobile && <BottomNav onOpenMenu={() => setMobileMenuOpen(true)} />}

            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
          </Layout>
        </MessageProvider>
      </ConfigProvider>
    </QueryClientProvider>
  )
}

type Props = {
  children: ReactNode
}
