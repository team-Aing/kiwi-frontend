import { useCallback, useEffect, useRef, useState } from 'react'
import { listKeys } from '../api'
import { errorMessage } from '../api/client'
import type { KeySummary } from '../api/types'
import { formatUsd } from '../format'
import { CreateKeyDialog } from './keys/CreateKeyDialog'
import { EditKeyDialog } from './keys/EditKeyDialog'
import { RevokeKeyDialog } from './keys/RevokeKeyDialog'

const FILTERS = [
  { value: 'active', label: '사용 중' },
  { value: 'revoked', label: '회수됨' },
  { value: 'all', label: '전체' },
] as const

type Filter = (typeof FILTERS)[number]['value']

type OpenDialog =
  | { type: 'create' }
  | { type: 'edit'; target: KeySummary }
  | { type: 'revoke'; target: KeySummary }

export function KeysPage() {
  const [keys, setKeys] = useState<KeySummary[] | null>(null)
  const [failure, setFailure] = useState('')
  const [filter, setFilter] = useState<Filter>('active')
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const latestRequest = useRef(0)

  const load = useCallback(async () => {
    // 먼저 보낸 요청의 응답이 늦게 와서 최신 목록을 덮어쓰지 않게 한다.
    const request = ++latestRequest.current
    try {
      const result = await listKeys()
      if (request !== latestRequest.current) return
      setKeys(result)
      setFailure('')
    } catch (cause) {
      if (request === latestRequest.current) setFailure(errorMessage(cause))
    }
  }, [])

  useEffect(() => {
    // 상태는 응답이 온 뒤에만 바뀐다.
    // oxlint-disable-next-line react/set-state-in-effect
    void load()
  }, [load])

  const closeDialog = () => setDialog(null)
  const closeAndReload = () => {
    closeDialog()
    void load()
  }

  const keyword = search.trim().toLowerCase()
  const visible = keys?.filter(
    (key) =>
      (filter === 'all' || key.status === filter) &&
      (key.owner.toLowerCase().includes(keyword) || key.key_id.toLowerCase().includes(keyword)),
  )

  return (
    <>
      <div className="page-head">
        <h1>가상 키</h1>
        <button
          type="button"
          className="button primary"
          onClick={() => setDialog({ type: 'create' })}
        >
          키 발급
        </button>
      </div>

      {failure && (
        <div role="alert" className="message error">
          <span>
            {keys ? '목록을 새로 불러오지 못해 이전 내용을 보여 주고 있습니다. ' : ''}
            {failure}
          </span>
          <button type="button" className="button" onClick={() => void load()}>
            다시 시도
          </button>
        </div>
      )}

      {!visible && !failure && <p role="status">불러오는 중…</p>}

      {visible && (
        <>
          <div className="toolbar">
            <div className="segments" role="group" aria-label="상태">
              {FILTERS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              type="search"
              aria-label="소유자 검색"
              placeholder="소유자 검색"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          {visible.length > 0 ? (
            <KeyTable
              keys={visible}
              onEdit={(target) => setDialog({ type: 'edit', target })}
              onRevoke={(target) => setDialog({ type: 'revoke', target })}
            />
          ) : (
            <p className="empty">
              {keys?.length === 0
                ? '아직 발급한 키가 없습니다. 키 발급을 눌러 첫 키를 만들어 주세요.'
                : '조건에 맞는 키가 없습니다.'}
            </p>
          )}
        </>
      )}

      {dialog?.type === 'create' && (
        <CreateKeyDialog onClose={closeDialog} onChanged={() => void load()} />
      )}
      {dialog?.type === 'edit' && (
        <EditKeyDialog target={dialog.target} onClose={closeDialog} onSaved={closeAndReload} />
      )}
      {dialog?.type === 'revoke' && (
        <RevokeKeyDialog target={dialog.target} onClose={closeDialog} onRevoked={closeAndReload} />
      )}
    </>
  )
}

interface KeyTableProps {
  keys: KeySummary[]
  onEdit: (key: KeySummary) => void
  onRevoke: (key: KeySummary) => void
}

function KeyTable({ keys, onEdit, onRevoke }: KeyTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">소유자</th>
            <th scope="col">상태</th>
            <th scope="col">사용액 / 총 한도</th>
            <th scope="col" className="number">
              월 한도
            </th>
            <th scope="col" className="number">
              답변 최대 토큰
            </th>
            <th scope="col">
              <span className="visually-hidden">작업</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {keys.map((key) => (
            <tr key={key.key_id}>
              <th scope="row">
                {key.owner}
                <span className="key-id">{key.key_id}</span>
              </th>
              <td>
                <span className={`badge ${key.status}`}>
                  {key.status === 'active' ? '사용 중' : '회수됨'}
                </span>
              </td>
              <td>
                <UsageBar used={key.used_total_usd} limit={key.total_limit_usd} />
              </td>
              <td className="number">{formatUsd(key.month_limit_usd)}</td>
              <td className="number">
                {key.max_tokens_limit === null
                  ? '서버 기본값'
                  : key.max_tokens_limit.toLocaleString('ko-KR')}
              </td>
              <td className="row-actions">
                {key.status === 'active' && (
                  <>
                    <button
                      type="button"
                      className="button small"
                      aria-label={`${key.owner} 수정`}
                      onClick={() => onEdit(key)}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      className="button small danger-text"
                      aria-label={`${key.owner} 회수`}
                      onClick={() => onRevoke(key)}
                    >
                      회수
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function UsageBar({ used, limit }: { used: number; limit: number }) {
  const ratio = limit > 0 ? used / limit : 1
  const level = ratio >= 1 ? 'over' : ratio >= 0.8 ? 'near' : 'ok'
  return (
    <div className={`usage ${level}`}>
      <span>
        {formatUsd(used)} / {formatUsd(limit)}
        {level !== 'ok' && <em>{level === 'over' ? '한도 도달' : '80% 이상'}</em>}
      </span>
      <div className="track" aria-hidden="true">
        <div style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
    </div>
  )
}
