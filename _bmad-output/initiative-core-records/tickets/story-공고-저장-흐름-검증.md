---
id: 2
type: story
title: "공고 저장 흐름 검증"
parent: initiative-core-records
covers: [E01]
invariants: [INV-5, INV-7, INV-8]
context: [DESIGN.md, _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md]
after: []
refined: true
hitl: false
risk: medium
---

# 공고 저장 흐름 검증

## Description

내 공고를 등록·수정·재조회·삭제하고 계정별로 저장되는지 확인한다. 실패와 충돌 때 이전 기록을 보호하는 동작도 검증한다.

## Requirements

- **E01 — 등록:** WHEN 사용자가 회사명과 직무를 입력해 저장하면, 서비스 shall 해당 계정에 새 공고를 생성한다.
- **E01 — 등록 조회:** WHEN 사용자가 새 공고를 다시 열면, 서비스 shall 저장한 상세 내용을 표시한다.
- **E01 — 수정 보존:** WHEN 사용자가 공고 기본 정보를 수정하면, 서비스 shall 새로고침과 재로그인 뒤 수정값을 표시한다.
- **E01 — 삭제:** WHEN 사용자가 삭제를 확인하면, 서비스 shall 공고와 연결 기록을 지운다.
- **E01 — 삭제 재조회:** WHEN 사용자가 삭제한 공고를 다시 열면, 서비스 shall 해당 공고를 찾을 수 없다고 표시한다.
- **E01 — 저장 실패 복구:** IF 공고 변경 저장이 실패하면 THEN 화면 shall 임시 변경을 되돌린다.
- **E01 — 저장 실패 안내:** IF 공고 변경 저장이 실패하면 THEN 화면 shall 한국어 오류와 재시도 방법을 표시한다.
- **E01 — 버전 충돌 보호:** IF 이전 버전의 변경을 저장하면 THEN 화면 shall 최신 서버 기록을 표시한다.
- **E01 — 버전 충돌 안내:** IF 이전 버전의 변경을 저장하면 THEN 화면 shall 충돌을 한국어로 안내한다.

## Invariants & Boundaries

- Binding invariants: INV-5 — 한국어 문구, INV-7 — 사용자별 접근, INV-8 — 비인증 접근 차단.
- 같은 회사·직무·URL의 공고도 등록할 수 있다(아키텍처 AD-6).

## Verification

| 사례 | 기대 결과 | 현재 근거 / 남은 확인 |
| --- | --- | --- |
| A 계정에서 등록·수정 후 새로고침·재로그인 | 수정값 유지 | 2026-12-23 브라우저 검증 완료 |
| A·B 계정에서 공고 삭제 후 재조회 | 각 계정 기록과 연결 기록 삭제 | 2026-12-23 브라우저 목록·상세 확인; 연결 기록 삭제는 API 통합 테스트 포함 |
| 저장 요청 실패를 유도하고 재시도 | 임시 변경 복구와 한국어 오류 | Playwright에서 503 응답을 제어해 복구·재시도 확인 (`apps/web/e2e/auth-and-save.spec.ts`) |
| 서로 다른 두 화면에서 이전 버전으로 저장 | 최신 기록 보호와 충돌 안내 | 서버 409 통합 테스트 완료; Playwright에서 409 응답을 제어해 최신 기록 표시·충돌 안내 확인. 두 화면의 실제 동시 편집은 미검증 |

Verify: 공고를 등록·수정·삭제하고 새로고침해 결과를 확인한 뒤, 저장 실패와 버전 충돌을 재현해 복구 화면을 확인한다.

## References

- parent — _bmad-output/initiative-core-records/initiative-core-records.md
- tracking — _bmad-output/prd-job-tracker/TRACKING.md, E01 및 2026-12-23 브라우저 검증
- evidence — _bmad-output/plan-backend-foundation.md, Verification 및 Review Triage Log
- architecture — _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md, AD-6·AD-8·AD-9
- design — DESIGN.md, 한국어 문구와 저장 상태
