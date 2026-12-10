# Usage Optimizer PRO — 작업별 실행 계획 및 사용량 집계

Node.js 22 기준 선택적 로컬 보조 도구. 기존 AI Efficiency PRO Session Guard의 턴별 사용량 집계와 달리 작업 시도 단위의 이력과 다음 작업의 예산·재시도·재사용 여부를 평가한다. 외부 호출, 파일 저장, 작업 예약, 호스트 제어, 구독 계정 조회 및 자동 실행 없음. 기존 Session Guard는 변경하지 않는다.

## 실행

스킬 디렉터리 기준:

    node scripts/usage-plan.mjs input.json

입력은 최대 2 MiB 일반 로컬 JSON. 다음 계약의 정확한 필드를 사용한다. 제공하는 기록과 라벨은 호출자가 인증된 원본에서 확인하고 서로 중복되지 않는지 검토해야 한다. 개인정보·자격증명·회사 원문은 넣지 않는다.

### 공통 데이터 형식

- project_id, task_id: 각각 영문·숫자·밑줄·하이픈 1~128자.
- access_boundary: 검토된 접근 경계. 문자열 최대 256자. 모든 시도 기록의 project_id, task_id, access_boundary는 최상위 입력과 일치해야 한다.
- identity: operation, revision, input_sha256, method_sha256, environment_sha256, effect의 정확한 객체. operation은 동일 논리 작업 및 쓰기 부작용을 식별하는 안정적 ID(위와 같은 규격), revision은 현재 작업 버전, 3개 해시는 실제 확인한 입력/접근 방법/실행 환경의 SHA-256(소문자 64자리 16진수), effect는 read_only 또는 write. 같은 operation의 effect를 바꾸지 않는다. 방법 이름을 바꿔 중복 방지 규칙을 회피하지 않는다.
- dimensions: provider, model, host, host_version, metric_definition, scope의 정확한 객체. 각각 비어 있지 않은 앞뒤 공백 및 제어문자 없는 256자 이하 문자열. metric_definition은 캐시 포함 입력 및 출력 정의를 명시하고, scope는 실제 측정 범위를 나타낸다.

### budget
- max_attempts: 0~1000의 정수. 성공, 실패, 실행 중, 상태 미확인 시도 모두 기록 수에 포함.
- max_agents: 전체 기록에 대해 추가 에이전트 수의 비음수 안전 정수 상한. 미측정 수가 하나라도 있으면 새 작업의 예산 충족을 단정하지 않는다.
- max_tokens: 특정 측정 그룹에서 기록된 실제 토큰과 계획 토큰의 합에 적용하는 비음수 안전 정수 상한 또는 null(상한 미설정).
- token_scope: max_tokens가 null이면 null, 아니면 dimensions 객체. 다른 그룹의 토큰을 합산하지 않으며 해당 예산 아래에서 다른 그룹으로 모델을 임의 변경하지 않는다.

### attempts
최대 1000개의 시간순(오래된 것부터) 완전한 시도 이력. 각 항목은 다음 필드로 구성한다.
- attempt_id: 고유 ID. project_id, task_id, access_boundary, identity: 위 계약에 따름.
- status: PASS, FAIL, RUNNING, UNKNOWN. 동일 시도를 갱신할 때 중복 레코드를 만들지 않는다.
- evidence_sha256: 검토 근거의 실제 해시 또는 null. 새 근거가 없다는 상태를 임의 해시로 채우지 않는다.
- result_sha256: 결과물 해시 또는 null.
- verified: 실제 합격 증거 및 결과 확인 여부(boolean). true는 PASS와 결과 해시가 있을 때만 허용. 프로그램이 결과물 자체를 읽거나 검증하지 않는다.
- additional_agents: 실제로 추가 사용한 에이전트 수(비음수 안전 정수) 또는 null.
- usage: receipt_id(고유 ID), dimensions, kind(반드시 attempt_delta), input, cached_input, output, duration_ms. 수치 각각 비음수 안전 정수 또는 null. cached_input은 inclusive input의 부분집합이며 input보다 크거나 input 미측정인데 값이 있으면 거부. 누적 세션 값을 개별 시도 증가량으로 입력하지 않는다. 한 시도에 하나의 측정 그룹만 지원한다. 복수 측정 그룹이 혼재된 시도는 이 계약으로 정확히 표현할 수 없으므로 직접 적용하지 말고 별도 검토한다.

