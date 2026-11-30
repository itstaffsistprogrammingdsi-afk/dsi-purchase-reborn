import { Button, ConfigProvider, Tooltip, theme as antdTheme } from 'antd'
import { Moon, Sun } from 'lucide-react'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type ThemeContextValue = {
  dark: boolean
  toggle: () => void
}

const MeasureThemeContext = createContext<ThemeContextValue>({
  dark: false,
  toggle: () => undefined,
})

const STORAGE_KEY = 'dsi.measure.theme'

export function MeasureThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(STORAGE_KEY) === 'dark'
  })

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light')
  }, [dark])

  return (
    <MeasureThemeContext.Provider value={{ dark, toggle: () => setDark((value) => !value) }}>
      <ConfigProvider
        theme={{
          algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: {
            colorPrimary: dark ? '#a78bfa' : '#6d28d9',
            borderRadius: 10,
            colorBgContainer: dark ? '#171923' : '#ffffff',
          },
        }}
      >
        <div
          className={`measure-theme${dark ? ' is-dark' : ''}`}
          data-measure-theme={dark ? 'dark' : 'light'}
        >
          {children}
        </div>
      </ConfigProvider>
    </MeasureThemeContext.Provider>
  )
}

export function useMeasureTheme() {
  return useContext(MeasureThemeContext)
}

export function MeasureThemeToggle() {
  const { dark, toggle } = useMeasureTheme()
  return (
    <Tooltip title={dark ? 'Mode terang' : 'Mode gelap'}>
      <Button
        type="text"
        aria-label={dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
        icon={dark ? <Sun size={17} /> : <Moon size={17} />}
        onClick={toggle}
      />
    </Tooltip>
  )
}
