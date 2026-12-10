# 호스트 내장 기능 활용 — 2026-12-10 확인 기준
호스트의 실제 버전 및 설정에 따라 기능을 먼저 확인한다. Suite는 OAuth 토큰을 읽거나 로그인 정보를 복제하지 않고, 공식 CLI/호스트 기능만 사용자 승인하에 활용한다. 자동 설치/수정/실행/쿼터 반복 조회는 하지 않는다.

| 호스트 | 확인한 공식 기능 | Suite 적용 방향 | 실기 상태 |
|---|---|---|---|
| Paseo | 공식 paseo, paseo-advisor, paseo-committee, paseo-handoff; 프로필 및 provider 선택 | 실제 도구와 프로필 조회 후 기존 협업 기능 활용; 분석 권한과 전달 범위 검토 | NOT_RUN |
| OMP | 자체 compaction, branch summary, context 관리 | 기존 엔진 우선; 중복 요약이나 임의 hook 미설치 | NOT_RUN |
| Codex CLI | 비대화형 JSONL turn.completed usage 문서 및 SDK 계약 | 새 세션 단일 턴의 승인된 최소 이벤트만 제한 변환; resume 누적 구분 | SYNTHETIC_MAPPING_ONLY |
| Antigravity CLI | 공식 /usage, 1.5.22 이상 agy usage --json; ACP | 설치 버전/로그인 방식 확인 후 공식 쿼터 화면 또는 명령 사용; 토큰으로 환산 금지 | NOT_RUN |
| Copilot CLI | 공식 /usage 세션 통계, /chronicle 세션 데이터 | 사용자 승인된 세션 통계만 활용; 크레딧과 토큰 분리 | NOT_RUN |

Paseo 공식 스킬의 native 전달/리뷰를 우선하며 설치된 정확한 도구를 확인한다. advisor 1개, committee 2개라는 정책은 사용자 요청과 추가 호출 예산을 존중하며 기본 자동 반복은 없음. 서로 다른 공급자를 쓰더라도 독립성/정확성 보장 아님. 프로필 이름은 실제 조회로 확인하며 존재하지 않는 이름을 생성하지 않는다. 작업 공간/권한이 다를 경우 자료 공유 및 실제 수정 범위를 재승인한다.
OMP, Codex 등 서로 다른 인터페이스가 같은 공급자의 구독을 사용할 수 있으므로 별도 한도라고 가정하지 않는다. 구독/로그인 및 정책 적용은 사용 시 확인한다. 공식 쿼터 표시와 token telemetry는 다른 데이터이며 서로 더하거나 환산하지 않는다. 이번 로컬 환경에는 5개 호스트 실행 파일이 확인되지 않아 실제 연결/계측/압축/위임은 수행하지 않았다.
원본 고정 참조와 공식 링크는 AI_SKILL_RESEARCH/05D_HOST_AND_EFFICIENCY_SOURCES.md. 이전 버전의 호스트 명령이 현재 버전에서 동일하다고 단정하지 않는다.
