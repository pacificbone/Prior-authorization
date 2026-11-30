# Coverage Desk — Pacific Bone & Joint

## Repository status — November 8, 2026 (Hawaiʻi policy day)

This branch reconciles the previously unmerged draft PR #14 (67 clinical addenda, payer verification worksheet, fingerprinted HMSA sources, fail-closed fulfillment review) with `main` and repairs the two defects that made every PR #14 CI run fail: a missing comma in `shared/payer-documentation-branches.mjs` and a UHC policy URL on a host the evidence validator rejects. On this branch `npm run check`, `npm test`, `npm run matrix:check`, `npm run build`, the negative PHI-build guard and the Playwright browser flow (68 addenda) all pass locally and in GitHub Actions.

What was added on top of PR #14:

- A generated **[coverage matrix](docs/COVERAGE-MATRIX.md)** (`npm run matrix`) that states, for every selectable payer, each coverage line it has plan sources for, and 44 PBJ priority services, whether the app holds a reviewed source, a partial reference, only a routing link, or nothing. The test suite fails if the document drifts from the registries.
- **Traditional Medicare (Noridian JE)** references drawn from the CMS Medicare Coverage Database: LCDs for total knee (L36575), total hip (L34163) and minimally invasive SI joint arthrodesis (L39810 with L39462), the proposed hyaluronan LCD DL40456 marked **not in effect**, and a dated negative search for denosumab, romosozumab and zoledronic acid policies.
- **MACI as three separately authorized stages** (harvest S2112, implantation 27412, cultured cell product J7330) and candidate **SI joint fusion codes** 27279 / 27278 flagged for 2026 descriptor verification.

Implementation, test, payer-policy, HIPAA and deployment status are reported **separately** in [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md). The application remains a synthetic-data trial: no exact-plan adoption, member eligibility, authorization approval, patient quote or medication order is ever asserted.

## Existing PBJ systems — Keragon + ModMed and TriZetto first

PBJ reports that **Keragon is already connected to ModMed EMA** and that **TriZetto is its billing/clearinghouse service**. The Keragon workflow plan reuses PBJ’s practice-reported Keragon–ModMed connection; Coverage Desk itself has no ModMed, Keragon or TriZetto connection. **Optum is not required** in this design.

- Pharmacy-benefit medications use ModMed ePrescribing ePA / the actual PBM where activated, with Keragon tracking checklists and follow-up.
- Medical-benefit injections/gel and orthopedic surgeries first use the exact insurer's PA rules and evaluate whether the existing TriZetto agreement includes **separately licensed electronic PA (278 or FHIR CRD/DTR/PAS)**. An existing TriZetto claims account is not proof of an authorization subscription.
- Keragon's published **TriZetto connector currently lists only eligibility requests**. The app does not invent a prior-auth API or automatically route authorization through TriZetto; payer portals/RCM remain the fallback.
- A copy button generates a synthetic payer/service-specific draft for Keragon's workflow builder. No live connection, patient-specific quote, PA submission or PHI is enabled in Coverage Desk.

See the [Keragon and TriZetto workflow plan and verification checklist](docs/KERAGON-PRIOR-AUTH.md) and [HIPAA release prerequisites](docs/HIPAA-RELEASE.md).

## Protected Cuptomize price evidence (optional, currently not activated)

The staff cost panel can now **request protected Cuptomize public-rate evidence** for an exact hospital, insurer, setting and CPT/DRG, with *separate facility candidates and surgeon professional market benchmark ranges*. It never autofills or certifies a patient cost. This route is **disabled** until the Cloudflare Access application, verified staff audience, matching server-only shared secret and Worker-to-Worker service binding are configured. No PHI, member benefits or real authorization submissions are supported. See [activation and safety guide](docs/PRIVATE-CUPTOMIZE-PRICING.md).

## Staff-facing experience: one workflow

The staff workup now **auto-checks the official public pharmacy file** when the medication and selected published plan/year match. Exact published plan keys (HIOS IDs for Marketplace plans; the HMSA QUEST file’s own plan key) are distinguished from plan families. A payer-specific PA resource panel links directly to official authorization code checkers and submission instructions; no PHI or actual prior authorization is submitted by the app.

The default **Staff workup** screen now follows **insurer → insurer-owned plan → medication or procedure → formulary/PA source → itemized patient costs → tailored documentation and patient explanation**. The old modules are preserved as **Advanced reference tools**, not competing primary tabs. Payers cannot display other carriers' plans or use a different insurer's formulary. Unverified plans, medical-necessity rules, billable prices and patient benefits stay explicitly unverified.

