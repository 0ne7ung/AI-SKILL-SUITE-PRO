# Intelligent Quality Gate — 위험도 기반 증거 평가 (가상 파일럿)

Node.js 22 기반 Quality Testing PRO 선택적 읽기 전용 도구. 실제 시험·검토는 기존 Quality Testing 절차, 의존성과 상태는 Planning PRO 실행 원장의 역할이다. 자동 연동, 새로운 저장 엔진, 모델 호출이나 외부 실행은 없다. synthetic 소프트웨어 평가 전용이며 회사 자료나 운영 시스템에 사용하지 않는다.

## CLI

    node scripts/quality-gate.mjs POLICY POLICY_SHA EVIDENCE EVIDENCE_SHA RESOURCE_ROOT ARTIFACT_ROOT AS_OF

POLICY와 EVIDENCE는 각각 최대 1 MiB UTF-8 JSON 일반 파일. SHA는 독립적으로 승인·보관한 원문 SHA-256(소문자 64자리). 평가 대상이 정책이나 기록을 변경한 뒤 스스로 핀을 재발급하지 않도록 외부 승인 절차가 필요하다. 두 ROOT는 실경로의 신뢰된 디렉터리. AS_OF는 검토자가 확인한 UTC ISO 8601 시각(예: 2026-12-11T00:00:00.000Z). 자체 신뢰 시계가 아니다.

## 정책

~~~json
{
  "schema_version":"1.0.0",
  "data_class":"synthetic",
  "project_id":"demo",
  "risk":"MEDIUM",
  "release_requested":false,
  "resources":[{"id":"app","path":"app.txt"},{"id":"local","path":"local-env.txt"}],
  "checks":[
    {"id":"review-app","category":"review","phase":"completion","environment":"local","subjects":["app"],"max_age_hours":24},
    {"id":"test-app","category":"functional","phase":"completion","environment":"local","subjects":["app"],"max_age_hours":24}
  ]
}
~~~

정확한 필드만 허용. ID는 영문 소문자 시작의 1~48자 소문자/숫자/하이픈. resources 2~64개, checks 1~64개. 자원 ID 및 경로는 각각 고유. 경로는 240자 이하, /로 분리된 영문·숫자·밑줄·점·하이픈만 허용하며 빈 요소 및 . / .. 요소 금지. 경로 구성 요소의 심볼릭 링크 거부. 파일당 1 MiB, 총 32 MiB. 실제 파일 바이트 해시를 읽는다. environment는 환경 설명 파일 자원 ID, subjects는 다른 자원 ID의 비어 있지 않은 고유 목록. 코드·의존성·설정·데이터·환경 설명 파일 등 검사에 영향을 주는 범위를 검토자가 선언한다. 환경 설명은 실제 OS·도구 상태 자동 탐지가 아니다.

| 위험도 | 완료 최소 범주 | max_age_hours 상한 |
|---|---|---:|
| LOW | review | 168 |
| MEDIUM | review, functional | 72 |
| HIGH | MEDIUM + regression, target | 24 |
| CRITICAL | HIGH + security, recovery | 8 |

모든 선언된 completion 검사는 필수. max_age_hours는 1부터 상한까지 정수. 범주별 복수 검사 가능. 위 정책은 파일럿 설계값이며 실제 산업·GMP 기준이 아니다. release_requested=true이면 target, security, recovery, release-review 범주 필요(이미 completion에 있는 범주 재사용 가능). release-review는 반드시 release 단계. 위험도 및 범위의 적절성과 독립 검토 요건은 별도 확인.

## 증거

~~~json
{"schema_version":"1.0.0","policy_sha256":"POLICY_SHA","receipts":[],"findings":[]}
~~~

policy_sha256은 실제 정책 핀. receipts 최대 64개, findings 최대 128개. 검사당 현재 기록 한 개만 허용하며 과거 이력 보관은 외부 승인 저장소 책임.

