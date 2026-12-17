import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { FormField } from './form-field'

export interface SelectOption<T extends string> {
  value: T
  label: string
}

interface SelectInputProps<T extends string> {
  id?: string
  value: T
  options: readonly SelectOption<T>[]
  onChange: (value: T) => void
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

export function SelectInput<T extends string>({ value, options, onChange, className, ...props }: SelectInputProps<T>) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger className={cn('w-full', className)} {...props}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

interface SelectFieldProps<T extends string> {
  id: string
  label: string
  value: T
  options: readonly SelectOption<T>[]
  onChange: (value: T) => void
  hideLabel?: boolean
}

export function SelectField<T extends string>({ id, label, value, options, onChange, hideLabel }: SelectFieldProps<T>) {
  return (
    <FormField id={id} label={label} hideLabel={hideLabel}>
      {(control) => (
        <SelectInput
          id={control.id}
          aria-label={hideLabel ? label : undefined}
          value={value}
          options={options}
          onChange={onChange}
        />
      )}
    </FormField>
  )
}
