import type { SupplierPurchase } from '#types/model.type'
import type { SharedProps } from '@adonisjs/inertia/types'
import { Head, router, usePage } from '@inertiajs/react'
import { Button, Card, Col, Row, Space, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import {
  ArrowRight,
  BellRing,
  Boxes,
  ClipboardList,
  Coins,
  FileText,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  Plus,
  Sigma,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { PageTitle } from '~/components/common/page_title'
import { readRecentPages, type RecentPage } from '~/components/layout/side_menu'
import type { NavigationPermissionKey } from '#services/navigation_authorization'
import { AppLayout } from '../layout/app.layout'

const { Text } = Typography

type SummaryRow = {
  currency: string
  count: number
  outstanding: number
  paid: number
}

type PageProps = {
  drafts: SupplierPurchase[]
  draftCount: number
  outstanding: SupplierPurchase[]
  summary: SummaryRow[]
}

type QuickAction = {
  key: string
  title: string
  description: string
  url: string
  icon: ReactNode
  permissionKey: NavigationPermissionKey
}

export default function Page() {
  const { props } = usePage<SharedProps & PageProps>()
  const { auth, drafts, draftCount, outstanding, summary } = props
  const [recent, setRecent] = useState<RecentPage[]>([])

  useEffect(() => {
    setRecent(readRecentPages())
  }, [])

  const actions: QuickAction[] = [
    {
      key: 'purchase-requests',
      title: 'Permintaan Pembelian',
      description: 'Buat dan pantau permintaan',
      url: '/purchase-requests',
      icon: <ClipboardList size={20} />,
      permissionKey: 'purchaseRequests',
    },
    {
      key: 'ai',
      title: 'Input Pembelian via Foto (AI)',
      description: 'Foto produk, periksa hasil AI',
      url: '/purchase-ai',
      icon: <Sparkles size={20} />,
      permissionKey: 'purchaseAi',
    },
    {
      key: 'simple',
      title: 'Input Pembelian Cepat',
      description: 'Input manual, tanpa foto',
      url: '/purchase-simple',
      icon: <Zap size={20} />,
      permissionKey: 'purchase',
    },
    {
      key: 'purchases',
      title: 'Daftar Pembelian',
      description: 'Cari status dan riwayat',
      url: '/purchase',
      icon: <FileText size={20} />,
      permissionKey: 'purchase',
    },
    {
      key: 'payments',
      title: 'Hutang Supplier',
      description: 'Catat pembayaran dan DP',
      url: '/payments',
      icon: <Wallet size={20} />,
      permissionKey: 'purchase',
    },
    {
      key: 'inbound',
      title: 'Barang Masuk',
      description: 'Catat kedatangan barang',
      url: '/inbound',
      icon: <PackagePlus size={20} />,
      permissionKey: 'inbound',
    },
    {
      key: 'storage',
      title: 'Penyimpanan',
      description: 'Scan dan simpan ke lokasi',
      url: '/storage',
      icon: <PackageCheck size={20} />,
      permissionKey: 'storage',
    },
    {
      key: 'outbound',
      title: 'Barang Keluar',
      description: 'Kirim barang ke cabang',
      url: '/outbound',
      icon: <PackageMinus size={20} />,
      permissionKey: 'outbound',
    },
    {
      key: 'stocks',
      title: 'Stok Produk',
      description: 'Lihat stok global',
      url: '/stocks',
      icon: <Boxes size={20} />,
      permissionKey: 'stocks',
    },
    {
      key: 'warehouse-value',
      title: 'Nilai Stok Gudang',
      description: 'Laporan nilai persediaan',
      url: '/reporting/warehouse-stock-value',
      icon: <Coins size={20} />,
      permissionKey: 'warehouseValue',
    },
    {
      key: 'expiring',
      title: 'Barang Hampir Kedaluwarsa',
      description: 'Pantau masa simpan',
      url: '/reporting/expiring-goods',
      icon: <BellRing size={20} />,
      permissionKey: 'expiringGoods',
    },
    {
      key: 'hpp',
      title: 'Hasil Kalkulasi HPP',
      description: 'Lihat hasil biaya',
      url: '/calculation-results',
      icon: <Sigma size={20} />,
      permissionKey: 'calculationResults',
    },
  ]

  const visibleActions = actions
    .filter((action) => auth.navigation[action.permissionKey])
    .slice(0, 8)
  const canCreatePurchase = auth.navigation.purchaseAi
  const canSeePurchasePanels = auth.navigation.purchase

  return (
    <AppLayout>
      <Head title="Ringkasan" />
      <PageTitle
        title={`Selamat datang, ${auth.user?.fullName ?? auth.user?.username ?? 'Pengguna'}`}
        subtitle={dayjs().locale('id').format('dddd, D MMMM YYYY')}
        extra={
          canCreatePurchase ? (
            <Button
              type="primary"
              size="large"
              icon={<Plus size={18} />}
              onClick={() => router.visit('/purchase-ai')}
            >
              Buat Pembelian
            </Button>
          ) : null
        }
      />

      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Card title="Aksi cepat" size="small">
          {visibleActions.length === 0 ? (
            <Text type="secondary">Belum ada aksi yang tersedia untuk peran Anda.</Text>
          ) : (
            <Row gutter={[12, 12]}>
              {visibleActions.map((action) => (
                <Col xs={24} sm={12} lg={8} key={action.key}>
                  <button
                    type="button"
                    className="dsi-quick-action"
                    onClick={() => router.visit(action.url)}
                  >
                    <span className="dsi-quick-action-icon">{action.icon}</span>
                    <span className="dsi-quick-action-copy">
                      <strong>{action.title}</strong>
                      <span>{action.description}</span>
                    </span>
                    <ArrowRight size={16} className="dsi-quick-action-arrow" />
                  </button>
                </Col>
              ))}
            </Row>
          )}
        </Card>

        {canSeePurchasePanels && (
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card
                size="small"
                title={
                  <Space size={8}>
                    <FileText size={18} />
                    <span>Draf pembelian</span>
                    <Tag color="gold">{draftCount}</Tag>
                  </Space>
                }
                extra={
                  <Button type="link" onClick={() => router.visit('/purchase')}>
                    Lihat daftar
                  </Button>
                }
              >
                {drafts.length === 0 ? (
                  <Text type="secondary">Tidak ada draft yang menunggu diselesaikan.</Text>
                ) : (
                  <Space orientation="vertical" size={4} style={{ width: '100%' }}>
                    {drafts.map((draft) => (
                      <button
                        key={draft.id}
                        type="button"
                        className="dsi-dashboard-row"
                        onClick={() => router.visit(`/purchase-ai/${draft.id}`)}
                      >
                        <span>
                          <strong>{draft.internalNumber}</strong>
                          <Text type="secondary" style={{ display: 'block' }}>
                            {draft.supplier?.name ?? 'Supplier belum dipilih'} ·{' '}
                            {dayjs(draft.createdAt).format('DD/MM/YYYY HH:mm')}
                          </Text>
                        </span>
                        <Tag color="gold">Draf</Tag>
                      </button>
                    ))}
                  </Space>
                )}
              </Card>
            </Col>

            <Col xs={24} lg={12}>
              <Card
                size="small"
                title={
                  <Space size={8}>
                    <Wallet size={18} />
                    <span>Hutang supplier</span>
                  </Space>
                }
                extra={
                  <Button type="link" onClick={() => router.visit('/payments')}>
                    Catat pembayaran
                  </Button>
                }
              >
                {summary.length === 0 ? (
                  <Text type="secondary">Tidak ada hutang. Semua pembelian sudah lunas.</Text>
                ) : (
                  <Space orientation="vertical" size={6} style={{ width: '100%' }}>
                    {summary.map((row) => (
                      <div key={row.currency} className="dsi-dashboard-summary-row">
                        <span>
                          <Text type="secondary">{row.count} pembelian belum lunas</Text>
                          <strong style={{ display: 'block' }}>
                            {row.currency} {row.outstanding.toLocaleString('id-ID')}
                          </strong>
                        </span>
                        <Tag color="red">Belum lunas</Tag>
                      </div>
                    ))}
                  </Space>
                )}
                {outstanding.length > 0 && (
                  <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                    Jatuh tempo terdekat:{' '}
                    {outstanding
                      .slice(0, 1)
                      .map((row) => `${row.internalNumber} (${formatDate(row.dueDate)})`)
                      .join('')}
                  </Text>
                )}
              </Card>
            </Col>
          </Row>
        )}

        {recent.length > 0 && (
          <Card size="small" title="Terakhir dibuka">
            <Space wrap size={8}>
              {recent.map((item) => (
                <Button key={item.url} onClick={() => router.visit(item.url)}>
                  {item.title}
                </Button>
              ))}
            </Space>
          </Card>
        )}
      </Space>
    </AppLayout>
  )
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = dayjs(value)
  return date.isValid() ? date.format('DD/MM/YYYY') : '-'
}
