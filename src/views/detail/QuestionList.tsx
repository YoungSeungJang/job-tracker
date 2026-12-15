import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { useInlineEdit } from '@/hooks/use-inline-edit'
import type { QuestionNote } from '@/types'
import { QuestionForm, type QuestionFormCopy } from './forms'

export interface QuestionListCopy extends QuestionFormCopy {
  /** 예: "예상 질문", "받은 질문" */
  noun: string
  addLabel: string
  emptyText: string
}

interface QuestionListProps {
  idPrefix: string
  items: QuestionNote[]
  copy: QuestionListCopy
  onAdd: (question: string, note: string) => void
  onSave: (id: string, question: string, note: string) => void
  onDelete: (item: QuestionNote) => void
}

export function QuestionList({ idPrefix, items, copy, onAdd, onSave, onDelete }: QuestionListProps) {
  return (
    <div className="grid gap-3">
      {items.length === 0 ? (
        <p className="body-6 rounded-xl border border-dashed border-input p-4 text-muted-foreground">{copy.emptyText}</p>
      ) : (
        <ol className="grid gap-2">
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
      <QuestionForm
        idPrefix={`${idPrefix}-new`}
        ariaLabel={copy.addLabel}
        copy={copy}
        emptyMessage={`추가할 ${copy.questionLabel}을 입력해 주세요.`}
        mode={{ kind: 'add', submitLabel: copy.addLabel }}
        onSubmit={({ question, note }) => onAdd(question, note)}
      />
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
      <li className="rounded-lg border border-primary bg-card px-4 py-3">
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
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 rounded-lg border border-border bg-card px-4 py-3">
      <div className="grid min-w-0 flex-[1_1_320px] gap-1">
        <p className="body-2 whitespace-pre-wrap">
          <span className="caption-3 mr-2 inline-block rounded-sm bg-muted px-1 align-[1px] text-muted-foreground" aria-hidden="true">
            Q{index + 1}
          </span>
          <span className="sr-only">{name}: </span>
          {item.question}
        </p>
        {item.note ? (
          <p className="body-6 whitespace-pre-wrap">
            <span className="sr-only">{copy.noteLabel}: </span>
            {item.note}
          </p>
        ) : (
          <p className="caption-2 text-muted-foreground">{copy.noteLabel} 없음</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <Button
          ref={edit.triggerRef}
          variant="ghost"
          size="sm"
          aria-label={`${name} 수정: ${shorten(item.question)}`}
          onClick={edit.open}
        >
          수정
        </Button>
        <ConfirmDelete target={name} onConfirm={onDelete} />
      </div>
    </li>
  )
}
