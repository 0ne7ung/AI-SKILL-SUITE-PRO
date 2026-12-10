# Phase05D 원본 및 공식 호스트 근거
조회일 2026-12-10 KST. 고정 원본의 관련 절을 직접 재조회했다. 공식 웹 문서는 관련 검색/공식 설명 확인 범위이며 모든 버전·약관·기능 전수 감사 아님. 외부 소스 코드 복제·설치·실행 없음.
| 자료 | 고정 링크 | Git blob SHA |
|---|---|---|
| ECC strategic compaction hook | https://github.com/affaan-m/ECC/blob/4adeee6732a12d1540f49a4d50a38ce8c97f9a53/scripts/hooks/suggest-compact.js | 8f4aa220191168f64a65f7a9e74bb840e1a101d7 |
| OMP native compaction | https://github.com/can1357/oh-my-pi/blob/0a7b644cc724bbedf7273f5e36fa2a56642b037b/docs/compaction.md | f4f81759eac4a8691e8db15fd5b5af49b82bc5e3 |
| Paseo handoff | https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/skills/paseo-handoff/SKILL.md | fac6793e5ed7ce6c9099e757e89aef34ea02415c |
| Paseo skills | https://github.com/getpaseo/paseo/blob/a95bb4a00956161092dd0074c1de5740f9a07877/public-docs/skills.md | 3c14d6ddd91548713f7a00d26f07c9194f4de455 |

ECC의 hook 및 관측 기반 제안을 참고하되 고정 임계값/Claude 환경을 복제하지 않는다. OMP의 native 압축은 기존 호스트가 담당한다. Paseo는 실제 프로필 및 공식 위임 기능을 사용해야 하며 독립 구현으로 대체하지 않는다.
- Codex 공식 JSONL 예시: https://learn.chatgpt.com/docs/non-interactive-mode
- SDK event 정의: https://github.com/openai/codex/blob/main/sdk/typescript/src/events.ts
- exec JSONL 구현: https://github.com/openai/codex/blob/main/codex-rs/exec/src/event_processor_with_jsonl_output.rs — usage.total 참조 확인. 문서상 turn usage라도 누적·재개 의미가 다를 수 있어 현재 변환을 확인된 새 세션 단일 턴으로 제한. 정확한 버전별 실행 계약은 실기 필요.
- Google Antigravity 공식 quota: https://antigravity.google/docs/cli/commands/usage/ — v1.5.22 이후 shell usage 및 JSON 지원; 로그인 방식 제한 및 현재 버전 확인.
- Google ACP: https://antigravity.google/docs/ide/extensions/
- Copilot CLI: https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/overview 및 https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/chronicle — 세션 통계 및 기록 접근. 버전별 형식/요금 및 사용자 권한 확인.
공식 문서의 기능과 Suite 구현 범위는 별개. 모든 호스트 실제 실행/공급자 구독 계측/정책 적용 확인은 NOT_RUN. 회사 내부 데이터 및 계정 비밀 미사용.
