# Phase05C — 전문 실행 도구 보강, 1차
기준 b50a1b92dea20f1c5ecbd4c2efaa45814d95d977. 16종 유지, 5개 스킬 본문 갱신 및 전문 참조 5개 추가. 실제 Office 및 CSV 실행 도구 3개를 독립 구현. 원본 전체 기능 동급/독립 모델 평가 완료 아님.

## 실행 및 검증
Python 3.13.5, Linux, 위 직접 의존성 설치본 사용. tests/test_phase05c.py 최초 23/25 통과, DOCX 편집 정상 실행 2개 실패(ZipInfo 객체를 새 ZIP에 재사용하면서 원래 객체의 offset 변경). copy(info)로 수정 후 25/25 통과. 실제 python-docx 생성/재열기, openpyxl 가상 fixture 생성, pypdf/ReportLab PDF, CP949/UTF-8 CSV 사용. XLSX cached error/value는 합성 XML을 통해 검증했으며 실제 계산 엔진 실행 아님.
- Word: 새 파일 편집, 기존 파일 바이트 유지, document.xml 이외 member 바이트 동일, bold/header/table 보존 확인. 가상 문서 1쌍 실제 LibreOffice 25.2.3.2 렌더 후 페이지 이미지 육안 확인 및 RGB 차이 검산. 두 이미지 1547x2002; 차이 영역 (317,317,431,344)로 바뀐 단어 부분에 국한. 이 렌더 검증은 별도 실험이며 helper가 자동 렌더하는 것은 아니다. 실제 Word/다른 양식 검증 미실행.
- Excel: 수식 XML 및 빈/오류/저장 캐시 구분. 실제 재계산/동일 양식 편집 및 sheet relation 전체 검사 미실행.
- PDF: 실제 텍스트/빈 페이지/암호화 테스트. OCR/시각 검사/서명 검증 미실행.
- CSV: 소수 합산 및 비율 계산, 앞자리 0 키 보존, duplicate/missing/invalid/zero denominator 차단, 헤더/행 검증, CP949, 인용 필드, 실제 CLI exit status. 성공 비율에 한정.
- 기존 로컬 regression suites 20+8+32+18=78 재실행 통과. 신규 25와 합계 103. 기존 실행본은 Phase05A/B 당시 로컬 검증 파일, 전체 최신 private repo clone 검사 아님. 152개 모델 평가 정의는 모두 미실행.

## 재현
승인된 개발 환경에서 runtime/test requirements의 의존성 검토 후, 저장소 루트에서 python tests/test_phase05c.py 실행. 자동 설치 없음. 실제 파일 도구 사용은 각 스킬 references/local-file-tools.md 및 csv-execution.md의 계약 참조. 위험한 파일은 별도 sandbox 및 자원 제한 필요. 실제 회사 파일 미사용 및 미업로드.

## 원본 대비 상태
- Anthropic DOCX/XLSX/PDF: 실제 파일 처리의 초기 지원 확보. 고급 문서 수정, Excel 재계산, PDF 편집/OCR 및 모든 형식 보존은 미완성.
- Data analysis: 3개 공개 프로젝트 조사 및 실제 CSV 실행 지원. 일반 통계, 대용량, 조인, XLSX 및 DuckDB 실행은 미지원. 원본 코드/실행 환경 그대로 복제하지 않음.
- Superpowers: 재현/RED-GREEN/회귀 참조 보강. P01 실제 개발용 oracle는 기존 검증 유지. 새 독립 모델 실험 및 숨은 과제 미실행.
- Vercel/Supabase: 실제 버전과 스택을 따르는 React 및 PostgreSQL 세부 검토 매트릭스 보강. 원본 모든 세부 규칙, 브라우저 성능, PostgreSQL 실기 미검증. 현 로컬에서 postgres/psql 실행 파일 확인되지 않아 DB 실기 실행 안 함.
- 직접 의존성 라이선스 metadata 및 일부 원본 root 라이선스 확인. full license/NOTICE/CVE/transitive audit NOT_RUN.

## 다음
05C 후속 실기 범위: Office 재계산/렌더/고급 편집, React 브라우저 및 PostgreSQL 격리 fixture, 데이터 분석 고급 기능. 05D 호스트 native 기능 및 사용량 계측, 05E 실제 3군 평가 하네스, 05F 독립 리뷰. 16개 installable false 유지. 실제 성능/호환/배포 완료를 주장하지 않는다.