See the [staff workflow operating guide](docs/STAFF-WORKFLOW.md), the [patient cost source guide](docs/PATIENT-COSTS.md) and the [orthopedic procedure reference](docs/ORTHOPEDIC-PROCEDURES.md).

A working **synthetic-data trial** with four underlying reference workflows:

1. Inspect a medication’s plan-specific formulary record and the separately scoped medical-necessity policy.
2. Build a clinician-reviewed authorization-support attachment using exact passages from the source note, with missing evidence clearly identified.
3. Prepare orthopedic **medical procedure** authorization reviews for knee gel injections, primary/revision hip or knee replacement, three-stage MACI (harvest, implantation, separately authorized J7330 cell product), and carpal tunnel release. The procedure module contains candidate codes, public payer sources, record-location checklists and synthetic-only outline exports — not a coverage/PA determination or patient-ready authorization letter.
4. Build **conditional patient out-of-pocket scenarios** for orthopedic surgery, gel injections, selected bone-health medications, and Hawaiʻi insurer types. Show per-component allowed charges, deductible, copay, coinsurance, medical out-of-pocket remaining, missing costs, and official price/benefits source links. **No real-time member benefits, claims, payer rates, or patient quotes are imported.**

**This version is not cleared for PHI or patient submission.** No configuration flag enables patient-data processing. Local storage, a cloud account, encryption, or an AI vendor’s BAA alone does not make the application HIPAA compliant. See [the production release requirements](docs/HIPAA-RELEASE.md).

## Run on your computer

Requires Node.js 22 or newer. There are no application dependencies to install.

```bash
git clone https://github.com/pacificbone/Prior-authorization.git
cd Prior-authorization
npm start
```

Open **http://localhost:3000**. The normal server binds only to `127.0.0.1` and accepts loopback Host values only. `npm run dev` (preview mode) also binds `127.0.0.1` unless you pass `--host 0.0.0.0`, and keeps Host validation, additionally accepting the bound host and any names given with `--allow-host`; do not expose it on an untrusted network. The app runs without AI credentials.

Start in **Staff workup** and select the insurer, its actual plan/year and desired medication or procedure. The plan year defaults to the current Hawaiʻi year and the planned service date to today in Hawaiʻi (both editable; a defaulted date prints as "[DATE NOT SELECTED]" on the addendum and worksheet). Step 3 opens with an **At a glance** block: the published prior-authorization statement (or "not verified"), the preferred / non-preferred / typically excluded product lists from the matched payer documents, and an amber notice when a reference is overdue for review. **Try a sample workup** loads a fictional case. **Sources due** (sidebar) lists every payer reference and formulary file by review date; **Security & connection** shows the deployment status (Access required/configured, price bridge, build version). The note-paste letter builder, AI extractor and encrypted vault are hidden in every build and appear only when the local server is started with `--legacy-tools`. Every trial export is marked synthetic and unsigned.

## What is implemented

