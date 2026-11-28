import {ADOPTION_SCOPE_KEYS,policyDay,validPolicyDate,validPublicSource,validSourceDigest,assessPlanAdoption} from './plan-adoption.mjs';
// Offline policy review only. No result from this module authorizes procurement.
export const FULFILLMENT_PATHS = Object.freeze({BUY_AND_BILL:'buy-and-bill',SPECIALTY_PHARMACY:'specialty-pharmacy',BOTH:'both-permitted',RESTRICTED:'restricted',UNKNOWN:'unknown'});
const paths=new Set(Object.values(FULFILLMENT_PATHS));
const keys=ADOPTION_SCOPE_KEYS;
const today=policyDay;
const text=v=>typeof v==='string'&&v.trim().length>0;
export {validPolicyDate} from './plan-adoption.mjs';
const blocked=reason=>({path:FULFILLMENT_PATHS.UNKNOWN,verified:false,orderingAllowed:false,sourceUrl:null,blockers:[reason]});
export function resolveFulfillment(input={}){
 const {payer,planId,productId,benefit,serviceDate,line,setting,state,policies=[],adoptions=[],asOf=today()}=input||{};
 if(![payer,planId,productId,line,setting,state].every(text)||!['Medical','Pharmacy'].includes(benefit)||!validPolicyDate(serviceDate)||!validPolicyDate(asOf))
  return blocked('Exact payer, plan, product, Medical/Pharmacy benefit, coverage line, setting, state and valid service date are required');
 if(!Array.isArray(policies))return blocked('Malformed fulfillment policy registry');
 const scope={payer,planId,productId,benefit,line,setting,state,serviceDate};
 const scoped=policies.filter(p=>p&&keys.every(k=>p[k]===scope[k]));
 // Invalid dates in a scoped record cannot silently disappear and hide a conflict.
 if(scoped.some(p=>!validPolicyDate(p.effectiveFrom)||!validPolicyDate(p.effectiveTo)||p.effectiveFrom>p.effectiveTo))
  return blocked('Exact-scope policy has missing, malformed or inverted effective dates');
 const active=scoped.filter(p=>p.effectiveFrom<=serviceDate&&serviceDate<=p.effectiveTo);
 if(active.length!==1)return blocked('Exact plan/product/benefit fulfillment policy not uniquely verified for service date');
 const p=active[0];
 if(p.verified!==true||p.planPrecision!=='exact-product'||!text(p.id)||!text(p.version)||!text(p.reviewedBy)||!validPublicSource(p.sourceUrl)||!validSourceDigest(p.sourceSha256)||!paths.has(p.path)||
   !validPolicyDate(p.reviewedAt)||!validPolicyDate(p.reviewDue)||p.reviewedAt>asOf||p.reviewDue<asOf||p.reviewDue<serviceDate||p.reviewDue<p.reviewedAt||
   (Date.parse(p.reviewDue)-Date.parse(p.reviewedAt))/86400000>90)
  return blocked('Policy provenance or current review is incomplete; authoritative policy review required');
 if(benefit==='Pharmacy'&&['buy-and-bill','both-permitted'].includes(p.path))return blocked('Buy-and-bill requires verified medical-benefit drug reimbursement, not pharmacy-benefit coverage');
 const adoption=assessPlanAdoption(scope,p,adoptions,asOf);
 if(!adoption.verified)return blocked(adoption.blockers[0]);
 const blockers=['Synthetic trial: patient-specific eligibility, authorization, supplier and reimbursement must be verified in an approved clinical workflow before ordering'];
 if(['unknown','restricted'].includes(p.path))blockers.push('Supply route is unknown or restricted; do not purchase or ship medication');
 return {path:p.path,verified:true,orderingAllowed:false,sourceUrl:p.sourceUrl,policyId:p.id,version:p.version,
  reviewedAt:p.reviewedAt,reviewDue:p.reviewDue,preferredProduct:p.preferredProduct||null,
  specialtyPharmacy:p.specialtyPharmacy||null,authorizationDestination:p.authorizationDestination||null,
  whiteBagging:p.whiteBagging??null,brownBagging:p.brownBagging??null,
  medicalBenefitBilling:p.medicalBenefitBilling??null,pharmacyBenefitBilling:p.pharmacyBenefitBilling??null,blockers};
}
// Fictional event scope only: prevents evidence from another case, billing site or dose
// from being reused in a synthetic readiness assessment. Never accept patient identifiers.
const syntheticKey=v=>typeof v==='string'&&/^SYNTHETIC-[A-Z0-9-]{1,48}$/.test(v);
const EVENT_KEYS=Object.freeze(['caseKey','providerKey','siteKey','billingCode','billingUnits','dose','doseUnit']);
export function validProcurementEvent(event){
 return !!event&&typeof event==='object'&&Object.keys(event).length===EVENT_KEYS.length&&EVENT_KEYS.every(k=>Object.hasOwn(event,k))&&
  ['caseKey','providerKey','siteKey'].every(k=>syntheticKey(event[k]))&&
  typeof event.billingCode==='string'&&/^(?:[A-Z][0-9]{4}|[0-9]{11})$/.test(event.billingCode)&&
  Number.isFinite(event.billingUnits)&&event.billingUnits>0&&Number.isFinite(event.dose)&&event.dose>0&&
  typeof event.doseUnit==='string'&&/^(?:mg|mcg|mL|unit|implant|dose)$/.test(event.doseUnit);
}
const sameEvent=(a,b)=>validProcurementEvent(a)&&validProcurementEvent(b)&&EVENT_KEYS.every(k=>a[k]===b[k]);
const amount=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e7;
export function assessProcurement(input={},evidence={}){
 input=input||{};evidence=evidence||{};
 const policy=resolveFulfillment(input);
 const blockers=[...policy.blockers];
 const event=input.event;
 if(!validProcurementEvent(event))blockers.push('Use an exact fictional case, billing provider, site, drug code, dose and billing units for this administration event');
 const pathsAllowed=policy.path==='both-permitted'?['buy-and-bill','specialty-pharmacy']:[policy.path];
 const route=evidence.route;
 if(!['buy-and-bill','specialty-pharmacy'].includes(route)||!pathsAllowed.includes(route))blockers.push('Choose a route explicitly permitted by the exact policy');
 const scoped=e=>policy.verified===true&&e&&e.verified===true&&sameEvent(event,e.event)&&keys.every(k=>e[k]===input[k])&&e.serviceDate===input.serviceDate&&
  e.policyId===policy.policyId&&e.policyVersion===policy.version&&text(e.reference)&&validPolicyDate(e.verifiedAt)&&
  e.verifiedAt<=(input.asOf||today())&&validPolicyDate(e.validThrough)&&e.validThrough>=input.serviceDate&&e.validThrough>=e.verifiedAt&&e.validThrough>=(input.asOf||today());
 if(!scoped(evidence.eligibility)||evidence.eligibility?.status!=='active')blockers.push('Active eligibility evidence for this exact scope is required');
 if(!scoped(evidence.authorization)||!['approved','not-required'].includes(evidence.authorization?.status)||evidence.authorization.route!==route||!text(evidence.authorization.decisionReference)||(evidence.authorization.status==='approved'&&(!Number.isFinite(evidence.authorization.authorizedUnits)||evidence.authorization.authorizedUnits<event?.billingUnits)))blockers.push('Approved authorization or documented no-authorization-required determination is required');
 const supplier=evidence.supplier;
 if(!scoped(supplier)||supplier.route!==route||!text(supplier.name)||supplier.networkConfirmed!==true||supplier.siteConfirmed!==true)
  blockers.push('Verified supplier, network and administration site for the selected route are required');
 if(route==='specialty-pharmacy'){
  if(!text(policy.specialtyPharmacy)||supplier?.name!==policy.specialtyPharmacy)blockers.push('Exact designated specialty pharmacy must be confirmed');
  if(evidence.shipping!=='white-bagging'||policy.whiteBagging!==true||supplier?.chainOfCustodyConfirmed!==true)
   blockers.push('Verified patient-specific pharmacy delivery, allowed white-bagging and chain of custody are required; brown-bagging is not supported');
 }
 const billing=evidence.billing;
 const expectedClaimant=route==='buy-and-bill'?'practice':route==='specialty-pharmacy'?'specialty-pharmacy':null;
 if(!scoped(billing)||!expectedClaimant||billing.drugClaimant!==expectedClaimant||billing.administrationBillingConfirmed!==true||billing.noDuplicateDrugClaim!==true||billing.costSharingConfirmed!==true)
  blockers.push('Confirm exact-event drug claimant, administration reimbursement, cost sharing and absence of duplicate drug claims');
 let financial=null;
 if(route==='buy-and-bill'){
  const r=evidence.reimbursement;
  if(!scoped(r)||r.drugPaymentConfirmed!==true||r.currency!=='USD'||!amount(r.expectedDrugAllowed)||!amount(r.acquisitionCost)||!validPolicyDate(r.priceDate)||r.priceDate>r.verifiedAt||!text(r.acquisitionReference)||!text(r.paymentReference))
   blockers.push('Provider acquisition and drug reimbursement evidence with dated per-event acquisition cost and expected drug allowed amount are required for buy-and-bill');
  else{
   const drugSpread=Math.round((r.expectedDrugAllowed-r.acquisitionCost)*100)/100;
   financial={expectedDrugAllowed:r.expectedDrugAllowed,acquisitionCost:r.acquisitionCost,drugSpread,priceDate:r.priceDate,marginIsNotProfit:true};
   if(drugSpread<0)blockers.push('Expected drug allowed amount is below acquisition cost; require financial review before purchase');
  }
 }
 return {...policy,blockers,financial,orderingAllowed:false,syntheticOnly:true};
}
export function fulfillmentChecklist(result){
 const checks=['Verify exact member plan and active coverage','Verify medical versus pharmacy benefit','Confirm exact drug brand, NDC or HCPCS, dose, billing units and administration code; match authorization units to each event','Confirm prior authorization and supplier/network requirements','Confirm allowed pharmacy, shipment and storage chain-of-custody','Confirm the drug claimant, administration reimbursement and no duplicate drug claim','For buy-and-bill: obtain dated acquisition quote, expected allowed amount for all units, source reference and financial review if loss is expected','Confirm patient cost-sharing in the approved workflow'];
 if(!result?.verified)checks.unshift('STOP: obtain current plan-specific policy before purchasing or shipping drug');
 if(result?.path==='specialty-pharmacy')checks.push('Confirm designated specialty pharmacy delivery to authorized site; no provider drug acquisition claim');
 if(result?.path==='buy-and-bill')checks.push('Confirm PBJ acquisition and payer drug reimbursement before ordering inventory');
 if(result?.path==='both-permitted')checks.push('Select and verify one supply route; do not bill drug acquisition twice');
 return checks;
}

