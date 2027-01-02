import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { login } from '../api'
import { errorMessage, isMock } from '../api/client'
import { startSession, useSession, useSessionExpired } from '../auth/session'
import { Field } from '../components/Field'

export function LoginPage() {
  const session = useSession()
  const expired = useSessionExpired()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  if (session) return <Navigate to={location.state?.from ?? '/keys'} replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    try {
      const result = await login(username, password)
      startSession(result.access_token, result.expires_in)
    } catch (cause) {
      setError(errorMessage(cause))
      setPending(false)
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <img src="/favicon.svg" alt="" width="48" height="48" />
        <h1>Kiwi 관리자 로그인</h1>
        {error ? (
          <p role="alert" className="message error">
            {error}
          </p>
        ) : (
          expired && (
            <p role="status" className="message">
              로그인이 만료되었습니다. 다시 로그인해 주세요.
            </p>
          )
        )}
        <Field
          label="아이디"
          value={username}
          onChange={setUsername}
          autoComplete="username"
          autoFocus
          required
        />
        <Field
          label="비밀번호"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          required
        />
        <button type="submit" className="button primary" disabled={pending}>
          {pending ? '로그인 중…' : '로그인'}
        </button>
        {isMock && <p className="note">연습용 계정: teacher / kiwi</p>}
      </form>
    </main>
  )
}
