import { expect, test } from 'vitest'
import type { KeySummary } from '../../api/types'
import { checkCreate, checkEdit, emptyValues, valuesFromKey } from './keyForm'

const valid = {
  ...emptyValues,
  owner: '1팀',
  total: '10',
  month: '3',
  models: ['claude-haiku'],
  rate: '20',
}

const key: KeySummary = {
  key_id: 'k_1',
  owner: '1팀',
  status: 'active',
  total_limit_usd: 10,
  month_limit_usd: 3,
  max_tokens_limit: null,
  used_total_usd: 0,
}

test.each(['', '0', '-1', '1.234', '1e3', 'abc', '12345678901'])(
  '총 한도 %j는 거부한다',
  (total) => {
    expect(checkCreate({ ...valid, total }).errors?.total).toBeDefined()
  },
)

test.each(['', '0', '1.5', '-3'])('분당 요청 수 %j는 거부한다', (rate) => {
  expect(checkCreate({ ...valid, rate }).errors?.rate).toBeDefined()
})

test('아무것도 바꾸지 않으면 보낼 항목이 없다', () => {
  expect(checkEdit(valuesFromKey(key), key).body).toEqual({})
})

test('서버가 알려 주지 않은 값은 입력했을 때만 보낸다', () => {
  const values = { ...valuesFromKey(key), models: ['claude-sonnet'], rate: '30' }
  expect(checkEdit(values, key).body).toEqual({
    allowed_models: ['claude-sonnet'],
    rate_limit_per_min: 30,
  })
})

test('서버가 현재 값을 알려 주면 비우지 못하고, 순서만 다르면 바뀐 것으로 보지 않는다', () => {
  const full = { ...key, allowed_models: ['a', 'b'], rate_limit_per_min: 20 }
  const values = valuesFromKey(full)
  expect(checkEdit({ ...values, models: ['b', 'a'] }, full).body).toEqual({})
  const { errors } = checkEdit({ ...values, models: [], rate: '' }, full)
  expect(errors?.models).toBeDefined()
  expect(errors?.rate).toBeDefined()
})
