# Deferred work

## 완료

- 2026-12-24: AGENTS.md의 인증 방식 모순을 Tech stack의 확정 내용에 맞춰 바로잡았다. 출처: `_bmad-output/plan-backend-foundation.md` 검토 기록 9번.
- 2026-12-26: Playwright에서 저장 요청의 401·409·503 응답을 제어해 로그인 안내, 최신 기록 교체·충돌 안내, 저장 실패 복구·재시도를 브라우저에서 확인했다. `pnpm test:e2e` 3개 테스트 2회 통과. 실제 세션 시간 경과와 동시 편집은 이 테스트의 범위가 아니다. 출처: `apps/web/e2e/auth-and-save.spec.ts`, E06·E01 티켓.
