# Phase 05H 통합 및 독립 검증 보고서

실제 저장소 `0ne7ung/AI-SKILL-SUITE-PRO`의 로컬 브랜치 `phase05h-integration`에 통합했다. Linux 합성 파일럿의 전체 회귀와 설치·연동이 통과했다. 배치된 파일의 해시와 실제 CLI 동작까지 확인했다. 정식 릴리스 상태는 NOT_APPROVED다.

| 구분 | Git 커밋 |
|---|---|
| 기준, 로컬 main | `f795638cd90d2f2f52a191ed22c9189d32fd5f9e` |
| 첨부 패치를 그대로 적용한 상태 | `d3a60ef` |
| 수정·문서화한 설치 대상 소스 | `666b6cb0e6543f9405a7ecbb308a181b2b3ec093` |
| 최종 인벤토리·시험 포함 검증본 | `b9c52deb0da0e8ac8a706ee4c0b803414b7c226b` |

작업 시작 시 로컬 main과 기준이 일치하고 작업 트리는 깨끗했다. 별도 로컬 브랜치를 사용했고, 종료 시 해당 브랜치의 상태와 main의 기준 커밋을 다시 확인했다. 신규 스킬 0개, 전체 16개다. 원격 쓰기, 실제 회사/GMP 자료 사용과 배포는 없었다.

## 원본 무결성

| 자료 | 독립 측정 결과 |
|---|---|
| ZIP SHA-256 | `c30ed71d7ff3a3747b2230c1baaa147acf8a9cfe952ae25485b440300362f770` |
| ZIP 구조·CRC | 멤버 15개. 중복 이름 0개, CRC 오류 0개 |
| 별도 첨부 매니페스트 SHA-256 | `6dd65e25b77f9e4cb4540dd46851425adae1d914efa7c3b8903e3aaccc60c34c`. ZIP 내부 매니페스트와 동일 |
| 원본 패치 SHA-256 | `fe2dcf5ab59c386878a36b16f475d553e94aa62a2976072ef4b3aa37acb83bdd` |
| 파일 검증 | 기존 Git blob 6개 일치, 신규 경로 3개 기준 트리에 없음. 후보 SHA-256 9/9 일치. 적용 직후 작업 트리 9/9 바이트 동일 |
| 설치 인벤토리 SHA-256 | `1089189279014433ede07d9ccc420b6a7d535cfcf9744ab0db91246481fc46ca`. 최종 Git 트리와 소스 커밋의 5개 스킬·27개 파일 일치 |

별도로 제공된 보고서도 ZIP 안의 문서와 동일했다. ZIP의 TAP는 원저자의 이력이다. 아래 집계는 이 작업에서 직접 수집한 로그에 근거한다. SHA-256은 파일 일치 확인에 사용했다. 발행자 서명은 검증 범위 밖이다.

## 재현과 수정

1. 후보 선택 시험은 119/119였지만 전체 Node 실행은 375/397로 실패했다. 기존 Review Exchange 입력 21개가 범위 필드 누락으로 실패했고 설치 fixture 한 건에서는 Session Guard import가 실패했다. 합성 체크포인트와 기존 리뷰 fixture에 프로젝트·접근 경계를 명시하고 CLI fingerprint를 다시 계산했다. 설치 인벤토리 사전 검사와 fixture에 Session Guard를 포함했다. 누락 시 디렉터리 생성 전에 거부하는 회귀 시험을 추가했다.
2. Quality Gate에서 두 경우를 재현했다. 바인딩이 유효하지만 TAP 형식이 미지원인 경우 실제 비정상 종료가 INSUFFICIENT로 표시됐고, 지원 형식 밖의 결과 줄이 정상 요약에 섞이면 PASS가 가능했다. 종료코드 실패를 보존하고 평면 TAP 본문의 결과·진단·주석 경계를 검사한다. 새 시험 두 개와 기존 실제 Node 성공·실패 프로세스 시험을 실행했다.
3. Continuous Learning은 유효하게 v2로 이관된 학습 체크포인트를 읽을 때 `invalid learning checkpoint`로 중단됐다. 기존 학습 기록의 내용 검증을 유지하면서 저널이 검증한 project_id·access_boundary를 다음 propose/decide에 보존한다. 승인·조회·후속 기록·과거 순번 조회를 시험했다.
4. 관련 SKILL.md 4개와 참조 계약, 합성 예제, 설치 문서 및 현재 매니페스트를 갱신했다. 기존 23개 파일 인벤토리는 과거 커밋의 재현용으로 보존했다. 현재 인벤토리는 실제 설치 대상 소스의 Git 객체에서 만들고 SKILL_MANIFEST_V2.json에 경로와 핀을 기록했다. 별도 시험에서 현재 인벤토리를 설치한 뒤 매니페스트의 helper 파일을 확인한다.
5. 기준 372개 및 후보 선택 119개의 TAP 시험 이름을 최종 합격 목록과 대조했다. 기존 시험 파일 삭제는 0개다. 테스트 변경은 신규 계약용 fixture·아티팩트 및 추가 회귀 검사에 한정했고 기존 통과 요건을 유지했다.

