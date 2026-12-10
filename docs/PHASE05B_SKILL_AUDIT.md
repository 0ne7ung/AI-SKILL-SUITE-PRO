# Phase 05B — 16종 스킬 내용 감사 및 통합 검증기
기준 395a471915a5c611d96cc9ed5e302c24fdcf4b86. 내용 개정 d0a1b8bedbdb6b4accb3d1fe3a517d61890b5274; 검증 도구 및 최종 교정 3383d1a3d398a02d319c2300bb0aec2330cd4072. 상태: CONTENT_AUDITED_NOT_RELEASED. 작성자의 자체 감사로 독립 모델 리뷰/실기 성능 검증이 아니다.

## 1. 감사 결과
16개 SKILL.md 본문을 직접 재조회하여 역할·범용성·실패 및 완료 조건을 검토했다. 기존 128개 기본 평가의 질문/기대 활성 및 행동 검사 항목도 읽었다. 9개 SKILL.md 수정, 7개 본문 유지. 전문 참조 전체의 줄 단위 재감사, 라이선스 및 추가 규제 원문 전수 검증은 포함하지 않는다.

| 스킬 | 본문 포함 파일 줄 수 | 참조 링크 | 조치 | 검토 사항 |
|---|---:|---:|---|---|
| ai-efficiency-pro | 74 | 1 | 수정 | 현재 세션 효율 및 즉시 요약; 장기 저장/실제 AI 호출 분리 |
| ai-orchestration-pro | 84 | 1 | 수정 | 승인된 실제 협업 시에만 프로필 조회; 요약 요청으로 자동 위임 금지 |
| planning-pro | 78 | 1 | 수정 | 별도 계획 산출물과 소규모 구현 내부 계획 구분 |
| developer-pro | 85 | 2 | 수정 | 서버/DB/TypeScript 전제 조건화; UI/DB/오류/자동화 전용 요청 분리 |
| frontend-design-pro | 96 | 4 | 수정 | 일반 웹과 3D 계측 분리; Git 및 Windows 장비 요구 조건화 |
| database-pro | 91 | 3 | 수정 | 비관계형 포함 실제 저장소의 기능만 적용; SQL 지표 분석과 구분 |
| debugging-pro | 75 | 1 | 수정 | 실패 재현·검증 순서 강화; GMP 규제 판단과 분리 |
| quality-testing-pro | 78 | 1 | 수정 | 유효한 검증 증거 재사용; 독립 검토 및 비코드 산출물 지원 |
| security-pro | 83 | 2 | 유지 | 실질 위험 및 승인 경계 이미 규정; 공통 선택 계약으로 추가 보완 |
| deep-research-pro | 78 | 2 | 유지 | 최신/불확실 사실 조사; 제공 자료 한정 작업과 구분 |
| documentation-pro | 74 | 2 | 수정 | 지속 기록과 세션 요약/위임 구분 |
| gmp-manufacturing-pro | 82 | 3 | 유지 | 실제 GxP 위험·규정 확인 및 QA 책임 경계 유지 |
| office-productivity-pro | 75 | 2 | 유지 | 파일 산출물/형식·원본 보존; 데이터 해석과 구분 |
| data-analytics-pro | 68 | 2 | 유지 | 지표/품질/통계; 실제 파일 처리 및 공개 원본 추가 조사 남음 |
| automation-pro | 70 | 2 | 유지 | 반복 실행·부작용·멱등 및 복구; 일반 구현과 구분 |
| learning-pro | 66 | 2 | 유지 | 학습·연습·피드백; 최신 사실 조사와 구분 |

