# Deferred work

- source_plan: `_bmad-output/plan-backend-foundation.md`
  summary: 화면 쪽 401→로그인 화면, 409→최신 기록 교체·안내, 저장 실패 되돌리기를 자동 테스트로 확인한다.
  evidence: API 통합 테스트는 서버 기대 결과만 확인한다. 화면 테스트 도구가 AGENTS.md에서 미정이라 화면 동작은 코드 검토·curl·SSR 확인뿐이다. 도구를 정하면 `apps/web/src/data/postings.ts`의 PostingSync부터 테스트하면 된다.
  tickets: [개발용 계정 검증](initiative-core-records/tickets/story-개발용-계정으로-개인-기록-접근-검증.md), [공고 저장 검증](initiative-core-records/tickets/story-공고-저장-흐름-검증.md)

## 완료

- 2026-12-24: AGENTS.md의 인증 방식 모순을 Tech stack의 확정 내용에 맞춰 바로잡았다. 출처: `_bmad-output/plan-backend-foundation.md` 검토 기록 9번.
