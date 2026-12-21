import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="bottom-center"
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4.5 text-toast-icon" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--color-toast)",
          "--normal-text": "var(--color-toast-fg)",
          "--normal-border": "var(--color-toast-border)",
          "--border-radius": "var(--radius-xl)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast body-5",
          // 실행 취소 같은 동작 버튼은 옅은 라임 안내 위에서 구분되도록 브랜드 Secondary(잉크 면 + 라임 글자)로 둔다.
          actionButton:
            "button-sm min-h-8! rounded-lg! bg-brand-secondary! px-3! text-lime! transition-colors duration-300 ease-smooth hover:bg-brand-secondary-hover!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
