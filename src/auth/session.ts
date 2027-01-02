/** 관리자 토큰 보관. sessionStorage를 쓰므로 탭을 닫으면 로그아웃된다. */
import { useSyncExternalStore } from 'react'

export interface Session {
  token: string
  /** 만료 시각(밀리초) */
  expiresAt: number
}

const STORAGE_KEY = 'kiwi.session'
const MAX_TIMEOUT_MS = 2 ** 31 - 1

let session: Session | null = load()
let expired = false
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function load(): Session | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')
    return typeof saved?.token === 'string' && saved.expiresAt > Date.now() ? saved : null
  } catch {
    return null
  }
}

function update(next: Session | null, isExpired: boolean): void {
  session = next
  expired = isExpired
  if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  else sessionStorage.removeItem(STORAGE_KEY)
  watchExpiry()
  listeners.forEach((listener) => listener())
}

function watchExpiry(): void {
  clearTimeout(timer)
  if (!session) return
  const remaining = session.expiresAt - Date.now()
  if (remaining <= MAX_TIMEOUT_MS) timer = setTimeout(expireSession, remaining)
}
watchExpiry()

export const getSession = () => session

export function startSession(token: string, expiresInSeconds: number): void {
  update({ token, expiresAt: Date.now() + expiresInSeconds * 1000 }, false)
}

export const endSession = () => update(null, false)

/** 토큰이 만료됐을 때. 로그인 화면에서 이유를 알려 준다. */
export function expireSession(): void {
  update(null, true)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSession = () => useSyncExternalStore(subscribe, getSession)
export const useSessionExpired = () => useSyncExternalStore(subscribe, () => expired)
