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
  /**
   * cards: 항목마다 설명을 붙인 상자 셋(기본)
   * compact: 한 줄 3칸 선택. 고른 상태의 설명은 아래 한 줄로만 보여 준다. 드로어처럼 세로 공간이 좁은 곳에서 쓴다.
   */
  variant?: 'cards' | 'compact'
}

/** 지원 상태 선택. 방향키로 항목 사이를 이동한다. */
export function StatusRadioGroup({ variant = 'cards', ...props }: StatusRadioGroupProps) {
  return variant === 'compact' ? <CompactStatusRadioGroup {...props} /> : <CardStatusRadioGroup {...props} />
}

function CardStatusRadioGroup({ idPrefix, value, onChange, labelledBy, describedBy }: StatusRadioGroupProps) {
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
            className="group/status flex h-full cursor-pointer items-start gap-3 rounded-xl border border-input bg-card px-4 py-3 leading-normal font-normal transition-colors duration-300 ease-smooth hover:border-input-hover has-data-checked:border-ink has-data-checked:bg-brand-soft has-data-checked:shadow-[inset_0_0_0_1px_var(--color-ink)]"
          >
            <RadioGroupItem id={id} value={status} className="mt-0.5 border-input bg-card" />
            <span className="grid gap-0.5">
              <span className="body-5 group-has-data-checked/status:font-semibold group-has-data-checked/status:text-foreground">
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

/**
 * 3칸 선택: 옅은 회색 트랙(bg-muted, rounded-xl + 안쪽 여백 4px) 위에 칸(rounded-lg)을 둔다.
 * 고른 칸은 옅은 라임 면과 굵은 잉크 글자로 트랙과 또렷하게 구분한다. 라디오 단추는 칸 전체가 대신 보여 주므로 투명하게 두고
 * (기본 라디오의 relative·size 클래스가 sr-only를 덮어쓰므로 absolute + opacity-0), 키보드 포커스는 칸 둘레의 잉크 포커스 링으로 보여 준다.
 */
function CompactStatusRadioGroup({ idPrefix, value, onChange, labelledBy, describedBy }: StatusRadioGroupProps) {
  const hintId = `${idPrefix}-hint`
  return (
    <div className="grid gap-2">
      <RadioGroup
        value={value}
        onValueChange={(next) => onChange(next as ApplicationStatus)}
        aria-labelledby={labelledBy}
        aria-describedby={[describedBy, hintId].filter(Boolean).join(' ')}
        className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-muted p-1"
      >
        {STATUS_ORDER.map((status) => {
          const id = `${idPrefix}-${status}`
          return (
            <Label
              key={status}
              htmlFor={id}
              className="body-5 relative flex min-h-10 cursor-pointer items-center justify-center rounded-lg px-2 py-2 text-center leading-normal font-normal text-muted-foreground transition-colors duration-300 ease-smooth hover:bg-card hover:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background has-data-checked:bg-brand-soft has-data-checked:font-semibold has-data-checked:text-foreground"
            >
              <RadioGroupItem
                id={id}
                value={status}
                className="absolute inset-0 m-auto opacity-0"
                // 라디오 그룹은 방향키로 포커스를 옮기면 그 항목이 바로 선택돼야 한다(WAI-ARIA 라디오).
                // Radix는 방향키 눌림을 document에서 기록했다가 포커스 때 click()으로 고르는데, 드로어(Dialog) 안에서는
                // 선택이 따라오지 않는 경우가 있어 포커스를 받으면 직접 고른다. Tab으로 들어오면 이미 고른 항목에 포커스가
                // 가므로 값이 바뀌지 않는다.
                onFocus={() => {
                  if (status !== value) onChange(status)
                }}
              />
              {STATUS_LABEL[status]}
            </Label>
          )
        })}
      </RadioGroup>
      <p id={hintId} className="caption-2 text-muted-foreground">
        {STATUS_HINT[value]}
      </p>
    </div>
  )
}
