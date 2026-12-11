# Windows 설치·업데이트·복구 및 배포 계약 v0.3.0

정식 설치·업데이트·제거는 설계 전용이며 해당 스크립트는 미제작. Phase 05G-2b에서 신규 가상 프로젝트 전용 Node.js 배치 파일럿을 구현했다([개발·시험 범위](../docs/PHASE05G2B_INSTALLATION_PILOT.md)). 기존 프로젝트 적용, 업데이트/제거, Windows 실기 및 릴리스는 미완료. Phase 02 F20 및 R09-F05/R10-F01/R11-F01/R11-F02 기반. 프로젝트 범위 설치, 명시 승인, 가역성, 재현 가능한 배포를 목표로 한다.

## Phase 05H 로컬 설치 파일럿

가상 프로젝트에서 현재 다섯 pilot 스킬을 함께 배치할 때는 `architecture/PILOT_INVENTORY_05H.json`을 사용한다. 소스 커밋은 `666b6cb0e6543f9405a7ecbb308a181b2b3ec093`이며, 고정된 파일은 27개다. 기록된 SHA-256을 검토한 뒤 저장소 루트에서 아래 명령을 실행한다. 대상의 상위 디렉터리는 이미 존재해야 하고 대상 디렉터리는 새 경로여야 한다.

```sh
inventory=architecture/PILOT_INVENTORY_05H.json
pin=1089189279014433ede07d9ccc420b6a7d535cfcf9744ab0db91246481fc46ca
target=../suite-pilot-05h
node scripts/stage-pilot.mjs plan . "$target" "$inventory" "$pin"
node scripts/stage-pilot.mjs stage . "$target" "$inventory" "$pin" --apply-synthetic
node scripts/stage-pilot.mjs verify "$target" "$inventory" "$pin"
review="$target/.agents/skills/ai-orchestration-pro"
node "$review/scripts/review-exchange.mjs" prepare "$review/assets/review.synthetic.json"
```

Review Exchange는 AI Efficiency의 Context Pack과 Usage Plan을 호출하고, Context Pack은 같은 디렉터리의 Session Guard로 범위를 확인한다. 이 인벤토리에는 Quality Gate v2와 위 의존성이 포함된다. Documentation은 별도 스킬이며, 독립 저널의 승인된 v2 체크포인트를 명시적으로 전달할 수 있다. 이전 `PILOT_INVENTORY_V1.json`은 기존 커밋 `02fe251`의 재현용이다. 배치 영수증의 `VERIFIED_DRAFT_ONLY`는 로컬 파일 설치와 해시 확인을 나타낸다. 호스트의 자동 인식·활성화는 별도 시험이다.

## 1. 인터페이스 (예정)
install.ps1 -ProjectRoot <path> -Pack pilot|full [-WhatIf]
update.ps1 -ProjectRoot <path> -PackageRoot <path> [-WhatIf]
uninstall.ps1 -ProjectRoot <path> [-WhatIf]
validate.ps1 -ProjectRoot <path>
PowerShell 5.1/7 지원 후보, 실제 테스트로 확정. 기본 dry run/계획 표시 후 명시 적용 옵션(-Apply 설계 예정), 적용과 WhatIf 동시 사용 금지. 전체 스킬/전역 범위는 기본값 아님. 실행 정책을 우회하거나 관리자 권한을 요구하지 않는다. 경로는 LiteralPath/.NET API 사용, 명령 문자열 eval 금지. UTF-8 파일을 바이너리 복사하여 원본 해시 보존.

## 2. 패키지/설치 상태 분리
릴리스에는 version, manifest schema, 각 상대 경로·SHA-256, 크기, source commit, 지원 상태 및 의존성 목록. 해시 검증은 무결성 검사이지 서명이나 발행자 신원 증명 아님. 신뢰된 배포 경로 및 사전 검토 별도. 기본 네트워크 다운로드/의존성 자동 설치 없음.
프로젝트 로컬 .ai-skill-suite/ 아래 installation.json(관리 파일/해시/버전/소유권), transactions/<id>/journal.json 및 백업, lock 파일. 로컬 상태 및 로그는 Git에 실수로 포함되지 않도록 안내/검사; 기존 .gitignore를 자동 수정하지 않음. 사용자 코드/비밀정보 백업을 개인 저장소에 올리지 않음. 패키지 canonical skills/ -> 프로젝트 .agents/skills/<id>/.
설치 상태에 preexisting-identical(기존 동일 파일, 미소유), managed-created(신규 생성), managed-replaced(이전 관리 파일의 버전 교체) 구분. 기존 동명 사용자 파일은 원칙적으로 충돌 중단. AGENTS 템플릿은 검토용 별도 파일이며 자동 병합·덮어쓰기 없음.

