---
id: 4
type: story
title: "전형과 결과 검증"
parent: initiative-core-records
covers: [E03]
invariants: [INV-1, INV-3, INV-4, INV-5, INV-6, INV-7]
context: [DESIGN.md, _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md]
after: []
refined: true
hitl: false
risk: medium
---

# 전형과 결과 검증

## Description

공고별 전형의 추가·수정·재정렬·삭제와 결과 기록을 확인한다. 탈락 결과를 저장해도 지원 상태는 자동으로 끝나지 않는다.

## Requirements

- **E03 — 전형 추가:** WHEN 사용자가 공고에 전형을 추가하면, 서비스 shall 이름과 일정을 해당 공고에 저장한다.
- **E03 — 전형 편집:** WHEN 사용자가 전형의 이름·일정을 수정하면, 서비스 shall 변경값을 저장한다.
- **E03 — 순서 변경:** WHEN 사용자가 전형을 옮기면, 서비스 shall 바뀐 순서를 저장한다.
- **E03 — 결과 기록:** WHEN 사용자가 전형 결과를 선택하면, 서비스 shall 해당 전형의 결과를 저장한다.
- **E03 — 결과 표시:** WHEN 사용자가 저장된 전형을 열면, 화면 shall 결과를 글자로 표시한다.
- **E03 — 상태 독립:** WHEN 사용자가 전형을 탈락으로 기록하면, 서비스 shall 지원 상태를 자동으로 종료하지 않는다.
- **E03 — 전형 삭제:** WHEN 사용자가 전형 삭제를 확인하면, 서비스 shall 해당 전형을 목록에서 제거한다.

## Invariants & Boundaries

- Binding invariants: INV-1 — 상태 분리, INV-3 — 전형 결과, INV-4 — 전형 구성, INV-5 — 한국어 문구, INV-6 — 상태 식별, INV-7 — 사용자별 접근.
- 병렬 전형과 지원 종료 정책의 확대는 이전 PRD의 미결정 범위로 남겨 둔다.

## Verification

| 사례 | 기대 결과 | 현재 근거 / 남은 확인 |
| --- | --- | --- |
| 전형 추가·이름/일정 수정·재정렬·삭제 | 새로고침 후 구성과 순서 유지 | 프로토타입 동작 확인; 서버 연결 후 브라우저 재검증 필요 |
| 결과를 대기→합격→탈락으로 변경 | 선택한 결과가 글자로 보이고 재조회 후 유지 | 서버 연결 후 브라우저 재검증 필요 |
| 지원 중 공고의 전형을 탈락으로 변경 | 지원 상태는 지원 중 유지 | 서버 통합 테스트 완료; 브라우저 재검증 필요 |

Verify: 한 공고에서 전형을 추가·편집·재정렬·삭제하고 탈락 결과를 기록한 뒤 새로고침해 구성·결과·지원 상태를 확인한다.

## References

- parent — _bmad-output/initiative-core-records/initiative-core-records.md
- tracking — _bmad-output/prd-job-tracker/TRACKING.md, E03
- prototype — _bmad-output/plan-application-prototype.md, 검증
- architecture — _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md, AD-3
- design — DESIGN.md, 지원 현황
