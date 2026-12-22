import * as React from "react"
import { cn } from "cn"
import { Tabs as TabsPrimitive } from "radix-ui"

/**
 * 설치된 radix-ui의 Tabs를 프로젝트 모양으로 감쌌다.
 * 방향키 이동, Home/End, role=tab·tabpanel, aria-selected, aria-controls 연결은 Radix가 처리한다.
 * 선택한 탭은 내비의 현재 메뉴처럼 옅은 라임 면과 잉크 글자로 표시한다.
 */
function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("grid gap-4", className)} {...props} />
}

/** 좁은 화면에서는 탭 셋을 같은 너비로 한 줄에 모두 보여 주고, 넓은 화면에서는 글자 너비만큼만 차지한다. */
function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        // 바깥 rounded-xl(12px) − 안쪽 여백 4px = 탭 반경 8px(rounded-lg)
        "grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-border bg-card p-1 sm:auto-cols-max sm:justify-self-start",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "body-5 inline-flex min-h-10 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 whitespace-nowrap text-muted-foreground transition-colors duration-300 ease-smooth outline-none select-none hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=active]:bg-brand-soft data-[state=active]:text-foreground sm:px-4",
        className
      )}
      {...props}
    />
  )
}

/**
 * forceMount와 함께 쓰면 비활성 패널을 지우지 않고 숨기기만 해서, 입력 중인 폼의 내용이 탭을 오가도 남는다.
 */
function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=inactive]:hidden",
        className
      )}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
