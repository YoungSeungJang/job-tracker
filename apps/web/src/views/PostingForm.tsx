import { Link, type LinkProps } from '@tanstack/react-router'
import { BackLink } from '@/components/back-link'
import { Button } from '@/components/ui/button'
import type { PostingFormValues } from '@/data/schemas'
import { cn, SURFACE } from '@/lib/utils'
import type { Posting } from '@/types'
import { errorSummaryId, usePostingForm } from '@/hooks/use-posting-form'
import { PostingFormFields } from './PostingFormFields'

interface PostingFormProps {
  mode: 'new' | 'edit'
  posting?: Posting
  /** 취소와 뒤로 가기 링크의 목적지 */
  cancelLink: LinkProps
  onSubmit: (values: PostingFormValues) => void
}

const ID_PREFIX = 'posting'

/** 페이지로 여는 공고 폼: /postings/new 직접 접근과 기본 정보 수정. 입력 칸과 검증은 PostingFormFields와 같다. */
export function PostingForm({ mode, posting, cancelLink, onSubmit }: PostingFormProps) {
  const controller = usePostingForm({ posting, onSubmit })
  const title = mode === 'new' ? '공고 등록' : '기본 정보 수정'

  return (
    <div className="page page-narrow">
      <BackLink {...cancelLink}>{mode === 'new' ? '전체 현황으로' : '공고 상세로'}</BackLink>

      <header className="grid max-w-[680px] gap-2">
        <h1 id="page-title" className="heading-4" tabIndex={-1}>
          {title}
        </h1>
        <p className="body-6 text-muted-foreground">
          {mode === 'new'
            ? '회사명과 직무만 있으면 등록할 수 있습니다. 공고 요건과 면접 질문은 등록 후 상세 화면에서 정리합니다.'
            : `${posting?.company ?? ''} 공고의 기본 정보를 고칩니다.`}
        </p>
        {posting?.isSample && (
          <p className="caption-2 text-sample-fg">이 공고는 시연용 예시입니다. 수정해도 ‘예시’ 표시는 유지됩니다.</p>
        )}
      </header>

      <form
        noValidate
        onSubmit={controller.submit}
        aria-describedby={controller.errorCount ? errorSummaryId(ID_PREFIX) : undefined}
        className={cn(SURFACE, 'grid gap-6')}
      >
        <PostingFormFields controller={controller} idPrefix={ID_PREFIX} columns={2} status={mode === 'new' ? 'cards' : false} />

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" asChild>
            <Link {...cancelLink}>취소</Link>
          </Button>
          <Button type="submit">{mode === 'new' ? '공고 등록하기' : '변경 내용 저장'}</Button>
        </div>
      </form>
    </div>
  )
}
