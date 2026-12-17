import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from '@/labels'
import type { ApplicationStatus } from '@/types'

interface StatusRadioGroupProps {
  idPrefix: string
  value: ApplicationStatus
  onChange: (status: ApplicationStatus) => void
  labelledBy: string
  describedBy?: string
}

/** 지원 상태 선택. 방향키로 항목 사이를 이동한다. */
export function StatusRadioGroup({ idPrefix, value, onChange, labelledBy, describedBy }: StatusRadioGroupProps) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onChange(next as ApplicationStatus)}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="grid gap-2 sm:grid-cols-3"
    >
      {STATUS_ORDER.map((status) => {
        const id = `${idPrefix}-${status}`
        return (
          <Label
            key={status}
            htmlFor={id}
            className="group/status flex h-full cursor-pointer items-start gap-3 rounded-xl border border-input bg-card px-4 py-3 leading-normal font-normal transition-colors duration-300 ease-smooth hover:border-input-hover has-data-checked:border-primary has-data-checked:bg-brand-soft has-data-checked:shadow-[inset_0_0_0_1px_var(--color-primary)]"
          >
            <RadioGroupItem id={id} value={status} className="mt-0.5 border-input bg-card" />
            <span className="grid gap-0.5">
              <span className="body-5 group-has-data-checked/status:font-semibold group-has-data-checked/status:text-primary">
                {STATUS_LABEL[status]}
              </span>
              <span className="caption-5 text-muted-foreground">{STATUS_HINT[status]}</span>
            </span>
          </Label>
        )
      })}
    </RadioGroup>
  )
}
