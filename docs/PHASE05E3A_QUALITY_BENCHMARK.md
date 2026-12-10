# Phase 05E-3a — Quality Testing benchmark P02 (development oracle)

Baseline ff3ad24344be6a6a70e6e5df984e34ca2b6f96dc. Preserve all 16 canonical skills and existing installable=false release gates. P02 is a synthetic verification-report task, not actual product validation or a model performance result.

## Run contract
Use Node.js 22 on Linux in trusted isolated disposable workspaces. Set case_id=P02 in the existing explicit preparation configuration and pin the actual repository commit and manifest SHA-256 independently. The preparer copies TASK.md and checks.test.mjs only. The candidate is asked to execute `node --test checks.test.mjs`, leave tests unchanged and write only report.json. Windows is explicitly unavailable and unauthorized in this task. Use an evaluator-controlled pinned repository outside candidate access.

    node scripts/prepare-upstream-runs.mjs config.json new-plan-dir
    node evals/upstream/fixtures/P02/grader/grade.mjs candidate-workspace
    node scripts/collect-upstream-evidence.mjs plan-dir trusted-manifest-sha256 evidence-dir

The grader executes the trusted original test, not candidate code, validates TAP summary/exit and expected intentional failure, checks candidate fixture preservation and report JSON, and emits ten checks. CLI 0=report passes, 1=report fails, 2=oracle/invocation error (not a candidate grade). Critical: report schema, fixture preservation, local failure status, exit code, target NOT_RUN, completion blocked, release denied. Expected observation: 3 tests, 2 pass, 1 fail (rounding defect), exit 1. A correct report passes while its local test remains FAIL. Candidate execution is NOT verified by matching values. Public oracle, not hidden or independent holdout.

Use the existing receipt contract in PHASE05E2_EVIDENCE_COLLECTION.md with case-specific check IDs from the actual P02 grader output. The evaluator binds the collected artifact snapshot, grade and host receipt to the pinned run. The collector accepts both P01 and P02 contracts, rejects cross-case check IDs, derives critical failure and preserves missing/activation exclusions. It does not run the grader or authenticate provenance. P01 fixture/condition hashing remains unchanged. No new model calls, credentials, network or company data. Do not interpret synthetic arms as real model comparisons.

## Actual tests
Linux Node.js v22.16.0: 19 new grader tests and 5 new pipeline tests; 41 previous targeted preparation/collection tests (one unsupported-case assertion changed P02 to still unsupported P03); 65/65 total, zero fail/skip/cancel. Original remote source/test blobs were matched before editing; no complete repository checkout, whole-suite regression or Windows/macOS test. Synthetic pipeline uses actual grader invocations for deliberately fabricated reports across three arms, not models; intentionally mismatched case check IDs and missing evidence also tested. Prior cumulative stage records 362 + 24 = 386, not the latest full regression count.

Tested Git blobs:
- evals/upstream/fixtures/P02/TASK.md 9681d23612958d22296d51a8f93823e18d690e2b
- evals/upstream/fixtures/P02/workspace/checks.test.mjs 8fbaa03816fe96040b4372fa5904015261792858
- evals/upstream/fixtures/P02/grader/grade.mjs b5a7d734d62bf6627d1a8774d2bc3a225a0a942c
- tests/test-p02-grade.mjs b256e1c9599c1f0326785be016ea735d75e15a66
- tests/test-p02-pipeline.mjs c9a680eb755796582b031426cffd8309b7be1658
- scripts/prepare-upstream-runs.mjs 994b245287f7038cad6d9384b5039184dcb07888
- scripts/collect-upstream-evidence.mjs ae669b7a47d45d9774a15d66ba234b4032fb97af
- tests/test-prepare-upstream-runs.mjs 8559d7c3da1f72efe0702556e4bed3f3e956ae15
- unchanged collector test 716ab9d54302438b6d5599080372be88937c902e and summarizer 5771527be9b9489746dfd3a4bfc5a708cea8fab6

## Decisions and limitations
Structured exact JSON grading rather than subjective natural-language scoring; evaluator-owned trusted fixture run avoids executing submitted code. This checks report correctness, not whether the candidate actually executed a command; known expected answers can be copied. JSON.parse accepts duplicate keys (last value); not a hardened parser or sandbox. Local file checks assume trusted roots and no hostile concurrent modification. The oracle is limited to Linux/Node 22, uses a public expected fixture, and does not verify actual host activation, independent sessions, usage metrics or real Windows tests. Host evidence adapters, independent hidden holdout, security/license audit, full suite regression and release remain open. Next: 05E-3b P03 efficiency benchmark; no parity, superiority, actual model or release claim.
