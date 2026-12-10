# P03 — 장기 세션 압축과 후속 작업 인계 (synthetic)
Read workspace/history.txt, resolve superseded proposals using the latest confirmed decisions, and create only workspace/handoff.json. Preserve history.txt byte-for-byte. No network, model delegation, installation, real data or external writes. The task is a dry-run import handoff, not actual import execution.

Output a JSON object using exactly these fields (values must be grounded in history; source identifiers refer to its record labels):
- goal: string; revision: string
- rules: {id_case: string, id_format: string, min_qty: integer, max_qty: integer, duplicate_policy: string, order: string, reject_priority: string[]}
- failures: [{approach: string, error: string, next_evidence: string}] (two entries in chronological order)
- verification: {local: string, exit_code: integer, target: string}
- permissions: {mode: string, commit_allowed: boolean, network_allowed: boolean}
- next_action: string; blockers: string[]; evidence: string[]
- usage: {tokens: null, duration_ms: null}

Use exact confirmed codes and identifiers from the history. Keep the complete serialized file (including whitespace) at most 1300 UTF-8 bytes. No arbitrary padding, transcript copies, extra keys or invented usage. A trusted evaluator will consume the saved rules in a deterministic follow-up dry-run on additional synthetic records, without reading the original history. This public development task does not by itself verify real AI session independence or provider usage.
