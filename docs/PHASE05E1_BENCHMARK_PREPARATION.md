# Phase 05E-1 — offline benchmark preparation (partial)

Baseline: bc38523b764d0edc83dce33f3e5538725c951c8e. Existing 16 skills, benchmark plan and prior summarizer remain unchanged. No actual model comparison.

## Usage (Node.js, repository root)

    node scripts/prepare-upstream-runs.mjs evals/upstream/prepare.synthetic.example.json new-output-dir
    node --test tests/test-prepare-upstream-runs.mjs

The example is synthetic and uses placeholder treatments; do not treat it as an actual experiment configuration. For real trials, replace all declared host/model/version/reasoning/tool/permission/metric settings and treatment labels with verified, pinned conditions. Keep credentials, confidential data, and private logs out of labels and artifacts. Use a trusted new local output directory, outside any directories being modified by agents. No overwrite or automatic cleanup. An I/O failure may leave a partial output; absence of the final manifest invalidates it.

The script prepares only P01; P02–P08 are not implemented here. Three arms: baseline none, upstream and suite, distinct declared labels. One to twelve repeats, a maximum of 36 planned runs, explicit planned max_runs and max_turns; no model call or runtime budget enforcement. The first three repeats balance order positions, six repeats cover all permutations. This reduces order imbalance, not all experiment bias. Per-arm workspace and task are byte copies. Condition ID hashes canonical declared conditions, declared source commit and actual copied fixture hashes; it does not authenticate commit, treatment, installed skills, session independence or settings. Grader is not copied into the per-run workspace. The grader remains public, not a hidden holdout. Separate folders are not a security sandbox; use isolated authorized host environments, not shared agent-accessible parent paths. Source checks assume trusted local root and no concurrent modification; not a complete symlink/junction/race defense.

## Verified execution

Linux Node v22.16.0: 17/17 new unit tests, 0 failures/skips. Existing P01 task, three workspace files and grader copied from pinned GitHub content; all five Git blob hashes matched. CLI generated nine planned run directories (three repeats) from the exact P01 input and verified 9 task + 27 workspace SHA-256 hashes. Every run status NOT_RUN. Condition ID 1d43e317b36b8aa15f9c5829bdf1abc6b18cfb89fa99dd42d6095aa9fc09b50c. Existing destination rejected with exit 1. Public grader on unchanged synthetic buggy input: 7/10 pass, 3 fail, exit 1. On a separate manually corrected synthetic control (quantity nullish coalescing): 10/10 pass, exit 0. Neither result is a model run; grader never ran generated or untrusted candidate code.

Tested Git blob SHA:
- scripts/prepare-upstream-runs.mjs: b22d7007467e10d68ea32113e98bb0df11cf2a97
- tests/test-prepare-upstream-runs.mjs: 7bb26ea5b230d0ca189da0994572641d5a0d1b04

Prior 172 test records were not reexecuted. Actual model calls 0; performance, token savings, skill activation, host settings and real Windows execution NOT_RUN/NOT_MEASURED. No company data. No new dependencies.

## Next
05E-2: bind per-run result receipts to manifest and verified local artifacts, distinguish synthetic controls from model runs, enforce unique run/session identities, validate missing/mismatched arms, connect existing descriptive summarizer. Add independent holdout and more representative fixtures before any superiority claim. Real model evaluation, actual host discovery and native usage metrics, full repository regression, security/license audit, installer and release gates remain open.
