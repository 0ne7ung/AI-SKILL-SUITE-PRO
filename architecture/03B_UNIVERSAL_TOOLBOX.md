# Phase 03B — 평생 AI 업무 도구 상자 개정 설계

2026-12-10 KST. 기준 커밋 fe85c5fc120341cc47500b198a2e4e552a5a4e9f. 사용자의 범용 AI 업무 도구 요구와 디자인 참고처 제안을 반영한다. 기존 Phase 03 및 Wave 1~3 기록은 역사적 근거로 보존. 앞으로의 설계 기준은 이 문서 및 SKILL_MANIFEST_V2.json. 현재 9개 작성된 초안, 3개 기존 예정, 4개 추가 예정. 실제 설치/모델 검증 전.

## 1. 계층
- 공통 역량: 효율, 협업, 계획, 문제 해결, 조사, 문서/지식. 개인 학습·사무·개발 업무에도 적용.
- 전문 역량: 개발, 디자인, DB, 품질 검증, 보안, Office, Data Analytics, Automation, Learning, GMP. 전문 참조는 관련 기술 및 업무에서만 읽는다.
- 프로젝트 프로필: 현재 목적·업무 환경·스택·검증 기준·권한·데이터 경계·디자인 선호를 별도 로컬 파일로 유지한다. 프로젝트 프로필은 스킬이 아니며 자동 실행 설정도 아니다. 명시적인 요청 또는 승인된 프로젝트 규칙으로 읽는다.
- 호스트: Paseo는 주 협업 환경이지만 필수 아님. Codex/OMP/Antigravity/Copilot 등 실제 지원 방식으로 호출. 외부 ChatGPT/Gemini 웹 UI는 별도 호환 평가 필요. 공급자 전환·자동 위임·무단 로그인 없음.

## 2. 원칙
1. 공통 스킬에 특정 회사, 업무, DB, 개발 프레임워크를 강제하지 않는다.
2. 기존 프로젝트의 스택과 공식 문서를 먼저 확인한다. 신규 프로젝트도 기술 선택 근거를 기록한다. React/FastAPI/PostgreSQL 및 3D는 전문 참조, 기본 요구 사항 아님.
3. 기술별 기능은 설치 버전에 따라 조건부 적용. 미확인 플랫폼에 대한 호환을 보장하지 않는다.
4. 프로젝트의 승인·보안·데이터 정책이 스킬의 편의보다 우선. 실제 회사 프로필·로그·문서·운영 데이터는 이 개인 저장소에 저장하지 않는다.
5. 기본 설치 범위는 프로젝트, 전역 설치는 별도 승인. 기존 규칙/설정 보존. 선택 팩의 스킬 ID 합집합으로 중복 제거. 필요 없는 팩은 설치하지 않는다. 자동 활성화/호출과 수동 읽기 성공 분리.
6. 스킬 지시문과 실제 기술 강제 기능 구분. 프로필은 자동 권한 부여, 실행기, 메모리 저장 서비스가 아니다.
7. 평가: 범용 사례와 특정 스택 사례를 분리한다. 공통 정책이 없는 환경, 다른 플랫폼, 접근 불가 자료, 사용자 권한 및 예외를 포함한다. 원본 8개 평가 사례/스킬 구조는 유지; 별도 transfer 사례 추가.
8. 공개 기술 자료의 사용 조건 확인. 외부 디자인/프롬프트/스킬/코드를 자동 설치하거나 복사하지 않는다.

## 3. 팩 구성
- core (6개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro
- developer (11개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro, developer-pro, frontend-design-pro, database-pro, quality-testing-pro, security-pro
- office (8개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro, office-productivity-pro, security-pro
- data (9개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro, data-analytics-pro, quality-testing-pro, security-pro
- automation (10개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro, automation-pro, developer-pro, quality-testing-pro, security-pro
- learning (7개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro, learning-pro
- gmp (10개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, deep-research-pro, documentation-pro, gmp-manufacturing-pro, office-productivity-pro, data-analytics-pro, security-pro
- full (16개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, developer-pro, frontend-design-pro, database-pro, debugging-pro, quality-testing-pro, security-pro, deep-research-pro, documentation-pro, gmp-manufacturing-pro, office-productivity-pro, data-analytics-pro, automation-pro, learning-pro
- pilot (5개): ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro, quality-testing-pro
팩은 설계 정의이며 현재 일부 스킬이 존재하지 않는다. core 전체가 필요 없는 사용자는 개별 선택 가능. full 기본 설치 금지. 프로젝트 프로필의 선호 팩은 참고 정보일 뿐 실제 설치 명령이 아니다.

## 4. 역할 경계
- Office: 산출물 자체의 내용·구조·서식·원본 보존·검토; Documentation: 의사결정/지식/이력 유지.
- Data Analytics: 데이터 품질·계산·통계·시각화; Database: 저장 구조·쿼리·트랜잭션·복구.
- Automation: 반복 작업/파일/앱 연동의 실행·실패·복구 설계; Developer: 소프트웨어 구현; Orchestration: AI 간 위임.
- Learning: 학습 목표·설명·연습·복습; Research: 사실과 출처의 검증.
- GMP: 규제·업무 적용성 및 QA 판단의 경계; Office가 문서를 만드는 것과 GMP 승인/적합성은 별개.
- Quality: 독립 검토와 증거 중심 최종 검증; 전문 스킬이 도메인별 검사를 제공하되 중복 검사를 강제하지 않음.

## 5. 웹 디자인 참고 규칙
사용자 제안 Recent, Landbook, Recordmee를 frontend-design-pro의 선택적 참고 문서로 등록한다. Recent/Landbook 직접 본문 확인, Recordmee 접근 실패와 검색 결과 충돌로 후보 상태. 링크의 조회 가능 여부와 실제 시각 확인을 분리한다.
신규 디자인/대폭 개선에서 목적과 사용자를 기준으로 참고 사례 2~4개를 선택하는 기본 가이드. 실제 디자인이 보이지 않으면 분석했다고 주장하지 않음. 색상·타이포그래피·레이아웃·인터랙션·접근성·성능 원리를 추출해 독자적 디자인에 적용. 특정 사이트와 동일 복제, 무단 자산/코드/유료 템플릿 사용, 외부 스킬 자동 실행 금지. 작은 수정에는 자료 조사 강제 없음. 오프라인/기밀 작업은 승인된 로컬 레퍼런스만 사용.

## 6. 다음 단계
Phase 04 wave4: Deep Research, Documentation, GMP. 조사와 문서 스킬은 처음부터 범용화. GMP 규제 공식 원문 별도 확인.
Wave5: Office, Data Analytics, Automation, Learning. 원본 및 공식 기술·학습 근거 조사 후 작성. 추가 스킬 4개를 바로 채택하되 원본 근거 및 실제 평가에서 역할 중복 발견 시 통합 여부 검토.
Phase05 독립 검토, Phase06 설치·호스트·범용 전이·A/B 평가, Phase07 설치 및 패키징, Phase08 승인된 가상/실제 프로젝트 적용. 릴리스 범위와 실측 기준은 기존 architecture/EVALUATION_CONTRACT 및 개정 transfer 사례를 함께 적용.
