# Protected Cuptomize staff rate-evidence connection

**November 7, 2026. Not a member-cost quote and not cleared for PHI.**

The PBJ Prior Authorization **Staff workup** now includes a single **Cuptomize price evidence** section under the existing patient cost estimate. Staff select insurer, actual plan/source, procedure, facility and code. The app asks a **private** Cuptomize Worker for *source-labeled market evidence*, not for a patient's benefits.

### Two distinct amounts, never confused

- **Facility:** Imported Cuptomize hospital machine-readable standard charges for the *same exact hospital*, *selected insurer's published payer label*, *billing code* and *inpatient DRG versus outpatient CPT* setting. Where the source expresses percentage of gross charges or a P10/median/P90 distribution, the API preserves that methodology rather than inventing an exact dollar allowed amount. Hospital data do not provide ASC contracts.
- **Professional:** Curated Cuptomize commercial Transparency in Coverage (TiC) *network benchmark ranges* with plan label, rate observation count and source date. This is **not** proof of the surgeon's participating TIN, specific PBJ negotiated reimbursement or patient copay; a median is not a signed fee schedule.

The service does **not automatically copy** these candidate prices to the patient calculator. A defensible patient-facing estimate requires PBJ's actual contracted allowed amount, separately billed facility/anesthesia/implant/drug components, plan-specific copay/coinsurance, network, deductible balance, remaining medical OOP maximum, any other coverage and confirmation of benefit and authorization.

**No patient data in this trial:** never enter names, DOB, member IDs, claim numbers, diagnosis narratives, EHR notes, screenshots, prescriptions or real statements. The pricing route accepts only short allowlisted insurer/plan ID/year/procedure code, facility and setting.

## Architecture / authorization

```text
Browser (public synthetic-only staff UI)
    POST /api/staff/rates   — plan ID, procedure code, facility ID only
    ▼
PBJ Prior Authorization Worker
    Verifies signed Cloudflare Access JWT (team issuer, audience, expiry,
    algorithm, signature, staff identity, not a forgeable email header)
    Enforces same-origin + exact payer-owned plan + service code + setting
    ▼
Cloudflare same-account Service Binding CUP_PRICE_SERVICE
    Passes one server-only secret CUP_PRICE_BRIDGE_TOKEN
    ▼
Private cup-optimize Worker
    Verifies private bridge secret (or its own independently validated Access)
    Returns <=12 facility rows and <=8 professional market benchmarks,
    stamped 'patientQuoteReady:false', no member data
```

If any required identity or bridge setting is missing, the route returns **403/503**, not fallback public data.

## Deployment requirements — not yet performed

1. **Deploy Cuptomize first**, with the new `/api/staff-pricing/evidence` private route and refreshed **private Worker-only** rate evidence index; its source file is generated from existing Cuptomize machine-readable hospital and professional files during `npm run build`. Ensure Worker bundle stays within Cloudflare size limits. Source data or internal pricing should not appear in `dist/` static assets.
2. Create a long cryptographically random secret in Cloudflare Workers & Pages → `cup-optimize` → Settings → Variables and Secrets: **`STAFF_PRICE_BRIDGE_TOKEN`** as **Secret**. Use the same secret on the `prior-authorization` Worker as **`CUP_PRICE_BRIDGE_TOKEN`**. **Do not commit or paste the secret into GitHub, chat, frontend JavaScript or `wrangler.jsonc`.**
3. In Cloudflare Zero Trust, protect the Prior Authorization staff application with an Access application and appropriate staff group/MFA policy. Set two server **secrets** on its Worker: **`ACCESS_TEAM_DOMAIN`** (the *actual* `*.cloudflareaccess.com` team domain) and **`ACCESS_AUD`** (the actual staff Access application audience tag). Neither is populated by this PR. The **public static pages alone are not authentication**; server verifies the JWT.
4. Prior Authorization `wrangler.jsonc` declares `services:[{binding:'CUP_PRICE_SERVICE',service:'cup-optimize'}]`. Both Workers must be in the same account and the service must exist before deploying. `cup-optimize` is the binding/service name and `cup-optimize.internal` in `server/pricing.mjs` is a non-resolvable placeholder host used only to address the binding; neither is a reachable URL.
5. The bridge now drops any upstream row that does not match the requested code and setting (facility rows must carry the request code and a setting label of `office`/`Office`, `asc`/`ASC`, `outpatient`/`Hospital outpatient` or `inpatient`/`Hospital inpatient`), any amount that is not a finite number greater than zero, any string over 200 characters, any non-https `sourceUrl`, and returns only an allowlisted set of fields. **Confirm that the private Worker emits exactly these setting labels**; the mapping was inferred from the test fixture, and a vocabulary mismatch yields "no match" rather than a wrong price.
6. Verify live requests for common codes (27447, 27130, 64721, 73721) and actual facilities. Test invalid/expired/no Access JWT, invalid bridge token, cross-origin calls, wrong-plan IDs, mismatched CPT/DRG and unclassified rates. Staff should see *source evidence or unavailable*, never an unreviewed patient dollar total.

