import { Link } from '@tanstack/react-router'
import { ExternalLink, Pencil } from 'lucide-react'
import { BackLink } from '@/components/back-link'
import { DeadlineTag, SampleBadge, StageProgress, StatusBadge } from '@/components/status-badges'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DETAIL_TABS, type DetailTab } from '@/data/schemas'
import { cn, SURFACE } from '@/lib/utils'
import type { Posting, StageResult, UpdatePosting } from '@/types'
import { formatDate, getDeadlineInfo, isBeforeApplication, toSafeHttpUrl } from '@/utils'
import { ExpectedQuestionsSection, InterviewsSection } from './detail/InterviewsSection'
import { ProgressSection } from './detail/ProgressSection'
import { RequirementsSection } from './detail/RequirementsSection'
import { RowMenu } from './detail/RowMenu'

const TAB_LABEL: Record<DetailTab, string> = {
  progress: '진행 현황',
  documents: '서류 준비',
  interview: '면접',
}

function isDetailTab(value: string): value is DetailTab {
  return (DETAIL_TABS as readonly string[]).includes(value)
}

interface PostingDetailProps {
  posting: Posting
  tab: DetailTab
  onTabChange: (tab: DetailTab) => void
  onUpdate: UpdatePosting
  onRecordResult: (stageId: string, result: StageResult) => void
  onDelete: () => void
}

/**
 * 공고 상세: 한눈에 훑는 머리말과 세 개의 탭(진행 현황 / 서류 준비 / 면접).
 * 비활성 탭도 지우지 않고 숨기기만 해서(forceMount), 다른 탭을 보고 와도 입력 중인 추가·수정 폼이 그대로 남는다.
 */
export function PostingDetail({ posting, tab, onTabChange, onUpdate, onRecordResult, onDelete }: PostingDetailProps) {
  return (
    <div className="page">
      <BackLink to="/">전체 현황으로</BackLink>

      <DetailHeader posting={posting} onDelete={onDelete} />

      <Tabs value={tab} onValueChange={(next) => isDetailTab(next) && onTabChange(next)}>
        <TabsList aria-label="공고 상세 구역">
          {DETAIL_TABS.map((value) => (
            <TabsTrigger key={value} value={value}>
              {TAB_LABEL[value]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="progress" forceMount>
          <ProgressSection posting={posting} onUpdate={onUpdate} onRecordResult={onRecordResult} />
        </TabsContent>
        <TabsContent value="documents" forceMount>
          <RequirementsSection posting={posting} onUpdate={onUpdate} />
        </TabsContent>
        <TabsContent value="interview" forceMount className="grid gap-6">
          <ExpectedQuestionsSection posting={posting} onUpdate={onUpdate} />
          <InterviewsSection posting={posting} onUpdate={onUpdate} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

/**
 * 머리말: 지원 상태와 예시 표시, 회사·직무, 현재 전형(면접일), 마감, 공고 원문.
 * 기본 정보 수정과 공고 삭제는 더보기 메뉴에 모으고, 삭제는 확인 대화상자를 거친다.
 * 마감 경고 색은 지원 예정일 때만 쓴다. 지원한 뒤에는 지난 마감도 무채색 날짜로만 보여 준다.
 */
function DetailHeader({ posting, onDelete }: { posting: Posting; onDelete: () => void }) {
  const safeUrl = toSafeHttpUrl(posting.url)
  const deadline = getDeadlineInfo(posting.deadline)
  const planned = posting.status === 'planned'
  // 지원 현황 카드와 같은 기준: 지원하기 전 공고의 기본 ‘대기’는 결과 대기가 아니므로 보여 주지 않는다.
  const showProgress = !isBeforeApplication(posting)
  const showDeadline = planned || deadline.tone !== 'none'
  const progress = showProgress && <StageProgress posting={posting} />

  return (
    <header className={cn(SURFACE, 'grid gap-4')}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3">
        <div className="grid min-w-0 gap-1">
          <p className="caption-3 mb-1 text-muted-foreground">공고 기록</p>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={posting.status} />
            {posting.isSample && <SampleBadge />}
          </div>
          <h1 id="page-title" className="heading-4 wrap-break-word" tabIndex={-1}>
            {posting.company}
          </h1>
          <p className="title-2 wrap-break-word text-muted-foreground">{posting.role}</p>
        </div>

        <RowMenu
          label={`${posting.company} 공고 메뉴`}
          variant="secondary"
          remove={{ target: `${posting.company} 공고`, label: '공고 삭제', onConfirm: onDelete }}
        >
          <DropdownMenuItem asChild>
            <Link to="/postings/$postingId/edit" params={{ postingId: posting.id }} className="no-underline">
              <Pencil />
              기본 정보 수정
            </Link>
          </DropdownMenuItem>
        </RowMenu>
      </div>

      {(showProgress || showDeadline || safeUrl) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {/* 지원 예정이면 마감을 먼저, 지원한 뒤에는 현재 전형을 먼저 읽는다. */}
          {!planned && progress}
          {showDeadline && (
            <p className="caption-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-muted-foreground">마감</span>
              {deadline.tone === 'none' ? (
                <span className="text-muted-foreground">마감일 없음</span>
              ) : (
                <>
                  <span className="text-foreground">{formatDate(posting.deadline)}</span>
                  {planned && <DeadlineTag info={deadline} compact />}
                </>
              )}
            </p>
          )}
          {planned && progress}
          {safeUrl && (
            <a
              className="caption-2 inline-flex items-center gap-1 rounded-sm text-foreground underline underline-offset-3 hover:text-ink-hover"
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              공고 원문
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span className="sr-only">(새 창에서 열림)</span>
            </a>
          )}
        </div>
      )}

      {posting.isSample && (
        <p className="caption-2 text-muted-foreground">둘러보기용 예시 데이터입니다. 실제 기록이 아니며 자유롭게 고치거나 지워도 됩니다.</p>
      )}
    </header>
  )
}
