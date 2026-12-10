# Phase05C 추가 원본과 라이선스 경계
조회일 2026-12-10 KST. 신규 데이터 분석 스킬 세 저장소/파일 네 개를 고정 SHA로 확인. 라이선스 root 확인은 전체 파일/NOTICE/재배포 의무 감사와 다르다. 외부 스킬 코드 및 문서를 복제·설치·실행하지 않고 독자 구현 및 링크 기반 근거를 남겼다.

| ID | 원문 | blob SHA | 확인 범위 |
|---|---|---|---|
| C-G01 | [JPeetz/agent-skills/skills/data/data-analysis/SKILL.md](https://github.com/JPeetz/agent-skills/blob/415711e29094de9d413bf49090f903dd5d3dbef9/skills/data/data-analysis/SKILL.md) | 906493d16c638b35328f33f6f4dd5e7191d607e2 | 공개 본문; root LICENSE 조회 404. 라이선스 미확인으로 코드/문서 복제 금지. |
| C-G02 | [Agentic-Assets/Agent-Skills/skills/pandas-pro/SKILL.md](https://github.com/Agentic-Assets/Agent-Skills/blob/648d98854dc5b51d0acb59b621f4366c0c6ca89f/skills/pandas-pro/SKILL.md) | 7279110671cc23d0ae818568e00beaa564b5b52c | root MIT 파일 b77bf2ab726c6e7cb5a81a9d3b7dc38266ebfd3d 확인. 메타데이터 호스트 종속/설치 미검증. |
| C-G03 | [bytedance/deer-flow/skills/public/data-analysis/SKILL.md](https://github.com/bytedance/deer-flow/blob/da57678ad5d70705060a577de193f5e92a0b3f22/skills/public/data-analysis/SKILL.md) | 2d288e01b901d9a88871c08294f74c5368478fb8 | root MIT 파일 9dc98a4a6b9b549447a4fc314e4cf50529c184c7 확인. Excel의 spatial 확장 설치·캐시 설계 확인. |
| C-G04 | [bytedance/deer-flow/skills/public/data-analysis/scripts/analyze.py](https://github.com/bytedance/deer-flow/blob/da57678ad5d70705060a577de193f5e92a0b3f22/skills/public/data-analysis/scripts/analyze.py) | 038960fc275bb784a7ef1318bf647a29fa8d4d49 | 핵심 함수 및 SQL/확장/캐시 부분 검토. 임의 SQL, 부작용 검토 없이 재사용 금지. 실행하지 않음. |

| 공식 자료 | URL | 확인 범위 |
|---|---|---|
| C-S01 | https://python-docx.readthedocs.io/en/latest/api/text.html | paragraph text 대입의 run 변경; 기존 run 보존 필요 |
| C-S02 | https://openpyxl.readthedocs.io/en/stable/tutorial.html | 수식/저장 캐시 및 roundtrip 손실 한계 |
| C-S03 | https://pypdf.readthedocs.io/en/stable/user/extract-text.html | 텍스트 추출과 OCR 차이; 검색 결과 판본 7.0.1과 로컬 5.9.0은 별개 |
| C-S04 | https://docs.python.org/3/library/csv.html | CSV reader 계약, 설치 버전 Python 3.13.5 별도 |
| C-S05 | https://react.dev/learn/you-might-not-need-an-effect | 파생 값 및 외부 동기화 구분 |
| C-S06 | https://vite.dev/guide/features.html | dynamic import code splitting |
| C-S07 | https://www.postgresql.org/docs/18/ddl-priv.html | 역할·객체 권한 |
| C-S08 | https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html | 향후 객체 생성 역할의 기본 권한; 실제 버전 확인 |
| C-S09 | https://www.postgresql.org/docs/18/transaction-iso.html | 동시성 및 전체 transaction retry |
| C-S10 | https://www.postgresql.org/docs/18/sql-createindex.html | concurrent index의 실행 제약 |

웹 근거는 관련 검색 결과 및 공식 문서 항목을 확인한 것으로 전체 본문/모든 판본 감사 아님. 기존 R02-F02, R07-F01/F04, R08-F02 고정 원문을 재조회해 세부 개선 참조 작성.

## 직접 의존성 확인
로컬 Python 패키지 metadata: defusedxml 0.7.1 PSFL, lxml 6.1.1 BSD-3-Clause, pypdf 5.9.0 BSD-3-Clause. 테스트 전용 python-docx 1.2.0 MIT, openpyxl 3.1.5 MIT, reportlab 4.4.9 BSD 표기. 직접 의존성 metadata 확인만 수행; 설치 대상 버전 최신성·취약점·transitive license·NOTICE·native dependency 및 Windows 호환성 검증 미완료. 기존 로컬 설치본 사용; 새 설치 없음. 버전 핀은 재현 참고이며 출시 승인 아님.
