---
id: 1
type: story
title: "개발용 계정으로 개인 기록 접근 검증"
parent: initiative-core-records
covers: [E06]
invariants: [INV-5, INV-7, INV-8]
context: [DESIGN.md, _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md]
after: []
refined: true
hitl: false
risk: high
---

# 개발용 계정으로 개인 기록 접근 검증

## Description

두 개발용 계정의 기록과 세션이 분리되는지 확인한다. 실제 구글·카카오 로그인은 보류 상태로 남긴다.

## Requirements

- **E06 — 비인증 요청:** WHEN 사용자의 세션이 없으면, 서비스 shall 개인 기록 요청을 거부한다.
- **E06 — 로그인 화면:** WHEN 사용자의 세션이 없으면, 화면 shall 로그인 안내를 표시한다.
- **E06 — 계정별 목록:** WHEN 개발용 계정 B가 로그인하면, 서비스 shall 계정 A의 공고를 B의 목록에서 제외한다.
- **E06 — 직접 주소 접근:** IF 계정 B가 계정 A의 공고 주소를 열면 THEN 서비스 shall 해당 공고 내용을 표시하지 않는다.
- **E06 — 로그아웃:** WHEN 사용자가 로그아웃하면, 서비스 shall 세션을 폐기한다.
- **E06 — 로그아웃 후 접근:** IF 폐기된 세션으로 개인 기록을 요청하면 THEN 서비스 shall 요청을 거부한다.
- **E06 — 세션 만료:** IF 세션이 만료되면 THEN 화면 shall 한국어 재로그인 안내를 표시한다.

## Invariants & Boundaries

- Binding invariants: INV-5 — 한국어 문구, INV-7 — 사용자별 접근, INV-8 — 비인증 접근 차단.
- 실제 구글·카카오 OAuth 로그인 검증은 자격 증명 준비 전까지 보류한다.

## Verification

| 사례 | 기대 결과 | 현재 근거 / 남은 확인 |
| --- | --- | --- |
| 비인증 목록·상세 API 요청 | 개인 기록 접근 거부 | API 통합 테스트 20개 묶음에 포함; 브라우저 로그인 화면 확인 |
| 개발용 계정 A·B로 목록과 직접 상세 주소 확인 | 타 계정의 공고가 보이지 않음 | 2026-12-23 두 계정 브라우저 검증 완료 |
| A·B에서 로그아웃 후 개인 기록 요청 | 세션 폐기, 로그인 화면으로 이동 | 2026-12-23 브라우저 로그아웃 확인; API 통합 테스트 포함 |
| 만료된 세션으로 화면 재진입 | 한국어 만료 안내와 재로그인 | Playwright에서 저장 요청의 401 응답을 제어해 로그인 안내 확인 (`apps/web/e2e/auth-and-save.spec.ts`). 실제 24시간 경과 후 재진입은 미검증 |

Verify: 두 개발용 계정으로 목록과 타 계정 상세 주소를 확인하고, 로그아웃 뒤 기존 주소를 다시 열어 접근 차단을 확인한다.

## References

- parent — _bmad-output/initiative-core-records/initiative-core-records.md
- tracking — _bmad-output/prd-job-tracker/TRACKING.md, E06 및 2026-12-23 브라우저 검증
- evidence — _bmad-output/plan-backend-foundation.md, Verification
- architecture — _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md, AD-2 및 AD-6
- design — DESIGN.md, 한국어 문구와 상태 표시

## Notes

- Parked: 구글·카카오 실로그인은 제공자 자격 증명과 콜백 설정 후 별도 검증한다. 이 티켓만으로 E06 전체를 완료로 표시하지 않는다.
- Decision: 개인정보 접근 위험이 높으므로 브라우저의 직접 주소 접근 확인에 더해 API의 타 계정 조회·수정·삭제 차단을 확인한다.
