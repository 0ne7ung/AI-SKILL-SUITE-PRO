# Phase 05A — 증거 기반 품질 검증 및 첫 실제 평가 과제
기준: 6ca3dc19ecf28b9cb9d26cd26d9b5bad71fc94da. 범위는 실행 보조 도구 5개, 기존 테스트 2개, 평가 증거 계약, Office 검사 결함 및 P01 개발용 fixture. 16개 스킬 전체의 내용 감사 및 독립 모델 리뷰 완료가 아니다.

## 실제 실행
- Linux, Node.js v22.16.0. GitHub 원본 7개를 로컬 재구성하고 Git blob SHA를 모두 대조하여 일치 확인. 기존 테스트 파일 실행 20/20, 8/8. Office CLI 정상 입력 exit 0, 합계 불일치 exit 2. 원본 Office 함수가 nonsense 주소, 빈 등호 수식, 객체 캐시를 포함한 입력을 통과시킨 문제 재현.
- Office 주소 범위·중복·수식 공백·cache primitive 검사 보강. 새 evidence gate 및 Office 회귀 테스트 실행 32/32, 기존 테스트 재실행 28/28. 전체 60개 assertion. Windows에서는 심볼릭 링크 시험 1개 조건부 제외.
- P01: 원래 결함 fixture 공개 테스트 1/2 통과(exit 1), 채점 7/10 통과(exit 1). 로컬 임시 복사본을 기준 수정(OR를 nullish coalescing으로 변경)한 뒤 공개 테스트 2/2 및 채점 10/10 통과(exit 0). 수정본은 benchmark workspace에 덮어쓰지 않음. 이것은 채점기 구별 능력의 smoke test이며 AI 성능 점수가 아니다.
- 실제 실행 파일 SHA는 PHASE05A_LOCAL_RUN.json에 기록. 원격 업로드 후 해당 blob을 대조해야 한다.

## 증거 검사 사용법
1. 먼저 architecture/EVAL_RESULT_V2.schema.json에 맞는 JSON인지 별도 JSON Schema validator로 확인한다. 이번 semantic gate는 스키마 파서를 대체하지 않는다.
2. 실제 호스트에서 나온 호출/검사 증거를 민감정보 제거 후 별도 로컬 evidence-root에 보관한다. evidence 값은 sha256:<64자리 소문자 해시>:<root 기준 상대 경로> 형식. trigger는 activation이라는 critical check, behavior/transfer는 실제 사례의 check ID/critical 값을 모두 사용한다.
3. node scripts/validate-eval-evidence.mjs result.json evals/debugging-pro/cases.json evidence-root
4. exit 0은 semantic 검사만 통과; exit 2는 조건/증거 불일치, exit 1은 입력/실행 오류. 스킬이 실제 호출됐는지 및 파일 내용이 진실한지는 별도 독립 평가자가 확인한다.
검사 범위: baseline/with_skill/explicit, trigger/behavior/transfer. regression/smoke/host_probe는 미지원. 10MiB 이하 로컬 파일 및 보수적인 ASCII 상대경로만 지원. 심볼릭 링크 및 경로 이탈 거부. 변경 가능한 비신뢰 디렉터리의 경쟁 조건이나 파일 생성자의 신원 인증은 보장하지 않는다.
5. node tests/phase05-evidence.mjs, node tests/wave5-helpers.mjs, node tests/upstream-summary.mjs

## P01 개발 과제
TASK.md와 workspace만 독립 모델 작업 공간으로 복사. grader는 별도 채점 공간에 두되 이 공개 개발 fixture는 숨은 holdout이 아님. 모델에게 grader 수정 권한을 주지 말고, 생성 코드는 비밀·네트워크·실데이터 없는 허가된 폐기 가능 격리 환경에서만 실행한다. grade.mjs 자체는 보안 샌드박스가 아니다. 공개 테스트와 grader 파일은 기준 SHA로 확인하고 후보 diff 및 노트 보존을 검토한다. 실제 세 모델 비교군 실행과 통계적 동급 검증은 NOT_RUN.

## 남은 품질 작업
Phase05B: 전체 실제 YAML/JSON Schema 검증, 원본 대비 세부 스킬 내용 감사, 라이선스/NOTICE, 실제 Office 파일 도구, 나머지 평가 fixture 및 호스트 계측/실행 하네스. 독립 Gemini 리뷰는 실제 별도 Gemini 실행 환경 또는 사용자가 전달한 결과가 필요하며 현재 미실행. Phase06 호스트·3군 평가, Phase07 설치/배포. 이번 변경은 내부 회사 파일 및 데이터를 사용하지 않음.
