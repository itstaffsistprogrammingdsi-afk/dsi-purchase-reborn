import type { ReactNode } from 'react'

export function StickyActionBar({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`dsi-sticky-action-bar${className ? ` ${className}` : ''}`}>{children}</div>
}
