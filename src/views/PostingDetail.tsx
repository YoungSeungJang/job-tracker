import { Link } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import { useRef } from 'react'
import { BackLink } from '@/components/back-link'
import { ConfirmDelete } from '@/components/confirm-delete'
import { DeadlineTag, ResultBadge, SampleBadge, StatusBadge } from '@/components/status-badges'
import { Button } from '@/components/ui/button'
import { cn, SURFACE } from '@/lib/utils'
import type { Posting, UpdatePosting } from '@/types'
import { createId, formatDate, getDeadlineInfo, summarizeStages, toSafeHttpUrl } from '@/utils'
import { InterviewsSection } from './detail/InterviewsSection'
import { ProgressSection } from './detail/ProgressSection'
import { QuestionList, type QuestionListCopy } from './detail/QuestionList'
import { RequirementsSection } from './detail/RequirementsSection'
import { SectionHead } from './detail/SectionHead'

const EXPECTED_COPY: QuestionListCopy = {
  noun: '예상 질문',
  questionLabel: '예상 질문',
  questionPlaceholder: '예: 개선 효과를 어떻게 측정했나요?',
  noteLabel: '답변 메모',
  notePlaceholder: '답변의 요지, 근거로 들 경험, 참고한 출처',
  addLabel: '예상 질문 추가',
  emptyText: '아직 적어 둔 예상 질문이 없습니다. 공고 요건과 내 경험을 보며 나올 만한 질문을 적어 보세요.',
}

interface PostingDetailProps {
  posting: Posting
  onUpdate: UpdatePosting
  onDelete: () => void
}

export function PostingDetail({ posting, onUpdate, onDelete }: PostingDetailProps) {
  const expectedHeadingRef = useRef<HTMLHeadingElement>(null)
  const safeUrl = toSafeHttpUrl(posting.url)
  const deadline = getDeadlineInfo(posting.deadline)
  const summary = summarizeStages(posting.stages)
  const interviewQuestionCount = posting.interviews.reduce((sum, round) => sum + round.questions.length, 0)

  const jumpTo = (id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    target.focus({ preventScroll: true })
  }

  const sections = [
    { id: 'section-progress', label: '진행 현황', meta: `전형 ${posting.stages.length}` },
    { id: 'section-requirements', label: '요건과 경험', meta: `${posting.requirements.length}` },
    { id: 'section-expected', label: '예상 질문', meta: `${posting.expectedQuestions.length}` },
    { id: 'section-interviews', label: '실제 면접 질문', meta: `${interviewQuestionCount}` },
  ]

  return (
    <div className="page">
      <BackLink to="/">전체 현황으로</BackLink>

      {posting.isSample && (
        <aside
          className="rounded-xl border border-dashed border-sample-border bg-sample-soft px-4 py-3 text-sample-fg"
          aria-label="예시 데이터 안내"
        >
          <p className="caption-2">
            이 공고는 둘러보기용 <strong className="caption-3">예시 데이터</strong>입니다. 실제 기록이 아니며 자유롭게 고치거나 지워도 됩니다.
          </p>
        </aside>
      )}

      <header className={cn(SURFACE, 'grid gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_auto]')}>
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={posting.status} />
            {summary.stage && (
              <span className="caption-2 inline-flex items-center gap-2 text-muted-foreground">
                {summary.stage.name}
                <ResultBadge result={summary.result} />
              </span>
            )}
            {posting.isSample && <SampleBadge />}
          </div>
          <h1 id="page-title" className="heading-4" tabIndex={-1}>
            {posting.company}
          </h1>
          <p className="title-2 text-muted-foreground">{posting.role}</p>
        </div>

        <dl className="flex flex-wrap gap-x-10 gap-y-4 min-[900px]:col-start-1">
          <div className="grid gap-1">
            <dt className="caption-4 text-muted-foreground">마감일</dt>
            <dd className="body-5 flex flex-wrap items-center gap-2">
              {posting.deadline ? (
                <>
                  {formatDate(posting.deadline)}
                  <DeadlineTag info={deadline} />
                </>
              ) : (
                '마감일 없음'
              )}
            </dd>
          </div>
          <div className="grid gap-1">
            <dt className="caption-4 text-muted-foreground">공고 원문</dt>
            <dd className="body-5">
              {safeUrl ? (
                <a
                  className="inline-flex items-center gap-1 rounded-sm text-primary underline underline-offset-3 hover:text-brand-hover"
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  공고 열기
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span className="sr-only">(새 창에서 열림)</span>
                </a>
              ) : (
                <span className="text-muted-foreground">등록한 주소 없음</span>
              )}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2 min-[900px]:col-start-2 min-[900px]:row-start-1 min-[900px]:self-start">
          <Button variant="secondary" size="sm" asChild>
            <Link to="/postings/$postingId/edit" params={{ postingId: posting.id }}>
              기본 정보 수정
            </Link>
          </Button>
          <ConfirmDelete target={`${posting.company} 공고`} label="공고 삭제" onConfirm={onDelete} />
        </div>
      </header>

      <nav className="-m-0.5 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:thin]" aria-label="공고 상세 구역">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className="inline-flex min-h-10 flex-none cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-3 py-2 transition-[border-color,background-color,transform] duration-300 ease-smooth hover:border-input hover:bg-muted active:scale-[0.98] motion-reduce:active:scale-100"
            onClick={() => jumpTo(section.id)}
          >
            <span className="body-5">{section.label}</span>
            <span className="caption-4 text-muted-foreground">{section.meta}</span>
          </button>
        ))}
      </nav>

      <div className="grid gap-6">
        <ProgressSection posting={posting} onUpdate={onUpdate} />
        <RequirementsSection posting={posting} onUpdate={onUpdate} />

        <section className={cn(SURFACE, 'grid gap-6')} aria-labelledby="section-expected">
          <SectionHead id="section-expected" headingRef={expectedHeadingRef} title="예상 면접 질문">
            면접 전에 이 기업과 직무에서 나올 것으로 예상하거나 참고할 질문을 모아 둡니다.
          </SectionHead>
          <QuestionList
            idPrefix={`expected-${posting.id}`}
            items={posting.expectedQuestions}
            copy={EXPECTED_COPY}
            onAdd={(question, note) =>
              onUpdate(
                (p) => ({ ...p, expectedQuestions: [...p.expectedQuestions, { id: createId(), question, note }] }),
                '예상 질문을 추가했습니다.',
              )
            }
            onSave={(id, question, note) =>
              onUpdate(
                (p) => ({
                  ...p,
                  expectedQuestions: p.expectedQuestions.map((item) => (item.id === id ? { ...item, question, note } : item)),
                }),
                '예상 질문을 저장했습니다.',
              )
            }
            onDelete={(item) => {
              onUpdate(
                (p) => ({ ...p, expectedQuestions: p.expectedQuestions.filter((q) => q.id !== item.id) }),
                '예상 질문을 삭제했습니다.',
              )
              expectedHeadingRef.current?.focus()
            }}
          />
        </section>

        <InterviewsSection posting={posting} onUpdate={onUpdate} />
      </div>
    </div>
  )
}
