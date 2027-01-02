import { expireSession, getSession } from '../auth/session'

export class ApiError extends Error {
  /** HTTP 상태 코드. 서버에 닿지 못했으면 0 */
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const isMock = import.meta.env.VITE_USE_MOCK === 'true'

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

async function send(path: string, init: RequestInit): Promise<Response> {
  // 조건을 여기에 직접 써야 배포용 빌드에서 가짜 데이터 코드가 빠진다.
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    const { mockFetch } = await import('./mock')
    return mockFetch(path, init)
  }
  return fetch(baseUrl + path, init)
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => null)
  const error = body?.error
  // 아직 없는 API(404, 405)나 프록시 오류는 명세의 오류 형식이 아니다.
  return new ApiError(
    response.status,
    typeof error?.code === 'string' ? error.code : 'unknown',
    typeof error?.message === 'string'
      ? error.message
      : `서버가 요청을 처리하지 못했습니다. (HTTP ${response.status})`,
  )
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function request<T>(
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getSession()?.token
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await send(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network_error', '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.')
  }

  if (!response.ok) {
    const error = await toApiError(response)
    // 로그인 실패(invalid_credentials)도 401이므로 code로 구분한다.
    // 늦게 온 이전 토큰의 응답이 새 로그인을 끊지 않도록 토큰도 비교한다.
    if (error.code === 'unauthorized' && token && getSession()?.token === token) {
      expireSession()
    }
    throw error
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '알 수 없는 오류가 발생했습니다.'
}
