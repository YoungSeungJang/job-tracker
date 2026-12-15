---
title: 공고 중심 취업 준비 현황 프로토타입
type: feature
created: 2026-12-16
status: built
baseline_revision: NO_VCS
route: oneshot
route_source: pinned
risk: low
review: quick
review_source: pinned
context:
  - AGENTS.md
  - DESIGN.md
  - _bmad-output/brief-job-tracker/brief-job-tracker.md
---

<frozen-after-approval reason="human-owned intent">

## 의도

취업 준비생이 공고를 등록하고 지원 상태와 전형 결과를 파악하는 흐름을 브라우저에서 검증한다.
공고 상세에서 자격 요건과 기업이 원하는 역량, 이력서 준비, 예상 질문, 면접 회차별 실제 질문을 기록한다.
프로토타입은 브라우저 저장소를 사용한다. 다중 사용자 로그인과 서버는 별도 구현 범위다.

</frozen-after-approval>

## 구현 기록

- 현재 Herdr 탭의 새 패널에서 Claude Opus 5.5를 high effort로 실행해 구현을 요청했다.
- 전체 현황, 공고 등록과 수정, 전형·이력서 준비·면접 질문 기록을 연결했다. 공고별 변경은 브라우저에 저장한다.

## 검토 기록

- 지원 상태와 전형 결과가 독립적으로 저장되는지 Chrome에서 확인했다. 실제 면접 질문은 회차별로 저장되며 예상 질문과 구분된다.

## 검증

- `pnpm lint` 경고 0건, `pnpm build` 통과.
- Chrome에서 공고 등록과 필수 입력 검증, 검색, 지원 상태와 전형 결과 변경, 요건과 내 경험 연결, 예상·실제 질문 기록, 새로고침 후 보존을 확인했다.
- 1440px와 390px에서 예시 공고 목록과 상세 화면 열기, 가로 넘침이 없는 것을 확인했다.