- **Patient costs** sidebar: financial-counseling estimator with price entries for surgeon, facility, anesthesia, implants/gel/medication and rehabilitation, separate medical versus pharmacy benefits, exact plan and source labels, the 2026 Medicare Part A/Part B rules, incomplete-quote blocking, clear warnings on secondary benefits, and a synthetic text export. Hospital transparency and payer-estimator links cover Queen’s, Castle, Kuakini, HPH, HHSC, Kaiser and others. See [cost sources, scenarios, and limitations](docs/PATIENT-COSTS.md).- **Orthopedic procedures** sidebar workspace: knee hyaluronic-acid gel products (brand-specific J-code + 20610/20611), TKA/THA/partial/revisions, MACI harvest and implant, open/endoscopic/balloon-assisted CTR, distinct *non-balloon* ultrasound-guided CTR coding review, ACL and meniscus repair. Select payer, benefit line and setting; review scoped public policy/routing sources; download a **synthetic-only** documentation gaps checklist and packet outline. PA/eligibility/coverage remains **unverified** regardless of checked items. See [procedure workflow and official sources](docs/ORTHOPEDIC-PROCEDURES.md).
- Responsive medication explorer with brand/generic search and explicit coverage unknowns.
- **Hawaiʻi coverage navigator** with public source pathways across commercial HMO/PPO, Marketplace, QUEST Medicaid, MA/D-SNP, Part D, original Medicare, FEHB/Postal, VA, TRICARE, Curative, UHA/HMAA, and self-funded or delegated administrators. Sources carry explicit live/partial/official/unknown states; this is not blanket formulary ingestion. See [coverage navigator details](docs/HAWAII-COVERAGE-NAVIGATOR.md).
- **Public formulary lookup:** 12 plan/year entries with strict IDs: HMSA QUEST (published file plan key `22780AA1111111`, carried in a HIOS-type field but not a QHP HIOS ID), UHC Hawaiʻi QUEST (`UCSHIQ1`), Kaiser Hawaiʻi QUEST (`KP-HI-QUEST Medicaid`), Kaiser Hawaiʻi Marketplace Platinum 0/5 Plus CAM (`60612HI0110006`) for 2026, and four Kaiser Standard HIOS IDs (`60612HI0110017`–`60612HI0110020`) each for 2026 and 2027. The Standard plan marketing names are unverified; match by HIOS and year. Search by name or RxNorm; view plan-specific tiers and PA/ST/QL flags. This is published-source data, not member eligibility. Public files are cached for up to six hours, and the internal 90-day source-review warning is not a payer-defined expiration.
- **Coverage matrix** (`docs/COVERAGE-MATRIX.md`, regenerated by `npm run matrix`): per payer × coverage line × priority service, REVIEWED / STALE / PARTIAL / LIVE FORMULARY / ROUTE ONLY / MISSING, with the records behind each cell and a gap list for the focus payers. Every cell carries procurement=unknown and exact-plan adoption, eligibility and PA decision "not verified".
- **Traditional Medicare (Noridian JE) LCD references** for arthroplasty and SI joint fusion, the proposed hyaluronan LCD (not in effect) and a dated negative Medicare Coverage Database search for Part B osteoporosis drugs. Original Medicare performs no prior authorization for these services; the records support claim-level documentation only and never apply to Medicare Advantage.
- Separate medical-policy and exact-plan formulary records. No coverage inferred from a medical-necessity policy.
- Hawaiʻi payer/administrator profiles for HMSA, HMAA, HMA/Verdegard, MDX, UHA, UHC and Humana; separate carrier and benefit context for delegated or employer-specific rules.
- Four reviewed HMSA initial osteoporosis medical-policy records: Evenity and denosumab, with separate Commercial/QUEST and Medicare Advantage versions, alternative clinical pathways and drug-specific exception requirements.
- Five HMAA entries from the July–December 2026 OptumRx Premium pharmacy formulary. Staff must explicitly select the published list and verify plan adoption.
- MDX/UHC Medicare Advantage drug PA-list context, restricted to that carrier/line; the missing printed effective date is shown as unverified. A PA list cannot serve as clinical criteria or a formulary.
- Reviewed UHC Commercial/Individual Exchange initial-therapy extracts for Evenity and denosumab.
- HMA/Verdegard stays group-specific; EUTF supplemental coverage cannot be generalized to primary plans. Other HMSA pharmacy formularies remain source-linked rather than locally imported. See [Hawaiʻi payer scope](docs/HAWAII-PAYERS.md).
- Staff source-entry form, JSON import/export, scope validation, effective/expiration dates, stale-source warnings and conflict blocking.
- **Compare medications** in the formulary explorer: a side-by-side, same-scope view distinguishes pharmacy formulary status, available medical criteria and PA lists. Imported plan-specific medical policies now require the exact matching plan/list code and cannot silently leak to other groups. Unknown status never means denied.
- Criterion-by-criterion note evidence, explicit missing/not-met states, deterministic letter drafts and review-gated text/print exports.
- Downloadable **Gap checklist** for staff lists missing/not-met evidence and release blockers without copying the fictional source note or exact evidence quotes.
- Optional server-side OpenAI Responses and Bedrock Converse adapters. External AI is restricted to server-owned fictional HMSA/UHC sample IDs and returns validated exact quotations, not medical coverage decisions or invented narratives.
- Browser memory by default. Explicit encrypted local file or browser copy using AES-256-GCM, random salt/IV and PBKDF2-SHA256 with 600,000 iterations. Passphrases/keys are not persisted. Ten-minute inactivity lock clears active app state and DOM content; this is not a forensic memory erasure guarantee.
- No analytics, remote fonts, session replay, patient upload API, automatic claim submission or automatic email/fax.
- Local Node server, Cloudflare Worker configuration and an AWS Lambda API Gateway v2 adapter sharing the same application logic.

The twelve plan/year public formulary searches use fixed, allowlisted source URLs and need no AI key. They perform **live public-source reads at runtime**, not bundled copies of complete lists; provider access and deployment networking must be tested. If a source is unavailable or has changed format, the app fails closed instead of inferring coverage. These twelve exact plan/year datasets are **three QUEST pharmacy plans and nine Kaiser Hawaiʻi individual Marketplace plan/years** (one Platinum product and four Standard HIOS plans for 2026 and 2027), not blanket commercial HMO/PPO, Medicare Advantage, Part D or medical-benefit drug coverage.

