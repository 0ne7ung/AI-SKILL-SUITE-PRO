# Phase 05G-1d — Usage Optimizer PRO (partial)

Baseline: fe2aec73d6f446e7dfdbf2c7d32833cae8c34572. Existing 16 skills retained. Add an optional deterministic attempt ledger evaluator and execution preflight to AI Efficiency PRO. Existing Session Guard, routing, memory and context tools unchanged. No external dependency.

## Actual local verification
Linux, Node v22.16.0. 27/27 new node:test tests. Reran context pack (26), project memory (25), routing (28), benchmark preparation (17), evidence collection (24), host preflight (11): 131/131 prior tests. Combined 158/158 passed, 0 failures/skips/cancelled. Prior stage records 292 + 27 = 319; not full-repository regression. Used synthetic test inputs only. New tests cover read-only current verified result reuse, unresolved operation, write replay/reconciliation, retry review and changed evidence, budget boundaries, unknown usage, incompatible scope, cache accounting, duplicate IDs, malformed data, safe integer overflow and real CLI exit codes/read-only behavior.

Exact tested Git blobs:
- skills/ai-efficiency-pro/scripts/usage-plan.mjs ab29ba3a30813797ba1f9737ad47a6da2dbef20b
- tests/test-usage-plan.mjs ef4c819c45c8712593dfb212ca5693cbb8e8ce82
- context e11d08d315761604cceb7e3a65cbe8785e11be02, tests 5789b37ce936942c8962c2dc5ac9bc5825aa486e
- memory ac1231c440b315dfdf7d4265967f700c8efafbab, tests db66493b192fe464ffca59b55b6d1c003fcbd862
- routing 59b28fa8f60409ef62b2c831605a9efc622f2459, tests 03b2e998e6a934fd839e25eecddce69c3e3c05f8
- prepare b22d7007467e10d68ea32113e98bb0df11cf2a97, tests 7bb26ea5b230d0ca189da0994572641d5a0d1b04
- collect ce63e09b47fa96a470df727946e31aff99951f8e, tests 716ab9d54302438b6d5599080372be88937c902e
- summarizer 5771527be9b9489746dfd3a4bfc5a708cea8fab6
- preflight ff5ef7b9438bc3f71c54db285f2262a7914737aa, tests 70cc4e45701364cb31010753a33a331c0c73bb78

## Decisions and limitations
Implement a pure preflight over caller-supplied, complete, chronological task history rather than a second persistent storage layer or an unverified vendor quota API. Each attempt has one disjoint usage delta and one dimension group. Different dimensions are grouped independently, token budget applies to one explicit group, cached input is included in input, unknown measurements remain null. Read-only reuse requires exact identity, approval, verified current result and matching hash. A new method after one failed attempt may be considered; identical failed approach requires changed evidence and review; two or more failures of same operation require review. Completed writes and unresolved attempts require reconciliation. All hashes, ordering, authorization and actual usage remain caller attestations, not authenticated. No durable ledger, atomic reservation, concurrency enforcement, provider calls, auto retries, actual usage collection or quota inference. No model token or cost reduction measured. Real host integration, Windows/macOS, full static suite validation, security/license, and release gates NOT_RUN; manifest retains installable=false. No company data used. Phase 05E-3 and 05F remain open.

Next: Phase 05G-2 collaboration/handoff execution contract and real host adapter feasibility with official interfaces and explicit user permissions; prioritize at least one end-to-end integration rather than multiplying disconnected helpers. Phase 05E-3 evaluation fixtures and actual independent review remain required before superiority or release claims.
