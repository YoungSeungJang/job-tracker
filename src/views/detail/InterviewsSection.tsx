import { useRef } from 'react'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { cn, SURFACE } from '@/lib/utils'
import type { InterviewRound, Posting, QuestionNote, UpdatePosting } from '@/types'
import { createId, formatDate } from '@/utils'
import { NameDateForm } from './forms'
import { QuestionList, type QuestionListCopy } from './QuestionList'
import { SectionHead } from './SectionHead'

const ACTUAL_COPY: QuestionListCopy = {
  noun: '받은 질문',
  questionLabel: '받은 질문',
  questionPlaceholder: '면접에서 실제로 받은 질문을 그대로 적어 두세요.',
  noteLabel: '내 답변과 회고',
  notePlaceholder: '어떻게 답했는지, 다음에 보완할 점은 무엇인지',
  addLabel: '받은 질문 추가',
  emptyText: '이 회차에 기록한 질문이 없습니다.',
}

const DEFAULT_ROUND_NAMES = ['1차 면접', '2차 면접', '최종 면접', '임원 면접']

interface InterviewsSectionProps {
  posting: Posting
  onUpdate: UpdatePosting
}

export function InterviewsSection({ posting, onUpdate }: InterviewsSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const suggestions = Array.from(
    new Set([...posting.stages.map((stage) => stage.name).filter((name) => name.includes('면접')), ...DEFAULT_ROUND_NAMES]),
  )

  const updateRound = (roundId: string, updater: (round: InterviewRound) => InterviewRound, message: string) => {
    onUpdate(
      (p) => ({ ...p, interviews: p.interviews.map((round) => (round.id === roundId ? updater(round) : round)) }),
      message,
    )
  }

  return (
    <section className={cn(SURFACE, 'grid gap-6')} aria-labelledby="section-interviews">
      <SectionHead id="section-interviews" headingRef={headingRef} title="실제 면접 질문">
        면접을 본 뒤 회차별로 실제로 받은 질문을 남깁니다. 예상 질문과 따로 보관되어 출처가 섞이지 않습니다.
      </SectionHead>

      {posting.interviews.length === 0 ? (
        <p className="body-6 rounded-xl border border-dashed border-input p-4 text-muted-foreground">
          아직 기록한 면접이 없습니다. 면접을 보고 돌아오면 회차를 추가하고 받은 질문을 적어 보세요.
        </p>
      ) : (
        <div className="grid gap-4">
          {posting.interviews.map((round) => (
            <RoundCard
              key={round.id}
              round={round}
              onSaveInfo={(name, date) => updateRound(round.id, (r) => ({ ...r, name, date }), `${name} 기록 정보를 저장했습니다.`)}
              onDelete={() => {
                onUpdate(
                  (p) => ({ ...p, interviews: p.interviews.filter((item) => item.id !== round.id) }),
                  `${round.name} 기록을 삭제했습니다.`,
                )
                headingRef.current?.focus()
              }}
              onAddQuestion={(question, note) =>
                updateRound(
                  round.id,
                  (r) => ({ ...r, questions: [...r.questions, { id: createId(), question, note }] }),
                  `${round.name}에 받은 질문을 추가했습니다.`,
                )
              }
              onSaveQuestion={(id, question, note) =>
                updateRound(
                  round.id,
                  (r) => ({ ...r, questions: r.questions.map((q) => (q.id === id ? { ...q, question, note } : q)) }),
                  `${round.name}의 질문을 저장했습니다.`,
                )
              }
              onDeleteQuestion={(item) =>
                updateRound(
                  round.id,
                  (r) => ({ ...r, questions: r.questions.filter((q) => q.id !== item.id) }),
                  `${round.name}의 질문을 삭제했습니다.`,
                )
              }
            />
          ))}
        </div>
      )}

      <NameDateForm
        idPrefix={`new-round-${posting.id}`}
        ariaLabel="면접 회차 추가"
        nameLabel="면접 회차 이름"
        namePlaceholder="예: 1차 면접"
        dateLabel="면접일"
        emptyMessage="면접 회차 이름을 입력해 주세요. 예: 1차 면접"
        suggestions={suggestions}
        mode={{ kind: 'add', submitLabel: '회차 추가' }}
        onSubmit={({ name, date }) =>
          onUpdate(
            (p) => ({ ...p, interviews: [...p.interviews, { id: createId(), name, date, questions: [] }] }),
            `${name} 기록을 추가했습니다. 받은 질문을 이어서 적어 보세요.`,
          )
        }
      />
    </section>
  )
}

interface RoundCardProps {
  round: InterviewRound
  onSaveInfo: (name: string, date: string) => void
  onDelete: () => void
  onAddQuestion: (question: string, note: string) => void
  onSaveQuestion: (id: string, question: string, note: string) => void
  onDeleteQuestion: (item: QuestionNote) => void
}

function RoundCard({ round, onSaveInfo, onDelete, onAddQuestion, onSaveQuestion, onDeleteQuestion }: RoundCardProps) {
  const edit = useInlineEdit()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const headingId = `round-${round.id}-title`

  return (
    <article className="grid gap-4 rounded-xl border border-border bg-surface-hover p-4" aria-labelledby={headingId}>
      {edit.editing ? (
        <div>
          <h3 id={headingId} className="sr-only">
            {round.name}
          </h3>
          <NameDateForm
            idPrefix={`round-${round.id}`}
            ariaLabel={`${round.name} 정보 수정`}
            nameLabel="회차 이름"
            dateLabel="면접일"
            emptyMessage="면접 회차 이름을 입력해 주세요."
            defaultValues={{ name: round.name, date: round.date }}
            mode={{ kind: 'edit', onCancel: edit.close }}
            onSubmit={({ name, date }) => {
              onSaveInfo(name, date)
              edit.close()
            }}
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div>
            <h3 id={headingId} ref={headingRef} className="title-2" tabIndex={-1}>
              {round.name}
            </h3>
            <p className="caption-2 text-muted-foreground">
              {round.date ? formatDate(round.date) : '면접일 미기록'} · 질문 {round.questions.length}개
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Button ref={edit.triggerRef} variant="ghost" size="sm" aria-label={`${round.name} 정보 수정`} onClick={edit.open}>
              수정
            </Button>
            <ConfirmDelete target={`${round.name} 기록 전체`} onConfirm={onDelete} />
          </div>
        </div>
      )}

      <QuestionList
        idPrefix={`round-${round.id}`}
        items={round.questions}
        copy={ACTUAL_COPY}
        onAdd={onAddQuestion}
        onSave={onSaveQuestion}
        onDelete={(item) => {
          onDeleteQuestion(item)
          headingRef.current?.focus()
        }}
      />
    </article>
  )
}
