import { Link, type LinkProps } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export function BackLink({ children, ...link }: LinkProps & { children: string }) {
  return (
    <Link
      {...link}
      className="body-5 -ml-2 inline-flex items-center gap-1 justify-self-start rounded-md px-2 py-1 text-muted-foreground no-underline transition-colors duration-300 ease-smooth hover:bg-muted hover:text-foreground"
    >
      <ArrowLeft className="size-4.5" aria-hidden="true" />
      {children}
    </Link>
  )
}
