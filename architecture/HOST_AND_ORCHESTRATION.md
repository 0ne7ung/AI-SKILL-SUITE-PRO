# 호스트 호환 및 Paseo 협업 계약 v0.3.0

설계 기준, 실제 호스트 실행은 NOT_RUN. 참조: R09-F01~F10, R10-F01/F02, R11-F01, R01-F06. 모든 ID는 Phase 01 SOURCE_LOCK의 고정 링크 사용. 공급자 정책 및 사내 승인과 기능 지원은 별개.

## 1. 지원 계획
| 호스트 | Paseo 실행 경로(공식 원본 관찰) | 프로젝트 설치 후보 | 명시 호출 방법 | 실기 |
|---|---|---|---|---|
| Codex | codex app-server | .agents/skills | $skill-id 또는 자연어 파일 경로; Paseo UI 처리 별도 확인 | NOT_RUN |
| OMP | 설치된 omp CLI | .agents/skills (agents provider 활성 필요) | /skill:skill-id (enableSkillCommands 조건) 또는 자연어 | NOT_RUN |
| Antigravity | agy acp | .agents/skills (Skills CLI 지원 표) | 자연어 및 경로 기본; CLI/UI 슬래시 명령 실제 지원 확인 후 명시 | NOT_RUN |
| Copilot | copilot --acp | .agents/skills (Skills CLI 지원 표) | 자연어 및 경로 기본; 네이티브 호출은 실기 확인 | NOT_RUN |
| Paseo 공식 협업 | 공식 skill + 가용 MCP/CLI | 공식 설치 기능 이용, Suite 사본과 분리 | paseo/handoff/advisor/committee (공식 문서); UI 전달 검증 | NOT_RUN |

전역 위치는 서로 다르므로 기본 설치 금지. OMP는 skills.enabled/enableAgentsProject/manualSkills/ignoredSkills/includeSkills 및 충돌 우선순위 확인. 동일 이름이 다른 경로에서 발견되면 실제 활성 경로 확인. 경로가 불일치하면 자동 중복 복제하지 않고 원인을 기록. Paseo worktree에서 현재 cwd·git root·스킬 실제 경로를 확인. 다른 host나 원격 daemon의 경로는 로컬과 같다고 가정하지 않음.

## 2. 공통 호스트 어댑터 계약 (제작 예정)
- probe(projectRoot): 호스트/CLI 실제 버전, cwd, repo root, skill path 지원, native invocation, permission mode, capability evidence, unknowns.
- discover(projectRoot): skill id, 실제 resolved path, version/hash (가능 시), hidden/disabled/collision 상태. 네이티브 탐색 불가 시 파일 존재와 인식 결과를 분리.
- invoke(case): 명시 호출/자연어 요청을 분리하고 실제 요청 전달. 실행은 사용자 승인/설정된 테스트 환경에서만. 명령 문자열은 인자 배열 방식, 셸 평가·인증정보 출력 금지. 호스트 미지원은 UNSUPPORTED/NOT_RUN 사유.
- collect(run): 결과/종료 상태/관측된 스킬 읽기 기록/토큰/시간/증거 경로. 값이 제공되지 않으면 null. 출력에서 모델이 스킬 사용을 주장한 것만으로 활성화를 인정하지 않는다.
- fallback: 사용자가 지정한 로컬 파일을 직접 읽고 작업하는 수동 호출. 이를 네이티브 자동 탐색 성공으로 기록하지 않음.
- 초기 어댑터는 문서 및 수동 smoke test 위주. 확인된 CLI/ACP API만 자동화. 로그인·설정 자동 변경/권한 상향·실제 자동 에이전트 실행은 기본 없음.

## 3. Paseo 실사용 계약
일상 요청 예: '현재 프로젝트에서 타정실 상태 화면의 가상 데이터 렌더링 오류를 해결해줘. debugging-pro 절차를 사용하고 실제 검증 결과를 알려줘.' (가상 예제, 실제 회사 자료 금지.) 일반 자연어만으로도 사용 가능하도록 설계하되 자동 인식은 테스트로 확인한다.
- 기본은 사용자가 고른 현재 에이전트. 모델/공급자 강제 전환 없음.
- Paseo의 공식 네 스킬을 설치 여부 및 실제 기능 확인 후 이용. 공식 목록에 없는 paseo-loop를 기본으로 가정하지 않는다.
- 단일 advisor 우선: 중요한 설계·리뷰·원인 불확실성에서 독립 의견의 가치가 비용보다 높을 때. 위임 실행 전에 사용자의 허용 범위/비용/프로필을 확인. 고난도 또는 명시적 요청일 때 committee 2명. 한 작업에서 advisor 또는 committee 중 하나 기본; 합의 실패가 자동 추가 호출을 유발하지 않음. 사용자가 추가 리뷰를 요청하면 별도 수행. 최대 delegation depth 1, 무한 루프 없음.
- 실제 list_profiles와 notes를 읽고 사용자 지정 프로필 우선. 미설정이면 가용 공급자/모델 조회 후 대안 설명. 같은 공급자·같은 모델이면 독립성의 한계를 명시. 이름만으로 모델 수준이나 무료 쿼터를 추정하지 않는다.
- advisor/committee는 분석 전용. 실제 읽기 전용 권한 적용 가능 여부 확인. 자연어 '수정하지 마라'는 sandbox가 아니다. 권한 보장이 불가능하고 민감/운영 데이터가 있으면 위임하지 않음.
- handoff는 구현 권한이 승인된 때 사용. 병렬 변경은 별도 worktree 및 파일 책임 분리; 같은 작업 트리에 동시 쓰기 금지. 새 worktree에 미커밋 파일/설치 스킬이 자동 복제된다고 가정하지 않음. 기준 commit과 변경 diff를 확인하고 사용자 변경 보존; 자동 merge/push 금지.
- 인계 데이터: 목적, 수용 기준, 기준 커밋/작업 경로, 관련 파일, 진행/실패 이력, 결정, 제약/권한, 검증 명령 및 결과, 미해결. 파일 경로만으로 충분하면 본문 복사 금지. 민감정보/운영 자료/세션 전문 외부 전송 금지. 반환: 근거와 제안, 변경 파일/테스트, 차단 요인. 총괄 에이전트가 재검증하며 다른 AI의 성공 주장을 사실로 가정하지 않는다.
- Paseo 도구가 없으면 현재 AI가 작업하거나 수동 인계문 제공. 다른 AI에게 전달되지 않았으면 전달했다고 말하지 않음.

## 4. 테스트 매트릭스 (각 호스트 CLI 및 Paseo에서 별도 기록)
1. 실제 버전/권한/작업 경로 확인.
2. 깨끗한 가상 프로젝트에 probe skill 설치 후 네이티브 탐색 목록/실제 읽기 증거 확보. 다른 경로의 동명 스킬로 잘못 로드되는지 확인.
3. 명시 호출 + 자동 양성 + 자동 음성 + 한글/공백 경로 + worktree + 새 세션 + 업데이트 후 재발견 테스트.
4. 권한 거부·미지원 기능·사용량 미제공·협업 프로필 미설정에서 안전한 fallback 확인.
5. PASS/FAIL/NOT_RUN/UNSUPPORTED 별도 기록. 지원되지 않은 것을 성공으로 집계하지 않음. 실패 시 정확한 호스트/CLI 버전, 경로, 오류, 수정과 재시험 근거를 남김.
