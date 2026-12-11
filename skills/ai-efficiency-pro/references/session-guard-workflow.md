# Session Guard — 선택적 로컬 효율 보조 도구
Node.js 22.16.0 Linux 실기 시험. 추가 npm 패키지 없음. 자동 호출/감시/압축 hook/실제 모델 사용량 조회 기능이 아니다. 사용자 승인과 현재 호스트의 실제 규칙을 대체하지 않는다. 신뢰 가능한 작은 로컬 JSON만 사용하며 원본 및 민감한 로그를 무단 복제하지 않는다. 도구는 입력을 읽고 JSON을 stdout으로 반환한다. 파일 쓰기·네트워크 요청·모델 호출 없음.

## 실행
스킬 폴더 기준:
node scripts/session-guard.mjs checkpoint input.json
node scripts/session-guard.mjs compare input.json
node scripts/session-guard.mjs advise input.json
node scripts/session-guard.mjs reuse input.json
node scripts/session-guard.mjs usage input.json
node scripts/session-guard.mjs codex input.json

### checkpoint / compare
checkpoint 필수 필드: task_id, goal, revision, data_class(synthetic 또는 approved_local), next_action. 배열 constraints, decisions, failed_attempts, verification, pending, sources는 빈 배열도 허용하며 각각 {id,detail} 형식. verification에는 status(PASS/FAIL/NOT_RUN/BLOCKED) 추가. 전 그룹에서 ID 고유. 입력 승인 라벨은 사실 여부를 인증하지 않으며 비밀 탐지기도 아니다. 그룹은 빈 슬롯 없이 최대 100개이며 항목 ID는 최대 256자다. 정의 밖의 필드는 오류다. project_id와 access_boundary는 둘 다 생략하거나 함께 지정한다. Context Pack에서 사용할 때는 두 필드가 모두 필요하다.
compare 입력: {before: checkpoint, after: checkpoint}. 동일 시점의 정보 보존 검사이며 ID 및 기록 문자열/상태 정확 일치를 검사한다. 프로젝트 또는 접근 경계 변경은 retained=false로 기록한다. 바뀌거나 누락된 항목 및 추가 항목을 표시. 합법적인 진행 후 갱신과 구분한다. 동일해도 원문 진실성이나 요약 의미 보존 전체를 보장하지 않는다.

### advise
입력: complexity(small/normal/complex), request(none/review/committee/handoff), approved, host_available, data_approved, read_only_enforced, pending_write, phase_boundary, native_compaction, already_compacted, checkpoint_ready(각 boolean), max_agents, agents_used(사용자가 정한 추가 에이전트 수 상한 및 이미 사용한 수). context는 null 또는 {used,window,threshold}로 실제 관측한 토큰과 명시한 비율 임계값을 전달한다. 임의 추정한 임계값을 기본값으로 강제하지 않는다. 미관측은 null.
- 압축은 작은 작업, 이미 압축된 상태에서 추천하지 않는다. 단계 경계 또는 관측된 압력이 있으면 checkpoint 및 진행 중인 쓰기 확인 후 내장 기능이나 수동 요약을 추천한다.
- 추가 AI는 명시된 요청, 승인, 데이터 권한과 실제 호스트 가용성, 필요한 읽기 전용 제약, 남은 예산 확인 후 추천한다. 모델 비용/구독 한도를 조회하거나 차단하는 실행기가 아니다. 남은 예산은 수동 인계에도 적용한다. review/handoff는 1명, committee는 2명이 필요하며 부족하면 BUDGET_BLOCKED를 반환한다. 수동 인계는 별도 실제 전달 승인 및 수신자 접근 범위 확인이 필요하다. 두 작업 추천이 동시에 나오는 경우 먼저 상태 보존/미완료 작업을 정리하고 중복 작업 금지. 실행 결과 NOT_RUN.

### reuse
입력 {previous,current,approved,is_current}; previous/current 각각 {source,revision,scope,access_boundary,sha256}. SHA256은 실제 원본에서 호출자가 확인한 소문자 64자리. 동일 범위/버전/경계/해시와 유효 승인 및 현재성 확인 시에만 재사용 추천. 도구가 파일 해시를 계산하거나 접근 권한을 인증하지 않는다. 오래된 출처/새 질문/다른 권한은 재확인.

### usage / codex
usage 입력 {turns:[...]}. 각 record: turn_id(고유), provider, model, host, host_version, metric_definition, scope, kind:"turn_delta", input, cached_input, output, duration_ms. 정수 또는 null. input에 cache hit 토큰 포함이라는 계약. total_tokens=input+output; cached_input을 또 더하지 않는다. 그룹별 누락 지표는 null이며 누락 건수 표시. 중복 ID/누적 종류 거부. 서로 다른 공급자·모델·호스트·버전·정의·scope는 합치지 않는다. 동일 scope라고 해서 서로 다른 실험이 동일 조건이라는 사실을 인증하지 않는다. 실패한 턴, 모델이 자체 호출한 subagent, 재시도 및 별도 계정 측정도 포함 범위가 확인되지 않으면 전체 비용으로 주장하지 않는다. 소요 시간 합계는 병렬 작업 wall-clock 시간이 아니다. 구독 한도/금액/절감률 추정 안 함.
codex 입력: {fresh_single_turn:true,turn_id,model,host_version,scope,duration_ms,event:{type:"turn.completed",usage:{input_tokens,cached_input_tokens,output_tokens}}}. 실제 별개 새 세션 1턴임을 확인한 경우에만 사용. 문서의 JSON 예시를 참조한 제한 매핑으로 실제 호스트 미검증. Codex의 재개/누적/앱서버 사용량은 원본 계약과 구간을 검증할 때까지 지원하지 않는다. 모델 ID/버전/범위는 호출자가 실제 근거로 제공. reasoning 및 cache-write 세부 지표는 현재 별도 집계하지 않으며 비용 계산에 쓰지 않는다.
JSON은 승인된 로컬에서만 다룬다. 종료 0은 보조 처리 성공, 2는 compare에서 변경/누락 검출, 1은 입력 오류. advise의 BLOCKED, usage의 null, reuse false는 JSON을 해석해야 한다. 성공 코드가 협업 승인이나 실행 완료를 뜻하지 않는다. 현재 입력 최대 2 MiB이며 악의적 파일/경쟁 조건 안전을 보장하지 않는다.
