---
title: '백엔드 첫 수직 단위: 모노레포, 로그인 세션, 사용자별 공고 저장'
type: feature
ticket: ''
created: '2026-12-22'
status: built
baseline_revision: '11186ab63b0ff73a233b98c2144aff6683a0031c'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - AGENTS.md
  - DESIGN.md
  - _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 기록이 브라우저 localStorage에만 있어 로그인, 사용자별 분리, 다른 기기 사용이 불가능하다.

**Approach:** `apps/web`(기존 화면)과 `apps/api`(NestJS + TypeORM + PostgreSQL)를 pnpm 워크스페이스로 묶고, 구글·카카오 로그인 후 24시간 서버 세션으로 사용자별 공고·전형·요건·예상 질문·면접 질문을 저장한다. 화면은 TanStack Query 훅의 계약을 유지한 채 API로 전환한다.

**Success signal:** 로컬에서 `docker compose up` + `pnpm dev` 후 로그인하면 빈 기록으로 시작하고, 등록·수정·삭제한 공고가 새로고침과 재로그인 뒤에도 남으며, 다른 계정에는 보이지 않는다.

## Boundaries & Constraints

**Always:**
- AD-2: 비인증 요청 거부, 모든 조회·변경은 세션 사용자 소유 범위. 남의 공고 ID는 없는 공고와 같은 404.
- AD-3: 탈락을 기록해도 지원 상태를 자동으로 바꾸지 않는다(기존 서류 탈락 자동 종료 제거).
- AD-4: 공고 하나에 지원 기록 하나. 같은 회사·직무·URL 중복 등록 허용(AD-6).
- AD-5: 구글·카카오는 `(provider, sub)`별 별도 계정, 계정 연결 없음, 로그인 화면에 한국어 안내.
- AD-6: 세션은 발급 시점부터 최대 24시간, 활동해도 연장하지 않음, 로그아웃 즉시 폐기.
- AD-7: 스키마는 마이그레이션 파일로만 변경, `synchronize` 사용 안 함.
- AD-8: 공고 삭제는 연결 기록과 함께 한 트랜잭션.
- AD-9: 변경 요청에 읽은 버전을 담고, 다르면 409와 최신 기록. 성공 시 버전 +1.
- 세션 ID 원문은 DB에 저장하지 않고 해시로 대조. 제공자 토큰은 보관하지 않음.
- 기존 브라우저 기록·예시 데이터는 서버로 옮기지 않음. 새 계정은 빈 기록.

**Never:** 할 일·일정·학습 계획, 계정 연결, 외부 배포, 운영 비밀값 커밋, 화면 디자인 변경(로그인 화면과 필요한 안내 문구 외).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| AD-2 | 비인증 접근 | 쿠키 없이 `/api/postings` | 401 | 화면은 로그인 화면 |
| AD-2 | 남의 공고 | B 세션으로 A의 공고 GET/PUT/DELETE | 404, A 기록 불변 | 존재 여부 비노출 |
| AD-6 | 세션 만료 | 발급 24시간 경과 | 401, 세션 삭제 | 재로그인 안내 |
| AD-9 | 동시 수정 | 버전 3으로 PUT, 서버 버전 4 | 409 + 최신 공고 | 화면이 최신 기록으로 교체하고 안내 |
| AD-8 | 공고 삭제 | 전형·요건·질문·회차가 있는 공고 | 하위 기록까지 삭제 | 없는 공고 404 |
| AD-3 | 서류 탈락 | 지원 중 공고 서류 결과 탈락 | 상태는 지원 중 유지 | — |
| AD-5 | 제공자별 계정 | 같은 이메일의 구글·카카오 로그인 | 서로 다른 사용자, 기록 분리 | — |

</frozen-after-approval>

## Code Map

