import { Link } from '@tanstack/react-router'
import { ExternalLink, Pencil } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { BackLink } from '@/components/back-link'
import { SelectInput } from '@/components/select-field'
import { DeadlineTag, SampleBadge, StageProgress } from '@/components/status-badges'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DETAIL_TABS, type DetailTab } from '@/data/schemas'
import { STATUS_LABEL, STATUS_ORDER } from '@/labels'
import type { ApplicationStatus, Posting, StageResult, UpdatePosting } from '@/types'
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

/** 탭 이름 옆 건수를 화면 읽기 프로그램이 읽을 때의 단위 */
const TAB_COUNT_NOUN: Record<DetailTab, string> = {
  progress: '전형',
  documents: '요건',
  interview: '질문',
}

const STATUS_WITH_PARTICLE: Record<ApplicationStatus, string> = {
  planned: '지원 예정으로',
  applied: '지원 중으로',
  closed: '종료로',
}

const STATUS_OPTIONS = STATUS_ORDER.map((status) => ({ value: status, label: STATUS_LABEL[status] }))

function isDetailTab(value: string): value is DetailTab {
  return (DETAIL_TABS as readonly string[]).includes(value)
}

function tabCount(posting: Posting, tab: DetailTab): number {
  switch (tab) {
    case 'progress':
      return posting.stages.length
    case 'documents':
      return posting.requirements.length
    case 'interview':
      return posting.expectedQuestions.length + posting.interviews.reduce((sum, round) => sum + round.questions.length, 0)
  }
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
 * 공고 상세: 공고 기록 한 장을 읽고 이어서 적는 화면.
 * 제목(회사·직무), 기본 정보, 세 개의 탭(진행 현황 / 서류 준비 / 면접)을 흰 면 하나에 담고,
 * 구역은 카드 대신 가는 구분선으로 나눈다.
 * - 좁은 화면: 제목 → 기본 정보(두 칸) → 탭 → 본문 순서로 쌓는다.
 * - 넓은 화면(lg): 제목 아래를 본문 칸과 오른쪽 기본 정보 칸으로 나누고, 기본 정보는 스크롤해도 따라온다.
 * 비활성 탭도 지우지 않고 숨기기만 해서(forceMount), 다른 탭을 보고 와도 입력 중인 추가·수정 폼이 그대로 남는다.
 */
export function PostingDetail({ posting, tab, onTabChange, onUpdate, onRecordResult, onDelete }: PostingDetailProps) {
  const setStatus = (status: ApplicationStatus) => {
    if (status === posting.status) return
    onUpdate((p) => ({ ...p, status }), `지원 상태를 ${STATUS_WITH_PARTICLE[status]} 바꿨습니다.`)
  }

  return (
    <div className="page">
      <BackLink to="/workspace">전체 현황으로</BackLink>

      <article
        className="grid rounded-2xl border border-border bg-card lg:grid-cols-[minmax(0,1fr)_288px]"
        aria-labelledby="page-title"
      >
        <DetailHeader posting={posting} onDelete={onDelete} />
        <DetailMeta posting={posting} onStatusChange={setStatus} />

        <Tabs
          value={tab}
          onValueChange={(next) => isDetailTab(next) && onTabChange(next)}
          className="min-w-0 gap-0 lg:col-start-1 lg:row-start-2"
        >
          <TabsList
            aria-label="공고 상세 구역"
            className="mx-4 my-3 rounded-none border-0 bg-transparent p-0 sm:mx-8 lg:mt-4"
          >
            {DETAIL_TABS.map((value) => {
              const count = tabCount(posting, value)
              return (
                <TabsTrigger key={value} value={value} className="gap-2">
                  {TAB_LABEL[value]}
                  {count > 0 && (
                    <>
                      <span className="caption-4 text-muted-foreground tabular-nums" aria-hidden="true">
                        {count}
                      </span>
                      <span className="sr-only">
                        , {TAB_COUNT_NOUN[value]} {count}개
                      </span>
                    </>
                  )}
                </TabsTrigger>
              )
            })}
          </TabsList>

          <TabsContent value="progress" forceMount className={PANEL}>
            <ProgressSection
              posting={posting}
              onUpdate={onUpdate}
              onRecordResult={onRecordResult}
              onStatusChange={setStatus}
            />
          </TabsContent>
          <TabsContent value="documents" forceMount className={PANEL}>
            <RequirementsSection posting={posting} onUpdate={onUpdate} />
          </TabsContent>
          <TabsContent value="interview" forceMount className={PANEL}>
            <ExpectedQuestionsSection posting={posting} onUpdate={onUpdate} />
            <InterviewsSection
              posting={posting}
              onUpdate={onUpdate}
              className="mt-8 border-t border-border pt-8"
            />
          </TabsContent>
        </Tabs>
      </article>
    </div>
  )
}

/** 탭 패널: 탭 줄 아래 구분선부터 시트 끝까지. 포커스 테두리는 시트의 아래 모서리를 따른다. */
const PANEL = 'rounded-none rounded-b-2xl border-t border-border p-4 sm:p-8 lg:rounded-br-none'

/**
 * 머리말: 회사(윗줄)와 직무(제목)를 한 제목으로 묶는다. 화면 읽기 프로그램은 ‘회사 직무’ 순서로 읽는다.
 * 기본 정보 수정과 공고 삭제는 더보기 메뉴에 모으고, 삭제는 확인 대화상자를 거친다.
 */
function DetailHeader({ posting, onDelete }: { posting: Posting; onDelete: () => void }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 px-4 pt-6 sm:px-8 sm:pt-8 lg:col-span-2 lg:border-b lg:border-border lg:pb-8">
      <div className="grid min-w-0 gap-2">
        <h1 id="page-title" className="grid gap-1" tabIndex={-1}>
          <span className="title-3 wrap-break-word text-ink-secondary">{posting.company}</span>
          <span className="heading-4 wrap-break-word">{posting.role}</span>
        </h1>
        {posting.isSample && (
          <p className="caption-2 text-muted-foreground">
            <SampleBadge /> <span className="align-middle">둘러보기용 예시 데이터입니다. 자유롭게 고치거나 지워도 됩니다.</span>
          </p>
        )}
      </div>

      <RowMenu
        label={`${posting.company} 공고 메뉴`}
        remove={{ target: `${posting.company} 공고`, label: '공고 삭제', onConfirm: onDelete }}
      >
        <DropdownMenuItem asChild>
          <Link to="/postings/$postingId/edit" params={{ postingId: posting.id }} className="no-underline">
            <Pencil />
            기본 정보 수정
          </Link>
        </DropdownMenuItem>
      </RowMenu>
    </header>
  )
}