추가 재현 4건은 최초 0/4였다. 첫 수정 후 학습 회귀 시험 자체가 과거 head를 현재 head처럼 조회해 3/4였다. 최신 head와 명시적 과거 순번을 사용하도록 시험을 바로잡고 해시와 scope에 대한 단언을 유지해 4/4를 확인했다. 이 중간 실패도 원본 로그에 포함했다.

## 실행 결과

환경은 Linux, Node.js v22.16.0, Python 3.12.14다. Python은 저장소의 버전 지정 의존성을 설치한 전용 venv에서 실행했다. 실제 엔진 검사는 환경에 설치된 LibreOfficeDev 26.8.0.0.alpha0를 사용했다.

| 단계 | 명령 또는 원본 로그 | 종료코드 | 결과 |
|---|---|---:|---|
| 기준 재현 | logs/baseline-node.log, logs/baseline-python.log | 0, 0 | Node 372/372, Python 64/64 |
| 후보 원본 적용 | git apply --check --index, git apply --index | 0, 0 | 첨부 패치 원본 그대로 적용 |
| 후보 신규 / 선택 / 전체 | logs/h-candidate-25.log, h-candidate-119.log, h-candidate-node.log | 0, 0, 1 | 25/25, 119/119, 375/397 |
| 원본 리뷰 예제 | review-exchange.mjs prepare | 1 | checkpoint binding required |
| 추가 결함 재현·수정 | logs/h-extra-red.log, h-extra-green.log, h-extra-green-final.log | 1, 1, 0 | 0/4 → 3/4 → 4/4 |
| 최종 전체 Node | node --test --test-reporter=tap tests/test-*.mjs | 0 | 402/402. 실패·건너뜀·취소·TODO 모두 0 |
| 후보 신규 및 선택 재검증 | logs/h-final-candidate25.log, h-final-selected.log | 0, 0 | 원본 신규 25/25, 선택 121/121. 후자에 05H Quality Gate 시험 2개 포함 |
| 독립 Node 스크립트 | node tests/phase05-evidence.mjs, node tests/upstream-summary.mjs, node tests/wave5-helpers.mjs | 각각 0 | 32/32, 8/8, 20/20 |
| Session Guard 내부 사례 | node tests/test-session-guard.mjs | 0 | 37/37. 전체 Node가 이 파일도 실행하므로 단순 합산하지 않음 |
| 최종 전체 Python | python -m unittest discover -s tests -p 'test*.py' -v | 0 | 64/64. LibreOffice 실제 엔진 및 원본 보존 회귀 포함 |
| 정적 검사 | python scripts/validate-suite.py . 및 Node pilot, wave2, wave3, wave4 검사 | 각각 0 | 16개 스킬, 평가 사례 140개, 라우팅 사례 12개, 참조 링크 63개 |
| 실제 설치 | node scripts/stage-pilot.mjs의 plan, stage --apply-synthetic, verify | 각각 0 | 5개 스킬 27개 파일 149549바이트. VERIFIED_DRAFT_ONLY |
| 설치된 예제 | 배치 경로의 review-exchange.mjs prepare | 0 | READY_FOR_MANUAL_REVIEW, model_calls=0 |
| 실제 CLI 연동 | python ../pilot_smoke.py ../suite-pilot-05h ../phase05h-smoke | 0 | 기준 버전 v1 저장 → 신규 엔진 읽기 → 승인된 v2 추가 → 설치된 Context Pack → 리뷰 fingerprint·prepare·accept. 과거 v1 파일 바이트 동일 |
| 설치된 Quality Gate | smoke/actual-flat-tap.stdout, smoke/quality-gate.stdout | 0, 0 | 설치본에 대한 실제 Node TAP 및 문서의 정책 JSON을 사용. EVIDENCE_READY, NOT_CERTIFIED, release_ready=false. 리뷰 기록은 합성 대조군 |
| 최종 트리 검증 | git diff --check, git bundle verify, 새 기준 트리에서 최종 패치 재적용 후 git diff --cached --exit-code phase05h-integration -- | 각각 0 | 누적 패치 재적용 결과와 최종 검증 트리 동일 |

