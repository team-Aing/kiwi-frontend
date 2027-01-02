import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'
import * as mock from './api/mock'
import { getSession, startSession } from './auth/session'

function open(path = '/keys') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

async function openKeys() {
  startSession('mock-admin-token', 3600)
  const user = open()
  await screen.findByText('1팀 급식 추천 앱')
  return user
}

const calls = (spy: { mock: { calls: unknown[][] } }, method: string) =>
  spy.mock.calls
    .filter(([, init]) => (init as RequestInit).method === method)
    .map(([path, init]) => ({
      path,
      body: JSON.parse(((init as RequestInit).body as string) ?? 'null'),
    }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

test('로그인하지 않으면 키 목록 대신 로그인 화면이 나오고 목록을 요청하지 않는다', () => {
  const spy = vi.spyOn(mock, 'mockFetch')
  open('/keys')
  expect(screen.getByRole('heading', { name: 'Kiwi 관리자 로그인' })).toBeVisible()
  expect(spy).not.toHaveBeenCalled()
})

test('비밀번호가 틀리면 이유를 보여 주고, 맞으면 키 목록으로 이동한다', async () => {
  const user = open('/login')
  await user.type(screen.getByLabelText('아이디'), 'teacher')
  await user.type(screen.getByLabelText('비밀번호'), 'wrong')
  await user.click(screen.getByRole('button', { name: '로그인' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('아이디 또는 비밀번호')
  expect(screen.queryByText(/만료/)).toBeNull()

  await user.clear(screen.getByLabelText('비밀번호'))
  await user.type(screen.getByLabelText('비밀번호'), 'kiwi')
  await user.click(screen.getByRole('button', { name: '로그인' }))
  expect(await screen.findByText('1팀 급식 추천 앱')).toBeVisible()
})

test('서버가 토큰을 거부하면 로그인 화면으로 돌아가 만료를 알린다', async () => {
  startSession('old-token', 3600)
  open()
  expect(await screen.findByText(/로그인이 만료되었습니다/)).toBeVisible()
  expect(getSession()).toBeNull()
})

test('만료 시간이 지나면 요청하지 않아도 로그아웃된다', () => {
  vi.useFakeTimers()
  startSession('mock-admin-token', 60)
  open()
  expect(screen.getByRole('heading', { name: '가상 키' })).toBeVisible()
  act(() => vi.advanceTimersByTime(60_000))
  expect(screen.getByText(/로그인이 만료되었습니다/)).toBeVisible()
})

test('키를 발급하면 원문을 보여 주고, 닫으면 목록에는 원문이 없다', async () => {
  const user = await openKeys()
  const spy = vi.spyOn(mock, 'mockFetch')
  await user.click(screen.getByRole('button', { name: '키 발급' }))
  await user.type(screen.getByLabelText('소유자'), ' 5팀 ')
  await user.type(screen.getByLabelText('총 한도 (USD)'), '10')
  await user.type(screen.getByLabelText('월 한도 (USD)'), '2.5')
  await user.click(screen.getByLabelText('claude-haiku'))
  await user.type(screen.getByLabelText('분당 요청 수'), '20')
  await user.click(screen.getByRole('button', { name: '발급' }))

  const secret = await screen.findByLabelText<HTMLInputElement>('발급된 가상 키')
  const apiKey = secret.value
  expect(apiKey).toMatch(/^vk-/)
  expect(calls(spy, 'POST')).toEqual([
    {
      path: '/admin/keys',
      body: {
        owner: '5팀',
        total_limit_usd: 10,
        month_limit_usd: 2.5,
        allowed_models: ['claude-haiku'],
        rate_limit_per_min: 20,
      },
    },
  ])

  await user.click(screen.getByRole('button', { name: /닫기/ }))
  expect(await screen.findByText('5팀')).toBeVisible()
  expect(document.body.innerHTML).not.toContain(apiKey)
})

test('잘못된 값이면 발급 요청을 보내지 않는다', async () => {
  const user = await openKeys()
  const spy = vi.spyOn(mock, 'mockFetch')
  await user.click(screen.getByRole('button', { name: '키 발급' }))
  await user.type(screen.getByLabelText('총 한도 (USD)'), '5')
  await user.type(screen.getByLabelText('월 한도 (USD)'), '6')
  await user.click(screen.getByRole('button', { name: '발급' }))
  expect(screen.getByText('월 한도는 총 한도보다 클 수 없습니다.')).toBeVisible()
  expect(screen.getByText('모델을 하나 이상 선택해 주세요.')).toBeVisible()
  expect(spy).not.toHaveBeenCalled()
})

test('발급 응답이 끊기면 키가 이미 생겼을 수 있다고 알린다', async () => {
  const user = await openKeys()
  await user.click(screen.getByRole('button', { name: '키 발급' }))
  await user.type(screen.getByLabelText('소유자'), '5팀')
  await user.type(screen.getByLabelText('총 한도 (USD)'), '5')
  await user.type(screen.getByLabelText('월 한도 (USD)'), '5')
  await user.click(screen.getByLabelText('claude-haiku'))
  await user.type(screen.getByLabelText('분당 요청 수'), '20')
  vi.spyOn(mock, 'mockFetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
  await user.click(screen.getByRole('button', { name: '발급' }))
  expect(await screen.findByText(/이미 발급됐을 수 있으니/)).toBeVisible()
})

test('수정할 때는 바뀐 항목만 보낸다', async () => {
  const user = await openKeys()
  const spy = vi.spyOn(mock, 'mockFetch')
  await user.click(screen.getByRole('button', { name: '1팀 급식 추천 앱 수정' }))
  await user.clear(screen.getByLabelText('총 한도 (USD)'))
  await user.type(screen.getByLabelText('총 한도 (USD)'), '20')
  await user.clear(screen.getByLabelText('답변 최대 토큰 (선택)'))
  await user.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(calls(spy, 'PATCH')).toEqual([
    { path: '/admin/keys/k_1', body: { total_limit_usd: 20, max_tokens_limit: null } },
  ])
  const row = screen.getByText('1팀 급식 추천 앱').closest('tr')!
  await waitFor(() => expect(within(row).getByText(/\$20\.00/)).toBeVisible())
})

test('확인을 눌러야 회수되고, 회수한 키는 회수됨 목록으로 옮겨진다', async () => {
  const user = await openKeys()
  const spy = vi.spyOn(mock, 'mockFetch')
  await user.click(screen.getByRole('button', { name: '1팀 급식 추천 앱 회수' }))
  expect(spy).not.toHaveBeenCalled()
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '회수' }))
  await waitFor(() => expect(screen.queryByText('1팀 급식 추천 앱')).toBeNull())
  await user.click(screen.getByRole('button', { name: '회수됨' }))
  expect(screen.getByText('1팀 급식 추천 앱')).toBeVisible()
  expect(screen.queryByRole('button', { name: '1팀 급식 추천 앱 수정' })).toBeNull()
})

test('명세에 없는 형식의 오류도 안내하고 다시 시도할 수 있다', async () => {
  startSession('mock-admin-token', 3600)
  vi.spyOn(mock, 'mockFetch').mockResolvedValueOnce(
    new Response('{"detail":"Method Not Allowed"}', { status: 405 }),
  )
  const user = open()
  expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 405')
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByText('1팀 급식 추천 앱')).toBeVisible()
})
