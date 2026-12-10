# Professional Execution PRO — 실행 추적 원장 (가상 파일럿)

Node.js 22 기반 Planning PRO 선택적 읽기 전용 도구. 17번째 스킬이 아니다. 다단계 작업의 요구사항, 필수 수용 기준, 선행 작업, 실행 전 검사와 각 시도의 증거를 연결한다. 기존 Quality Testing PRO는 실제 검사와 증거의 의미를 검토하고, Usage Optimizer PRO는 예산·재시도·부작용을 검토하며, Documentation PRO는 승인된 지속 저장과 체크포인트를 담당한다. 이 도구는 명령 실행, 모델 호출, 자동 저장, 운영 변경, 권한 인증, 스케줄링 및 릴리스 승인 기능이 아니다. synthetic 데이터 전용이다.

## 실행 계약

스킬 디렉터리 기준:

    node scripts/execution-ledger.mjs PLAN PLAN_SHA LEDGER LEDGER_SHA EVIDENCE_DIR

PLAN과 LEDGER는 승인된 로컬 UTF-8 JSON 파일, 각 최대 1 MiB. SHA는 각각 파일 원문 SHA-256(소문자 64자리)을 의미하며 독립 신뢰 위치에서 확인한 값을 사용한다. 변경된 원장을 무조건 다시 해시하여 신뢰하지 않는다. EVIDENCE_DIR은 실경로의 신뢰된 로컬 디렉터리이며 증거 파일은 SHA-256.bin 형식의 원문 파일이다(각 1 MiB, 고유 증거 합계 32 MiB). 후보가 수정할 수 없는 평가자/검토자 영역에 보관한다. 실제 입력의 승인, 원장 이력의 연속성 및 현재 상태는 호출자가 확인한다. 계획과 원장을 기록하는 외부 도구는 별도이며, 기존 프로젝트 메모리에 승인된 상태/경로/해시를 기록할 수 있으나 자동 연동되지는 않는다.

### 계획 예시

~~~json
{
  "schema_version":"1.0.0",
  "data_class":"synthetic",
  "project_id":"demo",
  "revision":"r1",
  "goal":"가상 자료 검증",
  "requirements":[
    {"id":"req-one","description":"입력 검증","criteria":[{"id":"c-one","description":"정상 입력 확인"}]},
    {"id":"req-two","description":"후속 검증","criteria":[{"id":"c-two","description":"목표 환경 확인"}]}
  ],
  "steps":[
    {"id":"step-a","description":"가상 입력 검사","depends_on":[],"criteria":["c-one"],"preflight":[{"id":"environment","description":"격리 환경 확인"}]},
    {"id":"step-b","description":"후속 검사","depends_on":["step-a"],"criteria":["c-two"],"preflight":[{"id":"permission","description":"검사 승인 확인"}]}
  ]
}
~~~

정확한 필드만 허용한다. ID는 영문 소문자로 시작하는 1~48자 소문자/숫자/하이픈. 설명/목표/버전/메모는 양끝 공백과 제어 문자가 없는 1~1000자 문자열. 요구사항 최대 64개, 단계 최대 64개, 전체 수용 기준 최대 256개, 요구사항별/단계별 기준 최대 64개, 단계별 사전 검사 1~32개. 모든 기준은 한 단계에 정확히 한 번 할당하며 중복·누락·존재하지 않는 의존성·순환을 거부한다. 현재 파일럿에서는 모든 수용 기준과 사전 검사가 필수이며 선택 검사는 지원하지 않는다. 계획이 변경되면 새 버전과 새 원장을 검토하고 이전 합격을 자동 이관하지 않는다.

### 원장과 증거

~~~json
{"schema_version":"1.0.0","plan_sha256":"PLAN_SHA","events":[]}
~~~

PLAN_SHA는 승인된 계획 원문 해시로 치환한다. events는 순서대로 기록한 최대 512개 이벤트. 각 단계의 시도는 1부터 최대 8회. 모든 이벤트는 seq(전체 원장에서 1부터 연속 증가), step_id, attempt, type, checks, artifact_sha256, note를 정확히 가진다.

~~~json
{"seq":1,"step_id":"step-a","attempt":1,"type":"PREFLIGHT","checks":[{"id":"environment","status":"PASS","artifact_sha256":"ARTIFACT_SHA","note":"가상 격리 환경 확인"}],"artifact_sha256":null,"note":"실행 전 검사"}
~~~

ARTIFACT_SHA는 실제 보관된 가상 증거 파일 바이트의 SHA-256으로 치환한다. checks 항목은 id/status/artifact_sha256/note. PASS와 FAIL은 반드시 존재하고 해시가 일치하는 비어 있지 않은 증거 파일을 가리킨다. NOT_RUN 및 UNSUPPORTED는 artifact_sha256=null로 두고 사유를 기록한다. 모든 필수 검사 ID를 누락/중복 없이 포함한다.

