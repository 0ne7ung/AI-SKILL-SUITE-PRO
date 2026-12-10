# Wave 5 출처 기록
조회일 2026-12-10 KST. GitHub 원문 4개는 고정 commit에서 주요 절과 파일 SHA를 확인. 각 LICENSE.txt에서 Apache-2.0 문구를 확인했으나 재배포·NOTICE 검토는 별도. 원본 코드와 스킬을 복제하지 않고 독립 작성. 웹 원문은 변경 가능한 링크이며 조회 판본/확인 범위만 기록한다.

| ID | 원문 | Git Blob SHA | 근거 |
|---|---|---|---|
| W5-G01 | https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/docx/SKILL.md | a95379e1bb058bbca8c51edbd30de4d31ae4785b | DOCX 편집·렌더 및 구조 검증 |
| W5-G02 | https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/xlsx/SKILL.md | 419ecd344b776826107eef93a9727af3772cb755 | 수식·캐시·재계산 및 원본 보존 |
| W5-G03 | https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/pdf/SKILL.md | 9f606f1cd68dcab9dabb75b548e90c1de028b8a2 | PDF 읽기·편집·폼·OCR 조건 |
| W5-G04 | https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/mcp-builder/SKILL.md | d61a9056202a0f8b2d064c896e62f415c45b1bf1 | 도구 계약·MCP 구현·평가 |

| ID | 공식 자료/논문 | 확인 범위 |
|---|---|---|
| W5-S01 | https://python-docx.readthedocs.io/en/latest/api/document.html | python-docx 문서 객체 1.2.0; 기존 문서와 템플릿 |
| W5-S02 | https://openpyxl.readthedocs.io/en/stable/tutorial.html | 3.1.3 표시; formula/cache 분리, 일부 도형 손실 |
| W5-S03 | https://pypdf.readthedocs.io/en/stable/user/extract-text.html | 6.15.0 표시; 텍스트 추출 본문 일부 확인, OCR 절 find 실패 |
| W5-S04 | https://pandas.pydata.org/docs/reference/api/pandas.merge.html | 3.0.5 표시; validate/indicator, null key 매칭 |
| W5-S05 | https://pandas.pydata.org/docs/user_guide/missing_data.html | 3.0.5 표시; 결측값 표현 및 처리 |
| W5-S06 | https://docs.python.org/3/library/shutil.html | 3.14.7 표시; 복사 및 메타데이터 보존 한계 |
| W5-S07 | https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-shouldprocess?view=powershell-7.6 | ShouldProcess, WhatIf, 실제 부작용 제어 |
| W5-S08 | https://modelcontextprotocol.io/specification/2025-11-25/server/tools | 2025-11-25 판본 도구 스키마 및 호출; 최신판이라고 단정하지 않음 |
| W5-S09 | https://ies.ed.gov/ncee/wwc/PracticeGuide/1 | 2007-09 가이드, 분산학습·인출연습·예제와 연습 |
| W5-S10 | https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2021.581216/full | 2021 메타분석, 연습시험·분산학습 및 피드백; 개인별 성과 보장 아님 |

추가 한계: PMC 학습과학 리뷰는 CAPTCHA로 본문 접근 실패하여 근거로 채택하지 않았다. 공개 데이터 분석 전용 upstream 스킬은 별도 추가 조사 필요. 현재 데이터 스킬은 pandas 공식 자료 및 자체 검증 코드 기반. 사용 기술의 설치 버전과 실제 권한은 실행 시 재확인.
