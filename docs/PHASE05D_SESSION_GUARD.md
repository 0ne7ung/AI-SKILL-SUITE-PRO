# Phase05D-1 — 효율 및 협업 보조 도구
기준 7aa26b07704afa5c38ffb6f2053cbfc1d6a43483. 원본 ECC, OMP, Paseo의 고정 참조 및 공식 호스트 자료를 확인했다. 16종 스킬 유지, 3개 본문 및 3개 참조 개정/추가, 선택적 Node 보조 도구 1개와 자동 테스트. 실제 native integration/hook 설치 및 모델 사용량 절감 실측은 미완료.

## 구현 범위 및 실행 증거
Linux Node v22.16.0. 의존성 설치 없음. 초기 함수 테스트 29/29, Codex 누적 사용량 위험을 재검토해 새 세션 1턴만 허용하도록 제한하고 호스트 버전별 집계와 읽기 재사용 판단을 추가. 최종 37/37 실제 Node 통과. 저장소 상대 import 구조로도 실행해 37/37 통과. 별도 CLI usage 합성 입력에서 input=100, cached_input=40, output=20 → total=120, quota_remaining=null 확인. 잘못된 모드 exit 1 확인.
- checkpoint/compare: 같은 시점의 필수 기록 보존, 실패 누락 및 NOT_RUN→PASS 변경 검출, 추가 항목 표시.
- advise: 작업 규모/관측된 context/단계 경계/압축 이력에 따라 권고. 승인·기술적 읽기 전용 제약·데이터 경계·추가 호출 예산 부족 시 위임하지 말라는 판단.
- reuse: 실제 호출자가 확인한 해시·버전·범위·접근 경계 동일성 및 현재성/승인 확인.
- usage: 서로 겹치지 않는 구간만 모델/호스트/버전/측정 정의/범위별 집계. 누적값과 중복 ID를 차단. null 유지. Codex fresh single turn example mapping.
로컬 코드와 테스트의 Git blob SHA를 커밋 전후 확인. 테스트는 가상 데이터이며 실제 호스트 상태를 인증하지 않는다. 이전 단계 124개 프로그램 시험 기록과 별개로 이번 신규 37개 실행. 과거 124개는 이번에 전체 재실행하지 않았으므로 통합 161/161 재시험이라고 표시하지 않는다. 전체 private repo clone 감사, 152개 모델 평가 및 원본 대비 비교 미실행.

## 결정 및 잔여
호스트 자체 엔진을 재구현하지 않고 보조 판단/기록으로 분리했다. 배경 실행, 실제 도구 호출, 자동 라우터, quota 조회, 구독 증액, 실시간 토큰 계측/절감 보장, 실제 semantic compaction은 제공하지 않는다. 승인 플래그는 호출자 관측값이며 보안/권한 강제 엔진이 아니다. Windows 및 호스트 5개 실기 없음. OMP/Codex/Antigravity/Copilot/Paseo 실행 파일이 현 환경 PATH에서 확인되지 않았다. 실제 회사 자료·로그 및 인증정보를 사용하지 않았다.
05D 후속은 승인된 Windows 테스트에서 최소 synthetic host probe와 usage/compaction/handoff 실제 이벤트 확인. native hooks/실행 자동화는 공식 버전 지원과 사용자 승인에 따라 검토. 05E는 실제 3군 비교 하네스와 독립 채점. 05C 잔여 전문 도구 및 라이선스/보안 감사, 전체 호스트 실기, 05F 독립 리뷰, 06 성능, 07 설치는 게이트에 남아 있다. installable false 유지.
