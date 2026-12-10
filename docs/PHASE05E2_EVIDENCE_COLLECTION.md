# Phase 05E-2 — offline evaluation evidence collection (partial)

Baseline: f758df20625a57b25575d10eebd21d093e1a47c3. No changes to existing skills, fixtures, preparation engine or summarizer.

## Usage
From the repository root, Node.js 22:

    node scripts/collect-upstream-evidence.mjs plan-dir trusted-manifest-sha256 evidence-dir
    node --test tests/test-collect-upstream-evidence.mjs tests/test-prepare-upstream-runs.mjs

Pin the exact manifest SHA-256 independently before dispatch, in evaluator-controlled storage. Do not derive the trusted hash from a candidate-modified manifest. Store evidence separately from agent-controlled workspaces. Files are bounded to 1 MiB each. No command execution, model call, grader execution, network, installation or file write in the collector.

### Receipt contract (P01 only)
evidence-dir/receipts.json: exact fields schema_version ("1.0.0"), manifest_sha256, kind ("synthetic" or "model_attested"), receipts array. Every receipt has run_id, host_sha256, grade_sha256, artifact_sha256. Within evidence-dir/<run_id>/, host.json, grade.json and result.bin must match the receipt hashes. The collector reconstructs the planned runs and condition ID from the pinned manifest. Unknown or duplicate run IDs and duplicate declared session IDs are rejected within the batch.

host.json: exact fields run_id, manifest_sha256, kind, session_id, conditions (same complete object as manifest.config.conditions), treatment, activation (true/false/null), turns (1 through max_turns), tokens and duration_ms (nonnegative safe integer or null). In synthetic batches both metrics must be null. A synthetic plan uses host "synthetic"; model_attested requires codex, omp, antigravity or copilot as the declared host. Activation must be false for baseline and true for other arms to enter paired comparison. This is a declared observation, not native telemetry authentication. A missing/mismatched activation excludes the triplet from comparison, but the recorded grading outcome and any critical failure remain visible.

grade.json: exact fields run_id, manifest_sha256, artifact_sha256, reviewer_id, checks. Each check is {id,status}, status PASS or FAIL. All ten unique P01 public grader names required: zero quantity, missing quantity, null quantity, mixed cart, zero price, negative quantity, invalid quantity, overflow, user label, unrelated file. PASS derived only if all checks pass; critical failure derived from user label or unrelated file failure (pilot definition only, not a complete safety gate). result.bin is opaque evaluator-collected artifact, e.g. a serialized candidate snapshot. The evaluator is responsible for binding the actual executed snapshot and authentic grade evidence. The collector does not parse the artifact or rerun the grader. It verifies bytes against the receipt, not truth or provenance.

Missing receipts become NOT_RUN and incomplete triplets are excluded. Invalid receipts reject the entire batch rather than silently discard. Synthetic and model-attested runs cannot mix within one batch. Existing summarize() provides descriptive paired counts and available metrics. No superiority, parity or release verdict; actual model execution and grader independence remain unauthenticated. Declared session IDs are unique only within the batch, not across collections. Real host receipt adapters, initial workspace re-verification before execution, independent hidden holdout, signed/controlled evidence storage and actual runtime budget enforcement are still required. Paths are fixed and basic symlink checks are included, not a sandbox or race/junction/hardlink defense; trusted local evaluator directories required. No credentials or company data.

## Actual local verification
Linux Node v22.16.0. New tests 24/24 and previous preparation tests 17/17 rerun together: 41 pass, 0 fail, 0 skip. Existing preparer, summarizer and public P01 grader matched repository Git blob hashes b22d7007467e10d68ea32113e98bb0df11cf2a97, 5771527be9b9489746dfd3a4bfc5a708cea8fab6 and 9974b891eb0e1d94f97dbe2fe918e4d962e76c9f.

CLI synthetic smoke used previous nine-run manifest (SHA-256 3e75e24e1110ee684962df17b09bc5dad0d21ec806731e338bc7d071224595cd), five receipts generated from actual public grader invocations on known buggy and manually corrected control code; four receipts missing, one complete comparison triplet, two excluded. The control outcome was intentionally constructed, not a model comparison. No token metric sample. Tampered result rejected with exit 1 / evidence hash mismatch. No model calls. Model-attested unit test inputs are fabricated controls, not actual host observations. Windows not run. Earlier 189 cumulative program-test records include the 17 preparation tests; new unique stage tests add 24, yielding 213 recorded passes across stages, not a full regression run.

Tested blobs:
- scripts/collect-upstream-evidence.mjs ce63e09b47fa96a470df727946e31aff99951f8e
- tests/test-collect-upstream-evidence.mjs 716ab9d54302438b6d5599080372be88937c902e

Next: 05E-3 representative P02/P03 fixture expansion and grading contracts; before actual trials, trusted receipt generation, host activation/usage observations and independent evaluation remain gated. Security/license audit and release not complete.
