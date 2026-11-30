import type { InputRef } from 'antd'
import { Empty, Input, Modal, Tag, theme } from 'antd'
import { router, usePage } from '@inertiajs/react'
import type { SharedProps } from '@adonisjs/inertia/types'
import { CornerDownLeft, Search } from 'lucide-react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  findNavTrail,
  navGroups,
  readRecentPages,
  recordRecentPage,
  type NavLeaf,
  type RecentPage,
} from './side_menu'

type Props = {
  open: boolean
  onClose: () => void
}

type ResultItem = {
  key: string
  title: string
  group: string
  icon: ReactNode
  url: string
}

function toResult(leaf: NavLeaf, group: string): ResultItem {
  return {
    key: leaf.key,
    title: leaf.title,
    group,
    icon: leaf.icon,
    url: leaf.url,
  }
}

export function CommandPalette({ open, onClose }: Props) {
  const {
    props: {
      auth: { navigation },
    },
  } = usePage<SharedProps>()
  const { token } = theme.useToken()
  const inputRef = useRef<InputRef>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recent, setRecent] = useState<RecentPage[]>([])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    setRecent(readRecentPages())
  }, [open])

  const allItems = useMemo(() => {
    const items: ResultItem[] = []
    for (const group of navGroupsWithTrail()) {
      for (const leaf of group.leaves) {
        if (navigation[leaf.permissionKey]) {
          items.push(toResult(leaf, group.label))
        }
      }
    }
    return items
  }, [navigation])

  const recentItems = useMemo(() => {
    const byUrl = new Map(allItems.map((item) => [item.url, item]))
    return recent
      .map((entry) => byUrl.get(entry.url))
      .filter((item): item is ResultItem => Boolean(item))
  }, [recent, allItems])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return allItems
    const scored = allItems
      .map((item) => {
        const trail = findNavTrail(item.url)
        const title = item.title.toLowerCase()
        const keywords = (trail?.leaf.keywords ?? []).join(' ').toLowerCase()
        const haystack = [
          title,
          item.group.toLowerCase(),
          item.url.toLowerCase(),
          (trail?.branch?.title ?? '').toLowerCase(),
          keywords,
        ].join(' ')
        if (!normalized.split(/\s+/).every((word) => haystack.includes(word))) return null
        const score = title.startsWith(normalized)
          ? 0
          : title.includes(normalized)
            ? 1
            : keywords.includes(normalized)
              ? 2
              : 3
        return { item, score }
      })
      .filter((entry): entry is { item: ResultItem; score: number } => Boolean(entry))
      .sort((a, b) => a.score - b.score)
    return scored.map((entry) => entry.item)
  }, [allItems, query])

  const list = useMemo(() => {
    if (query.trim()) return filtered
    const recentUrls = new Set(recentItems.map((item) => item.url))
    return [...recentItems, ...allItems.filter((item) => !recentUrls.has(item.url))]
  }, [query, filtered, recentItems, allItems])

  const recentCount = query.trim() ? 0 : recentItems.length

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const navigate = (item?: ResultItem) => {
    if (!item) return
    recordRecentPage(item.url)
    onClose()
    router.visit(item.url)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((current) => (list.length ? (current + 1) % list.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) => (list.length ? (current - 1 + list.length) % list.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      navigate(list[activeIndex])
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={600}
      destroyOnHidden
      styles={{
        body: { padding: 0 },
        content: { padding: 0, overflow: 'hidden' },
      }}
      afterOpenChange={(visible) => {
        if (visible) {
          window.requestAnimationFrame(() => inputRef.current?.focus())
        }
      }}
      title={null}
      aria-label="Cari menu atau aksi"
    >
      <div
        style={{ padding: '12px 16px', borderBottom: `1px solid ${token.colorBorderSecondary}` }}
      >
        <Input
          ref={inputRef}
          variant="borderless"
          size="large"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Cari menu atau aksi… (mis. buat pembelian, stok, laporan)"
          prefix={<Search size={18} color={token.colorTextSecondary} />}
          aria-label="Cari menu atau aksi"
          role="combobox"
          aria-expanded
          aria-controls="dsi-command-list"
          aria-activedescendant={
            list[activeIndex] ? `dsi-command-${list[activeIndex].key}` : undefined
          }
        />
      </div>

      <div
        id="dsi-command-list"
        role="listbox"
        aria-label="Hasil pencarian menu"
        style={{ maxHeight: 380, overflowY: 'auto', padding: '8px 8px 4px' }}
      >
        {!list.length ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span>
                Tidak ada menu yang cocok dengan <b>“{query}”</b>.
              </span>
            }
            style={{ padding: '24px 0' }}
          />
        ) : (
          list.map((item, index) => {
            const active = index === activeIndex
            const isRecent = index < recentCount
            return (
              <div key={`${isRecent ? 'recent' : 'menu'}-${item.key}`}>
                {isRecent && index === 0 && (
                  <SectionLabel token={token}>Terakhir dibuka</SectionLabel>
                )}
                {!isRecent && index === recentCount && (
                  <SectionLabel token={token}>{query.trim() ? 'Hasil' : 'Semua menu'}</SectionLabel>
                )}
                <div
                  id={`dsi-command-${item.key}`}
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => navigate(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    minHeight: 44,
                    padding: '8px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: active ? '#f4ecf5' : 'transparent',
                    color: active ? '#533455' : token.colorText,
                  }}
                >
                  <span style={{ display: 'flex', color: active ? '#533455' : '#7a6b7b' }}>
                    {item.icon}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: active ? 600 : 500 }}>
                      {item.title}
                    </span>
                    <span style={{ display: 'block', fontSize: 12, color: '#8a7a8b' }}>
                      {item.group}
                    </span>
                  </span>
                  {isRecent && <Tag style={{ marginInlineEnd: 0 }}>Terakhir</Tag>}
                  {active && <CornerDownLeft size={16} aria-hidden />}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div
        style={{
          display: 'flex',
          gap: 16,
          alignItems: 'center',
          padding: '10px 16px',
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          color: '#8a7a8b',
          fontSize: 12,
        }}
      >
        <span>
          <Kbd>↑</Kbd> <Kbd>↓</Kbd> navigasi
        </span>
        <span>
          <Kbd>Enter</Kbd> buka
        </span>
        <span>
          <Kbd>Esc</Kbd> tutup
        </span>
      </div>
    </Modal>
  )
}

function SectionLabel({
  children,
  token,
}: {
  children: ReactNode
  token: { colorTextSecondary: string }
}) {
  return (
    <div
      style={{
        padding: '8px 10px 4px',
        fontSize: 11,
        fontWeight: 600,
        color: token.colorTextSecondary,
      }}
    >
      {children}
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd
      style={{
        display: 'inline-block',
        minWidth: 18,
        padding: '1px 4px',
        border: '1px solid #d9d0da',
        borderBottomWidth: 2,
        borderRadius: 4,
        background: '#faf8fb',
        fontFamily: 'inherit',
        fontSize: 11,
        textAlign: 'center',
        color: '#5b4b5c',
      }}
    >
      {children}
    </kbd>
  )
}

/**
 * Menu yang terlihat dipakai juga oleh palette. Dipisah agar palette tidak
 * bergantung pada state internal SideMenu.
 */
function navGroupsWithTrail() {
  return navGroups.map((group) => ({
    label: group.label,
    leaves: group.items.flatMap((item) => ('children' in item ? item.children : [item])),
  }))
}
