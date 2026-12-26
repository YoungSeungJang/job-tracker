# 바통

## Project
- 한국어로 소통하고 사용자용 문구도 한국어로 작성한다.
- 화면과 문서에서 쓰는 서비스 이름은 **바통**이다. `job-tracker`는 저장소·패키지의 기술적 이름으로 유지한다.
- 취업 준비생이 자신의 취업 준비 현황을 잘 정리할 수 있게 돕는 서비스다.
- pnpm 워크스페이스 모노레포다. `apps/web`(Vite + React + TypeScript 화면)과 `apps/api`(NestJS 서버)를 둔다.
- 처음 한 번: `apps/api/.env.example`을 `apps/api/.env`로 복사, `pnpm install`, `pnpm db:up`(로컬 PostgreSQL 컨테이너), `pnpm db:migrate`.
- 실행: `pnpm dev`(화면 http://localhost:5173, API는 Vite가 `/api`로 프록시), 검증: `pnpm lint`, `pnpm build`, `pnpm test`(API 통합 테스트, 로컬 PostgreSQL 필요), `pnpm test:e2e`(Playwright 브라우저 테스트, 첫 실행 전 `pnpm --filter web exec playwright install chromium`).

## Tech stack
- 확정된 프런트엔드 기술: React 19, TypeScript, Vite.
  - 스타일: Tailwind CSS, UI 컴포넌트: shadcn/ui.
  - 라우팅: TanStack Router.
  - 서버 상태: TanStack Query(`@tanstack/react-query`), 클라이언트 상태: Jotai.
  - 폼과 검증: React Hook Form + Zod.
  - 날짜: dayjs, 드래그 앤 드롭: dnd-kit, 아이콘: lucide-react.
- 확정된 백엔드 기술: NestJS + TypeORM + PostgreSQL. `apps/api`에 있으며 스키마는 마이그레이션 파일로만 바꾼다(`synchronize` 사용 안 함).
  - 인증: 구글·카카오 OIDC 인가 코드 흐름과 서버 세션(HttpOnly 쿠키, 로그인 시점부터 24시간). 제공자별로 별도 계정이다.
  - 테스트: API는 Vitest와 실제 PostgreSQL(`jobtracker_test`)로 통합 테스트한다. 화면 오류 복구는 Playwright에서 API 응답을 제어해 브라우저로 검증한다.
- Recoil은 개발이 중단됐고 React 19와 호환되지 않아 사용하지 않는다.
- 미정: 코드 포맷터, 배포 환경.

## Frontend conventions
- 화면 경로는 `apps/web/` 기준이다. 라우트는 `src/routes/`의 파일 기반 라우팅이다. `src/routeTree.gen.ts`는 Vite 플러그인이 만드는 파일이므로 직접 고치지 않고 함께 커밋한다.
- 데이터는 `src/data/postings.ts`의 TanStack Query 훅으로만 읽고 쓴다. 서버 API가 원본이며, 훅이 낙관적 갱신·공고별 순차 저장·실패 시 되돌리기·버전 충돌 처리를 맡는다. 로그인 상태는 `src/data/session.ts`.
- 폼 입력은 `src/data/schemas.ts`의 Zod 스키마로 검증한다. 서버 입력은 `apps/api/src/postings/posting.schema.ts`가 다시 검증한다.
- 전체 현황의 검색·필터·정렬은 URL 검색 파라미터에 둔다. Jotai는 여러 화면이 함께 쓰는 UI 상태(`src/store/`)에만 쓴다.
- shadcn 컴포넌트는 `pnpm dlx shadcn@latest add <이름>`으로 `src/components/ui/`에 추가하고, 프로젝트 디자인에 맞게 고쳐 쓴다.
- 디자인 토큰과 글자 스타일(`heading-4`, `body-5` 등)은 `src/index.css`의 Tailwind `@theme`과 `@utility`에 있다.
- 주소가 `/postings/123` 형식이므로 배포할 때 모든 경로를 `index.html`로 보내는 설정이 필요하다.

## Product scope
- 현재 기획의 중심은 지원 예정·지원한 공고와 결과를 한눈에 보고, 공고 요건과 이력서 준비, 예상·실제 면접 질문을 공고에 연결해 정리하는 흐름이다. 첫 버전의 상세 범위는 `docs/README.md`에서 연결하는 제품 브리프에서 관리한다.
- 이전 MVP 범위: 사용자별 로그인, 공고 등록, 지원 현황, 전형별 진행과 결과, 할 일과 일정, 기본 검색과 필터, 서류·학습·면접 준비 계획.
- 후속 확장: 알림, 제출 서류 버전 관리, 면접 회고, 공고 자동 수집, 지원 통계.
- 사용자별 개인 기록을 분리한다. 준비 계획의 세부 기능은 기획에서 구체화한다.
- 지원 상태(지원 예정/지원 중/종료)와 전형 결과(대기/합격/탈락)를 분리한다.
- 회사마다 전형을 추가하거나 순서를 바꿀 수 있도록 설계한다.
- 초기 화면은 전체 현황, 공고 등록, 지원 상세를 기준으로 한다.
- 로그인 제공과 인증 방식은 `Tech stack`의 구글·카카오 OIDC와 24시간 서버 세션으로 확정됐다. 서버, 데이터베이스, UI 라이브러리도 `Tech stack`을 따른다.
- 기획과 진행 추적의 진입점은 `docs/README.md`다. 확정 범위와 초안의 제안을 구분한다.

## Skills and roles
- 프로젝트 스킬은 `.agents/skills/`에 있다. 관련 작업을 시작할 때 해당 `SKILL.md`를 읽는다.
- BMad 설정과 안내: `bmad`.
- 요구 분석: `bmad-agent-analyst`; 제품 범위와 우선순위: `bmad-agent-pm`.
- 작업 분할과 수용 기준: `bmad-agent-po`; 기술 설계: `bmad-agent-architect`.
- UX와 사용자 흐름: `bmad-agent-ux-designer`; 구현: `bmad-agent-dev`.
- 코드 검토: `bmad-code-review`; E2E 검증: `bmad-qa-generate-e2e-tests`.
- 역할은 작업에 맞춰 호출한다. 역할 설치 자체를 모든 역할의 동시 실행 지시로 해석하지 않는다.
- 웹 UI 디자인 전에 `landing-page-design`을 읽고 DESIGN.md의 적용 범위를 따른다.
- Figma 작업에는 `figma-designer`를 읽고 필요한 Figma 도구 연결 상태를 먼저 확인한다.
- 설치된 원본 스킬을 직접 수정하지 않는다. BMad 사용자화가 필요하면 `bmad-customize`를 따른다.

## Current setup
- BMad 초기화가 완료됐다. `_bmad/config.toml`에서 설정을 읽는다.
- 디자인 기준은 `DESIGN.md`, 저장소 구조는 `monorepo`, 산출물 경로는 `_bmad-output/`이다.
- Claude Code는 `.claude/skills/`의 링크와 `CLAUDE.md`를 통해 같은 스킬과 프로젝트 지침을 사용한다.
- 사용자 요청 없이 제품의 전체 기능이나 디자인 작업까지 시작하지 않는다.
