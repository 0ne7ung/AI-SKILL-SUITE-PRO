# 로컬 실제 문서 도구 — 제한 지원
근거 W5-G01/G02/G03 및 C-S01~S03. 아래 명령은 스킬 폴더 기준이며 승인된 로컬 경로 및 설치된 Python 환경만 사용한다. 실제 원본은 외부로 전달하지 않는다. 패키지는 자동 설치하지 않는다. 개발 버전이며 회사 운영 적용 전 별도 승인과 취약점 검토가 필요하다.

## 읽기 전용 파일 구조 확인
python scripts/inspect-office.py input.docx
python scripts/inspect-office.py input.xlsx
python scripts/inspect-office.py input.pdf

- DOCX: 기본 WordprocessingML 본문 문단/표/섹션 및 일부 변경 추적 마커, 헤더·푸터/서명·매크로 이름 기반 부분 존재 지표. 모든 참조/서명/보호/유효성에 대한 완전한 검사가 아니다.
- XLSX: 기본 SpreadsheetML workbook 시트 등록 수와 관례적 xl/worksheets/*.xml 부분에 실제 기록된 formula node, 빈 캐시, 오류 유형, 비어 있지 않은 캐시 수를 검사. 시트 관계 매핑/비정상 배치/공유·배열 수식 전체 의미/모든 오류/캐시 신선도/실제 재계산은 검증하지 않는다. 빈 문자열 캐시가 정상일 수도 있다. 결과는 INVENTORY_ONLY.
- PDF: 암호화된 PDF 거부; 페이지별 추출 텍스트 글자 수, 추출 텍스트가 없는 페이지 수. 빈 페이지와 스캔을 자동 구별하지 못한다. OCR·시각 검증·서명 검증·텍스트 추출 정확성은 별도.
- 기본 32 MiB 입력, OOXML 총 선언 확장 크기 96 MiB, 2048 members, PDF 최대 200 pages. 이 제한은 악성 파일에 대한 완전한 자원 제한이나 보안 sandbox가 아니다. 신뢰 가능한 로컬 파일에만 사용한다. PDF 내부 스트림 확장 등의 위험은 별도 격리/리소스 제한 필요.

## 한 개의 일반 본문 텍스트 run 수정
patch.json은 {"old":"Pending","new":"Reviewed"}처럼 실제 수정할 정확한 한 개 텍스트 노드의 기존·새 텍스트를 담는다. 예시는 가상값. 패치 파일은 사용자 승인 로컬 경로에만 보관한다.
python scripts/replace-docx-text.py input.docx output.docx patch.json

- Word 본문 최상위 일반 문단의 완전한 한 개 w:t 일치만 지원. 부분 일치/여러 run/표/머리글/필드/복잡한 문단은 거부한다. 기존 문서에 나타난 대표적 변경 추적 및 보호/서명/매크로 표식을 거부한다. 보안 및 규제 승인 도구가 아니다.
- 원본을 변경하지 않고 새 파일만 exclusive create. ZIP 내부 document.xml 이외 member의 압축 해제 바이트를 비교하고 새 패키지를 검증한다. 파일 시스템 장애 시 불완전 출력이 남을 수 있으며 원자적 저장·모든 서명 유형·ZIP 압축 메타데이터 동일·레이아웃 동일을 보장하지 않는다.
- 출력은 실제 편집 생성 여부만 표시. 문서 앱에서 다시 열고 실제 페이지 렌더·번호·표·글꼴·머리글·줄바꿈을 확인한다. 승인된 공식 SOP/기록은 이 도구만으로 변경 또는 승인하지 않는다.
- CLI 종료 0: 검사 또는 편집 실행 성공, 1: 형식/입력/환경 오류. 시각 검증과 규제 적합성은 별개.
- 개발 환경 직접 의존성 requirements-file-tools.txt는 Suite 저장소에서 확인. 전체 라이선스/취약점 및 Windows 검증 전이다.