- `src/**` → `apps/web/src/**` -- 기존 화면 이동. import는 `@/` 별칭이라 경로 변경 없음.
- `apps/web/src/data/postings.ts` -- `postingsQueryOptions`, `usePostingActions`, `useCommit`. 훅 이름·반환 계약 유지, 내부를 API 호출·낙관적 갱신·실패 복구로 교체.
- `apps/web/src/data/storage.ts`, `useStorageSync` -- 로컬 원본 제거. 다른 탭 반영은 창 포커스 재조회.
- `apps/web/src/utils.ts` `closesOnDocumentFailure` -- AD-3로 사용 중단.
- `apps/web/src/views/detail/ProgressSection.tsx` -- 자동 종료 안내 문구만 수정.
- `apps/web/src/routes/__root.tsx` -- 로그인 상태 게이트, 앱 바 로그아웃.
- `apps/api/**` -- 새 NestJS 앱.

## Tasks & Acceptance

**Execution:**
- [x] 워크스페이스 -- 루트 `pnpm-workspace.yaml`, `apps/web` 이동, 루트 스크립트(`dev`, `lint`, `build`, `test`), `docker-compose.yml`(PostgreSQL 17), `.env.example`
- [x] `apps/api` 골격 -- NestJS ESM, TypeORM DataSource, 엔티티, 첫 마이그레이션, `/api/health`
- [x] 인증 -- 구글·카카오 OIDC 인가 코드(+PKCE, state, nonce), 세션 쿠키, `GET /api/auth/me`, `POST /api/auth/logout`, 개발 전용 로그인
- [x] 공고 API -- `GET/POST /api/postings`, `GET/PUT/DELETE /api/postings/:id`, `PUT /api/postings/order`, 버전 충돌, 소유권
- [x] 통합 테스트 -- 실제 PostgreSQL로 비인증·격리·만료·충돌·삭제·탈락 무변경
- [x] 화면 연결 -- 로그인 화면, API 데이터 훅, 자동 종료 제거, Vite 프록시

**Acceptance Criteria:**
- WHEN 사용자가 로그인하지 않은 채 화면을 열면, the system shall 구글·카카오 로그인 화면과 계정 분리 안내를 보여 준다.
- WHEN 저장이 실패하면, the system shall 화면의 임시 변경을 되돌리고 오류를 안내한다.
- WHEN 사용자가 로그아웃하면, the system shall 서버 세션을 폐기하고 로그인 화면으로 돌아간다.

## Implementation Notes

- 사용자가 “작업을 바로 시작”하라고 해 계획 승인 정지 없이 이 세션에서 직접 구현한다. 커밋은 하지 않는다(사용자가 검증 후 직접 커밋해 온 흐름).
- 이 환경에는 하위 에이전트가 없어 구현을 직접 했다. step-04 리뷰(quick 렌즈)는 사용자 요청에 따라 같은 세션에서 직접 수행했으므로 독립 리뷰가 아니다. 필요하면 다른 세션에서 `bmad-code-review`로 한 번 더 본다.
- 커밋은 하지 않았다(step-05의 로컬 커밋 대신 사용자가 브라우저 확인 뒤 직접 커밋하는 흐름을 따른다).
- 버전: NestJS 12(ESM 전용), TypeORM 1.1, @nestjs/typeorm 12, openid-client 6, PostgreSQL 17(컨테이너). API는 TypeScript 5.9 `tsc`로 빌드하고 테스트는 Vitest + unplugin-swc(데코레이터 메타데이터).
- 포트: API 기본 4000. 이 기기의 다른 앱이 *:3000을 쓰고 있어 3000을 피했다. DB는 호스트 5433.
- 하위 기록 id는 전역 PK(varchar 64)다. 다른 공고와 겹치면 409 id_conflict. 화면은 UUID를 만든다.
- 화면: `data/api.ts`(fetch, 401이면 로그인 화면으로), `data/session.ts`, `views/LoginPage.tsx`, `data/postings.ts` 재작성(공고별 순차 저장, 실패 시 마지막 저장본으로 되돌림, 409면 최신 기록으로 교체). `storage.ts`와 저장소 스키마, `closesOnDocumentFailure` 제거.
- 남은 위험: OAuth는 실제 자격 증명으로 확인하지 못했다(구글·카카오 콘솔 설정 필요). 로그인 후에는 항상 `/`로 돌아가 원래 보던 상세 주소를 잃는다. 로그인 시도 횟수 제한이 없다.