These steps require the actual Cloudflare account and security configuration; a passing GitHub build cannot assert they were activated.

## Explicit limitations and source QA

- Source rows may be old, lack recent refresh, include payer-labeled products that do not match a particular member group, omit modifiers and surgeon/anesthesia bills, or represent percentile/charge-methodology data instead of an allowed rate.
- Inpatient hospital facility rate requires **verified DRG**, not simply CPT 27447; Original Medicare Part A patient share uses benefit periods and cannot be inferred from a commercial DRG rate.
- An ASC fee cannot be inferred from the nearest hospital's outpatient cost. In-office services should not invent a facility fee.
- Self-pay and uncovered treatments require actual practice cash price, appropriate written estimate and potentially a formal CMS Good Faith Estimate outside this synthetic tool.
- Cuptomize professional benchmarks are **market intelligence**. For a PBJ contract estimate, establish actual participating practice TIN/NPI, payer/product, effective period, procedure code, modifier and POS with the billing team.
- A pharmacy formulary, medical policy, authorization-code checker, paid claim and member's plan benefit are distinct. Pricing is never proof of coverage or authorization.
- This has **no patient-specific eligibility**, benefits API, signed payer contract feed, ModMed patient chart, payment/claim portal, AI patient note ingestion or PA submission. HIPAA release gates remain blocked until appropriate BAAs, identity/access, auditing, storage and clinical sign-off are completed.

## Relevant source and test files

**Prior Authorization:** `server/access.mjs`, `server/pricing.mjs`, `server/api.mjs`, `public/staff-page.mjs`, `tests/staff-rates.test.mjs`.

**Private Cuptomize:** `scripts/build-staff-price-index.mjs`, `worker/private-data/staff-rate-evidence.json` (regenerated during build), `worker/staffPriceApi.ts`, `tests/staffPriceApi.test.ts`.

The current trial is appropriate only for inspecting public pricing data and modeling fictional examples. **Do not use it to quote an individual patient or submit real authorizations.**

## Protected supplier quote evidence (November 27, 2026)

The step-6 financial review can request one exact mapped medication brand through `POST /api/staff/supplier-quotes`. The verified same-origin staff request contains only a public clinical template ID. The existing service binding forwards only the exact catalog product to Cuptomize's `/api/staff-procurement/quotes`, with a matching secret of at least 32 characters. Deploy the Cuptomize bridge first. Quotes are reference-only, not patient data, reimbursement, financial clearance or ordering. The shared Hyalgan/Supartz/Visco-3 entry is intentionally unmapped because the brand is ambiguous. Unknown dates and expired quotes remain flagged; no prices are automatically selected or copied. Actual package, freight, wastage, contract, dose and authorization verification remain necessary. The staff browser does not persist quote results; lock and scope changes discard them. Production credentials and live end-to-end validation remain outstanding.

## Exact-year Hawaiʻi administration allowance

The medication financial-review panel now calls `POST /api/staff/admin` through the existing verified-staff service binding. Its only request fields are `code`, integer `year`, and boolean `qp`. Supported codes are 96372, 96365, 96374, 20610 and 20611. Staff must enter a valid planned service date in the selected coverage year, select the performed administration code, and verify QP status. No administration technique is inferred from a medication brand. Oral and ambiguous-route products without product HCPCS do not expose this lookup.

The response must match the requested year, code and QP choice, Hawaiʻi locality and office/nonfacility setting. The bridge validates a positive numeric allowance or explicit unknown, its release label, and all reference-only flags; extra upstream fields are discarded. A missing exact-year final schedule remains unknown. No nearby-year, facility or commercial-payer rate is substituted. This is an unmodified allowance per service, separate from the drug ASP per billing unit and supplier cost per package. It does not establish coverage, correct units, paid claims or patient responsibility and is not copied to either calculator.

Results exist only in tab memory. Code/QP, service date, coverage scope or clinical template changes discard prior results and ignore outstanding responses. Lock/reload clears the session. The private dependency is Cuptomize PR #129 (`/api/staff-drug-pricing/admin`), merged with passing CI. Deploy that Worker version before the app. Existing Access, service binding and matching bridge secrets are still required; production deployment and live end-to-end requests have not been verified by this change.

Validation: `npm run check`, `npm test`, `npm run lint`, `npm run build`. The administration tests exercise scope/authentication boundaries, malformed responses, missing years, unknown fees, source escaping and actual catalog templates.
