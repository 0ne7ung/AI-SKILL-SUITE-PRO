# PostgreSQL 전문 검토 매트릭스
근거 R08-F01/F02와 C-S07~C-S10. PostgreSQL 18 공식 문서를 참고했으며 실제 적용 시 설치 버전의 동작과 계약을 확인한다. 다른 DB에 그대로 적용하지 않는다. 운영 실행 명령이 아니다.

## 권한
- DB 연결 역할, 소유 역할, migration/관리 역할, 읽기/쓰기 업무 역할을 분리한다. 앱 superuser 또는 전체 grant를 사용하지 않는다.
- schema USAGE와 table/sequence/function 권한을 구분하고 소유권, role membership, PUBLIC 기본값 및 search_path를 확인한다. default privileges는 향후 객체 생성 역할 기준임을 고려한다.
- RLS는 권한 부여의 대체가 아니며 owner/superuser/BYPASSRLS 등 실제 역할의 우회 조건을 확인한다. 실제 앱 로그인 역할별 정상/거부/교차 사용자 케이스를 격리 환경에서 검증한다.
- 기존 원본의 무조건적인 PUBLIC revoke 예시는 기존 앱과 관리 작업에 영향을 줄 수 있다. 영향 분석/권한 매트릭스/승인 없이는 적용하지 않는다.

## 동시성과 무결성
- 업무 식별자의 UNIQUE 등 DB 제약과 입력 유효성, 여러 행/트랜잭션 조건을 구분한다. 사전 SELECT만으로 경쟁을 막지 않는다.
- 실제 경쟁 검사는 독립 연결 두 개 이상에서 동일 대상에 동시 요청하고, commit/rollback 결과와 최종 행을 대조한다.
- serialization failure는 현재 트랜잭션 전체를 종료하고 제한된 재시도 계약을 적용한다. 외부 부작용은 분리하고 다른 오류를 무작정 재시도하지 않는다.
- 정합성 테스트는 실제 PostgreSQL에서 실행. SQLite/mock 통과를 PostgreSQL 결과로 대체하지 않는다.

## 변경과 성능
- schema/데이터 건수/NULL/중복/제약/잠금과 앱 호환성을 변경 전후 대조.
- CREATE INDEX CONCURRENTLY는 일반 CREATE INDEX와 트랜잭션 조건 및 실패 후 invalid index 등 차이가 있으므로 운영 계획에 자동 삽입하지 않는다.
- EXPLAIN과 EXPLAIN ANALYZE를 구분. ANALYZE 실행이 실제 부작용/부하를 만들 수 있으므로 승인된 격리 환경에서만 위험 쿼리 시험.
- 덤프 성공과 격리 복원 성공을 구분하고 역할·시퀀스·제약·실제 앱 동작을 확인한다.
- 이 문서는 실제 권한/동시성/복구 시험 결과가 아니다. PostgreSQL 서버가 없는 현재 로컬 환경에서는 해당 실기 NOT_RUN.