## Plan Change Log

## Review Triage Log

| # | 위치 | 판정 | 근거 | 처리 |
|---|------|------|------|------|
| 1 | `apps/web/src/data/api.ts` 오류 문구 | medium | Nest 기본 예외(500 `Internal server error`, 413, 없는 경로)는 `code` 없이 영어 `message`만 와서 저장 실패 배너에 영어가 그대로 보였다. | patch: `code`가 있는 우리 API 오류만 서버 문구를 쓰고 나머지는 한국어 기본 문구 |
| 2 | `data/postings.ts` `PostingSync`, `data/session.ts` `endSession`·`devLogin` | low | 로그아웃·만료 뒤 늦게 끝난 요청이 버린 동기화 객체로 캐시를 다시 쓰거나(`['postings']`가 `[]`로 생김) 토스트·배너를 띄웠다. 같은 페이지에서 개발용 로그인을 하면 `staleTime: Infinity` 때문에 그 빈 목록을 그대로 썼고, 저장 실패 배너도 다음 로그인에 남았다. OAuth는 전체 페이지 이동이라 영향이 작다. | patch: `dispose()` 뒤 쓰기·안내·이어 보내기 중단, `endSession`에서 `saveErrorAtom` 초기화, 개발용 로그인은 목록을 `staleTime: 0`으로 다시 받음 |
| 3 | `data/postings.ts` `flush` 실패 | low | 저장 중 이어서 고친 내용이 있을 때 실패하면 ‘다시 저장’이 첫 변경(snapshot)만 보내 이어서 고친 내용이 사라졌다. | patch: 되돌리기 전 화면의 최신 내용을 다시 보낼 내용으로 잡음 |
| 4 | `data/postings.ts` `write` | low | 창 포커스로 다시 받는 목록 조회가 낙관적 변경 뒤에 도착하면 방금 바꾼 내용을 옛 내용으로 덮고, 다음 저장이 거짓 409가 될 수 있었다. | patch: 쓰기 전에 진행 중인 목록 조회 취소(TanStack Query 5.108은 취소 시 동기적으로 되돌린 뒤 우리 값을 씀) |
| 5 | `data/postings.ts` `remove` + 등록 중 | low | 등록 요청(POST)이 끝나기 전에 지우면 DELETE가 404→성공 처리되고, 뒤늦게 등록이 끝나 다음 새로 고침에 공고가 다시 보인다. 응답 지연 수십 ms 안에 상세로 가서 삭제해야 해 드물고, 고치려면 등록 완료 대기 분기가 필요하다. | reject(드묾·단순 수정 아님) |
| 6 | 공고·하위 기록 id 전역 PK | low | 다른 사용자의 공고 id(UUID)를 알면 같은 id로 등록할 때 409 `id_conflict`로 존재만 확인할 수 있다(AD-2 비노출의 좁은 예외). 내용 조회·변경은 불가하고 UUID 추측이 필요하며, 막으려면 사용자별 복합 키로 스키마를 바꿔야 한다. | reject(추측 불가 id·스키마 변경 필요). 보고에 한계로 남김 |
| 7 | `apps/api/.env.example` `AUTH_COOKIE_SECRET` | low | 예시값이 32자 검사를 통과한다. 이 비밀값은 로그인 대기 쿠키(state·nonce·PKCE) 서명에만 쓰여, 알아도 자기 브라우저의 대기 쿠키만 위조할 수 있다. 배포는 범위 밖이다. | reject |
| 8 | 계획 Design Notes의 ‘삭제 실행 취소’ | false(코드 결함 아님) | 기준 커밋에도 삭제 실행 취소는 없었고 코드도 만들지 않았다. 계획 문구만 틀렸다. | reject. 문구는 사실대로 고침 |
| 9 | `AGENTS.md` Product scope | medium | “인증 방식은 아직 결정되지 않았다”가 같은 파일 Tech stack의 확정 내용(OIDC + 24시간 세션)과 어긋난다. | 당시 defer. 2026-12-24 지침 문구 수정 완료 |
| 10 | 매트릭스의 화면 쪽 처리(401→로그인 화면, 409→최신 기록 교체·안내, 만료 재로그인 안내) | medium(미검증) | 서버 쪽 기대 결과는 통합 테스트 20개로 모두 확인했지만, 화면 쪽 처리는 화면 테스트 도구가 미정이라 자동 테스트가 없다. 코드 검토·curl·SSR 확인만 했다. | defer |

