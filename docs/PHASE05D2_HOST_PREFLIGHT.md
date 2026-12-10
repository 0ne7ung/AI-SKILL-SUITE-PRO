# Phase05D-2 — passive host preflight (partial)

Baseline: abf626f2936bc864ed1b3cb6a11abc699758c8cb. No change to the 16 skills or release gate.

## Execution
From repository root with Node.js:
- node scripts/probe-hosts.mjs
- node --test tests/test-probe-hosts.mjs

Linux Node v22.16.0: 11/11 new tests passed after final code revision. Windows path handling was mocked only; real Windows NOT_RUN. Actual Linux passive scan: 13 unique absolute PATH directories, 0 skipped entries, 0 candidates and 0 unreadable entries for each of codex, omp, agy, copilot and paseo. No host commands or model calls. No credentials/config/session logs read, no company data. Earlier 124 and 37 program-test records were not rerun here.

PATH_CANDIDATE is only a possible executable/shim, not installation, identity, authenticity, login or capability confirmation. NOT_FOUND_ON_SCANNED_PATH is not proof of absence. INDETERMINATE means filesystem/access error. Candidate counting is not command resolution: shell aliases, other locations, PATHEXT customizations, duplicates by symlink, app-only installation and platform-specific launchers may differ. The tool follows filesystem metadata; trusted local PATH only, not a security sandbox or guarantee against mounted network filesystems. No auto-install or execution. Full paths are omitted from output.

## Next host smoke-test protocol (NOT_RUN)
Use a user-approved isolated synthetic workspace on the target Windows PC. Do not run all providers automatically.
1. Run passive preflight; independently identify the trusted official executable and version. Confirm current official docs/terms and account entitlement for that version.
2. With explicit approval and a fixed extra-call budget, test one host at a time: actual skill discovery, one minimal synthetic invocation, then inspect actual activation evidence, exit status and artifacts. Record host/version/model, scope, timestamps and evidence without secrets. Authentication, skill discovery, usage, compaction and handoff each have independent PASS/FAIL/NOT_RUN/UNSUPPORTED status.
3. Collect usage only when provided by the official host. Preserve native units, unknown values as null; never combine quota and tokens. Compare baseline and suite only under the same verified conditions. Native compaction and handoff require separate evidence; no extra advisor by default.
4. Stop on unauthorized access, untrusted command, exhausted call budget or unsupported host; record reason. No account configuration changes or automatic escalation.

Phase05D remains partial until real host evidence. 05E runnable evaluation harness can proceed in parallel with synthetic fixtures, but actual model comparisons and independent holdout remain gated. No usage reduction or performance parity claim. Full repository regression, Windows execution, security/license review and installation remain open.

Tested Git blob SHA:
- scripts/probe-hosts.mjs: ff5ef7b9438bc3f71c54db285f2262a7914737aa
- tests/test-probe-hosts.mjs: 70cc4e45701364cb31010753a33a331c0c73bb78