~~~json
{
  "check_id":"test-app","status":"EXECUTED","observed_at":"2026-12-10T23:00:00.000Z",
  "subjects":{"app":"APP_SHA","local":"ENV_SHA"},
  "output_sha256":"OUTPUT_SHA",
  "result":{"exit_code":0,"total":3,"passed":3,"failed":0,"skipped":0},
  "note":"가상 시험 관찰 결과"
}
~~~

SHA 예시 문자열은 실제 해시로 치환. subjects는 environment 및 subjects를 합친 정확한 키 집합이며 증거 시점의 해시. 원문 로그/검토 기록은 ARTIFACT_ROOT에 OUTPUT_SHA.bin 이름으로 보관. 파일당 1 MiB, 고유 파일 합계 32 MiB. 텍스트 필드는 양끝 공백·제어 문자 없는 1~1000자 문자열.

functional/regression/target/security/recovery는 시험 수치 객체: exit_code 0~255, 나머지 0~1000000 정수, total=passed+failed+skipped. 비정상 종료 또는 실패 수 양수이면 FAIL, 0개 시험 또는 skipped 양수이면 INSUFFICIENT, 나머지 PASS. 취소·신호·todo 등 표현할 수 없는 상태는 별도 보고. review/release-review는 result={"verdict":"PASS","reviewer":"reviewer-id"} 또는 FAIL. reviewer는 신원 인증이 아니다. NOT_RUN/UNSUPPORTED는 observed_at/subjects/output_sha256/result=null 및 note에 사유. 미래 관찰 시각 오류. 대상/환경 해시 변경 또는 유효기간 초과 시 기존 PASS는 STALE; 정확히 상한 시간은 허용. FAIL은 오래되더라도 FAIL로 보존. 선언 범위 밖 변경은 자동 무효화하지 않는다. 누락=MISSING. 중복·알 수 없는 검사·잘못된 해시/정책 바인딩/범위는 오류.

~~~json
{"id":"issue-one","severity":"HIGH","status":"OPEN","description":"가상 중요 오류","resolution_checks":[]}
~~~

severity LOW/MEDIUM/HIGH/CRITICAL, status OPEN이면 resolution_checks=[], RESOLVED이면 실제 해결을 검증하는 하나 이상의 고유 검사 ID. 연결 검사가 모두 현재 PASS일 때만 해결된 것으로 구조적 판정. 해결 증거가 만료되면 OPEN_OR_UNVERIFIED. HIGH/CRITICAL 미해결은 완료 차단. 릴리스 검토는 모든 심각도의 해결이 필요하다. 발견 사항의 완전성과 해결 검사의 적절성은 외부 검토 대상이다.

## 결과

completion=EVIDENCE_READY/BLOCKED. release_assessment=NOT_REQUESTED/BLOCKED/REVIEW_REQUIRED. 릴리스가 요청된 경우만 별도 판정, 모든 조건 충족 후에도 REVIEW_REQUIRED. 항상 actual_completion=NOT_CERTIFIED, release_ready=false, evidence_authenticity=CALLER_REVIEW_REQUIRED, scope_adequacy=CALLER_REVIEW_REQUIRED, execution=NOT_RUN_BY_TOOL, model_calls=0. 종료 0=구조적 평가 준비, 2=완료 또는 요청 릴리스 검토 차단, 1=입력/무결성 오류. 자동 배포 승인 신호로 사용 금지.

## 제한

로그 원문은 해시만 확인하며 시험 수치·실행 명령을 원문에서 추출·대조하지 않는다. 입력 수치/리뷰 결과는 검토자 확인 주장이다. 동일 원문을 여러 검사에 참조할 수 있다. 실제 시험 실행·시각·신원 인증·증거의 의미 적절성·누락된 의존성 및 오류·위험도 정확성은 보장하지 않는다. 독립 핀·보관 권한·실제 시각·검증 범위·증거 진위는 검토자 책임. JSON.parse 중복 키 처리, 악의적 동시 변경·상위 경로 리디렉션·hard link 등의 완전한 방어 없음. 암호화/서명/백업/보존/자동 실행/실제 승인 없음. Windows/macOS·실제 호스트 미검증. 기존 설치 파일럿은 이전 고정 원본이며 신규 helper 설치를 검증하지 않는다.