## 3. 적용 전 검사
- 대상 root 명시, 존재 및 실제 경로 확인. 파일 목록/해시·버전·schema 확인. 경로는 상대 경로만 허용, .. / 절대 경로 / ADS / Windows 예약 이름 / 대소문자 충돌 / reparse point 및 심볼릭 링크를 검사. 관리 파일과 패키지가 목표 경계 밖을 가리키면 중단. root 자체 reparse 포함 실제 경계 판단; 확인 불가능하면 중단.
- 대상 Git 상태와 기존 파일, 호스트별 중복 스킬, 쓰기 가능 여부 및 잠금 확인. 기존 설정·타 스킬·공급자 로그인은 건드리지 않는다.
- 계획: create/keep/update/conflict/skip 목록과 영향 범위 표시. dry run은 대상 디렉터리/잠금/백업도 생성하지 않음. 충돌 시 수정 없이 종료. installer는 버전 하향이나 로컬 수정의 묵시적 덮어쓰기 금지.
- 적용 전에 lock 획득 후 재검사하여 TOCTOU 위험을 줄임. 외부 프로세스가 임의 변경할 수 있는 환경에서 완전한 원자성을 보장하지 않으며 에이전트를 종료한 상태에서 적용 권장.

## 4. 트랜잭션
1. 적용 전 원본/대상 파일 해시를 다시 검증. journal 및 관리 경로 내 stage 생성, 파일 단위 백업과 계획 기록. 백업 접근권한 제한. 경로·파일별 이전 상태 기록.
2. stage에서 전체 SKILL.md/참조 검증. 적용 시 각 파일 교체 직전 해시 및 경계 재확인; 파일 단위 원자적 rename 가능한 경우 사용. 실패하면 역순 복구. 다중 파일 전체가 하나의 OS 원자적 연산이라는 보장 없음.
3. 적용 결과 전체 해시 확인 후 installation.json을 마지막에 기록하고 journal COMMITTED. 완료 뒤 lock 정리. 새로 만들었던 빈 디렉터리만 안전하게 정리. 불일치 시 새 성공 상태 미기록.
4. 중단/프로세스 종료 후 미완료 journal 발견 시 자동 덮어쓰기 금지. 복구 계획 및 충돌 확인, 기존 파일이 설치 이후 바뀌었으면 보존하고 수동 판단. 롤백 성공/실패 경로 명시.
5. 재실행: 동일 version/hash는 no-op; 사용자가 변경한 관리 파일은 충돌; 이전 관리 파일과 일치할 때만 update 허용. 사전에 검증한 패키지만 사용.

## 5. 제거
관리 manifest가 소유한 파일만 확인. 파일 내용이 설치 후 해시와 일치할 때 삭제/이전 관리 버전 복원. preexisting-identical, 사용자 수정 파일, 비관리 파일은 보존. 백업 손상/누락 시 중단 후 사유. 설치 기록과 변경 목록 출력. 다른 스킬·전역 설정·Git 데이터 삭제 금지. 전체 .agents/skills, 프로젝트 root 재귀 삭제 금지.

## 6. 릴리스/검증
- build: 명시적 파일 allowlist, 불필요한 로그/캐시/비밀 제외, zip 경로 및 manifest 해시 재검사. Git 태그 및 release는 사용자 승인된 범위에서만. 회사 정책상 반입/사용 승인 별도.
- static: 표준 metadata/경로/참조/호스트 전용 명령/라이선스 매핑 검사. 이름·경로 충돌 검사. 실패하면 release 차단.
- install tests: 가상 신규/기존 프로젝트, 한글·공백 경로, dry run 무변경, 동일 재실행, 기존 동일/상이 파일, 중단/복구, 수정된 관리 파일 보호, 악성 경로·symlink/junction, 잘못된 패키지 해시, 병렬 설치 lock, 불완전 journal, 업데이트/제거 후 보존. PowerShell 5.1 및 7 환경 분리. 실제 Windows에서 실행되기 전에는 성공 선언 금지.
- version: 설계 0.3.0, pilot 후보 0.4.x, 첫 검증 릴리스 1.0.0은 게이트 통과 이후. 업데이트에는 변화 이유/호환성/테스트 근거/미해결 명시. 공급자 호환이 일부만 확인되면 범위를 제한한 pre-release로 표시.
