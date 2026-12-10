# Phase 05G-1b — Persistent Project Memory (partial)

Baseline: b25de7bcaed6961c3a8c25c88a8caf1ca41a6ecd. Existing 16 skills retained. Optional standalone local journal added to Documentation PRO, not a new skill. Based on existing Session Guard checkpoint and Documentation continuity contracts. No external source code or dependency. Phase 05E-3 and 05F remain pending.

## Actual local verification
Linux Node v22.16.0; 25 new node:test tests passed, 0 failed/skipped. Tests used temporary synthetic data and real file I/O, including preservation of Korean text and every checkpoint field, immutable prior snapshot bytes, separate processes invoking save/load/restore, concurrent two-process save (one success, one rejection), stale head and GENESIS rejection, chain mismatch, head-pinned tail removal/edit detection, sequence gaps, corrupt latest rejection, simulated unpublished partial file (reported and next save succeeded), project isolation and copied record rejection, schema and size constraints, symlink rejection, read-only historical restore, explicit unpinned status and source recheck.

Reran 80 prior tests: Smart Routing (28), benchmark preparation (17), evidence collection (24), host preflight (11). Combined real execution this turn 105/105, 0 failures/skips. Prior stage pass records 241 + 25 new = 266, not a whole-repository regression. No model calls, company data, account credentials, real host skill discovery or token measurement. No real power-loss test; simulated interruption only. Windows/macOS NOT_RUN. Full static suite validation and full regression NOT_RUN.

Exact tested Git blobs:
- skills/documentation-pro/scripts/project-memory.mjs ac1231c440b315dfdf7d4265967f700c8efafbab
- tests/test-project-memory.mjs db66493b192fe464ffca59b55b6d1c003fcbd862
- prior routing 59b28fa8f60409ef62b2c831605a9efc622f2459, tests 03b2e998e6a934fd839e25eecddce69c3e3c05f8
- prior preparation b22d7007467e10d68ea32113e98bb0df11cf2a97, tests 7bb26ea5b230d0ca189da0994572641d5a0d1b04
- prior collection ce63e09b47fa96a470df727946e31aff99951f8e, tests 716ab9d54302438b6d5599080372be88937c902e
- prior summarizer 5771527be9b9489746dfd3a4bfc5a708cea8fab6
- prior preflight ff5ef7b9438bc3f71c54db285f2262a7914737aa, tests 70cc4e45701364cb31010753a33a331c0c73bb78

## Decisions and limits
Explicit project ID and caller-pinned head; append-only by tool behavior, no overwrite; file fsync and same-directory exclusive hard link publication without unsafe fallback; no DB or cross-skill script dependency. Separate stored snapshots and a read-only historical restore, not changes to source project. Unpublished temporary file simulated, not actual process-kill or power-loss recovery. Whole chain or tail changes require an independently trusted head hash for detection; an unpinned read is not proof of authenticity. Plaintext, no encryption, secret detection, complete path attack protection, OS permission enforcement, backup or automatic retention. Limits 128 snapshots, 256 KiB per file, no automatic archive/deletion. File data synced, directory not synced; filesystem support is required. No automatic ChatGPT memory/host integration, no model session restoration, no source currentness or truth authentication. Do not deploy to company systems without approval. Docs and manifest updated; installable=false retained. No new external code or dependency. Next: 05G-1c bounded context selection and source currentness/reuse, benchmark P02/P03 fixtures, host and independent review; security/license audit and release remain open.
