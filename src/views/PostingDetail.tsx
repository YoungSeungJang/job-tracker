import { useRef } from 'react'
import { ResultBadge, SampleBadge, StatusBadge } from '../components/Badges'
import { ConfirmDelete } from '../components/ConfirmDelete'
import { ArrowLeftIcon, ExternalIcon } from '../components/Icons'
import { paths } from '../router'
import type { Posting, UpdatePosting } from '../types'
import { createId, formatDate, getDeadlineInfo, summarizeStages, toSafeHttpUrl } from '../utils'
import { InterviewsSection } from './detail/InterviewsSection'
import { ProgressSection } from './detail/ProgressSection'
import { QuestionList, type QuestionListCopy } from './detail/QuestionList'
import { RequirementsSection } from './detail/RequirementsSection'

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
      <a className="back-link body-5" href={paths.dashboard}>
        <ArrowLeftIcon width={18} height={18} />
        전체 현황으로
      </a>

      {posting.isSample && (
        <aside className="notice notice-sample" aria-label="예시 데이터 안내">
          <p className="caption-2">
            이 공고는 둘러보기용 <strong className="caption-3">예시 데이터</strong>입니다. 실제 기록이 아니며 자유롭게 고치거나 지워도 됩니다.
          </p>
        </aside>
      )}

      <header className="detail-header card">
        <div className="detail-title">
          <div className="detail-badges">
            <StatusBadge status={posting.status} />
            {summary.stage && (
              <span className="detail-stage caption-2 text-muted">
                {summary.stage.name}
                <ResultBadge result={summary.result} />
              </span>
            )}
            {posting.isSample && <SampleBadge />}
          </div>
          <h1 id="page-title" className="heading-4" tabIndex={-1}>
            {posting.company}
          </h1>
          <p className="title-2 text-muted">{posting.role}</p>
        </div>

        <dl className="detail-facts">
          <div>
            <dt className="caption-4 text-muted">마감일</dt>
            <dd className="body-5">
              {posting.deadline ? (
                <>
                  {formatDate(posting.deadline)}{' '}
                  <span className={`deadline-tag tone-${deadline.tone} caption-4`}>{deadline.label}</span>
                </>
              ) : (
                '마감일 없음'
              )}
            </dd>
          </div>
          <div>
            <dt className="caption-4 text-muted">공고 원문</dt>
            <dd className="body-5">
              {safeUrl ? (
                <a className="text-link" href={safeUrl} target="_blank" rel="noopener noreferrer">
                  공고 열기
                  <ExternalIcon width={16} height={16} />
                  <span className="visually-hidden">(새 창에서 열림)</span>
                </a>
              ) : (
                <span className="text-muted">등록한 주소 없음</span>
              )}
            </dd>
          </div>
        </dl>

        <div className="detail-actions">
          <a className="btn btn-secondary button-sm" href={paths.edit(posting.id)}>
            기본 정보 수정
          </a>
          <ConfirmDelete target={`${posting.company} 공고`} label="공고 삭제" onConfirm={onDelete} />
        </div>
      </header>

      <nav className="section-nav" aria-label="공고 상세 구역">
        {sections.map((section) => (
          <button key={section.id} type="button" className="section-nav-item" onClick={() => jumpTo(section.id)}>
            <span className="body-5">{section.label}</span>
            <span className="caption-4 text-muted">{section.meta}</span>
          </button>
        ))}
      </nav>

      <div className="detail-sections">
        <ProgressSection posting={posting} onUpdate={onUpdate} />
        <RequirementsSection posting={posting} onUpdate={onUpdate} />

        <section className="card detail-section" aria-labelledby="section-expected">
          <div className="section-head">
            <h2 id="section-expected" ref={expectedHeadingRef} className="heading-6" tabIndex={-1}>
              예상 면접 질문
            </h2>
            <p className="body-6 text-muted">
              면접 전에 이 기업과 직무에서 나올 것으로 예상하거나 참고할 질문을 모아 둡니다.
            </p>
          </div>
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
