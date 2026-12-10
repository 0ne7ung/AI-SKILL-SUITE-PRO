# Phase 04 Wave 3 — 공식 기술 근거
기준일 2026-12-10 KST. 16개 공식 자료: 본문 12개, 공식 검색 결과 4개. R3F 3개 및 SQLAlchemy Session Basics는 본문 전체 확인이 아니며 R3F pitfalls/scaling 및 SQLAlchemy Session Basics 직접 접근 실패를 기록한다. 검색 결과와 본문 확인을 구분한다. PostgreSQL 문서는 조회 결과 18판을 기준으로 기록; 실제 설치 버전이나 최신 버전 확정 아님. 변경 가능한 웹 자료는 commit SHA 고정 출처와 구분한다.

| ID | 원문 | 채택 근거 | 확인 수준 |
|---|---|---|---|
| W03-S01 | [React — You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) | 파생 상태를 렌더 중 계산하고 외부 시스템 동기화와 구분 | 본문; React 19.2 표시 |
| W03-S02 | [R3F — Performance pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls) | useFrame에서 고빈도 React setState 지양, delta 기반 갱신, instancing 후보 | 직접 열기 실패; 공식 검색 결과 |
| W03-S03 | [R3F — Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) | 수요 기반 렌더링·인스턴싱 후보, 실제 성능 검증 | 직접 열기 실패; 공식 검색 결과 |
| W03-S04 | [R3F — Hooks](https://r3f.docs.pmnd.rs/api/hooks) | demand 모드에서 invalidate로 렌더 요청 | 공식 검색 결과 |
| W03-S05 | [Three.js — How to dispose of Objects](https://threejs.org/manual/en/how-to-dispose-of-objects.html) | geometry/material/texture의 자원 수명 관리; 공유 자원 소유권 확인 | 본문 |
| W03-S06 | [W3C — WCAG 2.2 Understanding 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | 색상 외 텍스트·형태로 정보 전달 | 본문; 해설 문서 |
| W03-S07 | [W3C — WCAG 2.2 Understanding 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) | 키보드로 조작 가능한 대체 흐름 | 본문; 해설 문서 |
| W03-S08 | [PostgreSQL 18 — Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) | NOT NULL/UNIQUE/PK/FK/CHECK 등 데이터 무결성 | 본문; current 조회 결과 18 |
| W03-S09 | [PostgreSQL 18 — Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html) | 격리 수준 및 직렬화 실패 시 전체 트랜잭션 재시도 | 본문; current 조회 결과 18 |
| W03-S10 | [PostgreSQL 18 — Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html) | 실행 계획 근거; ANALYZE 실행 부작용 주의 | 본문 |
| W03-S11 | [PostgreSQL 18 — Backup and Restore](https://www.postgresql.org/docs/18/backup.html) | 논리/물리/연속 아카이빙 복구 전략 구분 | 본문; current 조회 결과 18 |
| W03-S12 | [PostgreSQL 18 — SQL Dump](https://www.postgresql.org/docs/18/backup-dump.html) | 덤프 형식과 복원, 역할 등 클러스터 전역 객체 별도 고려 | 본문 |
| W03-S13 | [PostgreSQL 18 — Privileges](https://www.postgresql.org/docs/18/ddl-priv.html) | 객체 소유자와 권한 분리, 최소 권한 | 본문 |
| W03-S14 | [SQLAlchemy 2.0 — Session Basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html) | 스레드별 Session, 태스크별 AsyncSession | 직접 열기 실패; 공식 검색 결과 |
| W03-S15 | [SQLAlchemy 2.0 — Transactions and Connection Management](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html) | 트랜잭션 경계·commit/rollback 및 자원 관리 | 본문 |
| W03-S16 | [Alembic — Auto Generating Migrations](https://alembic.sqlalchemy.org/en/latest/autogenerate.html) | 자동 생성 migration 후보 수동 검토; rename 및 삭제 위험 | 본문; 조회 결과 1.19.1 표시 |

기존 Phase 01 출처: frontend R03-F02/F03, R07-F01~F05; database R08-F01/F02. 자체 설계 판단: 관제 화면의 실제/계획/추정 상태 분리, stale 표기, 렌더 자원 예산 실측, 복구 시험과 RPO/RTO, 이력의 의미 및 승인된 정정 정책. 특정 회사의 내부 데이터·규정은 포함하지 않는다. WCAG 해설은 전체 준수 인증 근거가 아니며, GMP 적용성은 별도 검토. R3F 세부 API와 SQLAlchemy 버전별 차이는 구현 시 설치 버전 공식 문서 원문으로 다시 확인한다. 외부 코드는 복사하거나 실행하지 않았다.
