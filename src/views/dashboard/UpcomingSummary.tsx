import { Link } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { SampleBadge } from '@/components/status-badges'
import { INTERVIEW_UPCOMING_TONE } from '@/components/status-tones'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { Posting } from '@/types'
import { collectUpcoming, relativeDayLabel, UPCOMING_ORDER, type UpcomingItem, type UpcomingKind } from '@/upcoming'
import { formatDate } from '@/utils'

/**
 * 종류별 이름과 건수 배지 톤. 마감은 기존 마감 배지 토큰(오늘 빨강, 3일 이내 주황)을,
 * 면접은 카드의 ‘면접 예정’과 같은 톤을 쓴다.
 */
const KIND_META: Record<UpcomingKind, { label: string; tone: string }> = {
  'deadline-today': { label: '오늘 마감', tone: 'bg-due-urgent text-due-urgent-fg' },
  'deadline-soon': { label: '3일 이내 마감', tone: 'bg-due-soon text-due-soon-fg' },
  interview: { label: '7일 이내 면접', tone: INTERVIEW_UPCOMING_TONE },
}

/**
 * 임박 일정 한 줄. 일정이 있는 종류만 보이고, 하나도 없으면 줄 자체를 그리지 않는다.
 * 각 종류를 누르면 회사·직무·날짜·전형을 메뉴로 보여 주고, 항목을 고르면 그 공고 상세로 간다.
 * 검색·결과 조건과 상관없이 전체 공고를 기준으로 센다.
 */
export function UpcomingSummary({ postings }: { postings: readonly Posting[] }) {
  const groups = collectUpcoming(postings)
  const kinds = UPCOMING_ORDER.filter((kind) => groups[kind].length > 0)
  if (kinds.length === 0) return null

  return (
    <div role="group" aria-labelledby="upcoming-title" className="flex flex-wrap items-center gap-x-1 gap-y-1">
      <span id="upcoming-title" className="caption-4 mr-1 text-muted-foreground">다가오는 일정</span>
      {kinds.map((kind) => (
        <UpcomingMenu key={kind} kind={kind} items={groups[kind]} />
      ))}
    </div>
  )
}

function UpcomingMenu({ kind, items }: { kind: UpcomingKind; items: UpcomingItem[] }) {
  const { label, tone } = KIND_META[kind]

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 px-2 text-foreground">
          {label}
          <span className={cn('caption-3 rounded-full px-2 tabular-nums', tone)}>
            {items.length}
            <span className="sr-only">건</span>
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80 max-w-(--radix-dropdown-menu-content-available-width)">
        <DropdownMenuLabel>{label} {items.length}건</DropdownMenuLabel>
        {items.map((item) => (
          <DropdownMenuItem key={`${item.posting.id}-${item.stage?.id ?? 'deadline'}`} asChild className="flex-col items-start gap-0.5">
            <Link to="/postings/$postingId" params={{ postingId: item.posting.id }} className="no-underline">
              <span className="flex w-full min-w-0 flex-wrap items-center gap-2">
                <span className="body-4 min-w-0 wrap-break-word text-foreground">{item.posting.company}</span>
                {item.posting.isSample && <SampleBadge />}
              </span>
              <span className="caption-2 w-full wrap-break-word text-muted-foreground">{item.posting.role}</span>
              <span className="caption-2 text-foreground">{describeWhen(item)}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** 예: ‘마감 12월 24일 (목) · 3일 후’, ‘1차 면접 · 12월 22일 (화) · 내일’ */
function describeWhen(item: UpcomingItem): string {
  const when = `${formatDate(item.date)} · ${relativeDayLabel(item.days)}`
  return item.stage ? `${item.stage.name} · ${when}` : `마감 ${when}`
}
