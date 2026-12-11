# AI Collaboration PRO — 수동 독립 리뷰 교환 계약

Node.js 22 기준, 하나의 추가 advisor만 사용하는 가상 자료 파일럿. 실제 모델 호출, Paseo 프로필 조회, 네트워크, 자동 위임, 소스 수정, 병합, 백그라운드 실행 없음. ai-efficiency-pro/scripts/context-pack.mjs와 usage-plan.mjs를 상대 경로에서 import하므로 두 스킬이 나란히 배치되어 있어야 한다. context-pack.mjs와 같은 디렉터리에 session-guard.mjs도 필요하다. 미설치/경로 불일치 시 기존 수동 인계 절차로 전환한다. Documentation의 project-memory에서 복원한 체크포인트를 명시적으로 제공할 수 있으나 journal 조회는 이 도구의 책임이 아니다.

## 실행 (저장소 루트)

    node skills/ai-orchestration-pro/scripts/review-exchange.mjs fingerprint skills/ai-orchestration-pro/assets/review.synthetic.json
    node skills/ai-orchestration-pro/scripts/review-exchange.mjs prepare skills/ai-orchestration-pro/assets/review.synthetic.json

[가상 입력 예제](../assets/review.synthetic.json)는 로컬 시험용으로만 작성했으며 사용자 권한·실제 공급자·실제 사용량을 뜻하지 않는다. 실제 리뷰 전 승인 및 독립 검토 환경을 직접 확인한다. 실사용 회사/개인정보/비밀/approved_local 금지. 파일럿은 synthetic 자료만 받는다. fingerprint는 승인된 가상 컨텍스트 및 입력 해시를 로컬 출력하지만 실행 예산은 검사하지 않으므로 그 결과를 전달하지 않는다.

## 입력 계약

정확히 request_id(1~128 영문/숫자/밑줄/하이픈), author(provider, model, session_id), reviewer(provider, model, profile), criteria(1~12개 고유 id 및 question), transfer_approved, data_approved, context_input, usage_input. 참여자 및 프로필은 호출자가 확인한 라벨이며 실제 공급자 인증 또는 프로필 조회 결과가 아니다. 추가 호출 및 자료 전송 승인 모두 필요하다. context_input.checkpoint의 project_id·access_boundary는 context_input의 값과, revision은 expected_revision과 일치해야 한다. 기존 예제를 이관하면 fingerprint를 다시 실행하여 usage_input.request.identity.input_sha256을 갱신한다. context_input은 context-pack 계약, usage_input은 usage-plan 계약을 그대로 사용한다.

1. 실제로 필요한 검토 질문을 선정한다. 입력 원문 및 자료 승인, project/revision/currentness를 확인한다. synthetic이 아니거나 명시 승인이 없으면 BLOCKED. PACK_READY만 허용한다. 보조 자료 보류(PACK_PARTIAL)도 검토 후 재준비한다.
2. fingerprint의 input_sha256을 usage_input.request.identity.input_sha256으로 사용한다. 입력 해시는 request_id, author, reviewer, criteria, context_packet의 JSON.stringify UTF-8 SHA-256. 변경 시 재계산하고 기존 시도 이력을 보존한다. method_sha256과 environment_sha256은 실제 검토 방법과 환경의 확인된 해시로 별도 관리한다.
3. usage_input의 project_id/task_id/access_boundary는 컨텍스트와 동일, identity.operation은 request_id, revision은 체크포인트 revision, effect는 read_only. planned_agents는 정확히 1, usage_scope의 provider/model은 reviewer와 같아야 한다. READY_PLAN만 리뷰 요청 생성 가능. REUSE나 REVIEW/BLOCKED는 재실행하지 않는다.
4. prepare 결과가 READY_FOR_MANUAL_REVIEW일 때 request 객체를 key 순서를 변경하지 않고 별도 request.json으로 보존한다. request_sha256은 별도 신뢰 위치에 보관한다. 해당 해시는 원시 파일 전체가 아닌 JSON.stringify(request)에 대한 SHA-256이며 공백만 달라져도 파싱 후 순서/값이 같으면 동일하다. key 순서가 바뀌면 해시가 달라질 수 있다.
5. 실제 공유를 사용자가 승인하면 request 및 request_sha256만 수동 전달한다. 전체 입력, 실행 이력, 자격증명은 보내지 않는다. 같은 공급자 여부는 경고에 불과하며 독립성 인증이 아니다. 현재 컨텍스트의 사실성, 출처, 권한 및 민감도는 호출자가 확인한다.

