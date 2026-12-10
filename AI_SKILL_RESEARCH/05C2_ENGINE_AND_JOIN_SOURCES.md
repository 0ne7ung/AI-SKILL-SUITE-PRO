# Phase05C-2 공식 근거
조회일 2026-12-10 KST. 관련 검색 결과의 공식 문서 설명을 확인. 전체 최신판 및 전 문서/라이선스 감사 아님. 기존 원본 기능 비교는 05C 자료를 유지한다.
- C2-S01 LibreOffice command line parameters: https://help.libreoffice.org/latest/en-GB/text/shared/guide/start_parameters.html?DbPAR=WRITER&System=WIN — headless, convert-to, UserInstallation 별도 프로필. 실제 Linux 설치 25.2.3.2 사용. 다른 환경 지원은 미검증.
- C2-S02 openpyxl tutorial: https://openpyxl.readthedocs.io/en/stable/tutorial.html — data_only는 저장된 값을 조회, 원본 roundtrip 손실 가능. 실제 3.1.5 사용, 검색 문서 판본과 구별.
- C2-S03 pandas merge: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.merge.html — validate, indicator, null key matching 의미. 이번 검산은 Python 표준 csv/Counter/Decimal 구현으로 pandas 자체를 실행하지 않았으며, 임의 SQL이나 실제 결합 파일 생성은 지원하지 않는다.
새 upstream 소스 코드를 복제하지 않았고 이전 설치본만 사용했다. 의존성 전수 라이선스/NOTICE·CVE 및 Windows 검증은 별도.
