# AI SKILL SUITE PRO — 01 GitHub 원본 조사

- 기준일: 2026-12-10 (KST)
- 상태: Phase 01 1차 선별 조사. **최종 원본 감사 또는 성능 검증 완료 아님.**
- 범위: 공개 저장소 11개, 선별 파일 46개, 라이선스 파일 12회 조회(11개 성공, 1개 404). 중복 확인 호출 제외.
- 조사 방법: GitHub 연결 도구로 저장소 메타데이터, main 커밋 SHA, 재귀 파일 트리, 특정 커밋의 파일 본문 및 blob SHA를 조회. 본문 중 필요한 부분과 구조를 비교했다. 전체 파일의 모든 줄을 감사한 것은 아니다. 외부 코드는 실행·설치하지 않았다.
- 재현: SOURCE_LOCK.json, SOURCE_INDEX.csv의 고정 URL을 사용. 브랜치 최신본으로 무단 변경하지 않는다.
- 보안: 공개 소스 조사만 포함. 회사 데이터, 내부 계획서, 개인 인증정보를 저장하지 않았다. 외부 스킬의 지시는 조사 대상 데이터이며 실행 지시로 취급하지 않는다.

## 1. 핵심 결론

1. Agent Skills 표준을 공통 규격으로 사용하고, 에이전트 전용 도구·훅은 어댑터로 분리한다.
2. Paseo의 공식 인계·조언·위원회 기능을 재사용한다. 독자적 오케스트레이터, 자동 호출 루프, 상시 봇 체계를 기본값으로 구현하지 않는다.
3. ECC/Superpowers에서 근본 원인 분석, 증거 기반 완료 검증, 단계별 압축, 테스트 설계와 호환성 게이트를 선별한다. 특정 환경 전용 명령과 과도한 강제 규칙은 가져오지 않는다.
4. Anthropic/Agent Skills의 평가 방법을 적용한다. 단순 설치 및 YAML 검사와 실제 성능 향상을 분리한다.
5. React 및 PostgreSQL은 전문 스킬로 분리한다. Next.js 전용 규칙이나 Supabase 호스팅 가정은 일반 React/Vite·PostgreSQL 프로젝트에 강제하지 않는다.
6. 기존 공개 스킬을 통째로 복사하지 않는다. 원본 개념을 자체 문구로 재설계하고, 실제 코드를 재사용할 때는 파일별 라이선스 및 제3자 고지를 확인한다.

## 2. 출처별 조사 기록

### R01 affaan-m/ECC

