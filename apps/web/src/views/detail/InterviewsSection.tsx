import { Pencil } from 'lucide-react'
import { useRef } from 'react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import { cn } from '@/lib/utils'
import type { InterviewRound, Posting, QuestionNote, UpdatePosting } from '@/types'
import { createId, formatDate } from '@/utils'
import { NameDateForm } from './forms'
import { QuestionList, type QuestionListCopy } from './QuestionList'
import { RowMenu } from './RowMenu'
import { AddButton, EmptyState, SectionHead } from './SectionHead'

const EXPECTED_COPY: QuestionListCopy = {
  noun: '예상 질문',
  questionLabel: '예상 질문',
  questionPlaceholder: '예: 개선 효과를 어떻게 측정했나요?',
  noteLabel: '답변 메모',
  notePlaceholder: '답변의 요지, 근거로 들 경험, 참고한 출처',
  addLabel: '예상 질문 추가',
  emptyText: '아직 적어 둔 예상 질문이 없습니다',
  emptyHint: '나올 만한 질문과 답변의 요지를 적어 두면 면접 전에 바로 꺼내 연습할 수 있습니다.',
}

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

interface SectionProps {
  posting: Posting
  onUpdate: UpdatePosting
  className?: string
}

/** 면접 탭의 첫 구역: 면접 전에 준비하는 예상 질문과 답변 메모 */
export function ExpectedQuestionsSection({ posting, onUpdate, className }: SectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  return (
    <section className={cn('grid gap-4', className)} aria-labelledby="section-expected">
      <SectionHead
        id="section-expected"
        headingRef={headingRef}
        title="예상 질문과 답변"
        meta={posting.expectedQuestions.length > 0 && `${posting.expectedQuestions.length}개`}
      />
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
          headingRef.current?.focus()
        }}
      />
    </section>
  )
}

/** 면접 탭의 둘째 구역: 면접을 본 뒤 회차별로 실제로 받은 질문. 예상 질문과 따로 보관한다. */
export function InterviewsSection({ posting, onUpdate, className }: SectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const adding = useInlineEdit()
  const questionCount = posting.interviews.reduce((sum, round) => sum + round.questions.length, 0)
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
    <section className={cn('grid gap-4', className)} aria-labelledby="section-interviews">
      <SectionHead
        id="section-interviews"
        headingRef={headingRef}
        title="실제 면접 질문"
        meta={posting.interviews.length > 0 && `${posting.interviews.length}회 · 질문 ${questionCount}개`}
        description={posting.interviews.length > 0 && '면접을 본 회차마다 받은 질문과 내 답변을 남깁니다. 예상 질문과 따로 보관합니다.'}
      />

      <div className="grid gap-2">
        {posting.interviews.length === 0 ? (
          <EmptyState title="아직 기록한 면접이 없습니다">
            면접을 보고 돌아오면 회차를 추가해 받은 질문과 내 답변을 적어 보세요.
          </EmptyState>
        ) : (
          <div className="grid divide-y divide-border border-y border-border">
            {posting.interviews.map((round) => (
              <RoundBlock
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

        {adding.editing ? (
          <NameDateForm
            idPrefix={`new-round-${posting.id}`}
            ariaLabel="면접 회차 추가"
            nameLabel="면접 회차 이름"
            namePlaceholder="예: 1차 면접"
            dateLabel="면접일"
            emptyMessage="면접 회차 이름을 입력해 주세요. 예: 1차 면접"
            suggestions={suggestions}
            mode={{ kind: 'add', submitLabel: '회차 추가', onCancel: adding.close }}
            onSubmit={({ name, date }) =>
              onUpdate(
                (p) => ({ ...p, interviews: [...p.interviews, { id: createId(), name, date, questions: [] }] }),
                `${name} 기록을 추가했습니다. 받은 질문을 이어서 적어 보세요.`,
              )
            }
          />
        ) : (
          <AddButton ref={adding.triggerRef} onClick={adding.open}>
            면접 회차 추가
          </AddButton>
        )}
      </div>
    </section>
  )
}

interface RoundBlockProps {
  round: InterviewRound
  onSaveInfo: (name: string, date: string) => void
  onDelete: () => void
  onAddQuestion: (question: string, note: string) => void
  onSaveQuestion: (id: string, question: string, note: string) => void
  onDeleteQuestion: (item: QuestionNote) => void
}

/** 면접 회차 하나: 회차 이름·면접일·질문 수, 회차 메뉴, 받은 질문 목록과 추가 버튼 */
function RoundBlock({ round, onSaveInfo, onDelete, onAddQuestion, onSaveQuestion, onDeleteQuestion }: RoundBlockProps) {
  const edit = useInlineEdit()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const headingId = `round-${round.id}-title`

  return (
    <article className="grid gap-3 py-6" aria-labelledby={headingId}>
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
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 id={headingId} ref={headingRef} className="title-3 wrap-break-word" tabIndex={-1}>
              {round.name}
            </h3>
            <p className="caption-2 text-muted-foreground tabular-nums">
              {round.date ? formatDate(round.date) : '면접일 미기록'} · 질문 {round.questions.length}개
            </p>
          </div>
          <RowMenu
            label={`${round.name} 회차 메뉴`}
            triggerRef={edit.triggerRef}
            remove={{ target: `${round.name} 기록 전체`, onConfirm: onDelete }}
          >
            <DropdownMenuItem onSelect={edit.open}>
              <Pencil />
              회차 이름·면접일 수정
            </DropdownMenuItem>
          </RowMenu>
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
