/** 키 발급·수정 폼의 입력값 확인. 규칙은 백엔드의 KeyCreate 검증과 같다. */
import type { KeyCreate, KeyPatch, KeySummary } from '../../api/types'

/** 백엔드가 지금 지원하는 모델. 어댑터가 추가되면 여기에 더한다. */
export const MODELS = ['claude-haiku', 'claude-sonnet']

export interface KeyFormValues {
  owner: string
  total: string
  month: string
  models: string[]
  rate: string
  maxTokens: string
}

export type KeyFormErrors = Partial<Record<keyof KeyFormValues, string>>

export const emptyValues: KeyFormValues = {
  owner: '',
  total: '',
  month: '',
  models: [],
  rate: '',
  maxTokens: '',
}

export function valuesFromKey(key: KeySummary): KeyFormValues {
  return {
    owner: key.owner,
    total: String(key.total_limit_usd),
    month: String(key.month_limit_usd),
    models: key.allowed_models ?? [],
    rate: key.rate_limit_per_min === undefined ? '' : String(key.rate_limit_per_min),
    maxTokens: key.max_tokens_limit === null ? '' : String(key.max_tokens_limit),
  }
}

const USD_ERROR = '0보다 큰 금액을 소수점 둘째 자리까지 입력해 주세요.'
const INTEGER_ERROR = '1 이상의 정수를 입력해 주세요.'

function parseUsd(text: string): number | null {
  // 서버는 정수부 10자리, 소수부 2자리까지 받는다.
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(text.trim())) return null
  const value = Number(text)
  return value > 0 ? value : null
}

function parseInteger(text: string): number | null {
  if (!/^\d{1,9}$/.test(text.trim())) return null
  const value = Number(text)
  return value > 0 ? value : null
}

interface Limits {
  total: number | null
  month: number | null
}

function checkLimits(values: KeyFormValues, errors: KeyFormErrors): Limits {
  const total = parseUsd(values.total)
  const month = parseUsd(values.month)
  if (total === null) errors.total = USD_ERROR
  if (month === null) errors.month = USD_ERROR
  else if (total !== null && month > total) {
    errors.month = '월 한도는 총 한도보다 클 수 없습니다.'
  }
  return { total, month }
}

function checkMaxTokens(values: KeyFormValues, errors: KeyFormErrors): number | null {
  if (values.maxTokens.trim() === '') return null
  const maxTokens = parseInteger(values.maxTokens)
  if (maxTokens === null) errors.maxTokens = INTEGER_ERROR
  return maxTokens
}

type Checked<T> = { errors: KeyFormErrors; body?: undefined } | { errors?: undefined; body: T }

export function checkCreate(values: KeyFormValues): Checked<KeyCreate> {
  const errors: KeyFormErrors = {}
  const owner = values.owner.trim()
  if (!owner) errors.owner = '학생이나 팀 이름을 입력해 주세요.'
  else if (owner.length > 100) errors.owner = '100자 이하로 입력해 주세요.'
  const { total, month } = checkLimits(values, errors)
  if (values.models.length === 0) errors.models = '모델을 하나 이상 선택해 주세요.'
  const rate = parseInteger(values.rate)
  if (rate === null) errors.rate = INTEGER_ERROR
  const maxTokens = checkMaxTokens(values, errors)

  if (Object.keys(errors).length > 0) return { errors }
  return {
    body: {
      owner,
      total_limit_usd: total!,
      month_limit_usd: month!,
      allowed_models: values.models,
      rate_limit_per_min: rate!,
      ...(maxTokens !== null && { max_tokens_limit: maxTokens }),
    },
  }
}

/** 원래 값과 달라진 항목만 담는다. 서버가 알려 주지 않은 값은 비워 두면 그대로 둔다. */
export function checkEdit(values: KeyFormValues, key: KeySummary): Checked<KeyPatch> {
  const errors: KeyFormErrors = {}
  const patch: KeyPatch = {}

  const { total, month } = checkLimits(values, errors)
  if (total !== null && total !== key.total_limit_usd) patch.total_limit_usd = total
  if (month !== null && month !== key.month_limit_usd) patch.month_limit_usd = month

  const currentModels = key.allowed_models
  if (values.models.length === 0) {
    if (currentModels) errors.models = '모델을 하나 이상 선택해 주세요.'
  } else if (
    !currentModels ||
    values.models.length !== currentModels.length ||
    values.models.some((model) => !currentModels.includes(model))
  ) {
    patch.allowed_models = values.models
  }

  if (values.rate.trim() !== '' || key.rate_limit_per_min !== undefined) {
    const rate = parseInteger(values.rate)
    if (rate === null) errors.rate = INTEGER_ERROR
    else if (rate !== key.rate_limit_per_min) patch.rate_limit_per_min = rate
  }

  const maxTokens = checkMaxTokens(values, errors)
  if (maxTokens !== key.max_tokens_limit) patch.max_tokens_limit = maxTokens

  return Object.keys(errors).length > 0 ? { errors } : { body: patch }
}