## 호환성과 잔여 위험

- Quality Gate는 정책·증거의 v2만 수용한다. v1을 보존하고 새 정책 승인 후 실제 시험·리뷰 증거를 다시 수집해야 한다. 지원하는 시험 원문은 Node 22의 평면 TAP이다. 제공된 원문·검토자 신원·권한·실제 환경의 진위는 별도 확인 대상이다.
- 기존 unbound v1 저널은 읽을 수 있다. Context Pack에 전달하려면 독립 보관한 head, 프로젝트, revision, 접근 경계를 확인하고 v2를 append한다. v2 이후 unbound 저장은 거부한다. Session Guard의 기존 unbound 비교는 유지되며 범위가 바뀌면 retained=false다.
- 실제 설치 검증 범위는 Linux의 새 로컬 프로젝트에서 실행한 5개 스킬 배치다. Documentation은 그 팩에 포함되지 않으며 같은 검증본의 독립 엔진으로 연동했다. Windows/macOS, 네이티브 호스트 활성화, 실제 모델/외부 리뷰어 호출, 운영 설치·업데이트·제거는 NOT_RUN이다. GMP·실제 회사 데이터는 사용하지 않았다.

## 재현 자료

`commands.tsv`에는 실제 명령·작업 디렉터리·종료코드·원본 로그 파일을 기록했다. `logs/` 안에는 이전 기준 검증부터 최종 재검증까지 원본 stdout/stderr 결합 로그와 실행 메타데이터가 있다. `smoke/`에는 종단 간 시험의 입력·아티팩트·프로세스별 stdout/stderr가 있다. `installation/PILOT.json`은 실제 설치 영수증이다. `input/`에는 원본 ZIP 및 별도 매니페스트와 보고서를 담았다. `Phase05H.bundle`은 기준 커밋을 전제로 한 로컬 브랜치 번들이며 `Phase05H.patch`는 같은 결과의 누적 패치다. `SHA256SUMS`에는 묶음 구성 파일의 해시가 있다.

## 변경 파일

총 29개. M은 수정, A는 추가다.

```text
M	architecture/INSTALLATION_AND_RELEASE.md
A	architecture/PILOT_INVENTORY_05H.json
M	architecture/SKILL_MANIFEST_V2.json
A	docs/PHASE05G_GPT_LOCAL_CANDIDATE.md
M	scripts/stage-pilot.mjs
M	skills/ai-efficiency-pro/SKILL.md
M	skills/ai-efficiency-pro/references/context-pack.md
M	skills/ai-efficiency-pro/references/session-guard-workflow.md
M	skills/ai-efficiency-pro/scripts/context-pack.mjs
M	skills/ai-efficiency-pro/scripts/session-guard.mjs
M	skills/ai-orchestration-pro/SKILL.md
M	skills/ai-orchestration-pro/assets/review.synthetic.json
M	skills/ai-orchestration-pro/references/review-exchange.md
M	skills/documentation-pro/SKILL.md
M	skills/documentation-pro/references/checkpoint-contract.md
M	skills/documentation-pro/references/continuous-learning.md
M	skills/documentation-pro/references/project-memory.md
M	skills/documentation-pro/scripts/continuous-learning.mjs
M	skills/documentation-pro/scripts/project-memory.mjs
M	skills/quality-testing-pro/SKILL.md
M	skills/quality-testing-pro/references/quality-gate.md
M	skills/quality-testing-pro/scripts/quality-gate.mjs
M	tests/test-context-pack.mjs
M	tests/test-continuous-learning.mjs
A	tests/test-phase05g-hardening.mjs
A	tests/test-phase05g-memory.mjs
M	tests/test-quality-gate.mjs
M	tests/test-review-exchange.mjs
M	tests/test-stage-pilot.mjs
```
