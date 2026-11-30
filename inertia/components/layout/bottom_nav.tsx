import type { SharedProps } from '@adonisjs/inertia/types'
import { router, usePage } from '@inertiajs/react'
import {
  Boxes,
  ChartColumn,
  ClipboardList,
  Home,
  Menu,
  PackageCheck,
  PackagePlus,
  ShoppingBasket,
  Sigma,
  Sparkles,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  onOpenMenu: () => void
}

type Tab = {
  key: string
  label: string
  icon: ReactNode
  url?: string
  onClick?: () => void
  active: boolean
  primary?: boolean
  ariaLabel?: string
}

export function BottomNav({ onOpenMenu }: Props) {
  const {
    url,
    props: {
      auth: { navigation },
    },
  } = usePage<SharedProps>()

  const isActive = (path: string) => url === path || url.startsWith(path + '/')

  const workTab = pickWorkTab(navigation, isActive)
  const primaryAction = pickPrimaryAction(navigation, onOpenMenu, isActive)
  const fourthTab = pickFourthTab(navigation, isActive)

  const tabs: Tab[] = [
    {
      key: 'home',
      label: 'Beranda',
      icon: <Home size={20} />,
      url: '/dashboard',
      active: isActive('/dashboard'),
    },
    workTab,
    { ...primaryAction, primary: true },
    fourthTab,
    {
      key: 'menu',
      label: 'Menu',
      icon: <Menu size={20} />,
      onClick: onOpenMenu,
      active: false,
    },
  ]

  return (
    <nav className="dsi-bottom-nav" aria-label="Navigasi utama">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={`dsi-bottom-tab${tab.primary ? ' dsi-bottom-tab-primary' : ''}${tab.active ? ' is-active' : ''}`}
          aria-current={tab.active ? 'page' : undefined}
          aria-label={tab.ariaLabel ?? tab.label}
          onClick={() => {
            if (tab.onClick) tab.onClick()
            else if (tab.url) router.visit(tab.url)
          }}
        >
          <span className="dsi-bottom-icon">{tab.icon}</span>
          <span className="dsi-bottom-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  )
}

type Navigation = SharedProps['auth']['navigation']

function tab(key: string, label: string, icon: ReactNode, url: string, active: boolean): Tab {
  return { key, label, icon, url, active }
}

function pickWorkTab(navigation: Navigation, isActive: (path: string) => boolean): Tab {
  if (navigation.purchase) {
    return tab(
      'purchase',
      'Pembelian',
      <ShoppingBasket size={20} />,
      '/purchase',
      isActive('/purchase') ||
        isActive('/purchase-simple') ||
        isActive('/purchase-tracking') ||
        isActive('/purchase-batches') ||
        isActive('/marking-codes')
    )
  }
  if (navigation.purchaseRequests) {
    return tab(
      'requests',
      'Permintaan',
      <ClipboardList size={20} />,
      '/purchase-requests',
      isActive('/purchase-requests')
    )
  }
  if (navigation.inbound) {
    return tab(
      'inbound',
      'Barang Masuk',
      <PackagePlus size={20} />,
      '/inbound',
      isActive('/inbound')
    )
  }
  if (navigation.reports) {
    return tab(
      'reports',
      'Laporan',
      <ChartColumn size={20} />,
      '/reporting/expiring-goods',
      isActive('/reporting')
    )
  }
  return tab(
    'hpp',
    'HPP',
    <Sigma size={20} />,
    '/calculation-results',
    isActive('/calculation-results')
  )
}

function pickPrimaryAction(
  navigation: Navigation,
  onOpenMenu: () => void,
  isActive: (path: string) => boolean
): Omit<Tab, 'primary'> {
  if (navigation.purchaseAi) {
    return {
      ...tab('create-ai', 'Buat', <Sparkles size={22} />, '/purchase-ai', isActive('/purchase-ai')),
      ariaLabel: 'Buat Pembelian via Foto (AI)',
    }
  }
  if (navigation.inbound && navigation.storage) {
    return {
      ...tab('storage', 'Simpan', <PackageCheck size={22} />, '/storage', isActive('/storage')),
      ariaLabel: 'Buka Penyimpanan',
    }
  }
  if (navigation.inbound) {
    return {
      ...tab(
        'inbound-create',
        'Masuk',
        <PackagePlus size={22} />,
        '/inbound',
        isActive('/inbound')
      ),
      ariaLabel: 'Buka Barang Masuk',
    }
  }
  if (navigation.purchaseRequests) {
    return {
      ...tab(
        'request-create',
        'Minta',
        <ClipboardList size={22} />,
        '/purchase-requests',
        isActive('/purchase-requests')
      ),
      ariaLabel: 'Buat Permintaan Pembelian',
    }
  }
  if (navigation.calculationResults) {
    return {
      ...tab(
        'hpp-primary',
        'HPP',
        <Sigma size={22} />,
        '/calculation-results',
        isActive('/calculation-results')
      ),
      ariaLabel: 'Buka Hasil Kalkulasi HPP',
    }
  }
  return {
    key: 'search',
    label: 'Cari',
    icon: <Menu size={22} />,
    onClick: onOpenMenu,
    active: false,
  }
}

function pickFourthTab(navigation: Navigation, isActive: (path: string) => boolean): Tab {
  if (navigation.stocks) {
    return tab('stocks', 'Stok', <Boxes size={20} />, '/stocks', isActive('/stocks'))
  }
  if (navigation.purchase) {
    return tab('payments', 'Hutang', <Wallet size={20} />, '/payments', isActive('/payments'))
  }
  if (navigation.reports) {
    return tab(
      'reports',
      'Laporan',
      <ChartColumn size={20} />,
      '/reporting/expiring-goods',
      isActive('/reporting')
    )
  }
  return tab('docs', 'Panduan', <ClipboardList size={20} />, '/docs', isActive('/docs'))
}
