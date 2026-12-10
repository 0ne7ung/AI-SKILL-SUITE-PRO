# Phase 05G-1a — Smart Routing structured planner (partial)

Baseline: b9f6f314a5a42689e3443a2daeb1c796e843b5b1. User approved renewed functional strengthening. Advance this bounded feature in parallel with pending 05E-3 representative fixtures and 05F independent review; no claim that either is complete. Based on the existing SKILL_ROUTING_CONTRACT and 12 public RT cases. No external code copied. No new skill or dependency.

## Local verification
Linux Node v22.16.0: 28/28 new tests passed, 0 failures/skips. RT01–RT12 mapped by hand to structured goals and checked against selected permitted primary skills; this is not an automatic natural-language classifier or real-host evaluation. Additional tests check deduplication, reuse, mandatory risk review, availability, scope, budget, and malformed input. Real CLI synthetic example: office already loaded, GMP required, one additional skill budget, external sources disallowed. Result loads GMP only, reuses Office, defers Research (scope) and Quality (budget), REVIEW_DEFERRED, zero agents, approval NOT_GRANTED. The host must assess whether deferred work is actually necessary; this is not approval or execution.

Reran earlier exact local copies of 05E preparation (17) and collection (24), plus 05D-2 preflight (11): 52/52 passes, no skips. Total this turn 80/80 across those test files plus new 28. Earlier 213 stage records plus 28 new = 241 recorded passes, not all-current-commit regression. No model calls, real host skill loading, tokens saved, Windows or independent review. No company data.

Tested Git blobs:
- skills/ai-efficiency-pro/scripts/route-plan.mjs: 59b28fa8f60409ef62b2c831605a9efc622f2459
- tests/test-route-plan.mjs: 03b2e998e6a934fd839e25eecddce69c3e3c05f8
- previous preparation: b22d7007467e10d68ea32113e98bb0df11cf2a97, tests 7bb26ea5b230d0ca189da0994572641d5a0d1b04
- previous collection: ce63e09b47fa96a470df727946e31aff99951f8e, tests 716ab9d54302438b6d5599080372be88937c902e
- previous summarizer: 5771527be9b9489746dfd3a4bfc5a708cea8fab6
- previous preflight: ff5ef7b9438bc3f71c54db285f2262a7914737aa, tests 70cc4e45701364cb31010753a33a331c0c73bb78

Decision: deterministic structured decision support instead of keyword heuristics or extra classifier AI call. Caller must identify intent, risks, actual availability/currentness and permissions; wrong labels may yield a wrong plan. No auto invocation, no global hook, no security sandbox, no extra-agent budget enforcement. The optional document change links the helper from the efficiency skill and common policy; host execution and actual native discovery are NOT_RUN. Manifest release gate remains installable=false. Full repo static audit and whole-suite regression not run here. Next functional step: durable local checkpoint journal and recovery, plus P02/P03 evaluation fixtures and real host verification. Security/license audit and release remain open.
