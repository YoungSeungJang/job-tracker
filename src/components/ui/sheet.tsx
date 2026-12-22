import * as React from "react"
import { cn } from "cn"
import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"

/**
 * 설치된 radix-ui의 Dialog로 만든 시트. 포커스 가두기, Esc·바깥 클릭 닫기, 스크롤 잠금, 트리거로 포커스 되돌리기는 Radix가 처리한다.
 * - 좁은 화면(md 미만): 화면 전체를 덮는 시트
 * - 넓은 화면(md 이상): 오른쪽에 떠 있는 480px 드로어. 앱 바와 같은 rounded-2xl, 바깥 여백 12px
 * 모션: 등장 500ms·닫힘 200ms ease-smooth. 모션 줄이기에서는 이동 없이 불투명도만 바꾼다.
 * 바깥은 흐리게(blur) 하지 않고 옅은 잉크 딤만 깔아, 드로어 옆의 칸반 글자를 그대로 읽을 수 있게 한다.
 */
function Sheet(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetContent({ className, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-ink/10 ease-smooth data-open:animate-in data-open:fade-in-0 data-open:duration-300 data-closed:animate-out data-closed:fade-out-0 data-closed:duration-200"
      />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed inset-0 z-50 flex flex-col bg-card text-card-foreground outline-none md:inset-y-3 md:right-3 md:left-auto md:w-[480px] md:rounded-2xl md:border md:border-border md:shadow-xl",
          "ease-smooth data-open:animate-in data-open:fade-in-0 data-open:duration-500 data-closed:animate-out data-closed:fade-out-0 data-closed:duration-200",
          "motion-safe:data-open:slide-in-from-bottom-6 motion-safe:data-closed:slide-out-to-bottom-6 motion-safe:md:data-open:slide-in-from-bottom-0 motion-safe:md:data-open:slide-in-from-right-8 motion-safe:md:data-closed:slide-out-to-bottom-0 motion-safe:md:data-closed:slide-out-to-right-8",
          className
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/** 제목(과 필요하면 설명)과 닫기 버튼을 한 줄에 둔다. 닫기도 Sheet의 onOpenChange를 거치므로 작성 중 확인 같은 처리를 그대로 탄다. */
function SheetHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6", className)}
      {...props}
    >
      <div className="grid min-w-0 gap-1">{children}</div>
      <SheetClose asChild>
        <Button variant="ghost" size="icon" className="-mr-2 shrink-0" aria-label="닫기">
          <X />
        </Button>
      </SheetClose>
    </div>
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="sheet-title" className={cn("heading-6", className)} {...props} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="sheet-description"
      className={cn("caption-2 text-muted-foreground", className)}
      {...props}
    />
  )
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetDescription }
