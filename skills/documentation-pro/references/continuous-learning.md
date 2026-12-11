# Continuous Learning PRO — 검토형 작업 교훈 파일럿

이 기능은 Documentation PRO의 선택적 Node.js 22 도구이며, 새로운 스킬이나 모델 학습·가중치 수정 기능이 아니다. 일반 프로젝트 체크포인트 저장과 실패 진단·현재 작업 예산은 기존 도구를 그대로 사용한다. 명시적으로 승인된 가상 시험 자료만 사용한다. 별도 로컬 저장 루트(기존 일반 project-memory 루트와 분리), 독립 보관된 최신 head SHA-256, 승인된 사용자 검토 절차가 필요하다. Git 추적/동기화 밖의 신뢰할 수 있는 로컬 디렉터리를 사용한다. 과거 교훈의 재사용은 현재 정책, 권한, 증거보다 우선하지 않는다.

전용 학습 저널은 기존 v1으로 시작한다. 운영자가 해당 학습 체크포인트를 Project Memory 절차로 명시적으로 v2로 이관한 경우 이후 propose와 decide는 기존 프로젝트와 접근 경계를 그대로 보존한다. 과거 스냅샷의 조회에는 최신 head와 과거 순번을 사용한다.

## 실행 계약

스킬 디렉터리 기준 ROOT는 이미 존재하는 전용 디렉터리, PROJECT는 소문자/숫자/하이픈 1~48자(첫 글자는 소문자/숫자). HEAD는 첫 생성 GENESIS, 이후 마지막 저장 응답 sha256을 별도 신뢰 위치에 보존한 값. UNPINNED 불허. 성공한 변경마다 새 head를 저장한다. 동시 변경 또는 head 불일치 시 최신 기록을 승인된 경로에서 대조하고 재검토하며 맹목적으로 재시도하지 않는다.

    node scripts/continuous-learning.mjs propose ROOT PROJECT HEAD candidate.json evidence.json
    node scripts/continuous-learning.mjs decide ROOT PROJECT HEAD decision.json evidence.json
    node scripts/continuous-learning.mjs decide ROOT PROJECT HEAD reject-or-revoke.json
    node scripts/continuous-learning.mjs lookup ROOT PROJECT HEAD query.json evidence.json
    node scripts/continuous-learning.mjs inspect ROOT PROJECT HEAD
    node scripts/continuous-learning.mjs restore-preview ROOT PROJECT HEAD SEQUENCE

모든 입력 JSON은 UTF-8, 정해진 필드만 허용. 1~65536 바이트의 일반 파일. 증거 파일은 사용자가 확인한 가상 자료의 정규화된 관찰 기록이며 원본 검토를 대체하지 않는다. 결과 FAIL/PASS/USER_CORRECTION을 구분하며 미실행 자료를 성공 근거로 등록하지 않는다.

~~~json
{"data_class":"synthetic","project_id":"demo","key":"import-retry","scope":{"revision":"r1","environment":"linux"},"result":"FAIL","observation":"가상 중복 이벤트 재현"}
~~~

후보 예시 (EVIDENCE_SHA를 실제 증거 파일의 원문 SHA-256 64자리로 치환):

~~~json
{"id":"lesson-1","key":"import-retry","scope":{"revision":"r1","environment":"linux"},"kind":"FAILURE","lesson":"같은 재시도 전에 승인된 ID 증거를 대조한다.","evidence_sha256":"EVIDENCE_SHA","supersedes":null,"restores":null}
~~~

kind는 FAILURE/IMPROVEMENT/CORRECTION이며 해당 증거 result는 각각 FAIL/PASS/USER_CORRECTION. id/key는 프로젝트 ID와 같은 형식. revision/environment 각 100자, lesson 800자, observation 2000자 이하의 공백 없는 양끝·제어 문자 없는 문자열. 실패 이력에는 이미 수행한 접근, 실패 증상 및 다음 증거를 사람이 검토한 관찰/교훈으로 요약한다. 원본 실패 진단 원장을 자동 수집하거나 복제하지 않는다. 후보 입력의 해시가 아니라 도구가 정규화한 후보의 candidate_sha256을 반환한다.

별도 승인 단계 (CANDIDATE_SHA를 propose 응답 값으로 치환):

~~~json
{"id":"lesson-1","candidate_sha256":"CANDIDATE_SHA","action":"APPROVE","reviewer":"owner","reason":"가상 근거를 검토함"}
~~~

APPROVE는 같은 증거 파일을 다시 검증한다. REJECT 및 REVOKE에는 증거 파일 인자를 주지 않는다. reviewer 80자, reason 400자 이하. 이 명령은 신원 인증이나 권한 관리를 구현하지 않으므로 사용자가 실제 승인했는지 호출자가 확인해야 한다. 승인되지 않은 AI는 자신에게 승인 권한이 있다고 간주하면 안 된다.

조회 입력:

~~~json
{"key":"import-retry","scope":{"revision":"r1","environment":"linux"},"evidence_sha256":"EVIDENCE_SHA"}
~~~

동일 프로젝트·키·버전·환경·증거 SHA를 가진 APPROVED 기록 하나만 ADVISORY_ONLY로 반환한다. 원문 SHA를 다시 검사하며, 근거 또는 환경이 달라지면 NO_MATCH 또는 오류가 발생한다. 조언은 실행/검증/권한 승인이 아니다. 최신성 및 적용 적합성을 호출자가 재확인한다. lookup은 자동 호출되지 않는다.

## 상태와 복원
PENDING -> APPROVED 또는 REJECTED. APPROVED -> SUPERSEDED 또는 REVOKED. 한 키당 최대 활성 1개 및 대기 1개; 키가 같고 활성 기록이 있다면 supersedes에 해당 ID를 명시해야 한다. 기존 활성은 대체 후보가 실제 승인될 때까지 유지되고, 승인 시 원자적인 단일 스냅샷으로 기존 상태를 SUPERSEDED로 기록한다. 승인 철회 시 이전 기록을 자동 활성화하지 않는다. 과거 상태는 restore-preview로만 읽고, 재사용하려면 새로운 후보 ID, restores에 과거 SUPERSEDED/REVOKED ID, 같은 키/종류/교훈, 다른 증거 해시 및 별도 승인을 요구한다. 기존 기록 및 승인 근거는 지우지 않는다. 기존 활성 후보가 있다면 supersedes도 명시한다. 새 증거의 실제 신규성/독립성은 해시 차이만으로 인증되지 않는다.

최대 32개 후보(종결 기록 포함), 기존 project-memory의 128개 스냅샷 및 파일 한도 적용. 더 큰 장기 운용은 별도 승인 보존/보관 정책을 설계해야 한다. 기존 저장 엔진은 그대로 사용하며 일반 프로젝트 저널을 학습 저널로 덮어쓰지 않는다. 전용 루트에 일반 project-memory save를 직접 사용하지 않는다. 기록은 체크포인트의 decisions 항목 내 정규화된 JSON 문자열로 저장된다.

## 범위와 한계
같은 key의 정확한 충돌만 검사하고 다른 키의 자연어 의미 충돌이나 위험한 조언을 자동 식별하지 않는다. 과거 증거의 파일 무결성만 검사하며 관찰 진실성, 실제 시험 실행, 승인자 신원·동의, 시간·환경 최신성, 권한 정책을 인증하지 않는다. 합성 데이터 라벨만으로 기밀 검출이 되지 않는다. 저장소는 평문이며 자동 삭제/보존, 암호화, 인증, 서명, 백업, 악의적인 동시 수정 방어, 실제 정전 복구를 보장하지 않는다. 기존 project-memory의 독립 head pin 및 내구성 한계가 적용된다. JSON.parse의 중복 키 허용도 남아 있다. 자동 학습, 실제 호스트 활성화, 모델 성능 향상/토큰 절감은 미검증이며 회사 시스템에 사용하지 않는다.
