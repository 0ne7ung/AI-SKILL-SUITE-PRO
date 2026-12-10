# Phase 05G-2a — AI Collaboration PRO (partial, synthetic manual review)

Baseline: 38c1fab54bb3cb16ce3d9cfa7701c992160463d9. Add single-advisor manual request/response bridge integrating actual context-pack and usage-plan helpers; project-memory restore tested as input. Preserve 16 skills. No external package or provider invocation.

## Executed verification
Linux Node v22.16.0. New tests/test-review-exchange.mjs: 25/25 pass. Full selected local regression node --test tests/*.mjs: 183/183 pass (25 new plus 158 prior; no failures, skips or cancellations). Prior stage pass records 319 + 25 = 344, not a full repository regression. New cases cover explicit approvals, synthetic-only policy, optional deferral, actual context/usage integration, project/task/boundary and review-input fingerprint binding, exact one-advisor budget, reported UNKNOWN/FAIL, request tampering, reviewer/response identity, missing/duplicate criteria, reported writes, actual local journal restore and independent CLI processes, and exit statuses.

Synthetic CLI smoke: fingerprint -> prepare -> locally constructed response fixture -> accept. Sample input SHA-256 58c54693c289b107de1c6cfb3ab606c07d30d0132cc174b750a26a18a83cfbac; request SHA-256 82a30f1db0e77a5a957e25676dc53643255e0f99342dfc3f4995c31b4094f4d7. Result REVIEW_RECEIVED_UNVERIFIED, reported_unknowns=1, completion=NOT_ESTABLISHED. This is not actual reviewer AI execution. Current container PATH command lookup found no codex/omp/agy/copilot/paseo executable; actual provider/host integration NOT_RUN.

Tested Git blobs:
- review-exchange.mjs 8f9c96d752e5c9e3eada3b03be4dd8cbac41cb91
- test-review-exchange.mjs feea5717fa4bf993581f3c3e26c97d95577a052c
- assets/review.synthetic.json a682217d4054744330ab24a7b487109bcd317bd9
- context-pack.mjs e11d08d315761604cceb7e3a65cbe8785e11be02, test 5789b37ce936942c8962c2dc5ac9bc5825aa486e
- usage-plan.mjs ab29ba3a30813797ba1f9737ad47a6da2dbef20b, test ef4c819c45c8712593dfb212ca5693cbb8e8ce82
- project-memory.mjs ac1231c440b315dfdf7d4265967f700c8efafbab, test db66493b192fe464ffca59b55b6d1c003fcbd862
- route-plan.mjs 59b28fa8f60409ef62b2c831605a9efc622f2459, test 03b2e998e6a934fd839e25eecddce69c3e3c05f8
- prepare-upstream-runs.mjs b22d7007467e10d68ea32113e98bb0df11cf2a97, test 7bb26ea5b230d0ca189da0994572641d5a0d1b04
- collect-upstream-evidence.mjs ce63e09b47fa96a470df727946e31aff99951f8e, test 716ab9d54302438b6d5599080372be88937c902e
- summarize-upstream-benchmark.mjs 5771527be9b9489746dfd3a4bfc5a708cea8fab6
- probe-hosts.mjs ff5ef7b9438bc3f71c54db285f2262a7914737aa, test 70cc4e45701364cb31010753a33a331c0c73bb78
- P01 fixture task 3ba5a0fe7775a47d39d3cea51e659da7deee843c, cart ea4eaf312b6acfa7de9462aa8c462c0667f1b362, cart test 2f2571c2b55ac396fb09b59d5ff68816a7b3bc89, notes ae2793c8c2d6d16558c2148a24979a641894e9ac, grader 9974b891eb0e1d94f97dbe2fe918e4d962e76c9f

## Decisions and limitations
Synthetic-only single advisor; no automatic API/CLI calls or installation and no invented native integration. Actual provider identity, independent session, permissions, data classification, currentness and reviewer claims remain unauthenticated. Read-only is requested, not enforced by a sandbox. Response verification checks shape and binding to a caller-held request pin, not authenticity or fact accuracy. No automatic result application, durable review ledger, replay prevention or atomic execution budget. Fingerprint output is local only and not a ready-to-dispatch result. Relative dependency on both Efficiency helpers; installation compatibility still untested. No company data. Windows/macOS and full static suite validation NOT_RUN. Manifest retains installable=false. Actual cross-model review (05F), benchmark fixture expansion (05E-3), security and license audit, release gates remain open.

Next: 05G-2b actual native host feasibility and a minimal authorized synthetic smoke on an installed host; if unavailable, develop the missing independent P02/P03 evaluation fixtures and an installer pilot, without claiming live collaboration. Continuous learning and specialist enhancements remain later work.
