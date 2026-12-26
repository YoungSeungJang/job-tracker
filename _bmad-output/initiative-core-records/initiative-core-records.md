---
type: initiative
title: "공고 중심 기록 흐름 수용 검증"
sources:
  - _bmad-output/brief-job-tracker/brief-job-tracker.md
  - _bmad-output/prd-job-tracker/prd-job-tracker.md
  - _bmad-output/prd-job-tracker/TRACKING.md
companions:
  - _bmad-output/plan-application-prototype.md
  - _bmad-output/plan-backend-foundation.md
  - _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md
  - DESIGN.md
risk: high
---

# 공고 중심 기록 흐름 수용 검증

## Description

이미 구현한 계정별 공고·지원·준비 기록의 완료 기준을 작업별로 정리하고, 확인된 동작과 남은 검증을 같은 기록에 연결한다. 이 묶음은 새 기능의 범위를 정하지 않는다.

## Outcome

취업 준비생이 자신의 공고·준비 메모·면접 질문을 저장하고 지원 현황에서 다시 찾는 흐름의 완료 여부를 검증 근거로 판단할 수 있다.

## OKRs

이번 구현 검증에 확정된 사용자 조사 수치가 없다. 이전 PRD의 제안 기준은 완료 판정에 사용하지 않는다.

## Capabilities

| ID | 작업 단위 | 담당 티켓 |
| --- | --- | --- |
| E06 | 로그인·사용자별 기록 접근 | 1 — 개발용 계정으로 개인 기록 접근 검증 |
| E01 | 공고 등록·조회·수정·삭제 | 2 — 공고 저장 흐름 검증 |
| E10 | 공고별 요건·경험·질문 기록 | 6 — 공고별 준비·질문 기록 검증 |
| E02 | 지원 현황·상태 | 3 — 지원 상태 변경 검증 |
| E03 | 전형 구성·결과 | 4 — 전형과 결과 검증 |
| E05 | 검색·필터 | 5 — 저장한 공고 찾기 검증 |

## Invariants

- **INV-1 — 상태 분리:** 서비스 shall 지원 상태와 전형 결과를 별개로 보존한다.
- **INV-2 — 지원 상태:** 서비스 shall 지원 예정·지원 중·종료를 구분한다.
- **INV-3 — 전형 결과:** 서비스 shall 대기·합격·탈락을 구분한다.
- **INV-4 — 전형 구성:** 서비스 shall 공고별 전형 추가와 순서 변경을 허용한다.
- **INV-5 — 한국어 문구:** 서비스 shall 사용자용 안내를 한국어로 표시한다.
- **INV-6 — 상태 식별:** 서비스 shall 상태와 결과를 색상뿐 아니라 글자로 표시한다.
- **INV-7 — 사용자별 접근:** 서비스 shall 인증한 사용자의 기록만 조회·변경·삭제하도록 허용한다.
- **INV-8 — 비인증 접근 차단:** IF 세션이 없거나 만료되면 THEN 서비스 shall 개인 기록의 조회·변경을 거부한다.

## Done when

- 여섯 티켓의 검증 표에서 모든 필수 동작에 실행 근거가 연결되고 미검증 항목이 남지 않는다.
- 계정별 기록 분리와 비인증 접근 차단을 API 통합 테스트와 브라우저에서 확인한다(INV-7, INV-8).
- 지원 상태와 전형 결과의 독립성 및 저장 후 재조회 동작을 브라우저에서 확인한다(INV-1~INV-4).
- 검색·필터의 URL 유지와 결과에서 상세 이동을 브라우저에서 확인한다.
- 공고 요건·경험 메모·예상 질문·면접별 실제 질문의 저장과 재조회를 브라우저에서 확인한다.
- 남은 보류 범위와 결함은 진행 추적표에 기록하고, 사용자가 각 티켓의 완료 여부를 확인한다.

## Boundaries

- 이 묶음은 현재 구현된 E01·E02·E03·E05·E06과 제품 브리프의 공고별 준비·질문 기록(E10)에 한정한다. 할 일·일정(E04)과 준비 계획(E07~E09)은 별도 기획 대상이다.
- 구글·카카오 실제 로그인은 자격 증명 준비 전까지 보류한다. 개발용 계정 검증을 실제 OAuth 검증으로 취급하지 않는다.
- 배포, 계정 연결, 공고 자동 수집은 이번 수용 검증 범위가 아니다.

## References

- brief — _bmad-output/brief-job-tracker/brief-job-tracker.md, 공고를 중심으로 이어지는 사용자 흐름
- tracking — _bmad-output/prd-job-tracker/TRACKING.md, 현재 상태 및 이전 기획의 기능별 진행
- prd draft — _bmad-output/prd-job-tracker/prd-job-tracker.md, 공통 규칙 및 개발 단위와 순서
- build evidence — _bmad-output/plan-backend-foundation.md, Verification
- design — DESIGN.md, 지원 현황 및 잉크와 라임

## Notes

- Decision: 2026-12-26 사용자 요청에 따라 이미 구현된 E06·E01·E02·E03·E05의 수용 기준과 검증 근거를 먼저 연결한다. 기존 E ID는 유지한다.
- Decision: 2026-12-26 제품 브리프와 구현에 있으나 이전 PRD에 독립 ID가 없는 공고별 요건·경험·질문 기록을 E10으로 추가해 검증 누락을 막는다. 새 기능 범위는 추가하지 않는다.
- Decision: 2026-12-26 검증 티켓은 구현된 공통 환경을 사용하므로 서로의 완료를 선행 조건으로 묶지 않는다. 우선순위는 E06·E01의 남은 오류 상태, E10·E02·E03·E05의 서버 연결 화면 순서다.
- Decision: 2026-12-26 사용자가 여섯 티켓의 구성과 수용 기준을 확정하고 자동 테스트 확인 작업을 함께 요청했다.
- Parked: 이전 PRD의 OKR-1 사용자 과제 10명 중 7·8·9명 기준은 제안 상태다. 사용자 조사 범위 확정 전에는 완료 판정에 사용하지 않는다.
- Parked: 제품 브리프의 공고 요건 입력 방식과 준비 계획 범위는 이번 검증 묶음에서 결정하지 않는다.
