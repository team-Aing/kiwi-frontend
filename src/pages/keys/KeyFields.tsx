import { useId } from 'react'
import { Field } from '../../components/Field'
import { MODELS, type KeyFormErrors, type KeyFormValues } from './keyForm'

interface KeyFieldsProps {
  values: KeyFormValues
  errors: KeyFormErrors
  onChange: (values: KeyFormValues) => void
  modelsHint?: string
  rateHint?: string
  totalHint?: string
}

/** 발급과 수정 화면이 함께 쓰는 한도 입력칸 */
export function KeyFields({
  values,
  errors,
  onChange,
  modelsHint,
  rateHint,
  totalHint,
}: KeyFieldsProps) {
  const modelsNoteId = useId()
  const set = (name: keyof KeyFormValues) => (value: string) =>
    onChange({ ...values, [name]: value })
  // 목록에 없는 모델이 이미 허용된 키도 그 모델을 볼 수 있어야 한다.
  const models = [...new Set([...MODELS, ...values.models])]
  const modelsNote = errors.models ?? modelsHint

  return (
    <>
      <div className="field-row">
        <Field
          label="총 한도 (USD)"
          inputMode="decimal"
          value={values.total}
          onChange={set('total')}
          error={errors.total}
          hint={totalHint}
        />
        <Field
          label="월 한도 (USD)"
          inputMode="decimal"
          value={values.month}
          onChange={set('month')}
          error={errors.month}
        />
      </div>
      <fieldset className="field" aria-describedby={modelsNote ? modelsNoteId : undefined}>
        <legend>허용 모델</legend>
        <div className="checks">
          {models.map((model) => (
            <label key={model}>
              <input
                type="checkbox"
                checked={values.models.includes(model)}
                onChange={(event) =>
                  onChange({
                    ...values,
                    models: event.target.checked
                      ? [...values.models, model]
                      : values.models.filter((item) => item !== model),
                  })
                }
              />
              {model}
            </label>
          ))}
        </div>
        {modelsNote && (
          <p id={modelsNoteId} className={errors.models ? 'note error' : 'note'}>
            {modelsNote}
          </p>
        )}
      </fieldset>
      <div className="field-row">
        <Field
          label="분당 요청 수"
          inputMode="numeric"
          value={values.rate}
          onChange={set('rate')}
          error={errors.rate}
          hint={rateHint}
        />
        <Field
          label="답변 최대 토큰 (선택)"
          inputMode="numeric"
          value={values.maxTokens}
          onChange={set('maxTokens')}
          error={errors.maxTokens}
          hint="비워 두면 서버 기본값을 씁니다."
        />
      </div>
    </>
  )
}