## 2. 실행 증거
- Python 3.13.5, PyYAML 6.0.3, jsonschema 4.26.0. 신규 검증기 합성 테스트 18/18 통과. 기존 Node.js 22.16.0 테스트 재실행 20+8+32=60/60. 총 78개 프로그램 회귀 검사 통과. 실제 모델 평가 점수 아님.
- 현재 16개 SKILL.md 헤더를 로컬에 재구성하고 실제 PyYAML로 파싱. 원격 헤더와 Unicode 코드포인트 FNV-1a 비교 체크섬 16/16 일치(비암호학적 비교용). name/description/metadata version 검사 통과.
- 실제 EVAL_RESULT_V2.schema.json을 재구성, Git blob SHA 8dc58a25cfda9e8ff19bc7601add9e3c9905782a 일치. Draft202012Validator.check_schema 실제 통과. 이는 스키마 정의의 유효성이지 실제 모델 결과 판정이 아님.
- GitHub 본문/JSON/트리 직접 조회를 통한 제한적 구조 검사: 16개 스킬, 31개 상대 참조 링크, 4개 helper 경로, 9개 팩, 기존 128개 기본 사례 및 12개 전이 사례, 신규 12개 호출 경계 사례. 평가 ID 152개 고유. 기존 고정 출처 ID 46개 중 manifest 연결 33건 유효. 추가 웹/규제 출처 전체의 최신성 감사 아님. 오류 0.
- 신규 Python 검증기 및 테스트 파일 Git blob SHA가 실제 로컬 실행본과 2/2 일치. 다만 전체 private repo를 로컬에 체크아웃해 새 Python audit(root)로 140개 원본 case JSON을 한 번에 검사한 것은 아니다. 해당 전체 로컬 실행은 NOT_RUN; 위 GitHub 직접 검사는 Python JSON Schema 전수 실행과 별도다.

## 3. 재현
Python 3.9 이상 환경에서 승인된 방법으로 requirements-validation.txt의 직접 의존성을 설치한다. 이는 완전한 전이 의존성 lock이 아니다. 자동 설치·CI·외부 네트워크 작업을 시작하지 않았다.
저장소 루트에서 다음을 실행:

```text
python scripts/validate-suite.py .
python tests/test_validate_suite.py
node tests/wave5-helpers.mjs
node tests/upstream-summary.mjs
node tests/phase05-evidence.mjs
```
실제 결과 JSON은 --result 옵션으로 별도 스키마 검사를 할 수 있으며, Phase05A Node evidence gate를 추가 실행해야 증거 의미 검사를 수행한다. 두 검증기는 증거 진실성/실제 호출을 스스로 인증하지 않는다. Python 검증기는 suite의 이식성 목적상 name/description/metadata만 허용하는 제한 부분집합 검증기이며 공식 skills-ref 실행이나 모든 유효한 Agent Skills 필드를 지원하는 일반 검증기가 아니다.

## 4. 공식 근거
- Agent Skills 사양: https://github.com/agentskills/agentskills/blob/83021e2be457a9b6679148719c1f6074f0ad975e/docs/specification.mdx (blob d9a2db099d905da8b879a5c6f996728073985279 직접 조회). name 1~64, description 1~1024, metadata 문자열 맵, 상대 참조, 점진적 로딩 권고. https://agentskills.io/specification 직접 접근 실패로 고정 GitHub 원문 사용. 공식 skills-ref 미설치/미실행.
- JSON Schema Draft 2020-12 및 python-jsonschema 공식 문서 https://python-jsonschema.readthedocs.io/en/stable/ 확인.

## 5. 남은 결손
12개 추가 routing 사례 및 기존 140개 평가 정의 모두 모델 실행 NOT_RUN. 새로운 SKILL_ROUTING_CONTRACT는 선택 지침이며 실행 라우터가 아니다. 호스트 발견/활성화·실제 토큰·사용량·원본 대비 성능·Windows 설치 미검증; installable false 유지. 16개 전체 본문을 읽었으나 전문 참조/원본 라이선스/NOTICE의 전수 확인 및 실제 도구 보강은 다음 Phase05C. 원본 대비 동급 주장 불가.
다음: 실제 Office 파일 처리와 데이터 분석 도구, Superpowers의 실제 회귀 과제 및 Vercel 규칙의 보강, 라이선스 및 의존성 검토. 이후 05D~F 호스트 연동·계측·평가 실행·독립 GPT/Gemini 검토. 회사 내부 자료 미사용/미업로드.
