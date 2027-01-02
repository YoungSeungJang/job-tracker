import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { BrandMark } from '@/components/brand-mark'
import { APP_NAME } from '@/hooks/use-document-title'

const previewPostings = [
  { company: '스튜디오 리브', role: '프로덕트 디자이너', note: '공고 요건 정리 중', tag: '서류 준비' },
  { company: '파운드랩', role: '서비스 기획자', note: '1차 면접 예정', tag: '면접 준비' },
  { company: '모노웍스', role: '콘텐츠 디자이너', note: '전형 종료', tag: '기록 보기' },
] as const

const features = [
  {
    number: '01 / 공고',
    title: '공고를 모아요',
    description: '지원할 공고를 한곳에 저장하고, 지원 예정부터 종료까지 현재 상태를 살펴보세요.',
  },
  {
    number: '02 / 서류',
    title: '경험을 연결해요',
    description: '공고에서 요구하는 역량을 살피며 내 경험과 서류 준비 내용을 함께 정리하세요.',
  },
  {
    number: '03 / 면접',
    title: '면접을 남겨요',
    description: '예상 질문과 실제 질문을 공고에 연결해 다음 전형을 준비할 기록으로 남기세요.',
  },
] as const

const linkBase =
  'button-sm inline-flex min-h-12 items-center justify-center gap-3 rounded-xl px-6 no-underline transition-colors duration-300 ease-smooth'
const primaryLink = `${linkBase} bg-primary text-primary-foreground hover:bg-brand-hover`
const headerLink = 'button-sm inline-flex min-h-11 items-center justify-center rounded-lg px-4 whitespace-nowrap no-underline transition-colors duration-300 ease-smooth'
const headerPrimaryLink = `${headerLink} bg-primary text-primary-foreground hover:bg-brand-hover`
const headerSecondaryLink = `${headerLink} border border-line-strong bg-surface text-ink hover:bg-canvas hover:border-ink-muted`
const MotionLink = motion.create(Link)
const motionEase = [0.22, 1, 0.36, 1] as const

function reveal(delay: number, reduceMotion: boolean | null) {
  return {
    initial: reduceMotion ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.35 },
    transition: { duration: 0.65, delay, ease: motionEase },
  }
}

function StartLink({ signedIn, dark = false }: { signedIn: boolean; dark?: boolean }) {
  const reduceMotion = useReducedMotion()

  return (
    <MotionLink
      to={signedIn ? '/workspace' : '/login'}
      className={dark ? `${linkBase} bg-ink text-white hover:bg-ink-hover` : primaryLink}
      initial="rest"
      whileHover="hover"
      whileFocus="hover"
      whileTap="pressed"
      variants={{
        rest: { scale: 1 },
        hover: { scale: reduceMotion ? 1 : 1.015 },
        pressed: { scale: reduceMotion ? 1 : 0.985 },
      }}
      transition={{ duration: 0.3, ease: motionEase }}
    >
      {signedIn ? '내 작업 공간으로' : '바통 시작하기'}
      <motion.span
        aria-hidden="true"
        variants={{ rest: { x: 0 }, hover: { x: reduceMotion ? 0 : 4 }, pressed: { x: reduceMotion ? 0 : 2 } }}
        transition={{ duration: 0.3, ease: motionEase }}
      >
        <ArrowRight className="size-4" strokeWidth={1.8} />
      </motion.span>
    </MotionLink>
  )
}

function PreviewPosting({ posting, muted = false }: { posting: (typeof previewPostings)[number]; muted?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="body-4 text-ink">{posting.role}</p>
      <p className="caption-2 mt-1 text-ink-muted">{posting.company}</p>
      <div className="mt-5 flex items-center justify-between gap-2 text-xs">
        <span className="text-ink-muted">{posting.note}</span>
        <span className={`shrink-0 rounded-md px-2 py-1 ${muted ? 'bg-surface-muted text-ink-muted' : 'bg-brand-soft text-lime-text'}`}>
          {posting.tag}
        </span>
      </div>
    </div>
  )
}

