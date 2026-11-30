import type { MenuProps } from 'antd'
import { Button, Menu, Tooltip, theme } from 'antd'
import { router, usePage } from '@inertiajs/react'
import type { SharedProps } from '@adonisjs/inertia/types'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowRightLeft,
  BellRing,
  BookMarked,
  BookOpenText,
  Boxes,
  ChartColumn,
  ClipboardList,
  Component,
  Coins,
  Database,
  Grid2x2,
  IdCard,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Parentheses,
  Pyramid,
  QrCode,
  Route,
  Ruler,
  ScanBarcode,
  Ship,
  ShoppingBasket,
  Sigma,
  Sparkles,
  Tags,
  Tally5,
  Truck,
  Ungroup,
  Users,
  Wallet,
  Warehouse,
  Zap,
} from 'lucide-react'
import type { NavigationPermissionKey } from '#services/navigation_authorization'

export type NavLeaf = {
  key: string
  title: string
  url: string
  icon: ReactNode
  permissionKey: NavigationPermissionKey
  keywords?: string[]
}

export type NavBranch = {
  key: string
  title: string
  icon: ReactNode
  permissionKey: NavigationPermissionKey
  children: NavLeaf[]
}

export type NavGroup = {
  key: string
  label: string
  items: Array<NavLeaf | NavBranch>
}

/**
 * Navigasi dikelompokkan mengikuti alur kerja, bukan struktur database.
 * Label sengaja memakai kata kerja/kata benda yang dipakai tim purchasing.
 */
