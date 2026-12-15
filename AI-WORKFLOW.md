# AI 개발 환경

## 설치
- BMad Core Tools / Method 7.2.1: `.agents/skills/` (Codex 프로젝트 범위)
- AI Design Skills: `landing-page-design`, `figma-designer` (같은 경로)
- BMad 실행 도구: Homebrew `uv`
- BMad 초기화 완료: `_bmad/config.toml`에 `DESIGN.md`, `monorepo` 저장. 프로젝트 이름은 `job-tracker`, 산출물 경로는 `_bmad-output/`.
- 공식 저장소: https://github.com/bmad-code-org/BMAD-METHOD 및 https://github.com/elayadesign/ai-design-skills

## 사용
Codex에서 이 프로젝트 폴더를 열어 사용한다. 현재 대화는 `/`에서 시작했으므로 프로젝트를 작업 폴더로 여는 것을 권장한다.

요청 예시:
- `bmad setup 상태를 확인해줘`
- `bmad-agent-pm으로 취준 현황 관리 MVP의 요구사항을 정리해줘`
- `bmad-agent-ux-designer와 landing-page-design을 사용해 전체 현황 화면을 설계해줘`
- `bmad-agent-architect로 지원 상태와 전형 결과의 데이터 모델을 설계해줘`

역할과 범위는 AGENTS.md, 디자인 기준은 DESIGN.md를 참고한다.

## Claude Code와 함께 사용
- `.claude/skills/`의 28개 링크가 `.agents/skills/` 원본을 공유한다. 디자인 스킬도 포함한다.
- `CLAUDE.md`는 `AGENTS.md`와 `DESIGN.md`를 가져오므로 같은 제품 범위와 디자인 기준을 읽는다.
- VS Code에서 `job-tracker` 폴더를 열고 Claude Code의 새 세션을 시작한다.
- `/bmad`, `/bmad-agent-dev`, `/landing-page-design`으로 호출하거나 자연어로 역할과 스킬을 지정한다.
- 예: `bmad-agent-dev와 landing-page-design을 사용해서 공고 등록 기능을 구현해줘. AGENTS.md와 기존 기획 산출물을 먼저 확인해줘.`
- 도구를 바꿀 때 관련 요구사항, 작업 상태, 검증 결과를 `_bmad-output/`에 남겨 다음 세션에서 읽도록 한다. 대화 내용 자체는 자동 공유되지 않는다.
- 두 도구를 동시에 쓸 때에는 같은 파일을 동시에 수정하지 않도록 담당 기능을 나눈다.
- Figma 작업에는 별도 Figma 연결과 권한이 필요하다. Claude 웹 채팅은 로컬 프로젝트 스킬을 자동으로 읽지 않는다.
- 공식 문서: https://code.claude.com/docs/en/skills 및 https://code.claude.com/docs/en/memory

### 검증 결과
- BMad 공식 status: `current: true`, 미응답 설정과 누락 의존성 없음.
- Claude 공유 스킬 링크 28개와 지침 파일 import 경로 검증 통과.
- VS Code 확장에 포함된 Claude Code 2.1.332 실행 및 doctor 확인. API와 로그인 서버 HTTP 200.
- 실제 모델에 기능 구현을 요청하는 테스트는 수행하지 않았다.
- 기존 터미널 설치에는 `~/.local/bin/claude` 누락과 설치 방식 불일치 경고가 있다. VS Code 내장 실행 파일은 동작한다. 터미널 CLI를 사용하려면 별도로 설치 복구가 필요하다.

## 유지보수
프로젝트 디렉터리에서 실행:

```sh
npx bmad-method status
npx bmad-method update --no-telemetry
```

디자인 스킬은 skill-installer로 받은 파일이다. BMad의 `skills-lock.json`과 별도로 관리되므로 업데이트 시 공식 저장소와 비교한다.