## Design Notes

설계 초안이 “구현 티켓에서 정한다”로 남긴 선택. 사용자 확인 대상이다.
- **변경 단위:** 공고 문서 단위 `PUT /api/postings/:id`(본문: 기본 정보·상태·전형·요건·질문·회차 + `version`). 화면의 `UpdatePosting(updater)` 계약과 1:1이며 전체 목록 교체는 하지 않는다. 하위 기록은 같은 트랜잭션에서 교체하고 공고 버전으로 보호한다. 하위 전용 경로는 필요해지면 추가.
- **ID:** 하위 기록 ID는 화면이 만든 UUID를 받아 쓴다(드래그·편집 상태 유지). 소유권은 부모 공고의 `user_id`로만 판단한다. 공고 ID도 등록 시 선택적으로 받아, 화면이 등록 응답 전에 같은 ID로 상세 이동·추가 편집을 할 수 있게 한다(삭제 실행 취소는 기존에도 없고 이번에도 두지 않았다).
- **세션 쿠키:** `jt_session`, HttpOnly, SameSite=Lax, 운영에서 Secure, Max-Age 24h. 변경 요청은 `Origin`이 `APP_ORIGIN`과 같아야 한다(CSRF).
- **OIDC 상태:** state·nonce·code_verifier를 10분짜리 서명 쿠키(`jt_oauth`, HMAC)로 보관해 별도 테이블을 두지 않는다.
- **개발 전용 로그인:** `NODE_ENV !== 'production'`이고 `DEV_LOGIN=true`일 때만 `POST /api/auth/dev-login`(제공자 `dev`). OAuth 자격 증명 없이 로컬 확인과 통합 테스트에 쓴다.
- **예시 공고:** 서버에 사용자 기록으로 저장(`is_sample`). 기존 브라우저 예시는 옮기지 않는다.

## Verification

**Commands:**
- `pnpm db:up && pnpm db:migrate` -- expected: 컨테이너 healthy, InitialSchema 적용
- `pnpm lint` -- expected: 두 앱 모두 통과
- `pnpm build` -- expected: 두 앱 모두 성공
- `pnpm test` -- expected: API 통합 테스트 20개 통과(로컬 PostgreSQL 필요)

**Browser observation (2026-12-23, 개발용 계정):**
- 기본 개발용 계정에서 검증용 공고를 등록하고 기본 정보를 수정했다. 새로고침과 재로그인 후 수정된 직무가 유지됐다.
- 두 번째 개발용 계정은 빈 목록으로 시작했다. 기본 계정의 공고 상세 주소는 ‘공고를 찾을 수 없습니다’로 표시됐고, 두 번째 계정의 공고는 기본 계정 목록에 보이지 않았다.
- 두 계정의 검증용 공고를 화면에서 삭제했다. 새로고침 뒤 목록에서 사라졌고 두 번째 계정의 삭제된 상세 주소도 열리지 않았다. 기존 공고는 유지했다.
- 구글·카카오 실제 로그인, 화면의 409 충돌·저장 실패 복구·24시간 만료 안내는 이번 브라우저 검증 범위에 포함되지 않았다.
