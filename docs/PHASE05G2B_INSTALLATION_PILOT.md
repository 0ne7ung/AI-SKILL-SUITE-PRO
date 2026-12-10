# Phase 05G-2b — isolated draft pilot staging (partial)

Baseline: 02fe251c166ead8c8690195857b6048f0c5044a4. Host feasibility is BLOCKED in the current environment: PATH lookup found no codex, omp, agy, copilot or paseo. Node.js v22.16.0 is available. No CLI installation, authentication, provider call or paid workflow was attempted. Keep the existing 16 canonical skills and installable=false release gate. This is a test-project staging helper, not the production installer or actual host adapter.

## Scope

Use only the existing five-skill pilot pack: ai-efficiency-pro, ai-orchestration-pro, planning-pro, debugging-pro and quality-testing-pro. The committed architecture/PILOT_INVENTORY_V1.json was generated from the complete pinned GitHub tree and manifest, with 23 tracked regular files (107374 bytes); includes the relative dependencies for review-exchange. Inventory raw-byte SHA-256:

    f358d409336f5dcfb62816da6ee2f3479891a8626807e66de51d1e34c7ff8979

Inventory Git blob: aba449eb2091cc7e3e38d2fdf5c1351e53956c40. Preserve this pin independently of the inventory, using a trusted commit. Each file is checked against its pinned Git SHA-1 blob ID and byte size, and copied bytes receive SHA-256 measurements in PILOT.json. SHA-1 Git IDs and SHA-256 digests are integrity checks, not signature or publisher authentication. Inventory membership is an explicit allowlist; other source files are not copied. The tool does not authenticate source_commit as an actual checkout, resolve Git state or certify license/release status.

## Use (only after review, in a disposable local test environment)
Node.js 22, from the repository root, with source files exactly matching the inventory. The target parent must already exist and the target must not exist. Target basename suite-pilot- plus 1–48 lowercase letters/digits/hyphens (first suffix character alphanumeric). The parent can contain Korean and spaces. Source and parent must be trusted real local directories without path redirection. Do not use a production project, sensitive company workspace, network share or auto-sync folder.

PowerShell-style example (commands not executed on Windows):

    $pin = "f358d409336f5dcfb62816da6ee2f3479891a8626807e66de51d1e34c7ff8979"
    node scripts/stage-pilot.mjs plan . "../suite-pilot-demo" architecture/PILOT_INVENTORY_V1.json $pin
    node scripts/stage-pilot.mjs stage . "../suite-pilot-demo" architecture/PILOT_INVENTORY_V1.json $pin --apply-synthetic
    node scripts/stage-pilot.mjs verify "../suite-pilot-demo" architecture/PILOT_INVENTORY_V1.json $pin

plan verifies all listed source bytes and target requirements without writes. stage requires explicit flag, creates a fresh root exclusively and writes only .agents/skills/<id>/ files plus PILOT.json. No existing target allowed, even empty. verify rechecks the exact staged skill tree, file bytes and receipt; extra root files outside .agents/skills are not examined. It does not execute staged scripts or host commands. Return statuses PLAN_ONLY, STAGED_DRAFT_ONLY, VERIFIED_DRAFT_ONLY; host_activation=NOT_RUN, release=NOT_APPROVED. CLI exit 1 on error. Source line endings (e.g. Git autocrlf) must match committed bytes; do not bypass hashes or rewrite the pin if they differ. Use a clean byte-exact source copy. If source files change, generate a new reviewed inventory against the new pinned commit instead.

After successful verification, the approved synthetic review helper can be manually smoke-tested with Node; do not treat that as native skill discovery. The test uses the actual staged review-exchange/context-pack/usage-plan helpers and review.synthetic.json. Documentation PRO and the other eleven non-pilot skills are not staged. No template AGENTS.md is applied, no global installation or host configuration is modified. Native host probing, authentication and any real invocation must be separately authorized and verified on an installed host.

## Actual executed tests

Linux Node.js v22.16.0: 18/18 new tests, 183/183 prior selected regression tests rerun together, 201/201 total passed, zero failures/skips/cancelled. Prior stage records 344 + 18 = 362; not full repository regression. Tests used a nine-file synthetic source fixture (five synthetic SKILL.md files plus the exact existing context-pack, usage-plan, review-exchange and review.synthetic.json files). Actual Node CLI from the staged .agents/skills path resolved both sibling imports and returned READY_FOR_MANUAL_REVIEW with model_calls=0. Also tested no-write planning, existing target preservation, changed/missing source, inventory pin, traversal and Windows reserved-name rejection on Linux, missing dependency, invalid target, staged modification/extra entries, missing/modified receipt, symlink rejection, explicit apply and concurrent two-process stage (one succeeds, one fails). The production-draft 23-file inventory was separately matched to the complete remote Git tree and parsed locally; full 23-file staging was NOT_RUN because the complete source checkout was not materialized in this environment. Windows/macOS, native activation, actual collaboration, token effects and full static suite audit NOT_RUN.

Tested Git blobs:
- scripts/stage-pilot.mjs b07566dd7a36d7344b8dbb72b2be67cbdbfd8318
- tests/test-stage-pilot.mjs b6b37774848b0508ed098ea49d37b486488e751e
- architecture/PILOT_INVENTORY_V1.json aba449eb2091cc7e3e38d2fdf5c1351e53956c40
- actual staged helper source IDs: context-pack e11d08d315761604cceb7e3a65cbe8785e11be02, usage-plan ab29ba3a30813797ba1f9737ad47a6da2dbef20b, review-exchange 8f9c96d752e5c9e3eada3b03be4dd8cbac41cb91, review.synthetic.json a682217d4054744330ab24a7b487109bcd317bd9.

## Decisions and limitations
Choose cross-platform Node staging for fresh projects first instead of the unimplemented production PowerShell update/uninstall contract. No auto-download, update, removal, rollback, recovery, signature verification or license packaging. File/directory creation is exclusive where applicable but the whole tree is not atomic; failure can leave an incomplete scratch directory. Do not reuse it automatically; inspect manually and use a new target. A receipt alone does not imply success; verify is mandatory. No fsync/power-loss guarantee, complete path/race/junction/hardlink defenses or OS permission enforcement. Basic path checks assume trusted local roots and no concurrent hostile modification. No company data or credentials. Native hosts and supplier accounts remain untested. Full pack staging, production installation/update/removal, actual host smoke, and independent evaluation remain gated.

Next: prioritize Phase 05E-3 P02/P03 runnable evaluation fixtures, with native host verification when an authorized installed environment is available; proceed with Continuous Learning and specialist enhancements without treating this draft as a release. Phase 05F independent cross-model review and Phase 06 measured comparisons remain open.
