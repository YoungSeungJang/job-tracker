import type { SVGProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * 바통 심볼. 둥근 호(건네는 손)에서 비스듬한 바통이 앞으로 나아가며 다음 사람에게 이어지는 모습이다.
 * 작은 파비콘(public/favicon.svg)에서도 같은 형태와 좌표를 쓴다.
 */
export function BrandMark({ className, inverse = false, ...props }: SVGProps<SVGSVGElement> & { inverse?: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('size-8 shrink-0', className)}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect width="32" height="32" rx="10" className={inverse ? 'fill-brand' : 'fill-ink'} />
      <g transform="rotate(-45 16 16)">
        <path
          d="M11.5 9.3a6.7 6.7 0 0 0 0 13.4"
          fill="none"
          className={inverse ? 'stroke-ink' : 'stroke-brand'}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="12.5" y="13" width="16" height="6" rx="3" className={inverse ? 'fill-ink' : 'fill-brand'} />
      </g>
    </svg>
  )
}
