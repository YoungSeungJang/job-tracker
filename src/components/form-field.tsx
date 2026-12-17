import type { ReactNode } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { cn } from '@/lib/utils'

export interface ControlProps {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

interface FormFieldProps {
  id: string
  label: ReactNode
  required?: boolean
  optional?: boolean
  hint?: ReactNode
  error?: string
  hideLabel?: boolean
  className?: string
  /** 입력 요소에 id, 오류 상태, 안내 문구 연결을 넘겨준다 */
  children: (control: ControlProps) => ReactNode
}

/**
 * 라벨, 필수/선택 표시, 안내 문구, 오류 문구를 입력 요소와 연결한다.
 * 오류는 입력 요소의 aria-describedby로 읽히고, 제출 시 첫 오류 칸으로 포커스가 이동한다.
 */
export function FormField({ id, label, required, optional, hint, error, hideLabel, className, children }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <Field className={cn('min-w-0 gap-2', className)}>
      <FieldLabel htmlFor={id} className={cn('title-4 gap-2 text-foreground', hideLabel && 'sr-only')}>
        {label}
        {required && <FieldMark>필수</FieldMark>}
        {optional && !required && <FieldMark optional>선택</FieldMark>}
      </FieldLabel>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint && (
        <FieldDescription id={hintId} className="caption-2 text-muted-foreground">
          {hint}
        </FieldDescription>
      )}
      {error && (
        <FieldError id={errorId} role={undefined} className="caption-2 font-medium text-destructive">
          {error}
        </FieldError>
      )}
    </Field>
  )
}

function FieldMark({ optional, children }: { optional?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'caption-4 rounded-full px-2',
        optional ? 'bg-muted text-muted-foreground' : 'border border-input text-foreground',
      )}
    >
      {children}
    </span>
  )
}
