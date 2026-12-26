---
id: 6
type: story
title: "공고별 준비·질문 기록 검증"
parent: initiative-core-records
covers: [E10]
invariants: [INV-5, INV-7, INV-8]
context: [DESIGN.md, _bmad-output/brief-job-tracker/brief-job-tracker.md, _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md]
after: []
refined: true
hitl: false
risk: medium
---

# 공고별 준비·질문 기록 검증

## Description

공고 요건과 내 경험, 예상 질문, 면접별 실제 질문을 기록해 다시 찾을 수 있는지 확인한다. 새 준비 계획 기능은 포함하지 않는다.

## Requirements

- **E10 — 공고 요건:** WHEN 사용자가 공고 요건을 기록하면, 서비스 shall 해당 공고에 요건을 저장한다.
- **E10 — 내 경험:** WHEN 사용자가 요건에 연결할 경험을 기록하면, 서비스 shall 요건과 경험 메모를 함께 저장한다.
- **E10 — 예상 질문:** WHEN 사용자가 예상 면접 질문을 기록하면, 서비스 shall 해당 공고에 질문을 저장한다.
- **E10 — 실제 질문:** WHEN 사용자가 면접 회차에 실제 질문을 기록하면, 서비스 shall 해당 회차에 질문을 저장한다.
- **E10 — 재조회:** WHEN 사용자가 새로고침이나 재로그인 뒤 공고를 열면, 서비스 shall 저장된 준비·질문 기록을 표시한다.
- **E10 — 계정 분리:** IF 다른 계정이 해당 공고를 열면 THEN 서비스 shall 준비·질문 기록을 표시하지 않는다.

## Invariants & Boundaries

- Binding invariants: INV-5 — 한국어 문구, INV-7 — 사용자별 접근, INV-8 — 비인증 접근 차단.
- 할 일·목표일·진행을 가진 서류·학습·면접 준비 계획(E07~E09)은 이 티켓의 범위가 아니다.

## Verification

| 사례 | 기대 결과 | 현재 근거 / 남은 확인 |
| --- | --- | --- |
| 공고 요건과 내 경험 메모 저장 | 해당 공고에서 연결된 기록 재조회 | 프로토타입 동작 확인; 서버 연결 후 브라우저 재검증 필요 |
| 예상 질문과 면접 회차별 실제 질문 저장 | 공고·면접 회차에서 각각 재조회 | 프로토타입 동작 확인; 서버 연결 후 브라우저 재검증 필요 |
| 새로고침·재로그인·다른 계정 직접 주소 접근 | 내 기록만 유지·표시 | API 사용자 소유권 테스트 포함; 브라우저 재검증 필요 |

Verify: 공고 하나에 요건·경험·예상 질문·실제 질문을 저장하고 새로고침·재로그인·다른 계정 접근으로 결과를 확인한다.

## References

- parent — _bmad-output/initiative-core-records/initiative-core-records.md
- brief — _bmad-output/brief-job-tracker/brief-job-tracker.md, 공고를 중심으로 이어지는 사용자 흐름
- evidence — _bmad-output/plan-application-prototype.md, 검증
- architecture — _bmad-output/arch-backend-job-tracker/arch-backend-job-tracker.md, 데이터와 API 경계
- design — DESIGN.md, 한국어 문구와 개인 기록
