import type { ReactNode, Ref } from 'react'

interface BaseProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: ReactNode
  required?: boolean
  optionalMark?: boolean
}

function describedBy(id: string, hint?: ReactNode, error?: string): string | undefined {
  const ids = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

function Label({ id, label, required, optionalMark }: Pick<BaseProps, 'id' | 'label' | 'required' | 'optionalMark'>) {
  return (
    <label className="field-label title-4" htmlFor={id}>
      {label}
      {required && <span className="field-mark caption-4">필수</span>}
      {optionalMark && !required && <span className="field-mark is-optional caption-4">선택</span>}
    </label>
  )
}

function Messages({ id, hint, error }: Pick<BaseProps, 'id' | 'hint' | 'error'>) {
  return (
    <>
      {hint && (
        <p className="field-hint caption-2" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error caption-2" id={`${id}-error`}>
          {error}
        </p>
      )}
    </>
  )
}

interface TextFieldProps extends BaseProps {
  type?: 'text' | 'url' | 'date' | 'search'
  placeholder?: string
  autoComplete?: string
  inputMode?: 'text' | 'url'
  maxLength?: number
  inputRef?: Ref<HTMLInputElement>
}

export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  required,
  optionalMark,
  type = 'text',
  placeholder,
  autoComplete = 'off',
  inputMode,
  maxLength,
  inputRef,
}: TextFieldProps) {
  return (
    <div className="field">
      <Label id={id} label={label} required={required} optionalMark={optionalMark} />
      <input
        ref={inputRef}
        id={id}
        className="input body-3"
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
      <Messages id={id} hint={hint} error={error} />
    </div>
  )
}

interface TextAreaProps extends BaseProps {
  rows?: number
  placeholder?: string
  textareaRef?: Ref<HTMLTextAreaElement>
}

export function TextArea({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  required,
  optionalMark,
  rows = 3,
  placeholder,
  textareaRef,
}: TextAreaProps) {
  return (
    <div className="field">
      <Label id={id} label={label} required={required} optionalMark={optionalMark} />
      <textarea
        ref={textareaRef}
        id={id}
        className="input textarea body-3"
        rows={rows}
        value={value}
        placeholder={placeholder}
        maxLength={5000}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
      <Messages id={id} hint={hint} error={error} />
    </div>
  )
}

interface SelectFieldProps<T extends string> {
  id: string
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  hint?: ReactNode
  hideLabel?: boolean
}

export function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  hint,
  hideLabel,
}: SelectFieldProps<T>) {
  return (
    <div className="field">
      <label className={hideLabel ? 'visually-hidden' : 'field-label title-4'} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="input select body-5"
        value={value}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint && (
        <p className="field-hint caption-2" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  )
}