/**
 * 기본 정보: 지원 상태, 현재 전형, 마감, 공고 원문.
 * - 지원 상태는 공고 전체의 상태이므로 어느 탭에서든 바꿀 수 있게 여기 둔다. 전형 결과와 따로 저장한다.
 * - 지원 예정이면 마감을 먼저, 지원한 뒤에는 현재 전형을 먼저 읽는다.
 * - 마감 경고 색은 지원 예정일 때만 쓴다. 지원한 뒤에는 지난 마감도 무채색 날짜로만 보여 준다.
 */
function DetailMeta({ posting, onStatusChange }: { posting: Posting; onStatusChange: (status: ApplicationStatus) => void }) {
  const statusId = useId()
  const safeUrl = toSafeHttpUrl(posting.url)
  const deadline = getDeadlineInfo(posting.deadline)
  const planned = posting.status === 'planned'
  // 지원 현황 카드와 같은 기준: 지원하기 전 공고의 기본 ‘대기’는 결과 대기가 아니므로 전형 결과를 보여 주지 않는다.
  const beforeApplication = isBeforeApplication(posting)
  const showDeadline = planned || deadline.tone !== 'none'

  const progress = (
    <MetaItem label="현재 전형">
      {beforeApplication ? <span className="text-muted-foreground">지원 전</span> : <StageProgress posting={posting} />}
    </MetaItem>
  )

  return (
    <div className="px-4 pt-4 sm:px-8 lg:col-start-2 lg:row-start-2 lg:border-l lg:border-border lg:p-6">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4 sm:flex sm:flex-wrap sm:gap-x-10 lg:sticky lg:top-24 lg:grid lg:grid-cols-1 lg:gap-y-4 lg:border-0 lg:pt-0">
        <MetaItem label={<label htmlFor={statusId}>지원 상태</label>}>
          <SelectInput
            id={statusId}
            aria-describedby={`${statusId}-hint`}
            className="w-auto min-w-28 lg:w-full"
            value={posting.status}
            options={STATUS_OPTIONS}
            onChange={onStatusChange}
          />
          <span id={`${statusId}-hint`} className="sr-only">
            전형 결과와 따로 저장됩니다.
          </span>
        </MetaItem>

        {!planned && progress}

        {showDeadline && (
          <MetaItem label="마감">
            {deadline.tone === 'none' ? (
              <span className="text-muted-foreground">마감일 없음</span>
            ) : (
              <>
                <span className="tabular-nums">{formatDate(posting.deadline)}</span>
                {planned && <DeadlineTag info={deadline} compact />}
              </>
            )}
          </MetaItem>
        )}

        {planned && progress}

        {safeUrl && (
          <MetaItem label="공고 원문">
            <a
              className="inline-flex items-center gap-1 rounded-sm text-foreground underline underline-offset-3 hover:text-ink-hover"
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              원문 보기
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span className="sr-only">(새 창에서 열림)</span>
            </a>
          </MetaItem>
        )}
      </dl>
    </div>
  )
}

/**
 * 기본 정보 한 칸: 작은 이름과 값.
 * 좁은 화면에서는 선택 상자와 나란히 놓인 글자 값의 높이를 맞추려고 값 줄에 40px을 확보하고, 세로로 쌓는 넓은 화면에서는 풀어 둔다.
 */
function MetaItem({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-0.5 lg:gap-1">
      <dt className="caption-4 text-muted-foreground">{label}</dt>
      <dd className="body-5 flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 lg:min-h-0">{children}</dd>
    </div>
  )
}
