import { expect, test, vi } from 'vitest'

async function reloadWith(saved: unknown) {
  sessionStorage.setItem('kiwi.session', JSON.stringify(saved))
  vi.resetModules()
  return import('./session')
}

test('새로고침해도 로그인이 유지된다', async () => {
  const { getSession } = await reloadWith({ token: 't', expiresAt: Date.now() + 60_000 })
  expect(getSession()?.token).toBe('t')
})

test('새로고침했을 때 이미 만료됐으면 로그아웃 상태로 시작한다', async () => {
  const { getSession } = await reloadWith({ token: 't', expiresAt: Date.now() - 1 })
  expect(getSession()).toBeNull()
})
