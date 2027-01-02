/**
 * 백엔드가 준비되기 전에 쓰는 가짜 서버. 주소, 상태 코드, 형식은 API 명세서를 따른다.
 * 데이터는 메모리에만 있어 새로고침하면 처음 상태로 돌아간다.
 */
import type { KeyCreate, KeyPatch, KeySummary } from './types'

export const MOCK_ACCOUNT = { username: 'teacher', password: 'kiwi' }

const TOKEN = 'mock-admin-token'
const DELAY_MS = import.meta.env.MODE === 'test' ? 0 : 300

const seed: KeySummary[] = [
  ['k_1', '1팀 급식 추천 앱', 'active', 10, 3, 4096, 5.8],
  ['k_2', '2팀 시간표 챗봇', 'active', 10, 5, null, 8.74],
  ['k_3', '3팀 독서 기록', 'active', 20, 5, 8192, 0.004],
  ['k_4', '김키위 (개인 프로젝트)', 'active', 5, 5, null, 5],
  ['k_5', '4팀 동아리 홍보', 'active', 15, 4, 2048, 0],
  ['k_6', '작년 졸업 작품', 'revoked', 30, 10, 4096, 21.35],
].map(([key_id, owner, status, total, month, tokens, used]) => ({
  key_id,
  owner,
  status,
  total_limit_usd: total,
  month_limit_usd: month,
  max_tokens_limit: tokens,
  used_total_usd: used,
})) as KeySummary[]

let keys: KeySummary[] = []
let nextId = 0

export function resetMock(): void {
  keys = seed.map((key) => ({ ...key }))
  nextId = seed.length + 1
}
resetMock()

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const fail = (status: number, code: string, message: string) =>
  json(status, { error: { message, type: code, param: null, code } })

export async function mockFetch(path: string, init: RequestInit): Promise<Response> {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
  const method = init.method ?? 'GET'
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined

  if (method === 'POST' && path === '/admin/auth/login') {
    return body.username === MOCK_ACCOUNT.username && body.password === MOCK_ACCOUNT.password
      ? json(200, { access_token: TOKEN, expires_in: 3600 })
      : fail(401, 'invalid_credentials', '아이디 또는 비밀번호가 올바르지 않습니다.')
  }

  if (new Headers(init.headers).get('Authorization') !== `Bearer ${TOKEN}`) {
    return fail(401, 'unauthorized', '관리자 로그인이 필요합니다.')
  }

  if (path === '/admin/keys') {
    if (method === 'GET') return json(200, { keys })
    if (method === 'POST') return createKey(body as KeyCreate)
  }

  const keyId = path.match(/^\/admin\/keys\/([^/]+)$/)?.[1]
  if (keyId) {
    const key = keys.find((item) => item.key_id === decodeURIComponent(keyId))
    if (!key) return fail(404, 'key_not_found', '키를 찾을 수 없습니다.')
    if (method === 'DELETE') {
      key.status = 'revoked'
      return new Response(null, { status: 204 })
    }
    if (method === 'PATCH') return updateKey(key, body as KeyPatch)
  }

  return json(404, { detail: 'Not Found' })
}

function createKey(body: KeyCreate): Response {
  if (body.month_limit_usd > body.total_limit_usd) {
    return fail(400, 'invalid_request', '잘못된 요청입니다: month_limit_usd')
  }
  const key_id = `k_${nextId++}`
  keys.push({
    key_id,
    owner: body.owner,
    status: 'active',
    total_limit_usd: body.total_limit_usd,
    month_limit_usd: body.month_limit_usd,
    max_tokens_limit: body.max_tokens_limit ?? null,
    used_total_usd: 0,
  })
  return json(201, { key_id, api_key: `vk-mock-${crypto.randomUUID()}` })
}

function updateKey(key: KeySummary, patch: KeyPatch): Response {
  // 허용 모델과 호출 속도는 명세의 목록 응답에 없으므로 저장만 된 것으로 본다.
  const { total_limit_usd, month_limit_usd, max_tokens_limit } = patch
  if (total_limit_usd !== undefined) key.total_limit_usd = total_limit_usd
  if (month_limit_usd !== undefined) key.month_limit_usd = month_limit_usd
  if (max_tokens_limit !== undefined) key.max_tokens_limit = max_tokens_limit
  return json(200, key)
}
