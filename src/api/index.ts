import { request } from './client'
import type { KeyCreate, KeyCreated, KeyPatch, KeySummary, LoginResponse } from './types'

export const login = (username: string, password: string) =>
  request<LoginResponse>('/admin/auth/login', { method: 'POST', body: { username, password } })

export const listKeys = async () => (await request<{ keys: KeySummary[] }>('/admin/keys')).keys

export const createKey = (body: KeyCreate) =>
  request<KeyCreated>('/admin/keys', { method: 'POST', body })

// 명세에 응답 형식이 정해져 있지 않아 쓰지 않는다. 수정 후에는 목록을 다시 불러온다.
export const updateKey = (keyId: string, patch: KeyPatch) =>
  request<unknown>(`/admin/keys/${encodeURIComponent(keyId)}`, { method: 'PATCH', body: patch })

export const revokeKey = (keyId: string) =>
  request<void>(`/admin/keys/${encodeURIComponent(keyId)}`, { method: 'DELETE' })
