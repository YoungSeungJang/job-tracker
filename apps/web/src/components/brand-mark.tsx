import type { SVGProps } from 'react'
import { cn } from '@/lib/utils'

/** JOBIT의 J와 한 점을 합친 심볼. 작은 파비콘에서도 같은 형태를 쓴다. */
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
      <path
        d="M14 9h9v9a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6"
        fill="none"
        className={inverse ? 'stroke-ink' : 'stroke-brand'}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="9" r="2" className={inverse ? 'fill-ink' : 'fill-brand'} />
    </svg>
  )
}
