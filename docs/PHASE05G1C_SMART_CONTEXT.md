# Phase 05G-1c — Smart Context PRO (partial)

Baseline: b6b33bd978a36a7114a8800b27a46f76d7efc2bd. Existing 16 skills preserved. Add deterministic context packet selection to AI Efficiency PRO. No extra dependencies or new skills. Existing Session Guard, Project Memory and routing logic left unchanged. Preserve all checkpoint groups and statuses; select only source excerpts, not lossy checkpoint compression.

## Local verification
Linux Node v22.16.0. New tests 26/26 passed. Reran prior Project Memory (25), Smart Routing (28), benchmark preparation (17), evidence collection (24), host preflight (11): 105/105. Combined 131 passed, 0 failures/skips. Prior cumulative stage pass records 266 + 26 = 292, not full-suite regression. Real temporary journal save/load using an independent caller-held SHA-256, then context selection with exact recovered checkpoint; checked Korean UTF-8 byte accounting, exact budget boundary, required overflow blocking, optional budget deferral, priority, exact source deduplication, source scope conflict, approval/currentness checks, project and boundary mismatch, required stale source blocking, schema validation and CLI exits 0/1/2. Test inputs synthetic. No actual source fetching, model calls, token savings measurement, host compaction, Windows/macOS, full static audit or real host activation. No company data.

Tested Git blob SHAs:
- skills/ai-efficiency-pro/scripts/context-pack.mjs e11d08d315761604cceb7e3a65cbe8785e11be02
- tests/test-context-pack.mjs 5789b37ce936942c8962c2dc5ac9bc5825aa486e
- memory ac1231c440b315dfdf7d4265967f700c8efafbab, tests db66493b192fe464ffca59b55b6d1c003fcbd862
- routing 59b28fa8f60409ef62b2c831605a9efc622f2459, tests 03b2e998e6a934fd839e25eecddce69c3e3c05f8
- prepare b22d7007467e10d68ea32113e98bb0df11cf2a97, tests 7bb26ea5b230d0ca189da0994572641d5a0d1b04
- collect ce63e09b47fa96a470df727946e31aff99951f8e, tests 716ab9d54302438b6d5599080372be88937c902e
- summarizer 5771527be9b9489746dfd3a4bfc5a708cea8fab6
- preflight ff5ef7b9438bc3f71c54db285f2262a7914737aa, tests 70cc4e45701364cb31010753a33a331c0c73bb78

## Decisions and limits
Keep full current checkpoint, only select caller-supplied excerpts, greedy required-first selection with exact compact JSON UTF-8 budget; no automatic summarization or semantic retrieval. Candidate currentness and permissions are caller assertions, not authenticated; checkpoint project association, head pin and source revalidation external to this helper. It hashes excerpt strings but does not read source files. It does not authenticate the original source hash, detect secrets, grant permissions or protect against hostile inputs. No cross-project automatic discovery. Exact dedup only; scope conflicts deferred/blocked. Full CLI output may exceed packet budget. No provider invocation, token inference or host session compression. Documentation links the optional helper; no automatic hook or installer. Manifest retains installable=false. Phase 05E-3 and 05F remain pending. Next: Usage Optimizer explicit budget/reuse ledger, evaluation fixtures and independent host validation, then collaboration, learning and specialist execution. Security/license and release gates remain open.