| 이벤트 | 허용 상태와 효과 |
|---|---|
| PREFLIGHT | 최초 PENDING 또는 RETRY_REVIEWED 상태에서 다음 시도 번호. 선행 단계 전부 PASSED 필요. 사전 검사 전부 PASS이면 READY, 아니면 PREFLIGHT_BLOCKED. 이전 시도의 결과는 현행 결과에서 초기화한다. |
| START | 같은 시도에서 READY일 때만 허용. checks=[] 및 artifact_sha256=null. RUNNING으로 변경. 실행 관찰의 기록이며 실행 명령이 아니다. |
| RESULT | 같은 시도에서 RUNNING일 때만 허용. 모든 할당 기준의 checks를 포함하고 이벤트 자체 artifact_sha256=null. 전부 PASS면 PASSED, 하나라도 FAIL이면 FAILED, 나머지는 RESULT_BLOCKED. |
| INTERRUPT | 같은 시도의 READY/RUNNING에서만 허용. checks=[] 및 실제 증거 해시 필요. INTERRUPTED. |
| REVIEW | 같은 시도의 실패/차단/중단 상태에서만 허용. checks=[] 및 해당 단계에서 아직 사용하지 않은 증거 해시 필요. 원인·부작용·새 근거·재시도 승인 검토 후 RETRY_REVIEWED. 다음 시도는 다시 PREFLIGHT부터. |

COMPLETED/PASS 선언 이벤트는 존재하지 않는다. 단계가 PASSED이면 같은 계획 내 재시작을 허용하지 않는다. 재검증이나 계획 변경은 별도로 검토한다. 원장은 완료된 단계를 임의 삭제하거나 재작성하지 않는다. 기존 원장의 연속적인 갱신과 최신 해시 보관은 호출자의 책임이다.

## 중단 후 재개와 결과

기존 검토된 계획/원장/증거를 읽어 상태를 결정론적으로 재현한다. RUNNING은 실제 프로세스 재개가 아니라 RECONCILE_ACTUAL_STATE를 반환한다. 실제 작업이 끝났는지, 부작용이 있는지 확인한 후 증거에 맞게 RESULT 또는 INTERRUPT를 기록한다. 실패·중단은 REVIEW_NEW_EVIDENCE, 아직 시작할 수 없는 단계는 WAIT_DEPENDENCIES, 준비된 단계는 RECHECK_PREFLIGHT_BEFORE_START. 시도 한도에 도달하면 ATTEMPT_LIMIT. 재시도 때 새로운 사전 검사 이벤트를 요구하되 기존 증거의 적합성/최신성 판단은 호출자가 담당한다.

종료 코드: 0=EVIDENCE_COMPLETE(모든 단계와 필수 수용 기준이 원장상 PASS), 2=INCOMPLETE, 1=입력/무결성/전이 오류. 결과에는 단계별 상태·시도·차단 선행 작업·다음 행동·검사, 요구사항별 기준과 증거 해시, 검증한 고유 증거 수, 원장 및 계획 SHA가 포함된다. 항상 actual_completion=NOT_CERTIFIED, release_ready=false, execution=NOT_RUN_BY_TOOL, model_calls=0, evidence_authenticity=CALLER_REVIEW_REQUIRED, currentness=RECHECK_REQUIRED이다. 완료 판정은 기록의 형식과 연결성을 확인한 결과일 뿐 실제 업무의 완료 인증이나 배포 권한이 아니다.

## 한계

이 도구는 신뢰된 로컬 자료의 내용 주소와 이벤트 전이를 검증한다. PASS 라벨의 사실성, 증거가 해당 검사에 의미상 적합한지, 해당 명령이 실제 실행되었는지, 기록이 모든 활동을 포함하는지 인증하지 않는다. 여러 검사에서 동일 증거를 참조할 수 있으며 증거의 의미와 적합성은 별도 검토해야 한다. 서로 다른 바이트 해시만으로 새로운 독립 실험임을 증명하지 않는다. 원장의 갱신/저장, 프로세스 상태 조회, 락·동시 실행 제어, 안전한 쓰기 재시도, 실제 승인 확인, 서명·기밀 탐지·암호화·백업·현재 출력물의 재검증은 별도 기능이다. 독립 핀을 새로 발급하기 전에 기존 원장의 이력을 검토해야 한다. JSON.parse 중복 키 허용, 상위 경로 리디렉션·경쟁 조건·악의적인 동시 수정에 대한 완전한 방어는 제공하지 않는다. 실제 회사 시스템/자료에 사용하지 않는다. 작은 작업에는 원장을 강제하지 않는다. Windows/macOS 및 실제 호스트 자동 활성화 미검증.
