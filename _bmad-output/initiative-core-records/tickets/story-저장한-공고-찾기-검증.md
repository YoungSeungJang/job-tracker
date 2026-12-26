---
id: 5
type: story
title: "저장한 공고 찾기 검증"
parent: initiative-core-records
covers: [E05]
invariants: [INV-5, INV-6, INV-7]
context: [DESIGN.md, _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md]
after: []
refined: true
hitl: false
risk: low
---

# 저장한 공고 찾기 검증

## Description

검색·상태 및 결과 필터·정렬로 내 공고를 찾고 상세로 이동할 수 있는지 확인한다. 선택한 조회 조건은 URL에 남는다.

## Requirements

- **E05 — 검색:** WHEN 사용자가 회사명이나 직무를 검색하면, 서비스 shall 일치하는 내 공고를 표시한다.
- **E05 — 필터:** WHEN 사용자가 지원 상태와 전형 결과 조건을 선택하면, 서비스 shall 두 조건을 만족하는 공고만 표시한다.
- **E05 — 정렬:** WHEN 사용자가 정렬 기준을 바꾸면, 서비스 shall 선택한 기준으로 공고 순서를 표시한다.
- **E05 — URL 유지:** WHEN 사용자가 조회 조건을 선택한 뒤 새로고침하면, 서비스 shall URL의 검색·필터·정렬 조건을 복원한다.
- **E05 — 상세 이동:** WHEN 사용자가 결과의 공고를 선택하면, 서비스 shall 해당 계정의 공고 상세를 표시한다.
- **E05 — 결과 없음:** IF 일치하는 공고가 없으면 THEN 화면 shall 결과가 없다는 안내를 표시한다.

## Invariants & Boundaries

- Binding invariants: INV-5 — 한국어 문구, INV-6 — 상태 식별, INV-7 — 사용자별 접근.
- 공고 수가 늘어난 뒤의 서버 측 검색 전환 시점은 이번 검증에서 결정하지 않는다.

## Verification

| 사례 | 기대 결과 | 현재 근거 / 남은 확인 |
| --- | --- | --- |
| 회사명·직무 검색 및 상태·결과 필터 조합 | 내 공고 중 조건에 맞는 목록 | 프로토타입 동작 확인; 서버 연결 후 브라우저 재검증 필요 |
| 정렬 변경 후 새로고침 | 순서와 URL 조건 유지 | 프로토타입 동작 확인; 서버 연결 후 브라우저 재검증 필요 |
| 결과 없음과 검색 결과 상세 이동 | 빈 결과 안내 또는 선택한 공고 상세 | 서버 연결 후 브라우저 재검증 필요 |

Verify: 서로 다른 상태·전형 결과의 공고를 저장하고 검색·필터·정렬·새로고침·상세 이동을 순서대로 확인한다.

## References

- parent — _bmad-output/initiative-core-records/initiative-core-records.md
- tracking — _bmad-output/prd-job-tracker/TRACKING.md, E05
- prototype — _bmad-output/plan-application-prototype.md, 검증
- architecture — _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md, 데이터와 API 경계
- design — DESIGN.md, 지원 현황
