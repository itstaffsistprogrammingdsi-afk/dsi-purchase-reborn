import { ConfigProvider } from 'antd'
import { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '~/helpers/query_client'
import wave from './wave.svg'

export function BlankLayout({ children }: Props) {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider theme={{ token: { colorPrimary: '#533455' } }}>
        {children}
        <img src={wave} style={{ position: 'fixed', bottom: 0, zIndex: 0 }} />
      </ConfigProvider>
    </QueryClientProvider>
  )
}

type Props = {
  children: ReactNode
}