**Twelve exact-plan/year lookups are now implemented across five publicly published JSON URLs:** the source's published plan identifier, identification type and plan year are required by the server. Other Hawaiʻi directory entries link to official payer sites, PDFs or plan documents and **do not** imply a complete imported formulary or live member benefit check. Original Medicare Part B, Medigap and third-party administrators have no universal retail-drug formulary.

## Connect AI for the fictional trial

Copy `.env.example` to `.env.local` and configure **one** provider. Keep this file out of source control. Use a model actually enabled for your provider account; there is intentionally no guessed default model.

For OpenAI set `AI_PROVIDER=openai`, `AI_MODEL`, `OPENAI_API_KEY`, `AI_TRIAL_ENABLED=true` and a randomly generated `TRIAL_ACCESS_TOKEN` of at least 32 characters. Restart the server. For Bedrock set `AI_PROVIDER=bedrock`, `AI_MODEL`, `AWS_REGION`, AWS credentials, `AI_TRIAL_ENABLED=true` and the trial token. Temporary session credentials include `AWS_SESSION_TOKEN`; refresh them when they expire. In Lambda, use the execution role’s temporary credentials rather than long-lived keys.

In **Security & connection**, enter **only the trial token**. Provider keys never belong in the browser. Load the bundled sample and choose **AI extract evidence**. Editing its note or changing its medical scope disables the AI sample path. Local letters can still be drafted from fictional custom examples without an AI call.

The API takes only known `sampleId` and `policyId` identifiers, for example `{ "sampleId": "hmsa-osteoporosis-evenity", "policyId": "hmsa-evenity-cq-2025-12" }`. It rejects extra fields, arbitrary notes, unknown samples, custom sources, cross-origin requests and invalid tokens. `X-Trial-Token` is separate from any future JWT `Authorization` header. Limits are per process/isolate, not a distributed production rate limiter. OpenAI requests use `store:false`, foreground mode and no tools; those settings are **not** a substitute for the vendor’s BAA and eligible account/retention configuration.

Live provider calls were not made during development because no provider credentials were supplied. Both adapters were exercised with mocked transports. Bedrock signing was independently compared with the official AWS Smithy signer for a model ID and an inference-profile ARN; fixed regression vectors are included. Do not represent this as a connected live service until the configuration is tested in your account.

## Save and restore

**Encrypted file** downloads a `.pbjvault` file; **Save in browser** saves only ciphertext. Restore decrypts and validates on the device. Use a strong passphrase of at least 14 characters, stored according to practice policy. A lost passphrase cannot be recovered. Plaintext `.txt`, clipboard and printed/PDF attachments are outside the encrypted vault and must be handled appropriately.

Refreshing without an explicit save loses the session. The browser copy is single-device, not a shared practice database. This trial has no cross-user synchronization. Do not put patient data, credentials, screenshots of real notes or member identifiers into this public GitHub repository, issues or CI artifacts.

## Cloudflare trial deployment

This repository supplies a standard Worker rather than requiring a particular hosted-site product.

```bash
npm run check
npm test
npm run build
npx wrangler@4 login
npx wrangler@4 deploy
```

Publishing is automatic from `main` through Cloudflare Workers Builds (the build variable `SYNTHETIC_ONLY_ACK=true` is required, or the build fails closed); a manual, fictional-data-only GitHub Actions deploy workflow remains as a fallback. Both are described in [the Cloudflare trial runbook](docs/CLOUDFLARE-TRIAL.md). `wrangler.jsonc` sets `REQUIRE_ACCESS="true"`, so the Worker itself verifies the Cloudflare Access JWT on every request: **set the Worker secrets `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` before the first deploy**, or every request answers 503 (fail closed). Requests without a valid Access session get 403. Each build writes `dist/version.json` (commit, build time, policy as-of date), shown in the page footer.

Deploying with the checked-in configuration leaves AI disabled. For a provider connection, set `AI_PROVIDER`, `AI_MODEL`, `AI_TRIAL_ENABLED` and the exact HTTPS `APP_ORIGIN` in the Worker environment. Set `TRIAL_ACCESS_TOKEN` and provider credentials with **Wrangler secrets** or the Cloudflare dashboard, never in tracked `vars`. All asset requests pass through the Worker for security headers. `dist/` contains public client/shared modules only; it contains no server credentials.

