# 작업 중단 및 인계 기록
동일 시점의 인계는 Efficiency의 session-guard checkpoint/compare를 필요할 때 사용한다. 별도 스킬이 설치되어 있지 않으면 같은 구조의 수동 기록으로 전환한다. 기록 저장과 실제 전달은 다른 승인 단계다.
목표/작업 ID/기준 revision/다음 행동 및 데이터 분류를 먼저 기록한다. constraints, decisions, failed_attempts, verification, pending, sources에 각 고유 ID와 필요한 근거를 남긴다. 검증은 PASS/FAIL/NOT_RUN/BLOCKED를 실제 증거와 연결한다. 비밀값/개인정보/회사 내부 원문을 이 기록에 임의 저장하지 않는다. 승인 라벨은 실제 권한 인증이 아니다.
Context Pack 전달 시 체크포인트에 project_id와 access_boundary를 함께 기록하고 현재 요청과 일치하는지 확인한다. 비교 시 두 값의 변경도 보존 실패로 기록한다.

압축 또는 인계 전후의 동일 시점 기록을 비교하고 중요 항목이 변하면 승인된 원문을 확인한다. 새로운 결정/검증 결과는 새로운 revision에 이유와 원문 근거를 남긴다. 누락이나 오류가 있어도 예전 상태와 맞추기 위해 허위로 수정하지 않는다.
도구는 문자열 및 상태 비교에 불과하며 호스트 압축이나 원문 전체 재조회, 의미 보존, 지속 저장, 최신성 또는 수신자 접근 가능성을 인증하지 않는다.
