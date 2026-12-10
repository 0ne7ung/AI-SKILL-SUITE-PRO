# Phase 04 Wave 2 — 공식 기술 근거 추가 기록
기준일 2026-12-10 KST. 기존 Phase 01 고정 커밋 자료 및 Phase 03 기준과 별개 추가 출처 ID. 웹 문서는 변경 가능한 링크이므로 GitHub SHA로 고정한 원본과 구분한다. 8개 본문 확인, 1개 공식 검색 결과 확인. 현 시점 설치 버전의 API 호환성이나 최신 버전 번호를 확정한 것이 아니다. 코드 복제 없음.

| ID | 공식 원문 | 적용 판단 | 확인 범위 |
|---|---|---|---|
| W02-S01 | [FastAPI — Response Model](https://fastapi.tiangolo.com/tutorial/response-model/) | 응답 모델은 반환 필드를 제한·검증한다. 요청/응답 모델을 구분하고 민감 필드가 반환되지 않는지 시험한다. | 웹 본문 확인, 버전 미고정 |
| W02-S02 | [FastAPI — Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/) | 공통 처리·DB 연결·인증/권한 의존성 재사용. 실제 설치 버전 및 기존 패턴에 맞춰 적용한다. | 웹 본문 확인, 버전 미고정 |
| W02-S03 | [FastAPI — Testing](https://fastapi.tiangolo.com/tutorial/testing/) | TestClient와 pytest로 요청/응답을 검사할 수 있다. httpx 및 동기/비동기 테스트 조건 확인. | 웹 본문 확인, 버전 미고정 |
| W02-S04 | [TypeScript — strict](https://www.typescriptlang.org/tsconfig/strict) | strict 설정으로 엄격한 타입 검사를 지원한다. 기존 설정과 실제 컴파일러 버전을 확인한다. | 웹 본문 확인, 버전 미고정 |
| W02-S05 | [Vite — Env Variables and Modes](https://vite.dev/guide/env-and-mode) | VITE_ 등 노출 대상 환경변수는 클라이언트 번들에 포함된다. 비밀값은 서버에 둔다. | 웹 본문 확인, 버전 미고정 |
| W02-S06 | [OWASP — Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | 기본 거부, 매 요청 권한 검사, 최소 권한 및 권한 테스트. | 웹 본문 확인, 버전 미고정 |
| W02-S07 | [OWASP — Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) | 형식과 업무 의미 검증을 모두 적용한다. 서버의 입력 검증이 필요하다. | 웹 본문 확인, 버전 미고정 |
| W02-S08 | [OWASP — Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) | 비밀 수명 주기와 유출 시 회전·폐기를 고려한다. 새 키 적용과 검증 및 승인 분리. | 웹 본문 확인, 버전 미고정 |
| W02-S09 | [OWASP API Security Project — API Top 10 2023](https://owasp.org/projects/api-security-project) | 사용자 입력 ID로 데이터에 접근하는 경우 객체 수준 권한 확인. 상세 API1 페이지 열기 실패, 프로젝트 공식 검색 결과로 확인. | 공식 검색 결과 확인; 상세 원문 접근 실패, 2023 판본 |

범용 구현 판단은 Phase 01 R02-F04/R01-F02/R05-F02/R07-F02/R08-F01 및 보안 R01-F03/R05-F02/R08-F02에 근거한다. OWASP는 보안 실무 지침이며 규제 적합성/인증을 보장하지 않는다. SQLAlchemy/Alembic, PostgreSQL 동시성 및 3D 전문 구현 근거는 Wave 3에서 별도 보강. API1 상세 페이지 접근 오류로 상세 내용까지 읽었다고 주장하지 않는다. 링크 확인 시 설치 버전 및 실제 환경에 맞게 다시 확인한다.
