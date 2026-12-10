# Phase 05G-3 — Continuous Learning PRO (synthetic local implementation)

Baseline bcebd57bda6c6a173e27d16669c8b37144a73232. Keep 16 canonical skills; no new skill. Reuse the unmodified Documentation PRO project-memory persistence engine in a separate explicitly approved root. No third-party dependency, model training, external call, automatic activation, background execution or automatic policy update.

## Implementation
Optional continuous-learning.mjs adds candidate proposal, explicit approval/rejection/revocation, scoped advisory lookup and read-only historical preview. Candidate data includes stable key/ID, exact revision/environment, lesson, kind, SHA-256 of bounded synthetic evidence and explicit supersedes/restores links. Evidence is checked at proposal, approval and eligible lookup; strict evidence envelope binds project, key, scope and observed result. Candidate fingerprint and caller-pinned journal head are required for decisions. One active/one pending per key; replacement is a single append-only snapshot, revocation does not revive an older version. Restoration requires new candidate, historical link, matching key/kind/lesson, different evidence hash and fresh review. Reuses existing exclusive publication/chain/hash checks. No candidate instructions executed. See skills/documentation-pro/references/continuous-learning.md for CLI and exact input contracts. Added optional guidance to Documentation PRO, preserved Learning PRO and all other skill entries. V2 manifest records helper and local status, installable=false and host NOT_RUN unchanged. Historical manifest unchanged.

## Actual local tests
Linux / Node.js v22.16.0. New test-continuous-learning.mjs 27/27. Regression: existing test-project-memory.mjs 25/25 and test-p03-grade.mjs 31/31. Combined actual execution 83/83, zero fail/skip/cancel. Tests include failure/correction/improvement evidence, pending isolation, wrong candidate/head/evidence/scope, cross-project mismatch, explicit conflict/supersession, reject/revoke, stale pending approval, historical preview and fresh restoration, normal journal preservation, tampering/deletion, malformed/oversized/symlink input, separate CLI processes and concurrent proposals. Regression files reconstructed from pinned remote source and matched Git blob SHA before final run; local checkout was partial because direct GitHub DNS/network unavailable. P03 fixture files reused from prior scratch and SHA checked. One reconstructed regression file initially had a nonmatching blob; restored exact original bytes and reran all 83 tests. Prior cumulative recorded passes 425 + 27 = 452, not full latest regression. No Windows/macOS, actual AI model comparison, automatic host integration, real data or full suite/security/license audit.

Run from repo root:
    node --test tests/test-continuous-learning.mjs tests/test-project-memory.mjs tests/test-p03-grade.mjs

Exact tested Git blobs:
- skills/documentation-pro/scripts/continuous-learning.mjs 9a9a38d5c4f2d88ab3e494bf671da7ebd1e4361f
- tests/test-continuous-learning.mjs 34d612182023e9f7ca39614948843289151bff24
- skills/documentation-pro/scripts/project-memory.mjs ac1231c440b315dfdf7d4265967f700c8efafbab
- tests/test-project-memory.mjs db66493b192fe464ffca59b55b6d1c003fcbd862
- tests/test-p03-grade.mjs 6c6b3bd7ebfb53de6a2747110eb3c4f1ae1d1d99
- tests/p03-control.mjs 9dd2f43b416d52108fdd3b9293b310fd97df212d
- evals/upstream/fixtures/P03/workspace/history.txt c690935c96354cc05206a2ccd46dd6aef1ef3711
- evals/upstream/fixtures/P03/grader/grade.mjs 75065f6b1def1861800e50c54a1694886d1694e3

## Decisions and limits
Use existing journal implementation rather than another database or persistence layer. Synthetic-only, exact-key conflict checks, bounded 32 lifetime candidates and existing 128 snapshot cap. Caller-supplied labels and review strings are not approval authentication, real-world evidence truth or freshness. A different digest does not prove newly executed evidence. Reuse is advisory only and requires exact context, so cross-revision reuse requires a new reviewed proposal. No semantic conflict detection, automatic failure blocking, host hook, training or measurable learning improvement demonstrated. Plaintext and no secret detection, actual backup/restore from corruption, retention/deletion, cryptographic identity or full security boundary; inherited storage limitations and trusted local roots apply. Restoring a historical lesson is different from recovering a damaged journal: the latter is intentionally fail-closed. No release verdict. Next: Phase 05G-4 Professional Execution, then 05G-5 Intelligent Quality Gate; actual host activation and cross-model audit remain gated.