function WorkspacePreview() {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6" aria-label="바통 작업 공간 미리보기">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-ink/5">
        <div className="flex h-11 items-center gap-1.5 border-b border-line bg-canvas px-4">
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="mx-auto rounded-md border border-line bg-surface px-4 py-1 text-xs text-ink-muted sm:px-16">
            바통 작업 공간 미리보기
          </span>
        </div>
        <div className="grid lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="hidden border-r border-line px-4 py-8 lg:block" aria-hidden="true">
            <div className="brand-wordmark mb-8 flex items-center gap-2 px-3">
              <BrandMark className="size-7" />
              {APP_NAME}
            </div>
            <p className="body-5 rounded-lg bg-brand-soft px-4 py-3 text-ink">지원 현황</p>
            <p className="body-5 px-4 py-3 text-ink-muted">할 일과 일정</p>
            <p className="caption-3 mt-8 px-4 text-ink-muted">내 작업 공간</p>
            <p className="body-5 px-4 py-3 text-ink-muted">서류 준비</p>
            <p className="body-5 px-4 py-3 text-ink-muted">면접 준비</p>
          </aside>
          <div className="p-4 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="caption-3 text-ink-muted">내 작업 공간</p>
                <h2 className="heading-5 mt-2 text-ink">지원 현황</h2>
                <p className="caption-2 mt-1 text-ink-muted">공고와 준비 기록을 한곳에서 이어 보세요.</p>
              </div>
              <span className="button-sm hidden rounded-lg bg-primary px-4 py-3 text-ink sm:block">+ 공고 등록</span>
            </div>
            <div className="mt-8 flex gap-4 border-y border-line py-4 sm:gap-8">
              {[
                ['04', '지원 예정'],
                ['02', '지원 중'],
                ['01', '종료'],
              ].map(([count, label]) => (
                <div className="flex items-baseline gap-1.5" key={label}>
                  <strong className="text-xl font-semibold text-ink">{count}</strong>
                  <span className="caption-5 text-ink-muted">{label}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {previewPostings.map((posting, index) => (
                <div className={`rounded-xl bg-canvas p-3 ${index > 0 ? 'hidden sm:block' : ''}`} key={posting.company}>
                  <div className="mb-3 flex items-center justify-between px-1 text-xs font-semibold text-ink">
                    <span>{['지원 예정', '지원 중', '종료'][index]}</span>
                    <span className="text-ink-muted">{['04', '02', '01'][index]}</span>
                  </div>
                  <PreviewPosting posting={posting} muted={index === 2} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function PublicHome({ signedIn }: { signedIn: boolean }) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="mx-auto flex h-20 w-full max-w-[1200px] items-center justify-between gap-4 border-b border-line px-4 sm:px-6">
        <Link to="/" className="brand-wordmark inline-flex items-center gap-2.5 no-underline" aria-label="바통 홈">
          <BrandMark className="size-9" />
          {APP_NAME}
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="주요 메뉴">
          {!signedIn && <Link to="/login" className={headerSecondaryLink}>로그인</Link>}
          <Link to={signedIn ? '/workspace' : '/login'} className={headerPrimaryLink}>
            {signedIn ? '내 작업 공간' : '시작하기'}
          </Link>
        </nav>
      </header>

      <main id="public-main">
        <section className="home-hero px-4 pt-20 pb-14 text-center sm:pt-24 sm:pb-16">
          <h1 id="page-title" tabIndex={-1} className="mx-auto max-w-[680px] text-4xl leading-tight font-semibold tracking-[-0.06em] text-balance sm:text-6xl sm:leading-none">
            지원할 곳부터,<br />다음 면접까지
          </h1>
          <p className="body-3 mx-auto mt-8 max-w-[680px] text-ink-secondary sm:text-lg sm:leading-7">
            공고를 모으고, 요건과 경험을 연결하고,<br className="hidden sm:block" /> 전형마다 남긴 기록을 이어 가세요.
          </p>
          <div className="mt-8"><StartLink signedIn={signedIn} /></div>
          <p className="caption-5 mt-4 text-ink-muted">내 지원 기록은 내 계정에만 저장됩니다</p>
        </section>

        <WorkspacePreview />

        <section id="service" className="mx-auto w-full max-w-[1200px] px-4 py-24 sm:px-6 sm:py-40">
          <motion.div {...reveal(0, reduceMotion)} className="max-w-[680px]">
            <h2 className="text-3xl leading-9 font-semibold tracking-[-0.05em] sm:text-5xl sm:leading-none">
              지원 과정이 길어져도<br />기록은 끊기지 않도록
            </h2>
            <p className="body-3 mt-6 text-ink-muted sm:text-lg sm:leading-7">
              공고 하나에 필요한 준비와 진행 상황을 연결해 두면, 다음에 할 일이 더 또렷해집니다.
            </p>
          </motion.div>
          <div className="mt-16">
            {features.map((feature, index) => (
              <motion.div {...reveal(index * 0.1, reduceMotion)} className="grid gap-x-8 gap-y-3 border-t border-line py-8 sm:grid-cols-[140px_1fr_1fr]" key={feature.number}>
                <span className="caption-3 pt-1 text-ink-muted">{feature.number}</span>
                <h3 className="heading-5 text-ink">{feature.title}</h3>
                <p className="body-3 text-ink-secondary">{feature.description}</p>
              </motion.div>
            ))}
            <div className="border-t border-line" />
          </div>
        </section>

        <section id="insights" className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <motion.div {...reveal(0, reduceMotion)} className="home-insights flex flex-col justify-between gap-8 rounded-2xl px-7 py-12 text-white sm:p-16 lg:flex-row lg:items-end">
            <div>
              <span className="caption-3 inline-block rounded-md border border-white/30 px-2.5 py-1.5 text-lime">준비 중</span>
              <h2 className="mt-8 text-3xl leading-9 font-semibold tracking-[-0.05em] sm:text-5xl sm:leading-none">
                기록이 쌓이면,<br />더 넓게 볼 수 있도록
              </h2>
              <p className="body-3 mt-6 text-white/75">기업별·직무별 인사이트를 준비하고 있습니다.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="caption-2 rounded-lg border border-white/30 px-4 py-3 text-white/85">기업별 인사이트</span>
              <span className="caption-2 rounded-lg border border-white/30 px-4 py-3 text-white/85">직무별 인사이트</span>
            </div>
          </motion.div>
        </section>

        <section className="px-4 py-28 text-center sm:py-36">
          <motion.h2 {...reveal(0, reduceMotion)} className="text-3xl leading-9 font-semibold tracking-[-0.05em] sm:text-5xl sm:leading-none">
            이제, 내 지원 기록을<br />이어 갈 차례
          </motion.h2>
          <motion.div {...reveal(0.12, reduceMotion)} className="mt-8"><StartLink signedIn={signedIn} dark /></motion.div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 border-t border-line px-4 py-8 sm:px-6">
        <Link to="/" className="brand-wordmark inline-flex items-center gap-2 text-ink no-underline">
          <BrandMark className="size-7" />
          {APP_NAME}
        </Link>
        <p className="caption-5 text-ink-muted">지원 준비의 흐름을 한곳에</p>
      </footer>
    </div>
  )
}
