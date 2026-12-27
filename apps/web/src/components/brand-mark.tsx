import type { SVGProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * 바통 심볼. C자 호(쥔 손)가 바통의 꼬리를 감싸 쥐고, 바통은 호의 열린 쪽으로 비스듬히 뻗어 다음 사람에게 건네진다.
 * 호의 양 끝이 바통 양옆에 같은 간격으로 놓여 16px에서도 체크 표시처럼 보이지 않고 ‘쥔 모양’으로 읽힌다.
 * 좌표는 파비콘(public/favicon.svg, public/apple-touch-icon.png)과 같다. 바꾸면 함께 바꾼다.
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
          d="M16.53 21.52A7.2 7.2 0 1 1 16.53 10.48"
          fill="none"
          className={inverse ? 'stroke-ink' : 'stroke-brand'}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <rect x="8.8" y="12.9" width="18.6" height="6.2" rx="3.1" className={inverse ? 'fill-ink' : 'fill-brand'} />
      </g>
    </svg>
  )
}
