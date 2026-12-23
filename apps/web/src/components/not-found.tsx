import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDocumentTitle } from '@/hooks/use-document-title'

export function NotFound() {
  useDocumentTitle('공고를 찾을 수 없습니다')

  return (
    <div className="page page-narrow">
      <section
        className="grid justify-items-center gap-4 rounded-2xl border border-border bg-card px-6 py-12 text-center"
        aria-labelledby="page-title"
      >
        <h1 id="page-title" className="heading-5" tabIndex={-1}>
          공고를 찾을 수 없습니다
        </h1>
        <p className="body-6 max-w-[520px] text-muted-foreground">
          삭제된 공고이거나 주소가 잘못되었을 수 있습니다. 전체 현황에서 공고를 다시 찾아 주세요.
        </p>
        <Button asChild>
          <Link to="/">
            <ArrowLeft className="size-4.5" />
            전체 현황으로
          </Link>
        </Button>
      </section>
    </div>
  )
}
