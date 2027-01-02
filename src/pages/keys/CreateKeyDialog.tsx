import { useState, type FormEvent } from 'react'
import { createKey } from '../../api'
import { ApiError, errorMessage } from '../../api/client'
import type { KeyCreated } from '../../api/types'
import { Dialog } from '../../components/Dialog'
import { Field } from '../../components/Field'
import { KeyFields } from './KeyFields'
import { checkCreate, emptyValues, type KeyFormErrors } from './keyForm'

interface CreateKeyDialogProps {
  onClose: () => void
  /** 목록을 다시 불러와야 할 때 */
  onChanged: () => void
}

export function CreateKeyDialog({ onClose, onChanged }: CreateKeyDialogProps) {
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState<KeyFormErrors>({})
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState('')
  const [created, setCreated] = useState<KeyCreated | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    const checked = checkCreate(values)
    setErrors(checked.errors ?? {})
    setFailure('')
    if (!checked.body) return

    setPending(true)
    try {
      setCreated(await createKey(checked.body))
      onChanged()
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 0) {
        // 요청은 도착하고 응답만 끊겼을 수 있다. 그냥 다시 누르면 키가 두 개 생긴다.
        setFailure(
          '서버의 응답을 받지 못했습니다. 키가 이미 발급됐을 수 있으니 목록을 먼저 확인해 주세요.',
        )
        onChanged()
      } else {
        setFailure(errorMessage(cause))
      }
    } finally {
      setPending(false)
    }
  }

  if (created) return <CreatedKey key="created" apiKey={created.api_key} onClose={onClose} />

  return (
    <Dialog key="form" title="가상 키 발급" onClose={pending ? undefined : onClose}>
      <form onSubmit={submit} noValidate>
        {failure && (
          <p role="alert" className="message error">
            {failure}
          </p>
        )}
        <Field
          label="소유자"
          value={values.owner}
          onChange={(owner) => setValues({ ...values, owner })}
          error={errors.owner}
          hint="키를 쓸 학생이나 팀 이름"
          autoComplete="off"
        />
        <KeyFields values={values} errors={errors} onChange={setValues} />
        <div className="actions">
          <button type="button" className="button" onClick={onClose} disabled={pending}>
            취소
          </button>
          <button type="submit" className="button primary" disabled={pending}>
            {pending ? '발급 중…' : '발급'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

function CreatedKey({ apiKey, onClose }: { apiKey: string; onClose: () => void }) {
  const [copyStatus, setCopyStatus] = useState('')

  async function copy() {
    try {
      // HTTPS나 localhost가 아니면 clipboard가 없어 오류가 난다.
      await navigator.clipboard.writeText(apiKey)
      setCopyStatus('복사했습니다.')
    } catch {
      setCopyStatus('복사하지 못했습니다. 키를 직접 선택해 복사해 주세요.')
    }
  }

  return (
    // 키를 다시 볼 수 없으므로 Esc로 실수로 닫히지 않게 한다.
    <Dialog title="키를 발급했습니다">
      <p className="message warning">
        이 키는 <strong>지금 한 번만</strong> 볼 수 있습니다. 창을 닫기 전에 복사해서 전달해 주세요.
      </p>
      <div className="secret">
        <input
          readOnly
          aria-label="발급된 가상 키"
          value={apiKey}
          onFocus={(event) => event.target.select()}
        />
        <button type="button" className="button primary" onClick={copy}>
          복사
        </button>
      </div>
      <p role="status" className="note">
        {copyStatus}
      </p>
      <div className="actions">
        <button type="button" className="button" onClick={onClose}>
          키를 저장했습니다. 닫기
        </button>
      </div>
    </Dialog>
  )
}
