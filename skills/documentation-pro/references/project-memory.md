# Persistent Project Memory — 로컬 체크포인트 저널

Node.js 22 기준 선택적 도구. 사용자가 지속 저장과 저장 위치를 승인한 경우만 호출한다. Documentation 스킬 단독으로 실행할 수 있으며 Efficiency의 구조화 checkpoint 계약을 제한적으로 재사용한다. 외부 패키지, 모델 호출, 네트워크, 자동 로그 수집 없음.

## 실행
스킬 디렉터리 기준이며 ROOT는 이미 존재하는 신뢰할 수 있는 로컬 전용 디렉터리, PROJECT는 영문 소문자·숫자로 시작하는 1~48자 영문 소문자/숫자/하이픈 ID이다. Git 추적/클라우드 동기화 대상 밖의 승인된 접근 제한 저장소를 사용한다.

    node scripts/project-memory.mjs save ROOT PROJECT GENESIS input.json
    node scripts/project-memory.mjs save ROOT PROJECT EXPECTED_HEAD input.json
    node scripts/project-memory.mjs load ROOT PROJECT EXPECTED_HEAD
    node scripts/project-memory.mjs history ROOT PROJECT UNPINNED
    node scripts/project-memory.mjs restore ROOT PROJECT EXPECTED_HEAD 1

EXPECTED_HEAD는 독립적인 신뢰 위치에 보존한 직전 저장 응답의 sha256으로 치환한다. 최초 저장만 GENESIS. 읽기에서 UNPINNED는 확인되지 않은 최신 상태를 탐색하는 용도이며, 이를 독립 검증으로 표현하지 않는다. restore는 현재 head의 일치를 검증한 뒤 과거 스냅샷을 읽기 전용 반환한다. 되돌리기를 적용할 때는 사용자가 승인한 새 스냅샷으로 기록하며 과거 파일을 덮어쓰지 않는다.

## 입력 예시 (synthetic)
~~~json
{
  "reason": "가상 단계 완료",
  "checkpoint": {
    "project_id": "demo",
    "access_boundary": "local",
    "task_id": "T01",
    "goal": "가상 프로젝트 개선",
    "revision": "r1",
    "data_class": "synthetic",
    "next_action": "다음 가상 테스트",
    "constraints": [{"id":"C1","detail":"로컬 자료만 사용"}],
    "decisions": [{"id":"D1","detail":"기존 구조 유지"}],
    "failed_attempts": [{"id":"F1","detail":"첫 번째 가상 접근 실패"}],
    "verification": [{"id":"V1","detail":"Windows 실기 미실행","status":"NOT_RUN"}],
    "pending": [{"id":"P1","detail":"독립 검토"}],
    "sources": [{"id":"S1","detail":"SPEC.md"}]
  }
}
~~~
정확한 필드 집합을 요구한다. 그룹당 최대 100개, 항목 ID 전역 고유, ID 최대 256자, 상세/목표/작업 ID/revision/다음 행동 최대 4000자, reason 최대 1000자. 검증 상태 PASS/FAIL/NOT_RUN/BLOCKED, 데이터 분류 synthetic/approved_local. 라벨은 실제 승인이나 사실을 인증하지 않는다. 데이터 클래스가 맞더라도 기밀을 기록하지 않는다. 체크포인트마다 필요한 전체 현재 상태를 보존한다. 코드의 revision 문자열은 실제 Git 커밋을 조회하지 않는다.

예시의 PROJECT는 demo다. project_id와 access_boundary를 함께 지정하면 v2(2.0.0)를 저장한다. 내부 프로젝트 ID는 저널의 PROJECT와 일치해야 한다. access_boundary는 공백만으로 구성할 수 없고 최대 256자다. v1(1.0.0)은 두 필드가 없는 기존 형식이다.

### 기존 저널 이관

1. 독립 보관한 최신 head로 load를 실행하고 프로젝트·현재 revision·접근 경계를 확인한다.
2. 기존 checkpoint 전체를 보존한 채 두 필드를 명시한다. 승인된 사유와 기존 head를 사용해 같은 저널에 save한다.
3. 새 head로 load하여 v2 및 두 값을 확인한 뒤 Context Pack에 전달한다. 이전 스냅샷과 해시는 그대로 보존한다. v2 이후 v1 추가는 거부한다. head 충돌 시 최신 기록을 다시 확인한다.

## 저장과 복원
프로젝트별 project-PROJECT 폴더 안에 000001.json부터 순차 스냅샷을 만든다. 이전 파일 원문 SHA-256과 순번 및 프로젝트 ID를 연결한다. 예상 head가 현재와 다르면 중단; 파일을 먼저 쓰고 fsync한 뒤 같은 디렉터리의 배타적 hard link로 공개한다. hard link 미지원 파일시스템에서는 실패하며 덮어쓰기 대체 경로 없음. 미공개 pending-*.tmp는 조회 결과에서 건수만 보고하고 자동 삭제하지 않는다. 손상된 스냅샷이나 순번 공백, 프로젝트 불일치는 실패 처리하며 이전 정상 스냅샷으로 조용히 자동 후퇴하지 않는다.

최대 128개 스냅샷, 각 256 KiB 이하, 디렉터리 항목 최대 512개. 한도 도달 시 승인된 별도 보존/아카이브 필요; 자동 삭제/압축/보관 기간 관리 미구현. 새 읽기 시 전체 체인을 확인하며 history는 내용 대신 메타데이터만 반환한다. 예상 head는 별도 신뢰 위치에 보관해야 말단 삭제 및 전체 체인 재작성도 확인할 수 있다. 해시는 전자서명이나 위변조 불가능성을 보장하지 않는다.

## 보안 및 한계
평문 JSON이며 암호화/비밀 탐지/권한 강제/백업/동기화/계정 메모리가 아니다. 사용자별 권한과 보존/삭제 요구는 별도 승인 정책으로 관리한다. 경로 및 심볼릭 링크 기본 검사는 신뢰할 수 있는 로컬 환경 가정이며 경쟁 조건, 상위 경로 리디렉션, junction, hard link 공격을 완전히 막지 않는다. 파일 데이터 fsync만 수행하며 디렉터리 fsync 미실행으로 실제 정전/장치 손상 내구성은 보장하지 않는다. Windows/macOS 및 네트워크 파일시스템 실기 미실행. 저장/읽기 결과는 과거에 제공한 정보의 바이트/형식을 보존한 것이며 내용의 사실성·최신성·실제 승인·사용자 동의·실제 모델 기억을 인증하지 않는다. 복원 후 관련 원문과 검증 상태, 현재 수정 상태, 권한을 확인한 다음 재개한다.
