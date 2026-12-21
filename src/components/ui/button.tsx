import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/**
 * 기존 프로토타입의 버튼 규칙을 그대로 옮겼다.
 * 모든 버튼은 최소 높이 40px, 누르면 살짝 작아지고, 모션 줄이기 설정에서는 크기 변화가 없다.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent whitespace-nowrap no-underline transition-[background-color,border-color,color,transform] duration-300 ease-smooth outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background enabled:active:scale-[0.98] motion-reduce:enabled:active:scale-100 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        // 주요 버튼: 라임 면 + 잉크 글자 (브랜드 Primary)
        default: "bg-primary text-primary-foreground hover:bg-brand-hover",
        // 보조 버튼: 흰 면 + 강한 테두리 + 잉크 글자
        secondary: "border-input bg-card text-foreground hover:bg-muted",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
        // 빨강은 오류 표시에만 쓰므로 삭제 동작은 잉크 계열로 두고 문구로 구분한다.
        destructive: "bg-ink text-surface hover:bg-ink-hover",
        "destructive-ghost": "text-ink-secondary hover:bg-muted hover:text-foreground",
        outline:
          "border-border bg-card text-muted-foreground enabled:hover:bg-muted enabled:hover:text-foreground",
        // 링크 글자는 잉크. 흰 바탕에 라임 글자를 쓰지 않는다.
        link: "text-foreground underline-offset-3 hover:text-ink-hover hover:underline",
      },
      size: {
        default: "min-h-10 px-3 py-2 button-md",
        sm: "min-h-10 px-3 py-2 button-sm [&_svg:not([class*='size-'])]:size-4",
        icon: "size-10 p-0 [&_svg:not([class*='size-'])]:size-4.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