### request
- identity, usage_scope(dimensions): 다음 논리 작업 및 측정 그룹.
- planned_agents: 추가 에이전트 수, planned_tokens: 계획 입력+출력 토큰 수 또는 null. 실제 사용량 측정과 구분.
- approved, reuse_approved, result_current: 사용자 승인 범위, 재사용 승인, 실제 결과 최신성에 대한 호출자 확인(boolean).
- current_result_sha256: 현재 재사용 후보의 확인된 해시 또는 null.
- evidence_sha256: 새로 검토한 근거의 해시 또는 null.
- retry_reviewed: 실패 원인과 가설을 실제 재검토했는지 여부(boolean).
- write_reconciled: 실패한 쓰기의 부작용·현재 상태·재실행 가능성을 검토했는지 여부(boolean).

## 가상 입력 예시
빈 이력의 단일 작업 예시. 해시는 설명용이며 실제 측정 근거가 아니다.

~~~json
{
  "project_id": "demo",
  "task_id": "T1",
  "access_boundary": "local",
  "budget": {
    "max_attempts": 4,
    "max_agents": 1,
    "max_tokens": null,
    "token_scope": null
  },
  "attempts": [],
  "request": {
    "identity": {
      "operation": "read-spec",
      "revision": "r1",
      "input_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "method_sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      "environment_sha256": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      "effect": "read_only"
    },
    "usage_scope": {
      "provider": "synthetic",
      "model": "synthetic",
      "host": "local",
      "host_version": "1",
      "metric_definition": "inclusive-input-v1",
      "scope": "demo-task"
    },
    "planned_agents": 0,
    "planned_tokens": null,
    "approved": true,
    "reuse_approved": false,
    "result_current": false,
    "current_result_sha256": null,
    "evidence_sha256": null,
    "retry_reviewed": false,
    "write_reconciled": false
  }
}
~~~

## 결과와 판단 순서
- 미승인: BLOCKED. 같은 operation에 RUNNING/UNKNOWN이 남아 있으면 REVIEW, 현재 실행 및 부작용부터 확인.
- 성공한 쓰기 작업은 재실행하지 않고 REVIEW. 실패한 쓰기는 부작용 대조가 확인되지 않으면 REVIEW.
- 마지막 동일 identity가 PASS이면 승인된 읽기 전용 결과가 verified이고 현재 결과 해시·최신성이 확인되었을 때만 REUSE. 이 판단 자체는 새 실행 예산을 소비하지 않는다. 다른 경우 REVIEW.
- 동일 identity의 마지막 시도가 FAIL이면 새 근거 해시와 재검토 없이 REVIEW. 같은 operation의 실패가 두 번 이상이면 방법을 바꾸더라도 재검토 필요.
- 새 실행 후보는 시도 수, 추가 에이전트, 동일 dimensions의 토큰 예산을 확인한다. 미측정 에이전트 수, 설정한 토큰 예산에 필요한 미측정 값, 측정 그룹 불일치, 예산 초과 시 BLOCKED.
- 모든 조건을 통과하면 READY_PLAN. REUSE/READY_PLAN 종료 0, REVIEW/BLOCKED 종료 2, 입력 오류 종료 1.
- usage_groups는 제공된 attempt_delta만 그룹별 합산한다. 미측정 필드는 null, 입력+출력에 캐시 입력을 다시 더하지 않는다. 빈 이력의 scoped_tokens_used=0은 기록된 해당 그룹 합계 0이지 실제 계정 사용량 0이 아니다. quota_remaining=null, quota_inference=NOT_SUPPORTED, evidence_authenticity=CALLER_ATTESTED, execution=NOT_RUN, model_calls=0.

## 제한 및 운영 조건
이 도구는 읽기 전용 계획 함수이며 시도 기록의 자동 수집·영속 저장, 동시 작업 예약·잠금, 프로세스 중단 및 실제 호출 상한 강제를 하지 않는다. 호출자는 이력을 시간순으로 유지하고 최신 상태 및 모든 시도의 실제 기록을 확보해야 한다. ID, 해시, 승인, 근거, metric_definition 및 시간순서의 진위는 인증되지 않는다. 중복 receipt_id는 검출하지만 다른 ID로 중복한 동일 실사용 기록의 진위는 검증하지 않는다. 실제 제공자의 토큰 정의가 맞을 때만 집계하며 서로 다른 구독 계정의 잔여량을 추론하지 않는다. 프로그램 출력은 계획에 불과하며 승인이나 외부 호출 권한을 새로 부여하지 않는다. 완료된 쓰기 재실행 방지 역시 동일 operation 라벨 및 완전한 이력에 의존한다. 회사 데이터는 승인 전 사용하지 않으며 실제 토큰 절감·호스트 연동·Windows/macOS 실기 및 보안 검증은 별도 과제다.
