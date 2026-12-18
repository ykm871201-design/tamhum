import { useState, useEffect, type ReactNode } from 'react'
import { Dialog } from './ui'
import { getServerNow, logout } from './sync'
export const base = location.href.split('?')[0]
export function useNow() {
  const [now, setNow] = useState(getServerNow)
  useEffect(() => {
    const timer = setInterval(() => setNow(getServerNow()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}
export function modal(children: ReactNode, close?: () => void, key?: string) {
  return (
    <Dialog key={key} close={close}>
      {children}
    </Dialog>
  )
}
export function Logout() {
  const [failed, setFailed] = useState(false)
  return (
    <>
      <button
        onClick={async () => {
          try {
            await logout()
            location.replace(base)
          } catch {
            setFailed(true)
          }
        }}
      >
        로그아웃
      </button>
      {failed && <p role="alert">로그아웃하지 못했어요. 다시 시도해 주세요.</p>}
    </>
  )
}
