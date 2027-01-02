/** 노션 API 명세서와 백엔드 코드의 요청·응답 형식. 금액 단위는 모두 USD. */

export interface LoginResponse {
  access_token: string
  /** 토큰이 만료될 때까지 남은 시간(초) */
  expires_in: number
}

export type KeyStatus = 'active' | 'revoked'

export interface KeySummary {
  key_id: string
  owner: string
  status: KeyStatus
  total_limit_usd: number
  month_limit_usd: number
  /** null이면 서버 기본값을 쓰는 키 */
  max_tokens_limit: number | null
  used_total_usd: number
  // 아래 두 값은 아직 명세의 목록 응답에 없다. 백엔드가 추가하면 수정 화면에 자동으로 표시된다.
  allowed_models?: string[]
  rate_limit_per_min?: number
}

export interface KeyCreate {
  owner: string
  total_limit_usd: number
  month_limit_usd: number
  allowed_models: string[]
  rate_limit_per_min: number
  /** 생략하면 서버 기본값 */
  max_tokens_limit?: number
}

export interface KeyCreated {
  key_id: string
  /** 키 원문. 이 응답에서 한 번만 받을 수 있다. */
  api_key: string
}

/** 바꿀 항목만 보낸다. max_tokens_limit을 null로 보내면 서버 기본값으로 돌아간다. */
export type KeyPatch = Partial<Omit<KeyCreate, 'owner' | 'max_tokens_limit'>> & {
  max_tokens_limit?: number | null
}
