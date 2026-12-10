# Pilot 제작 근거 및 차이점

기준: Phase 03 bb21bfcb, 출처 ID는 AI_SKILL_RESEARCH/SOURCE_LOCK.json.
- ai-efficiency-pro: R01-F01, R10-F01, R10-F02, R10-F03, R04-F01
- ai-orchestration-pro: R09-F01, R09-F02, R09-F03, R09-F04, R09-F10
- planning-pro: R02-F04, R05-F01
- debugging-pro: R02-F01, R02-F03, R01-F02
- quality-testing-pro: R01-F02, R02-F02, R02-F03, R04-F02

독립 작성. ECC의 고정 compaction threshold 및 Claude 전용 hook 미포함. Superpowers의 코드 삭제 강제 미포함; 실패 2회 후 재검토는 자체 정책. Paseo 공식 기능 재사용, handoff와 advisor/committee의 실행 상태 차이 보존. 공식 스킬의 명령은 호스트 가용성 확인 후에만 사용. 자체 실행 daemon/자동 위임 없음. 원본 코드·라이선스 문구를 복제하지 않았다.

검증: 5개 SKILL.md 및 참조, 호출 30/행동 10개 평가 정의에 대해 제한된 구조 검사를 실행. 의도적으로 깨뜨린 5개 음성 대조가 실패 처리되는지 시험. 스크립트의 Node CLI 자체는 별도로 실행하지 않았으며 공식 YAML 검증기와 실제 호스트 시험도 미실행. 이 검사로 모델의 품질·보안 준수·사용량 절감을 입증하지 않는다. 스킬별 세부 구조/길이는 품질 기준에 필요한 만큼 조정했고 원본의 80~150줄 목표를 강제하지 않았다.
