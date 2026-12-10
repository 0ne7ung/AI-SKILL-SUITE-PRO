# Smart Routing — 선택적 구조화 라우팅 보조 도구

사용자 목표를 해석한 호스트가 의미 분류와 실제 가용/이미 로드된 스킬을 확인한 뒤 필요할 때 사용한다. 단순 요청에는 호출하지 않는다. 16종 기존 스킬의 책임 경계를 재사용하며 새 스킬을 추가하지 않는다. 이 도구는 자연어 분류기, 실제 스킬 loader, 권한/안전 강제 엔진, API 호출기, 호스트 hook이 아니다. 입력 라벨은 호출자 진술이며 실제 상태와 승인 확인이 필요하다.

    node scripts/route-plan.mjs input.json

스킬 디렉터리 기준. 입력은 신뢰할 수 있는 64 KiB 이하 로컬 JSON. 정확히 일곱 필드:
- goal: direct, context, delegate, plan, implement, design, database, debug, verify, security, research, record, gmp, office, analyze, automate, learn 중 하나. 다단계 작업이면 실제 단계별 목표에 맞춰 별도 계획.
- needs: document_format, data_analysis, code_integration, failure_reproduction, independent_checks, database_contract, external_facts, durable_record, implementation_plan 중 필요한 보조 목적만 우선순위 순서대로; 없으면 [].
- risks: gxp, security 중 실제 실질 위험; 없으면 []. 불확실하면 위험을 누락하지 않고 검토.
- source_scope: provided_only 또는 external_permitted. 전자에서는 외부 조사 전용 스킬을 보수적으로 제외한다. 제공 자료 안의 검토는 적절한 주 스킬에서 수행할 수 있다.
- available: 실제 가용 스킬 ID 배열. 설치되어 있다고 추정하지 않는다.
- loaded: available의 부분집합. 현재 세션에 정확한 버전과 범위로 읽혔고 현재성이 확인된 스킬만 표시한다. 필요한 참조 파일까지 읽었다는 의미는 아니다.
- max_new_skills: 0~16의 명시적인 신규 로딩 예산. 기존 로드 스킬 재사용은 이 숫자에 포함되지 않는다. 예산은 토큰이나 실제 호출 한도가 아니다.

필수: 주 스킬과 식별된 GMP/보안 검토. 예산 부족, 가용성 부족, 제공 자료만의 범위 위반 시 BLOCKED_REQUIRED(종료 2)로 표시하고 부분 실행을 추천하지 않는다. 사용자가 정한 제약을 몰래 넓히거나 검토를 건너뛰지 않는다. 보조 스킬은 우선순위대로 선택, 중복 제거 및 재사용 계획. 선택하지 못한 보조 스킬은 REVIEW_DEFERRED로 사유를 표시(종료 0); 실제 필요 여부 및 남은 제약을 재검토한다. 필수 미해결이 없고 보조 누락도 없으면 READY_PLAN 또는 DIRECT. 입력 오류 종료 1. 모든 출력은 실행 전 계획이며 agent_calls=0, approval=NOT_GRANTED, execution=NOT_RUN. 기존 호스트의 자동 탐색/활성화와 실제 효율 효과는 별도 검증한다. 고위험 업무 승인이나 QA 검토를 대체하지 않는다.

호스트가 지원하는 경우에만 사용. 파일 경로/코드/비밀/회사 자료/원문을 입력할 필요가 없다. 단순 업무에서 이 도구를 호출하는 비용이 예상 이익보다 크면 기존 공통 작업 규칙대로 바로 수행한다.
