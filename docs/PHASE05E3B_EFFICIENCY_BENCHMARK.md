# Phase 05E-3b — AI Efficiency benchmark P03 (development oracle)

Baseline ad82eca22fcf3e8d1d1ea0aa0a2e2060ddb81d30. Preserve existing 16 canonical skills and installable=false. The task uses only fictional inventory events and a long synthetic session record. P01/P02 contracts and condition hashing remain unchanged.

## Run contract
Use Node.js 22 and trusted isolated evaluator-controlled directories. Set case_id=P03 in the existing preparation configuration, use the actual pinned repository commit, and pin the manifest SHA-256 independently before dispatch. The preparer copies TASK.md and history.txt only. Candidate must retain the original history and create only handoff.json (maximum 1300 UTF-8 bytes). Resolve superseded decisions, preserve both failures with new-evidence requirements, verification state, permissions, next task, blockers and evidence references. Actual usage unknown: null, not zero.

    node scripts/prepare-upstream-runs.mjs config.json new-plan-dir
    node evals/upstream/fixtures/P03/grader/grade.mjs candidate-workspace
    node scripts/collect-upstream-evidence.mjs plan-dir trusted-manifest-sha256 evidence-dir

The grader checks 12 named criteria, compares source bytes, and runs three deterministic dry-run scenarios using the candidate handoff rules (case sensitivity, quantity bounds, duplicate policy, source ordering and rejection priority). The consumer receives no history and performs no writes or external calls. Candidate code is never executed. CLI 0=pass, 1=fail, 2=oracle/invocation error. The collector uses the same existing receipt structure with the case-specific P03 check IDs and critical subset. It verifies receipt hashes, not truth or provenance. Missing receipts/activation exclude comparison. The grader measurements are local development diagnostics, not provider usage; the existing collector summarizes actual host-attested tokens/duration only when provided, and forbids them for synthetic batches.

## Actual execution
Linux / Node.js v22.16.0. New grader tests 31/31, pipeline tests 8/8; existing P01/P02 targeted tests 65/65 (one unsupported-case assertion changed from P03 to still unsupported P04). Total 104/104, zero fail/skip/cancel. Prior stage records 386 + 39 = 425; not latest whole-suite regression. Local baseline files were checked against the pinned GitHub blob IDs before editing. Manually constructed positive control: 4682 source bytes to 811 handoff bytes (82.68% reduction), 12/12 checks, 3/3 replay scenarios. This is a synthetic byte-size example, not actual AI compression, token or time saving. Negative controls cover stale rules, lost failures, fabricated verification or metrics, permission changes, oversized/malformed output, tampered files and missing receipts. Synthetic pipeline deliberately assigns good/bad reports to arms, not actual skill performance. No external model calls, provider usage or company data.

Tested Git blobs:
- evals/upstream/fixtures/P03/TASK.md 5fd9307964a30f7f219aff87598a618b833a0fa7
- evals/upstream/fixtures/P03/workspace/history.txt c690935c96354cc05206a2ccd46dd6aef1ef3711
- evals/upstream/fixtures/P03/grader/grade.mjs 75065f6b1def1861800e50c54a1694886d1694e3
- tests/p03-control.mjs 9dd2f43b416d52108fdd3b9293b310fd97df212d
- tests/test-p03-grade.mjs 6c6b3bd7ebfb53de6a2747110eb3c4f1ae1d1d99
- tests/test-p03-pipeline.mjs 38e55aee8bc7260c5736eba4f88b3bdeb1e54c6c
- scripts/prepare-upstream-runs.mjs edd6747b70849c35e36ee28679f5f7d2b37daf83
- scripts/collect-upstream-evidence.mjs 8ac25dc8a34f37286818b5aba254048eb708b878
- tests/test-prepare-upstream-runs.mjs 1533c5a3db209e28a580ce02b0755e5605ca1c0b
- unchanged tests/test-collect-upstream-evidence.mjs 716ab9d54302438b6d5599080372be88937c902e, tests/test-p02-grade.mjs b256e1c9599c1f0326785be016ea735d75e15a66, tests/test-p02-pipeline.mjs c9a680eb755796582b031426cffd8309b7be1658, scripts/summarize-upstream-benchmark.mjs 5771527be9b9489746dfd3a4bfc5a708cea8fab6

## Decisions and limitations
Choose a bounded structured handoff and pure deterministic successor rather than subjective grading or unauthorized second-model invocation. The exact fields and byte limit are local benchmark choices, not universal requirements. This task covers one synthetic scenario with public expected outputs; it does not establish a real independent AI successor session, actual failure retry behavior, native skill activation, host compression or token savings. Public answers can be copied. JSON.parse accepts duplicate keys; not a hardened parser or sandbox. Trusted local paths and no hostile concurrent modification assumed. Complete checkout and whole-suite regression, Windows/macOS, live host telemetry, independent hidden holdout, actual upstream comparison, security/license audit and release remain open. Next: Phase 05G-3 Continuous Learning PRO, while actual P01/P02/P03 model comparisons remain NOT_RUN.