## 수동 리뷰 지시 예시

새 독립 세션에 아래 지시와 승인된 가상 request 및 해시를 제공한다.

"가상 자료의 분석 전용 리뷰를 수행하라. 파일 수정, 명령 실행, 다른 AI 호출, 외부 전송을 하지 말고 제공된 근거 안에서 criteria 각각에 대해 의견을 작성하라. 근거가 없거나 미실행이면 UNKNOWN으로 남겨라. request_sha256과 request_id를 변경하지 말고 reviewer에는 검토에 실제 사용한 provider, model, profile 및 별도 session_id 라벨을 적어라. 쓰기 행동을 했다면 writes_performed=true로 보고하라. 응답 형식은 다음 JSON 객체와 동일하게 하라."

~~~json
{
  "request_sha256": "<prepared request hash>",
  "request_id": "review-1",
  "reviewer": {"provider":"synthetic-B","model":"model-B","profile":"reviewer","session_id":"reviewer-1"},
  "writes_performed": false,
  "findings": [
    {"criterion_id":"Q1","status":"PASS","evidence":"synthetic control","recommendation":"retain"},
    {"criterion_id":"Q2","status":"UNKNOWN","evidence":"not executed","recommendation":"run actual test"}
  ]
}
~~~

예시는 가상 응답이며 실제 GPT 또는 Gemini 응답이 아니다. status는 PASS/FAIL/UNKNOWN. 각 기준은 정확히 한 번 반환하며 근거와 권고는 1~4000자. 예상 reviewer 라벨 불일치 또는 작성자와 동일 session_id는 거부한다. 실제 호스트 식별자가 없으면 로컬 세션 라벨이라는 사실을 명시하고 인증으로 해석하지 않는다.

    node skills/ai-orchestration-pro/scripts/review-exchange.mjs accept request.json PIN response.json

PIN은 독립 보관한 request_sha256으로 치환. response.json은 실제 받은 응답만 입력한다. 요청 변조, 응답 바인딩 오류, 다른 reviewer, 누락/중복/잘못된 기준은 종료 1. 승인/예산/가상 자료 제한 또는 수정 행위 신고에 따른 BLOCKED 종료 2. 정상 구조는 종료 0 및 REVIEW_RECEIVED_UNVERIFIED. reported_issues 및 reported_unknowns는 응답의 진술 개수일 뿐 실제 오류/미실행의 인증이 아니다. independent_validation=REQUIRED, completion=NOT_ESTABLISHED. 실제 근거와 현재 산출물, 테스트 및 사용량을 확인한 후 현재 담당자가 적용 여부를 판단한다. 자동 반영/merge/push 없음.

## 한계

승인, 사용량, 공급자, 세션 ID, 쓰기 여부 및 결과는 호출자/리뷰어 진술이다. 해시 일치는 원본 요청 무결성 확인에만 사용하며 응답자의 신원이나 사실성을 인증하지 않는다. 기술적 읽기 전용 권한 강제, 토큰 계측, 실제 작업 예약, 영속적인 중복/재전송 방지, 동시 작업 잠금, 응답 서명, 실제 독립 모델 실행은 아직 없음. 호출자가 실제 시도를 기존 usage 이력에 기록해야 한다. 같은 응답을 여러 번 읽는 것을 자동 차단하지 않는다. 입력 및 출력은 로컬 평문이며 심볼릭 링크 기본 파일 검사만 수행한다. 개인정보와 기밀은 넣지 않는다. 실제 호스트 연동 및 Windows/macOS, 보안/라이선스 및 독립 평가가 추가로 필요하다.