export const navGroups: NavGroup[] = [
  {
    key: 'beranda',
    label: 'Beranda',
    items: [
      {
        key: 'dashboard',
        title: 'Ringkasan',
        url: '/dashboard',
        icon: <LayoutDashboard />,
        permissionKey: 'dashboard',
        keywords: ['beranda', 'dashboard', 'ringkasan', 'home', 'awal'],
      },
    ],
  },
  {
    key: 'master',
    label: 'Master Data',
    items: [
      {
        key: 'master-products-supplier',
        title: 'Produk & Supplier',
        icon: <Boxes />,
        permissionKey: 'master',
        children: [
          {
            key: 'master/products',
            title: 'Produk',
            url: '/master/products',
            icon: <Boxes />,
            permissionKey: 'master',
            keywords: ['produk', 'barang', 'item'],
          },
          {
            key: 'master/product-categories',
            title: 'Kategori Produk',
            url: '/master/product-categories',
            icon: <Grid2x2 />,
            permissionKey: 'master',
            keywords: ['kategori', 'category'],
          },
          {
            key: 'master/product-types',
            title: 'Tipe Produk',
            url: '/master/product-types',
            icon: <Ungroup />,
            permissionKey: 'master',
            keywords: ['tipe', 'type'],
          },
          {
            key: 'master/product-units',
            title: 'Satuan Produk',
            url: '/master/product-units',
            icon: <Tags />,
            permissionKey: 'master',
            keywords: ['satuan', 'unit', 'uom'],
          },
          {
            key: 'master/suppliers',
            title: 'Supplier',
            url: '/master/suppliers',
            icon: <Truck />,
            permissionKey: 'master',
            keywords: ['supplier', 'vendor', 'toko'],
          },
          {
            key: 'master/supplier-contacts',
            title: 'Kontak Supplier',
            url: '/master/supplier-contacts',
            icon: <IdCard />,
            permissionKey: 'master',
            keywords: ['kontak', 'supplier', 'telepon'],
          },
        ],
      },
      {
        key: 'master-warehouse-location',
        title: 'Gudang & Lokasi',
        icon: <Warehouse />,
        permissionKey: 'master',
        children: [
          {
            key: 'master/warehouses',
            title: 'Master Gudang',
            url: '/master/warehouses',
            icon: <Database />,
            permissionKey: 'master',
            keywords: ['gudang', 'warehouse', 'master'],
          },
          {
            key: 'master/locations',
            title: 'Lokasi Penyimpanan',
            url: '/master/locations',
            icon: <MapPin />,
            permissionKey: 'master',
            keywords: ['lokasi', 'rak', 'bin', 'penyimpanan'],
          },
        ],
      },
      {
        key: 'master-organisasi',
        title: 'Organisasi',
        icon: <Users />,
        permissionKey: 'master',
        children: [
          {
            key: 'master/divisions',
            title: 'Divisi',
            url: '/master/divisions',
            icon: <Component />,
            permissionKey: 'master',
            keywords: ['divisi', 'department'],
          },
          {
            key: 'master/persons',
            title: 'Person / PIC',
            url: '/master/persons',
            icon: <Users />,
            permissionKey: 'master',
            keywords: ['person', 'pic', 'penanggung jawab'],
          },
        ],
      },
      {
        key: 'master-kalkulasi',
        title: 'Kalkulasi HPP',
        icon: <Sigma />,
        permissionKey: 'master',
        children: [
          {
            key: 'master/calculation-templates',
            title: 'Template Kalkulasi',
            url: '/master/calculation-templates',
            icon: <Pyramid />,
            permissionKey: 'master',
            keywords: ['template', 'kalkulasi', 'hpp'],
          },
          {
            key: 'master/calculation-items',
            title: 'Item Kalkulasi',
            url: '/master/calculation-items',
            icon: <Tally5 />,
            permissionKey: 'master',
            keywords: ['item', 'kalkulasi', 'hpp'],
          },
          {
            key: 'master/calculation-operands',
            title: 'Operand Kalkulasi',
            url: '/master/calculation-operands',
            icon: <Parentheses />,
            permissionKey: 'master',
            keywords: ['operand', 'kalkulasi', 'hpp'],
          },
        ],
      },
    ],
  },
  {
    key: 'pembelian',
    label: 'Pembelian',
    items: [
      {
        key: 'purchase-requests',
        title: 'Permintaan Pembelian',
        url: '/purchase-requests',
        icon: <ClipboardList />,
        permissionKey: 'purchaseRequests',
        keywords: ['permintaan', 'request', 'pr'],
      },
      {
        key: 'purchase-batches',
        title: 'Batch Keberangkatan',
        url: '/purchase-batches',
        icon: <Ship />,
        permissionKey: 'purchaseBatches',
        keywords: ['batch', 'keberangkatan', 'kapal', 'kontainer', 'impor'],
      },
      {
        key: 'purchase-ai',
        title: 'Input Pembelian via Foto (AI)',
        url: '/purchase-ai',
        icon: <Sparkles />,
        permissionKey: 'purchaseAi',
        keywords: ['input', 'pembelian', 'foto', 'produk', 'ai', 'baru'],
      },
      {
        key: 'measure',
        title: 'Ukur Objek',
        url: '/measure',
        icon: <Ruler />,
        permissionKey: 'purchaseAi',
        keywords: ['ukur', 'dimensi', 'panjang', 'lebar', 'tinggi', 'foto', 'referensi', 'measure'],
      },
      {
        key: 'measure-references',
        title: 'Barang Pembanding',
        url: '/measure/references',
        icon: <BookMarked />,
        permissionKey: 'purchaseAi',
        keywords: ['referensi', 'pembanding', 'kartu', 'a4', 'penggaris', 'kalibrasi'],
      },
      {
        key: 'purchase-simple',
        title: 'Input Pembelian Cepat',
        url: '/purchase-simple',
        icon: <Zap />,
        permissionKey: 'purchase',
        keywords: ['input', 'cepat', 'manual', 'pembelian'],
      },
      {
        key: 'purchase',
        title: 'Daftar Pembelian',
        url: '/purchase',
        icon: <ShoppingBasket />,
        permissionKey: 'purchase',
        keywords: ['pembelian', 'daftar', 'riwayat', 'invoice'],
      },
      {
        key: 'marking-codes',
        title: 'Marking Code',
        url: '/marking-codes',
        icon: <QrCode />,
        permissionKey: 'markingCodes',
        keywords: ['marking', 'kode', 'qr', 'label'],
      },
      {
        key: 'purchase-tracking',
        title: 'Pelacakan Pembelian',
        url: '/purchase-tracking',
        icon: <Route />,
        permissionKey: 'purchaseTracking',
        keywords: ['tracking', 'status', 'pelacakan', 'progress'],
      },
    ],
  },
  {
    key: 'pembayaran',
    label: 'Pembayaran',
    items: [
      {
        key: 'payments',
        title: 'Hutang Supplier',
        url: '/payments',
        icon: <Wallet />,
        permissionKey: 'purchase',
        keywords: ['bayar', 'pembayaran', 'hutang', 'utang', 'jatuh tempo', 'supplier'],
      },
    ],
  },
  {
    key: 'gudang',
    label: 'Gudang & Stok',
    items: [
      {
        key: 'inbound',
        title: 'Barang Masuk',
        url: '/inbound',
        icon: <PackagePlus />,
        permissionKey: 'inbound',
        keywords: ['inbound', 'barang', 'masuk', 'terima'],
      },
      {
        key: 'storage',
        title: 'Penyimpanan',
        url: '/storage',
        icon: <PackageCheck />,
        permissionKey: 'storage',
        keywords: ['storage', 'simpan', 'scan', 'rak', 'lokasi'],
      },
      {
        key: 'warehouses',
        title: 'Denah & Lokasi Gudang',
        url: '/warehouses',
        icon: <Warehouse />,
        permissionKey: 'warehouses',
        keywords: ['gudang', 'denah', 'lokasi', 'rak', 'zona'],
      },
      {
        key: 'stocks',
        title: 'Stok Produk',
        url: '/stocks',
        icon: <Boxes />,
        permissionKey: 'stocks',
        keywords: ['stok', 'stock', 'produk'],
      },
      {
        key: 'component-stocks',
        title: 'Stok Komponen',
        url: '/component-stocks',
        icon: <Component />,
        permissionKey: 'stocks',
        keywords: ['stok', 'komponen', 'component'],
      },
      {
        key: 'outbound',
        title: 'Barang Keluar',
        url: '/outbound',
        icon: <PackageMinus />,
        permissionKey: 'outbound',
        keywords: ['outbound', 'keluar', 'kirim', 'cabang'],
      },
      {
        key: 'stock-units',
        title: 'Unit Stok',
        url: '/stock-units',
        icon: <ScanBarcode />,
        permissionKey: 'stocks',
        keywords: ['unit', 'stock', 'qr', 'scan'],
      },
      {
        key: 'stock-movements',
        title: 'Pergerakan Stok',
        url: '/stock-movements',
        icon: <ArrowLeftRight />,
        permissionKey: 'stockMovements',
        keywords: ['movement', 'pergerakan', 'mutasi', 'audit'],
      },
      {
        key: 'stock-transfers',
        title: 'Transfer Antar Gudang',
        url: '/stock-transfers',
        icon: <ArrowRightLeft />,
        permissionKey: 'stocks',
        keywords: ['transfer', 'pindah', 'gudang'],
      },
    ],
  },
  {
    key: 'laporan',
    label: 'Laporan & HPP',
    items: [
      {
        key: 'reporting/warehouse-stock-value',
        title: 'Nilai Stok Gudang',
        url: '/reporting/warehouse-stock-value',
        icon: <Coins />,
        permissionKey: 'warehouseValue',
        keywords: ['laporan', 'nilai', 'stok', 'gudang'],
      },
      {
        key: 'reporting/branch-monthly-spending',
        title: 'Belanja Bulanan Cabang',
        url: '/reporting/branch-monthly-spending',
        icon: <ChartColumn />,
        permissionKey: 'branchSpending',
        keywords: ['laporan', 'belanja', 'cabang', 'bulanan', 'spending'],
      },
      {
        key: 'reporting/expiring-goods',
        title: 'Barang Hampir Kedaluwarsa',
        url: '/reporting/expiring-goods',
        icon: <BellRing />,
        permissionKey: 'expiringGoods',
        keywords: ['laporan', 'expired', 'kedaluwarsa', 'barang'],
      },
      {
        key: 'calculation-results',
        title: 'Hasil Kalkulasi HPP',
        url: '/calculation-results',
        icon: <Sigma />,
        permissionKey: 'calculationResults',
        keywords: ['hpp', 'kalkulasi', 'biaya', 'cogs'],
      },
    ],
  },
  {
    key: 'bantuan',
    label: 'Bantuan',
    items: [
      {
        key: 'docs',
        title: 'Dokumentasi & Panduan',
        url: '/docs',
        icon: <BookOpenText />,
        permissionKey: 'docs',
        keywords: ['dokumentasi', 'panduan', 'help', 'cara pakai'],
      },
    ],
  },
]

