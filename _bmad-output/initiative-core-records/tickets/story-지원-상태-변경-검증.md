---
id: 3
type: story
title: "지원 상태 변경 검증"
parent: initiative-core-records
covers: [E02]
invariants: [INV-1, INV-2, INV-5, INV-6, INV-7]
context: [DESIGN.md, _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md]
after: []
refined: true
hitl: false
risk: medium
---

# 지원 상태 변경 검증

## Description

지원 예정·지원 중·종료 변경이 목록과 상세에 반영되고 서버에 유지되는지 확인한다. 전형 결과는 그대로 둔다.

## Requirements

- **E02 — 목록 상태:** WHEN 사용자가 공고의 지원 상태를 바꾸면, 목록 shall 변경한 상태를 표시한다.
- **E02 — 상세 상태:** WHEN 사용자가 공고 상세를 열면, 상세 화면 shall 서버에 저장된 지원 상태를 표시한다.
- **E02 — 저장 보존:** WHEN 사용자가 상태 변경 뒤 새로고침하면, 서비스 shall 서버에 저장한 지원 상태를 표시한다.
- **E02 — 결과 독립:** WHEN 사용자가 지원 상태를 바꾸면, 서비스 shall 기존 전형 결과를 유지한다.
- **E02 — 변경 수단:** WHEN 사용자가 카드 메뉴나 끌어서 상태를 옮기면, 서비스 shall 같은 지원 상태 변경을 적용한다.

## Invariants & Boundaries

- Binding invariants: INV-1 — 상태 분리, INV-2 — 지원 상태, INV-5 — 한국어 문구, INV-6 — 상태 식별, INV-7 — 사용자별 접근.
- 종료 사유·재개 정책은 이전 PRD의 미결정 사항으로 남겨 둔다.

## Verification

| 사례 | 기대 결과 | 현재 근거 / 남은 확인 |
| --- | --- | --- |
| 카드 메뉴로 지원 예정→지원 중 변경 | 목록·상세·새로고침에서 지원 중 | 서버 연결 후 브라우저 재검증 필요 |
| 넓은 화면에서 카드 끌어서 상태 이동 | 같은 상태 변경, 기존 전형 결과 유지 | 프로토타입 동작 확인; 서버 연결 후 재검증 필요 |
| 상세에서 종료 선택 | 목록의 종료 열과 상세에 종료 표시 | 서버 연결 후 브라우저 재검증 필요 |

Verify: 결과가 기록된 공고를 메뉴와 끌기로 옮기고 새로고침한 뒤 상태와 결과가 각각 유지되는지 확인한다.

## References

- parent — _bmad-output/initiative-core-records/initiative-core-records.md
- tracking — _bmad-output/prd-job-tracker/TRACKING.md, E02
- prototype — _bmad-output/plan-application-prototype.md, 검증
- architecture — _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md, AD-3
- design — DESIGN.md, 지원 현황
