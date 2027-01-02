import { useState } from 'react'
import { revokeKey } from '../../api'
import { errorMessage } from '../../api/client'
import type { KeySummary } from '../../api/types'
import { Dialog } from '../../components/Dialog'

interface RevokeKeyDialogProps {
  target: KeySummary
  onClose: () => void
  onRevoked: () => void
}

export function RevokeKeyDialog({ target, onClose, onRevoked }: RevokeKeyDialogProps) {
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState('')

  async function confirm() {
    setPending(true)
    setFailure('')
    try {
      await revokeKey(target.key_id)
      onRevoked()
    } catch (cause) {
      setFailure(errorMessage(cause))
      setPending(false)
    }
  }

  return (
    <Dialog title="키를 회수할까요?" onClose={pending ? undefined : onClose}>
      {failure && (
        <p role="alert" className="message error">
          {failure}
        </p>
      )}
      <p>
        <strong>{target.owner}</strong>의 키({target.key_id})가 바로 차단됩니다. 되돌릴 수 없으며,
        다시 쓰려면 새 키를 발급해야 합니다. 사용 기록은 남습니다.
      </p>
      <div className="actions">
        <button type="button" className="button" onClick={onClose} disabled={pending}>
          취소
        </button>
        <button type="button" className="button danger" onClick={confirm} disabled={pending}>
          {pending ? '회수 중…' : '회수'}
        </button>
      </div>
    </Dialog>
  )
}