export function isNavLeaf(item: NavLeaf | NavBranch): item is NavLeaf {
  return 'url' in item
}

export type NavTrail = { group: NavGroup; branch?: NavBranch; leaf: NavLeaf }

export function findNavTrail(url: string): NavTrail | null {
  let best: NavTrail | null = null
  for (const group of navGroups) {
    for (const item of group.items) {
      if (isNavLeaf(item)) {
        if (matchesUrl(url, item.url) && (!best || item.url.length > best.leaf.url.length)) {
          best = { group, leaf: item }
        }
        continue
      }
      for (const child of item.children) {
        if (matchesUrl(url, child.url) && (!best || child.url.length > best.leaf.url.length)) {
          best = { group, branch: item, leaf: child }
        }
      }
    }
  }
  return best
}

function matchesUrl(currentUrl: string, itemUrl: string) {
  return currentUrl === itemUrl || currentUrl.startsWith(itemUrl + '/')
}

type SideMenuProps = {
  collapsed?: boolean
  onToggle?: () => void
  toggleLabel?: string
}

export default function SideMenu({
  collapsed = false,
  onToggle,
  toggleLabel = 'Ciutkan menu',
}: SideMenuProps) {
  const {
    url,
    props: {
      auth: { navigation },
    },
  } = usePage<SharedProps>()
  const { token } = theme.useToken()

  const groups = useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: group.items
            .map((item) => {
              if (isNavLeaf(item)) {
                return navigation[item.permissionKey] ? item : null
              }
              const children = item.children.filter((child) => navigation[child.permissionKey])
              return children.length ? { ...item, children } : null
            })
            .filter(Boolean) as Array<NavLeaf | NavBranch>,
        }))
        .filter((group) => group.items.length > 0),
    [navigation]
  )

  const activeLeaf = useMemo(() => findNavTrail(url)?.leaf, [url])
  const activeKey = activeLeaf && navigation[activeLeaf.permissionKey] ? activeLeaf.key : undefined

  const [openKeys, setOpenKeys] = useState<string[]>(() => {
    const trail = findNavTrail(url)
    return trail?.branch ? [trail.branch.key] : []
  })

  useEffect(() => {
    const trail = findNavTrail(url)
    if (trail?.branch) {
      setOpenKeys((current) =>
        current.includes(trail.branch!.key) ? current : [...current, trail.branch!.key]
      )
    }
  }, [url])

  const menuItems = useMemo<MenuProps['items']>(
    () =>
      groups.map((group) => ({
        key: group.key,
        type: 'group',
        label: collapsed ? undefined : group.label,
        children: group.items.map((item) =>
          isNavLeaf(item)
            ? {
                key: item.key,
                icon: item.icon,
                label: (
                  <span aria-current={activeKey === item.key ? 'page' : undefined}>
                    {item.title}
                  </span>
                ),
                title: item.title,
                onClick: () => router.visit(item.url),
              }
            : {
                key: item.key,
                icon: item.icon,
                label: item.title,
                title: item.title,
                children: item.children.map((child) => ({
                  key: child.key,
                  icon: child.icon,
                  label: (
                    <span aria-current={activeKey === child.key ? 'page' : undefined}>
                      {child.title}
                    </span>
                  ),
                  title: child.title,
                  onClick: () => router.visit(child.url),
                })),
              }
        ),
      })),
    [groups, collapsed, activeKey]
  )

  return (
    <div
      className="dsi-side-menu"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#fff',
        borderRight: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', paddingBlock: 8 }}>
        <Menu
          mode="inline"
          inlineCollapsed={collapsed}
          selectedKeys={activeKey ? [activeKey] : []}
          {...(collapsed ? {} : { openKeys, onOpenChange: setOpenKeys })}
          items={menuItems}
          style={{ borderInlineEnd: 'none', background: 'transparent' }}
        />
      </div>
      {onToggle && (
        <div style={{ padding: 8, borderTop: `1px solid ${token.colorBorderSecondary}` }}>
          <Tooltip title={collapsed ? 'Perluas menu' : undefined} placement="right">
            <Button
              type="text"
              block={!collapsed}
              aria-label={collapsed ? 'Perluas menu navigasi' : 'Ciutkan menu navigasi'}
              icon={collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              onClick={onToggle}
              style={{ justifyContent: collapsed ? 'center' : 'flex-start', color: '#6b5b6c' }}
            >
              {!collapsed && toggleLabel}
            </Button>
          </Tooltip>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* "Terakhir dibuka" untuk command palette & sidebar                   */
/* ------------------------------------------------------------------ */

export type RecentPage = { url: string; title: string; group: string }

const RECENT_KEY = 'dsi.recent-menus'

export function readRecentPages(): RecentPage[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.slice(0, 5) : []
  } catch {
    return []
  }
}

export function recordRecentPage(url: string) {
  if (typeof window === 'undefined') return
  const trail = findNavTrail(url)
  if (!trail) return

  const entry: RecentPage = {
    url: trail.leaf.url,
    title: trail.leaf.title,
    group: trail.group.label,
  }
  const next = [entry, ...readRecentPages().filter((item) => item.url !== entry.url)].slice(0, 5)
  window.localStorage.setItem(RECENT_KEY, JSON.stringify(next))
}
