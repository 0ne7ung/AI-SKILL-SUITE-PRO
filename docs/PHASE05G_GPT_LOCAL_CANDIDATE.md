# Phase 05G — 독립 감사 개선 후보 (GPT, 2026-12-11)

기준: `0ne7ung/ai-skill-suite-pro` / `f795638cd90d2f2f52a191ed22c9189d32fd5f9e`. 로컬 후보이며 정식 출시·운영 승인·원격 커밋이 아니다. 이전 감사에서 발견한 P1/P2 문제를 가상 데이터와 제한된 코드 범위에서 수정했다.

## 구현과 계약 변경

- Quality Gate 정책 및 증거 인덱스는 `schema_version: "2.0.0"`만 허용한다. 기존 v1 증거는 자동 승격하지 않는다. 정책은 기존 필드 외에 `author`(검토 대상 작성자 라벨), `target_environments`(승인된 목표 환경 자원 ID의 고유 배열, 목표 검사 없으면 빈 배열 가능)를 요구한다. 각 검사에는 `finding_ids`(해결을 시험할 결함 ID 고유 배열, 없으면 `[]`)가 추가된다.
- 아티팩트는 기존 `OUTPUT_SHA.bin` 이름 및 독립 SHA-256 핀을 유지하되 UTF-8 JSON을 사용한다. 공통 필드: `format`, `policy_sha256`, `check_id`, `observed_at`, `subjects`. 시험이면 `format: "node-tap-v1"`, `exit_code`(실제 실행 종료코드), `stdout`(Node 22 flat TAP 원문). 리뷰이면 `format: "review-record-v1"`, `verdict`, `reviewer`. 정확한 필드만 허용하며 원문 로그의 시험 결과·개별 결과 줄·계획·요약을 수신 선언값과 대조한다. 검토 기록은 구조적 진술일 뿐 리뷰 자체의 증명은 아니다. 기존 receipt의 필드는 유지한다. 동일 원문 시험 로그는 중복 합격에 사용하지 않는다(줄바꿈 정규화). 바인딩 오류, 지원하지 않는 로그, 중복 시험, 자기 검토 등은 `INSUFFICIENT`로 차단하고 알려진 실패는 `FAIL`로 보존한다. 취소·todo·중첩 suite·pytest 등 미지원 형식은 합격시키지 않는다.
- 목표 환경 ID는 승인 목록에 있어야 하고 비목표 환경이 적어도 하나 존재해야 하며 비목표 환경 설명 파일과 해시가 달라야 한다. 완료 검토자와 릴리스 검토자 라벨은 달라야 하고 작성자와 같은 라벨은 불충분하다. 실제 신원·환경의 진위·검토 독립성은 외부 증거와 사람이 확인해야 한다.
- 발견 사항의 `resolution_checks`는 현재 PASS이면서 핀 고정 정책의 `finding_ids`에 해당 ID가 연결된 검사여야 한다. HIGH/CRITICAL은 적어도 한 개의 시험 범주가 필수다. 연결된 검사의 실제 적절성, 누락된 발견 사항 및 데이터의 진위는 독립 검토 대상이다. `actual_completion=NOT_CERTIFIED`, `release_ready=false` 유지.
- Session Guard와 Context Pack은 Session Guard의 공통 체크포인트 검증을 사용한다. entry ID는 256자 이하, 정확한 필드와 조밀한 배열을 요구한다. Session Guard의 기존 unbound 체크포인트는 검증/비교용으로 유지하되 Context Pack은 `project_id`와 `access_boundary`가 모두 포함되고 외부 요청 값과 일치할 때만 선택한다. 비교는 범위 변경을 정보 보존 성공으로 판단하지 않는다. 수동 협업 추천도 요청된 추가 에이전트 예산을 먼저 확인하며 실제 전달은 하지 않는다.
- Project Memory는 과거 unbound v1 저널을 읽을 수 있다. scoped 체크포인트를 저장하면 새 snapshot은 v2로 기록하고 저널 프로젝트와 체크포인트 프로젝트가 다르면 거부한다. v1 -> v2 전환은 현재 프로젝트, 독립 보관 head, revision, 접근 경계를 사람이 확인하고 승인한 다음 새 snapshot을 append하는 방식이다. 기존 원본을 덮어쓰지 않는다. v2 이후 unbound v1로의 다운그레이드는 금지한다. 독립적으로 설치될 수 있는 Documentation PRO는 타 스킬 import 대신 동일한 검증 계약을 유지하며 통합 시험으로 확인했다.

## 마이그레이션 예시 (가상 자료만)

1. 기존 Quality Gate 정책·증거·원문 로그를 별도로 보존한다. v2 정책에 위 필드를 명시하고 독립 승인자에게 새 정책 핀을 받는다. 실제 시험을 실행해 종료코드와 stdout을 수집한다. 각 검사별 아티팩트를 해당 정책, 검사, 관찰 시각, 대상 해시와 연결한 뒤 증거 핀을 승인받는다. 단순히 구버전 선언값으로 가짜 TAP를 생성하지 않는다.
2. 기존 Project Memory를 독립 head pin으로 읽어 프로젝트와 현재 revision 및 권한을 검토한다. 확인된 checkpoint에 `project_id`와 `access_boundary`를 명시한다. `checkpoint()` 검증 후 같은 저널의 새 snapshot으로 저장한다. 과거 원본이나 핀은 변경하지 않는다. 현재 head가 달라졌으면 다시 대조한다.
3. 기존 references/quality-gate.md, context-pack.md, session-guard-workflow.md, Project Memory 설명, SKILL.md, 예제 입력, 매니페스트·배포 파일럿 및 소비자를 v2 계약과 일치시킨다. 이 후보에서는 해당 전체 저장소 문서·설치 파일을 변경하지 않았다. 독립 파일럿에서 Session Guard와 Context Pack의 동시 포함도 확인한다.

## 실행 결과와 제한

Linux / Node v22.16.0. `node --test tests/test-route-plan.mjs tests/test-quality-gate.mjs tests/test-context-pack.mjs tests/test-phase05g-hardening.mjs tests/test-phase05g-memory.mjs`: 119 tests, pass 119, fail 0, skipped 0, cancelled 0. 기존 테스트 94개(라우팅+품질 68, Context Pack 26) 및 신규 25개(품질/세션/컨텍스트 20, 저널 5). 기존 품질 및 컨텍스트 fixture는 새 입력 계약에 맞춰 수정했으며 검사 목적은 유지했다. 신규 시험은 실제 Node subprocess의 성공/실패 원문도 검증한다. 이전 감사 probe는 수정 전 증거로 보존하고 신규 수용 시험으로 대체한다. 최초 16개 신규 시험의 red/green 로그는 중간 작업 증거이며 v2 계약 미구현으로 인한 실패도 포함하므로 모든 실패가 기존 결함을 직접 재현한 것으로 해석하지 않는다.

전체 저장소 checkout, 전체 Node/Python 회귀, 설치·호스트 활성화, Windows/macOS, 실제 효율 측정, 실제 GMP 적용, 독립 재감사는 NOT_RUN. Node TAP 외의 시험 포맷 및 실제 신원/권한 자동 확인은 UNSUPPORTED. 로그/검토 기록의 위조 방지, 독립 핀 승인, 환경 진실성, 정책 범위의 적절성은 외부 검토가 필요하다. 사내 자료 사용 금지. 본 후보를 자동 출시 승인에 이용하지 않는다.
