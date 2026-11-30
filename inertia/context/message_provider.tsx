import React, { createContext, useCallback, useContext } from 'react'
import { message } from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'
import { AxiosError, AxiosResponse } from 'axios'

type MessageContextType = MessageInstance

const MessageContext = createContext<MessageContextType | null>(null)

export const MessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [messageApi, contextHolder] = message.useMessage()

  return (
    <MessageContext.Provider value={messageApi}>
      {contextHolder}
      {children}
    </MessageContext.Provider>
  )
}

export const useMessage = () => {
  const msg = useContext(MessageContext)

  if (!msg) {
    throw new Error('useMessage must be used inside MessageProvider')
  }

  const basicOperationMsg = useCallback(
    (action: string, title: string, cb?: OptCallback) => ({
      onStart: () => {
        msg.loading('Mohon tunggu...')
      },
      onError: (e: any) => {
        msg.destroy()
        msg.error(`Gagal ${action} ${title}`)
        cb?.onError?.(e)
      },
      onSuccess: (d: any) => {
        msg.destroy()
        msg.success(`Berhasil ${action} ${title}`)
        cb?.onSuccess?.(d)
      },
    }),
    [msg]
  )

  const basicApiOperationMsg = useCallback(
    (action: string, title: string, cb?: OptApiCallback) => ({
      onStart: () => {
        msg.loading('Mohon tunggu...')
      },
      onError: (e: any) => {
        msg.destroy()
        msg.error(`Gagal ${action} ${title}`)
        cb?.onError?.(e)
      },
      onSuccess: (d: any) => {
        msg.destroy()
        msg.success(`Berhasil ${action} ${title}`)
        cb?.onSuccess?.(d)
      },
    }),
    [msg]
  )

  return { message: msg, basicOperationMsg, basicApiOperationMsg }
}

type OptCallback = {
  onSuccess?: (r: any) => void
  onError?: (e: any) => void
}

type OptApiCallback = {
  onSuccess?: (r: AxiosResponse<any>) => void
  onError?: (e: AxiosError) => void
}
