import { Pencil } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import type { QuestionNote } from '@/types'
import { QuestionForm, type QuestionFormCopy } from './forms'
import { RowMenu } from './RowMenu'
import { AddButton, EmptyLine, EmptyState } from './SectionHead'

export interface QuestionListCopy extends QuestionFormCopy {
  /** 예: "예상 질문", "받은 질문" */
  noun: string
  addLabel: string
  emptyText: string
  /** 있으면 빈 목록을 제목과 안내 두 줄로 보여 준다. 없으면 한 줄 안내만 둔다(면접 회차 안). */
  emptyHint?: string
}

interface QuestionListProps {
  idPrefix: string
  items: QuestionNote[]
  copy: QuestionListCopy
  onAdd: (question: string, note: string) => void
  onSave: (id: string, question: string, note: string) => void
  onDelete: (item: QuestionNote) => void
}

/** 질문 목록과 그 아래의 접힌 추가 폼. 목록이 비었으면 한 줄 안내와 추가 버튼만 보인다. */
export function QuestionList({ idPrefix, items, copy, onAdd, onSave, onDelete }: QuestionListProps) {
  const adding = useInlineEdit()

  return (
    <div className="grid gap-2">
      {items.length === 0 ? (
        copy.emptyHint ? (
          <EmptyState title={copy.emptyText}>{copy.emptyHint}</EmptyState>
        ) : (
          <EmptyLine>{copy.emptyText}</EmptyLine>
        )
      ) : (
        <ol className="grid gap-4 pb-2">
          {items.map((item, index) => (
            <QuestionItem
              key={item.id}
              item={item}
              index={index}
              copy={copy}
              onSave={(question, note) => onSave(item.id, question, note)}
              onDelete={() => onDelete(item)}
            />
          ))}
        </ol>
      )}
      {adding.editing ? (
        <QuestionForm
          idPrefix={`${idPrefix}-new`}
          ariaLabel={copy.addLabel}
          copy={copy}
          emptyMessage={`추가할 ${copy.questionLabel}을 입력해 주세요.`}
          mode={{ kind: 'add', submitLabel: copy.addLabel, onCancel: adding.close }}
          onSubmit={({ question, note }) => onAdd(question, note)}
        />
      ) : (
        <AddButton ref={adding.triggerRef} onClick={adding.open}>
          {copy.addLabel}
        </AddButton>
      )}
    </div>
  )
}

function shorten(text: string): string {
  return text.length > 24 ? `${text.slice(0, 24)}…` : text
}

function QuestionItem({
  item,
  index,
  copy,
  onSave,
  onDelete,
}: {
  item: QuestionNote
  index: number
  copy: QuestionListCopy
  onSave: (question: string, note: string) => void
  onDelete: () => void
}) {
  const edit = useInlineEdit()
  const name = `${copy.noun} ${index + 1}`

  if (edit.editing) {
    return (
      <li>
        <QuestionForm
          idPrefix={item.id}
          ariaLabel={`${name} 수정`}
          copy={copy}
          emptyMessage={`${copy.questionLabel}을 입력해 주세요.`}
          defaultValues={{ question: item.question, note: item.note }}
          mode={{ kind: 'edit', onCancel: edit.close }}
          onSubmit={({ question, note }) => {
            onSave(question, note)
            edit.close()
          }}
        />
      </li>
    )
  }

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3">
      <span className="caption-3 w-6 pt-1 text-muted-foreground tabular-nums" aria-hidden="true">
        Q{index + 1}
      </span>
      <div className="grid max-w-3xl min-w-0 gap-1">
        <p className="body-2 wrap-break-word whitespace-pre-wrap">
          <span className="sr-only">{name}: </span>
          {item.question}
        </p>
        {item.note ? (
          <p className="body-6 wrap-break-word whitespace-pre-wrap text-ink-secondary">
            <span className="sr-only">{copy.noteLabel}: </span>
            {item.note}
          </p>
        ) : (
          <p className="caption-2 text-muted-foreground">{copy.noteLabel} 없음</p>
        )}
      </div>
      <RowMenu
        label={`${name} 메뉴: ${shorten(item.question)}`}
        triggerRef={edit.triggerRef}
        className="-mt-2"
        remove={{ target: name, onConfirm: onDelete }}
      >
        <DropdownMenuItem onSelect={edit.open}>
          <Pencil />
          수정
        </DropdownMenuItem>
      </RowMenu>
    </li>
  )
}