Use Cloudflare Access and disable alternate unprotected origins for a staff-only trial. This is not a PHI deployment: Cloudflare currently states that BAAs are available only to enterprise customers, and the exact product/service coverage must be confirmed contractually. No D1, R2, KV or Workers AI service is used for clinical records. See [Cloudflare’s compliance FAQ](https://www.cloudflare.com/trust-hub/us-privacy-compliance/).

Cloudflare deployment credentials were not supplied, so no production deployment was performed. The Worker configuration and shared adapter are included for a reviewable trial deployment.

## Private review preview

An optional private review deployment serves the same browser workflow with AI explicitly unavailable. It contains public sources and fictional examples only. The `--static-preview` build sets a public runtime marker that prevents calls to a missing API. Configure actual AI on the local Node server or your own Worker deployment; this review preview cannot be converted to PHI use through settings.

## AWS migration

See [AWS migration design](docs/AWS-MIGRATION.md). The domain/evidence engine, browser UI and encrypted file format are independent of Cloudflare. `server/lambda.mjs` adapts API Gateway HTTP API v2 events and refuses requests without a gateway JWT-authorizer identity. This adapter is a starting point, not provisioned infrastructure or a complete login system. The frontend JWT login/token flow still needs implementation before that authenticated AWS path is usable.

## Verify

```bash
npm run check
npm test
npm run build
npm run matrix:check   # coverage matrix documents match the registries
npm run lint           # ESLint, zero warnings expected
npm run sources:due    # payer references and formulary files by review date (offline)
npm run sources:check  # re-download fingerprinted payer PDFs and compare digests (network; never rewrites the register)
npm run sources:watch  # look for payer documents not yet reviewed (HMAA prescription documents; network)
```

The test suite must not depend on today's date: CI also runs it with the clock shifted (`FAKE_NOW=<iso> node --import ./tests/support/shift-clock.mjs --test tests/*.test.mjs`) and runs the browser suite with the page clock fixed about 45 and 400 days ahead (`PBJ_FAKE_NOW`). A weekly scheduled job runs `sources:due` and `sources:check` and opens an issue on failure; see [source maintenance](docs/SOURCE-MAINTENANCE.md).

For the browser flow, start `node server/local.mjs --port 3088` in another terminal and run `npm run test:browser` (68 addendum print flows, a staff-workup flow and a legacy-tools-on flow); set `PBJ_PLAYWRIGHT_MODULE` to an installed Playwright entry point when the package is not resolvable from the repository (CI installs `playwright@1.62.1` for this job). Regenerate the coverage matrix with `npm run matrix -- --as-of YYYY-MM-DD` after any registry change and commit the result.

Tests cover scope isolation, unknown benefits, stale/future/expired/conflicting sources, source-note edits, missing evidence, appeal release blocking, AI quote validation, arbitrary-note rejection, token/origin checks, provider failure handling, encryption tampering, provider transport contracts and gateway identity enforcement. The GitHub Actions workflow runs the same checks without provider credentials.

## Boundaries

- No live **member-specific PBM or eligibility** integration. Twelve public exact-plan/year drug-list lookups and limited reviewed extracts do not establish actual member benefits; other plan results stay unknown.
- No ModMed integration, OCR/document upload, payer submission or outcome feedback feed.
- Seed criteria cover selected **initial osteoporosis therapy**, not all indications, renewals or appeals. Appeal drafts remain unreleasable until the applicable workflow is implemented.
- Clinical quote extraction does not establish medical truth, prescribing suitability or fulfillment of a criterion. A clinician must interpret every linked passage.
- No approval probability or payment guarantee is shown. No clinical benefit or denial reduction has been measured.

Source provenance is in [docs/SOURCES.md](docs/SOURCES.md). No real patient records or the supplied messaging screenshot were included in the source repository.

## November 7 authorization audit follow-up

The staff workup now offers a blank printable clinical addendum library for all cataloged gel products, bone-health products and procedures. All exports remain synthetic. Procurement stays blocked without exact-plan source verification and an approved patient-specific workflow. See [audit remediation and remaining release blockers](docs/AUDIT-REMEDIATION-2026-11-07.md) for source checks, test instructions and limitations.

The subsequent [payer verification follow-up](docs/PAYER-VERIFICATION-FOLLOWUP-2026-11-07.md) records recovered HMSA documents, public surgical sources, a printable payer verification worksheet, separate exact-plan adoption evidence, and additional release safeguards. Public research references still cannot authorize medication procurement or establish member coverage.
