import { useState, type FormEvent } from 'react'
import { updateKey } from '../../api'
import { errorMessage } from '../../api/client'
import type { KeySummary } from '../../api/types'
import { Dialog } from '../../components/Dialog'
import { formatUsd } from '../../format'
import { KeyFields } from './KeyFields'
import { checkEdit, valuesFromKey, type KeyFormErrors } from './keyForm'

interface EditKeyDialogProps {
  target: KeySummary
  onClose: () => void
  onSaved: () => void
}

export function EditKeyDialog({ target, onClose, onSaved }: EditKeyDialogProps) {
  const [values, setValues] = useState(() => valuesFromKey(target))
  const [errors, setErrors] = useState<KeyFormErrors>({})
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    const checked = checkEdit(values, target)
    setErrors(checked.errors ?? {})
    setFailure('')
    if (!checked.body) return
    if (Object.keys(checked.body).length === 0) {
      setFailure('바뀐 내용이 없습니다.')
      return
    }

    setPending(true)
    try {
      await updateKey(target.key_id, checked.body)
      onSaved()
    } catch (cause) {
      setFailure(errorMessage(cause))
      setPending(false)
    }
  }

  const total = Number(values.total)
  const belowUsed = total > 0 && total <= target.used_total_usd

  return (
    <Dialog title={`${target.owner} 키 수정`} onClose={pending ? undefined : onClose}>
      <form onSubmit={submit} noValidate>
        {failure && (
          <p role="alert" className="message error">
            {failure}
          </p>
        )}
        <KeyFields
          values={values}
          errors={errors}
          onChange={setValues}
          totalHint={
            belowUsed
              ? `이미 ${formatUsd(target.used_total_usd)}를 써서, 저장하면 이 키는 더 쓸 수 없습니다.`
              : undefined
          }
          modelsHint={
            target.allowed_models
              ? undefined
              : '서버가 현재 값을 알려 주지 않습니다. 선택하지 않으면 그대로 두고, 선택하면 선택한 모델로 모두 바뀝니다.'
          }
          rateHint={
            target.rate_limit_per_min === undefined ? '비워 두면 현재 값을 유지합니다.' : undefined
          }
        />
        <div className="actions">
          <button type="button" className="button" onClick={onClose} disabled={pending}>
            취소
          </button>
          <button type="submit" className="button primary" disabled={pending}>
            {pending ? '저장 중…' : '저장'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