// Blank worksheet: no actual patient/authorization IDs are collected by this application.
export function procurementReviewWorksheet(productName,benefit){
 return [
  'MEDICATION / PRODUCT PROCUREMENT REVIEW — SYNTHETIC BLANK WORKSHEET',
  'Requested product: '+(productName||'[VERIFY EXACT PRODUCT]')+' | selected benefit: '+(benefit||'[VERIFY BENEFIT]'),
  'Complete in approved clinical and billing systems only. No order is cleared here.',
  '1. Exact member plan, benefit, policy effective dates and documented adoption.',
  '2. Requested product, formulation, NDC/HCPCS, dose, billing units, quantity, laterality/site, billing provider and administration date.',
  '3. Authorization decision / documented no-PA-required reference, approved codes and units, provider/site and expiration.',
  '4. Permitted supplier and route: practice purchase, designated specialty pharmacy, or authorized manufacturer/facility route (verify separately).',
  '5. White-bagging permission, delivery, storage, chain of custody and ownership; do not assume patient-supplied medication is accepted.',
  '6. Buy-and-bill: dated acquisition cost for the complete administration, expected drug allowed amount for all units, payer rate source, administration payment, waste and nonpayment risk.',
  '7. Specialty pharmacy: confirm drug claimant, practice administration-only billing where applicable, shipping and receipt; never bill acquisition twice.',
  '8. Patient cost sharing, benefit year, coverage and financial review. A positive drug spread is not net profit or guaranteed payment. Complete the separate financial clearance worksheet, including administration revenue, direct costs and collection risk.',
  '9. Document staff verification and clinician approval in approved systems. ORDERING BLOCKED in this synthetic trial.'
 ].join('\n');
}