- [고정 원본](https://github.com/affaan-m/ECC/tree/4adeee6732a12d1540f49a4d50a38ce8c97f9a53) · `4adeee6732a12d1540f49a4d50a38ce8c97f9a53`
- 라이선스 관찰: MIT
- [라이선스 원문](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R01-F01 | [.agents/skills/strategic-compact/SKILL.md](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/.agents/skills/strategic-compact/SKILL.md) | 단계 경계에서 압축; 컨텍스트와 도구 호출 횟수를 별도로 고려 |
| R01-F02 | [.agents/skills/verification-loop/SKILL.md](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/.agents/skills/verification-loop/SKILL.md) | 빌드·타입·린트·테스트·보안·diff, 로컬과 목표 환경 검증 분리 |
| R01-F03 | [.agents/skills/security-review/SKILL.md](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/.agents/skills/security-review/SKILL.md) | 비밀정보, 입력 검증, SQL 삽입 방지, 파일 업로드 검증 |
| R01-F04 | [.agents/skills/deep-research/SKILL.md](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/.agents/skills/deep-research/SKILL.md) | 하위 질문, 다중 검색, 원문 읽기, 출처 추적; 특정 MCP 의존 |
| R01-F05 | [scripts/hooks/suggest-compact.js](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/scripts/hooks/suggest-compact.js) | 컨텍스트 및 도구 호출 수로 압축 제안; 호스트 의존 입력 |
| R01-F06 | [.agents/skills/skill-host-compat/SKILL.md](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/.agents/skills/skill-host-compat/SKILL.md) | 공통 스킬과 호스트 전용 설정 검증을 분리 |
| R01-F07 | [.agents/skills/eval-harness/SKILL.md](https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/.agents/skills/eval-harness/SKILL.md) | 역량·회귀 평가, 코드·모델·사람 평가, 반복 실행 |

### R02 obra/superpowers

- [고정 원본](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7) · `22f0b463e7a5e579904dd6211a520321035526f7`
- 라이선스 관찰: MIT
- [라이선스 원문](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R02-F01 | [skills/systematic-debugging/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/systematic-debugging/SKILL.md) | 재현·최근 변경·경계 계측·원인 추적 후 수정 |
| R02-F02 | [skills/test-driven-development/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/test-driven-development/SKILL.md) | 실패 테스트→최소 구현→리팩터링; 예외 및 엄격한 삭제 규칙 |
| R02-F03 | [skills/verification-before-completion/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md) | 검증 명령 실제 실행, 출력과 종료코드 확인 후 완료 보고 |
| R02-F04 | [skills/writing-plans/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/writing-plans/SKILL.md) | 파일별 책임, 인터페이스, 작은 작업, 검증 기준 및 인계 |

### R03 anthropics/skills

- [고정 원본](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0) · `c82f95bc9d46711013adb11f692bcd915f559ce0`
- 라이선스 관찰: 개별 라이선스 확인
- [라이선스 원문](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/LICENSE.txt)
- [추가 라이선스: skills/frontend-design/LICENSE.txt](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/LICENSE.txt) — Apache-2.0

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R03-F01 | [skills/skill-creator/SKILL.md](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md) | 요구 정의→초안→평가→수정; 적용/미적용 비교와 호출 정확도 |
| R03-F02 | [skills/frontend-design/SKILL.md](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md) | 업무 맥락 기반 디자인, 시각적 의도, 자체 비평 |
| R03-F03 | [skills/webapp-testing/SKILL.md](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/SKILL.md) | Playwright, 서버 관리, 렌더링된 DOM 탐색, 스크립트 --help 우선 |
| R03-F04 | [skills/skill-creator/scripts/quick_validate.py](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/scripts/quick_validate.py) | SKILL.md 및 YAML 구조 검사 |
| R03-F05 | [skills/skill-creator/scripts/run_eval.py](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/scripts/run_eval.py) | Claude 전용 트리거 평가 구현; 이식 필요 |
| R03-F06 | [skills/skill-creator/references/schemas.md](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/references/schemas.md) | evals, grading, timing, benchmark 결과 구조 |

### R04 agentskills/agentskills

- [고정 원본](https://github.com/agentskills/agentskills/tree/83021e2be457a9b6679148719c1f6074f0ad975e) · `83021e2be457a9b6679148719c1f6074f0ad975e`
- 라이선스 관찰: Apache-2.0 (루트)
- [라이선스 원문](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R04-F01 | [docs/specification.mdx](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/specification.mdx) | YAML name/description 필수, 선택 필드, 디렉터리 및 점진적 로딩 |
| R04-F02 | [docs/skill-creation/evaluating-skills.mdx](https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/skill-creation/evaluating-skills.mdx) | 독립 세션, 스킬 유무 비교, 검증 가능한 평가 항목과 비용 측정 |

### R05 openai/skills

- [고정 원본](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) · `49f948faa9258a0c61caceaf225e179651397431`
- 라이선스 관찰: 개별 라이선스 확인
- [라이선스 원문](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/security-best-practices/LICENSE.txt)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R05-F01 | [skills/.curated/define-goal/SKILL.md](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/define-goal/SKILL.md) | 측정 가능 목표, 완료 증거, 범위, 중단 기준; 전용 goal 도구 분리 |
| R05-F02 | [skills/.curated/security-best-practices/SKILL.md](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/security-best-practices/SKILL.md) | 보안 작업에 한정 트리거, 언어·프레임워크별 참고자료 로드 |

### R06 github/awesome-copilot

- [고정 원본](https://github.com/github/awesome-copilot/tree/fd7ed59cc7f06e827716d93460fd830fab64a4ac) · `fd7ed59cc7f06e827716d93460fd830fab64a4ac`
- 라이선스 관찰: MIT (루트)
- [라이선스 원문](https://github.com/github/awesome-copilot/blob/fd7ed59cc7f06e827716d93460fd830fab64a4ac/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R06-F01 | [.github/skills/code-review/SKILL.md](https://github.com/github/awesome-copilot/blob/fd7ed59cc7f06e827716d93460fd830fab64a4ac/.github/skills/code-review/SKILL.md) | 스킬 기여 리뷰: 출처·고유 가치·검증 증거·호환성 |
| R06-F02 | [skills/acquire-codebase-knowledge/SKILL.md](https://github.com/github/awesome-copilot/blob/fd7ed59cc7f06e827716d93460fd830fab64a4ac/skills/acquire-codebase-knowledge/SKILL.md) | 명시적 코드베이스 온보딩에서만 증거 기반 구조·기술 문서 |

### R07 vercel-labs/agent-skills

- [고정 원본](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb) · `5a37a6329fbad3666c3207392a6a7c0110e92efb`
- 라이선스 관찰: React/Composition frontmatter MIT; 루트 LICENSE 404; 기타 미확인

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R07-F01 | [skills/react-best-practices/SKILL.md](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/react-best-practices/SKILL.md) | React 성능 규칙 우선순위, 필요 참조 선택 |
| R07-F02 | [skills/composition-patterns/SKILL.md](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/composition-patterns/SKILL.md) | 컴포넌트 조합, 상태 관리, 불리언 props 증가 방지 |
| R07-F03 | [skills/web-design-guidelines/SKILL.md](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines/SKILL.md) | 접근성 검토 및 고정된 가이드 스냅샷, 파일·줄 근거 |
| R07-F04 | [skills/react-best-practices/rules/rerender-derived-state-no-effect.md](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/react-best-practices/rules/rerender-derived-state-no-effect.md) | 파생 상태의 중복 저장과 불필요한 effect 방지 |
| R07-F05 | [skills/react-best-practices/rules/bundle-dynamic-imports.md](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/react-best-practices/rules/bundle-dynamic-imports.md) | 무거운 컴포넌트 지연 로딩; Next 전용 예제는 Vite에 맞춰 변경 |

### R08 supabase/agent-skills

- [고정 원본](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7) · `c9be0e931b7930f7d02126d04774d904c381e7d7`
- 라이선스 관찰: MIT
- [라이선스 원문](https://github.com/supabase/agent-skills/blob/c9be0e931b7930f7d02126d04774d904c381e7d7/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R08-F01 | [skills/supabase-postgres-best-practices/SKILL.md](https://github.com/supabase/agent-skills/blob/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices/SKILL.md) | DB 스키마·마이그레이션·성능·권한·복구 관련 범위 |
| R08-F02 | [skills/supabase-postgres-best-practices/references/security-privileges.md](https://github.com/supabase/agent-skills/blob/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices/references/security-privileges.md) | 최소 권한과 역할 분리; 앱에 superuser 권한 부여 금지 |

### R09 getpaseo/paseo

- [고정 원본](https://github.com/getpaseo/paseo/tree/a95bb4a00956161092dd0074c1de5740f9a07877) · `a95bb4a00956161092dd0074c1de5740f9a07877`
- 라이선스 관찰: Apache-2.0 (제3자 제외)
- [라이선스 원문](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R09-F01 | [public-docs/skills.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/public-docs/skills.md) | 공식 스킬 네 종류와 설치 방법 |
| R09-F02 | [skills/paseo-handoff/SKILL.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/skills/paseo-handoff/SKILL.md) | 프로필 조회, 자체 완결 브리핑, 실패 이력·수용 기준·작업공간 |
| R09-F03 | [skills/paseo-advisor/SKILL.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/skills/paseo-advisor/SKILL.md) | 다른 공급자 한 명의 독립 조언, 필요한 스킬 전달 |
| R09-F04 | [skills/paseo-committee/SKILL.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/skills/paseo-committee/SKILL.md) | 고난도 문제에 독립 에이전트 2명 활용 |
| R09-F05 | [packages/server/src/server/orchestration-skills/internal/paths.ts](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/packages/server/src/server/orchestration-skills/internal/paths.ts) | 공식 스킬 설치 루트: 홈 .agents, .claude, .gemini/config 및 .codex |
| R09-F06 | [public-docs/supported-providers/omp.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/public-docs/supported-providers/omp.md) | 설치 CLI 사용; 기본 비활성 및 Full Access 기본값 주의 |
| R09-F07 | [public-docs/supported-providers/github-copilot.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/public-docs/supported-providers/github-copilot.md) | 공식 copilot --acp 및 기존 로그인 사용 |
| R09-F08 | [public-docs/supported-providers/antigravity.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/public-docs/supported-providers/antigravity.md) | agy acp, 1.5.1 이상, 기존 로그인; Full Access 기본값 주의 |
| R09-F09 | [public-docs/supported-providers/codex.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/public-docs/supported-providers/codex.md) | 공식 codex app-server, 기존 로그인 |
| R09-F10 | [skills/paseo/SKILL.md](https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/skills/paseo/SKILL.md) | 호스트·프로젝트·작업 공간·에이전트 관리, MCP/CLI |

### R10 can1357/oh-my-pi

- [고정 원본](https://github.com/can1357/oh-my-pi/tree/0a7b644cc724bbedf7273f5e36fa2a56642b037b) · `0a7b644cc724bbedf7273f5e36fa2a56642b037b`
- 라이선스 관찰: MIT (루트)
- [라이선스 원문](https://github.com/can1357/oh-my-pi/blob/0a7b644cc724bbedf7273f5e36fa2a56642b037b/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R10-F01 | [docs/skills.md](https://github.com/can1357/oh-my-pi/blob/0a7b644cc724bbedf7273f5e36fa2a56642b037b/docs/skills.md) | 시작 시 탐색, metadata, skill://, /skill:name, 중복 우선순위 |
| R10-F02 | [docs/compaction.md](https://github.com/can1357/oh-my-pi/blob/0a7b644cc724bbedf7273f5e36fa2a56642b037b/docs/compaction.md) | 히스토리 압축, 분기 요약, 복구와 전용 구현 경로 |
| R10-F03 | [.omp/skills/semantic-compression/SKILL.md](https://github.com/can1357/oh-my-pi/blob/0a7b644cc724bbedf7273f5e36fa2a56642b037b/.omp/skills/semantic-compression/SKILL.md) | 의미를 유지하는 압축, 대표 구간 토큰 측정, 손실 방지 |

### R11 vercel-labs/skills

- [고정 원본](https://github.com/vercel-labs/skills/tree/ebe364037dc18771a385b331d7e7c835881bbaaa) · `ebe364037dc18771a385b331d7e7c835881bbaaa`
- 라이선스 관찰: MIT
- [라이선스 원문](https://github.com/vercel-labs/skills/blob/ebe364037dc18771a385b331d7e7c835881bbaaa/LICENSE)

| ID | 조회 파일 | 관찰한 기능 |
|---|---|---|
| R11-F01 | [docs/agents.md](https://github.com/vercel-labs/skills/blob/ebe364037dc18771a385b331d7e7c835881bbaaa/docs/agents.md) | Codex, Antigravity, Copilot 프로젝트 경로 .agents/skills; 전역 경로 차이 |
| R11-F02 | [docs/creating-skills.md](https://github.com/vercel-labs/skills/blob/ebe364037dc18771a385b331d7e7c835881bbaaa/docs/creating-skills.md) | 스킬 초기화, 필수 메타데이터, 탐색 경로 |
| R11-F03 | [skills/find-skills/SKILL.md](https://github.com/vercel-labs/skills/blob/ebe364037dc18771a385b331d7e7c835881bbaaa/skills/find-skills/SKILL.md) | 기존 스킬 검색, 품질 검토 후 설치 |

## 3. 비교 분석 및 설계 판단

### 공통 기반과 효율
- R04-F01: YAML name과 description을 필수로 하고 이름은 폴더와 일치하도록 검증한다. 선택 필드 및 허용 도구 정의는 호스트별 지원을 검토한다. 설명은 실제 트리거 목적과 비트리거를 명시한다. 본문과 참조 파일을 분리한다.
- R01-F01/F05, R10-F01/F02/F03: 압축 시점은 업무 경계와 실제 컨텍스트 압력에 맞춘다. 고정 토큰 임계값은 그대로 복제하지 않는다. 캐시 입력, 출력, 구독 한도는 다른 지표다. 압축 자체도 비용이 들 수 있다. 실패 이력, 결정, 파일, 검증 결과는 유지한다.
- R01-F06: 공통 본문에 특정 호스트 환경 변수나 Claude 전용 도구 이름을 강제하지 않는다. 호스트 어댑터와 정적 검증을 별개로 둔다.
- R06-F02: 전체 코드베이스 분석은 명시적 온보딩·아키텍처 조사에서만 실시한다. 작은 수정에 대형 문서 7개 생성을 강제하지 않는다.

### 개발과 검증
- R02-F01: 오류 원문→재현→최근 변경→실패 경계 확인→가설→최소 수정→회귀 검증. 이미 실패한 접근을 반복하지 않고 새로운 증거를 요구한다. 재현 불가이면 데이터 수집, 가설과 사실을 구분한다.
- R02-F02/F04, R05-F01: 작은 기능은 직접 작업하고 복잡한 변경은 파일·인터페이스·수용 기준 중심으로 계획한다. TDD는 업무 로직/버그 수정에 우선 적용한다. 탐색적 UI나 가상 시제품에는 비례적 테스트를 적용한다. 기존 코드 삭제를 강제하는 원본 규칙은 제외한다. 목표 도구는 모든 호스트에 있다는 가정을 하지 않는다.
- R01-F02, R02-F03: 완료 보고는 신선한 증거를 요구한다. 실행 명령, 환경, 종료코드, 실패 수, 관련 diff를 기록한다. 빌드/린트/테스트가 각각 무엇을 증명하는지 구별한다. PowerShell에서는 Unix 파이프라인을 그대로 복제하지 말고 종료코드와 전체 로그를 보존한다. 적용 가능한 테스트만 수행한다. 무조건 80% 커버리지 같은 일률 기준은 채택하지 않는다.
- R01-F03, R05-F02, R08-F02: 인증/권한/입력/비밀정보 관련 리뷰는 해당 작업에서 강화하고, 일반 작업은 안전한 기본값을 따른다. 소스 외부 전송, 비밀정보 출력 금지. 정규식 스캔만으로 보안 완료라고 하지 않는다.

### 전문 기술
- R03-F02/F03, R07-F01~F05: 업무 중심 디자인, 시각적 일관성, 접근성, 브라우저 검증, 컴포넌트 책임 분리, 파생 상태 계산, 무거운 렌더러 지연 로딩을 반영한다. Next.js 전용 next/dynamic은 Vite/React 환경에서 그대로 사용하지 않는다. 3D 성능 규칙은 React Three Fiber 공식 문서와 실제 GPU/브라우저 측정을 추가 근거로 삼는다.
- R08-F01/F02: DB 권한·마이그레이션·쿼리·복구를 함께 검토한다. 앱 계정과 관리/마이그레이션 계정을 분리한다. 관리형 서비스 전용 기능을 전제하지 않는다. PostgreSQL 일반 기능과 SQLAlchemy/Alembic의 공식 근거는 제작 단계에서 추가 확인한다.
- R01-F04: 검색 도구가 없는 경우에도 공식 문서·원문 검토와 출처 기록이 가능한 방식으로 설계한다. Exa/Firecrawl이 필수라는 전제나 고정 검색 횟수는 제거한다. GMP/법규는 GitHub 스킬이 권위 있는 근거가 아니다. 공식 규정 원문 및 적용성 확인이 별도 필요하다.

### 협업과 설치
- R09-F01~F05/F10: 현재 조사한 공식 스킬 문서에는 paseo, handoff, advisor, committee가 있다. 기존 대화에서 언급한 paseo-loop는 이번 커밋의 공식 skills 목록에서 확인되지 않았으므로 기본 설계에서 제외한다.
- handoff는 수신자가 새 컨텍스트라는 점을 전제로 목표, 관련 파일, 현재 상태, 실패 이력, 결정, 수용 기준을 전달한다. 단순 질의에는 위임하지 않는다. advisor는 독립 검토만, committee는 반복 실패/복잡한 결정에서 제한적으로 사용한다. 프로필 조회 실패 시 가용 도구로 확인하고 없으면 수동 인계문을 제공한다.
- R09-F06~F09: Paseo의 Codex app-server, Antigravity agy acp, Copilot --acp, OMP CLI 경로를 확인했다. OMP와 Antigravity 문서에는 Full Access 기본값이 명시되어 있어 최초 실행 시 권한을 확인해야 한다. 모델 인증 지원과 공급자 약관 및 교육 혜택 이용 범위는 별개이며 이 조사에서 승인 판정을 하지 않았다.
- R11-F01, R10-F01, R09-F05: .agents/skills를 프로젝트 범위 공통 후보로 한다. OMP의 탐색 설정과 중복 우선순위, Paseo 내 호스트/워크트리 경로, 공급자별 실제 로딩을 검증한다. Paseo 공식 스킬 설치 경로와 자체 프로젝트 스킬 경로는 동일하다고 가정하지 않는다. 네 AI가 모두 설치된 폴더를 자동 탐색한다는 것은 실기 검증 전 보장하지 않는다.

### 평가와 라이선스
- R03-F01/F04/F05/F06, R04-F02, R01-F07: 구조 검사→트리거 양성·음성→스킬 적용/미적용 독립 실행→결과·비용·시간 기록→회귀 테스트. Claude 전용 run_eval.py를 그대로 Paseo 평가기로 사용하지 않는다. Windows 및 각각의 에이전트에 맞춘 어댑터가 필요하다. 계정 사용량은 확인 가능한 공식 수치만 기록한다.
- 루트 LICENSE의 존재가 모든 하위 파일의 재배포 권리를 보장하지 않는다. Anthropic/OpenAI는 파일별/스킬별 조건 확인, Vercel Agent Skills는 루트 LICENSE 조회 404 및 일부 frontmatter MIT만 확인되므로 전체 권리 확인 전 원문 복사하지 않는다. 원본을 실제로 포함할 때는 해당 저작권·라이선스·NOTICE 및 변경 표시 등 적용 조건을 검토하고 보존한다.

## 4. 제작 진입 조건 (Phase 02)

- 이 보고서와 SOURCE_LOCK으로 출처 고정. 새로운 원본을 채택할 때 별도 버전으로 기록.
- 후보 스킬별 비트리거·완료 기준·참조 자료·호스트 종속 기능을 정리한다. FEATURE_MATRIX.csv는 예비 판단이며 추가 원문 확인 후 확정한다.
- 필요한 세부 파일 및 라이선스 전체 확인. 실행 스크립트는 코드 리뷰와 격리된 테스트 이후만 적용한다.
- 실제 Windows Paseo에서 Codex, OMP, Antigravity, Copilot의 프로젝트 로딩과 수동 호출을 각각 검증. 한 에이전트의 지원 사실을 다른 에이전트에 일반화하지 않는다.
- 공급자 약관·교육 혜택 업무 사용 가능 여부·사내 승인 확인. 회사 기밀은 외부에 전송하지 않는다.
- 스킬 패키지 제작 및 평가 결과는 아직 없다. 토큰 절감 효과, 기능 향상, 호환성, 설치·복구 모두 미실행이다.

## 5. 보관 상태

GitHub 연결에서 소유 저장소 목록, 전체 접근 가능 저장소 목록 및 설치 목록을 조회했으나 모두 비어 있었다. 직접 저장소를 만들거나 커밋하지 못했다. 별도의 비공개 저장소를 사용자 측에서 만든 뒤 연결 권한을 부여하면 이 공개자료 조사 파일들을 그 저장소에 저장할 수 있다. 원본 파일 자체는 복제하지 않았으며, 고정 링크와 SHA로 참조한다. 공개 소스 조사 자료만 별도 보관하는 방식을 선택했다.
