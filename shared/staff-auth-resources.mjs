/**
 * Official public directions for prior authorization — no member data, no
 * embedded credentials, and no automatic submitted or approved status.
 * "check" is a lookup and "submit-info" is a guide, not an EDI transaction.
 * Only display resources belonging to the selected carrier/program/benefit.
 */
export const STAFF_AUTH_RESOURCES=Object.freeze([
 {id:'hmsa-medical',payer:'HMSA',benefit:'Medical',programs:['commercial','exchange','quest','medicare-advantage','federal'],
  name:'HMSA current medical code PA and delegated service routing',
  url:'https://www.hmsa.com/prc/medical/required-prior-authorization-code-list/',role:'check',
  note:'Search exact CPT/HCPCS, line, location, participation, and selected delegated reviewer (including Evolent for hip/knee/spine). A code-list result is not benefit coverage.'},
 {id:'hmsa-pharmacy',payer:'HMSA',benefit:'Pharmacy',programs:['commercial','exchange','quest','medicare-advantage','federal','part-d'],
  name:'HMSA CVS Caremark pharmacy PA and exceptions',
  url:'https://www.hmsa.com/prc/pharmacy/hmsa-pharmacy-benefit-manager-prior-authorization/',role:'submit-info',
  note:'Official Caremark/covermymeds electronic prior-auth, pharmacy forms and separate commercial/QUEST/Medicare contact routes. Confirm PBM and member pharmacy benefit.'},
 {id:'hmsa-specialty',payer:'HMSA',benefit:'Medical',programs:['commercial','exchange','quest','medicare-advantage','federal'],
  name:'HMSA specialty medical drug Novologix authorization',
  url:'https://www.hmsa.com/prc/pharmacy/specialty-pharmacies-and-specialty-drug-lists/',role:'submit-info',appliesTo:'medication',
  note:'Access Novologix via HHIN+ / Cozeva, with listed fallback phone/fax options; office-administered drugs use medical benefit criteria where applicable.'},
 {id:'aloha-medical',payer:'AlohaCare',benefit:'Medical',programs:['quest','medicare-advantage'],
  name:'AlohaCare exact CPT/HCPCS PA requirement lookup',
  url:'https://office.alohacare.org/PriorAuth/',role:'check',
  note:'Select actual line of business and full CPT/HCPCS. The lookup expressly states payment depends on eligibility, benefits, network and coding.'},
 {id:'aloha-medical-submit',payer:'AlohaCare',benefit:'Medical',programs:['quest','medicare-advantage'],
  name:'AlohaCare provider authorization forms and medical criteria',
  url:'https://office.alohacare.org/Providers/Authorization',role:'submit-info',
  note:'Request for PA / notification, retrospective authorization, and nationally developed clinical-review criteria. Review applicable provider manual.'},
 {id:'aloha-pharmacy',payer:'AlohaCare',benefit:'Pharmacy',programs:['quest','medicare-advantage'],
  name:'AlohaCare official Drug Finder and pharmacy PA route',
  url:'https://office.alohacare.org/Formulary',role:'submit-info',
  note:'Exact QUEST vs dual/Medicare source. Physician may use EHR ePA or the official pharmacy authorization form; Prompt PA applies to QUEST and CCS only.'},
 {id:'uha-medical',payer:'UHA',benefit:'Medical',programs:['commercial'],
  name:'UHA CPT/HCPCS prior-auth search and electronic submission',
  url:'https://www.uhahealth.com/providers/online-prior-authorization-pa',role:'check',
  note:'CPT-level list applies to UHA medical plans, with specific setting/out-of-state conditions. Sign into the UHA provider portal for medical authorization submission.'},
 {id:'uha-pharmacy',payer:'UHA',benefit:'Pharmacy',programs:['commercial'],
  name:'UHA drug PA lookup and actual PBM/MBM routing',
  url:'https://www.uhahealth.com/providers/online-prior-authorization-pa',role:'check',
  note:'Drug-level tool lists whether PA is required and the corresponding PBM/medical benefit manager contact; not proof of formulary coverage.'},
 {id:'uhc-hawaii-quest',payer:'UnitedHealthcare',benefit:'Medical',programs:['quest'],
  name:'UHC Hawaiʻi Community Plan medical prior authorization',
  url:'https://www.uhcprovider.com/en/health-plans-by-state/hawaii-health-plans/hi-comm-plan-home/hi-cp-prior-auth.html',
  role:'check',note:'Community Plan medical authorizations are distinct from UHC Commercial and Medicare Advantage. Confirm exact requested CPT and participating provider.'},
 {id:'uhc-hawaii-quest-pharmacy',payer:'UnitedHealthcare',benefit:'Pharmacy',programs:['quest'],
  name:'UHC Hawaiʻi QUEST prescription PA and pharmacy program',
  url:'https://www.uhcprovider.com/en/health-plans-by-state/hawaii-health-plans/hi-comm-plan-home/hi-cp-pharmacy.html',
  role:'submit-info',note:'Check the actual drug formulation and PA/ST/QL flags; pharmacy ePA routing may differ from medical-benefit injected drugs.'},
 {id:'uhc-commercial-pa-list',payer:'UnitedHealthcare',benefit:'Medical',programs:['commercial','exchange'],
  name:'UnitedHealthcare 2026 commercial advance notification / prior authorization requirements',
  url:'https://www.uhcprovider.com/content/dam/provider/docs/public/prior-auth/pa-requirements/commercial/UHC-Commercial-Advance-Notification-PA-Requirements-1-2026.pdf',role:'check',
  note:'Published 2026 list includes arthroplasty codes 27447, 27446, 27486, 27487 and 27130. Verify exact product, delegated utilization management, site and code; a list entry is not coverage. Individual Exchange plans are not sold in Hawaiʻi.'},
 {id:'uhc-commercial-submit',payer:'UnitedHealthcare',benefit:'Medical',programs:['commercial','exchange'],
  name:'UnitedHealthcare prior authorization and notification portal instructions',
  url:'https://www.uhcprovider.com/en/prior-auth-advance-notification.html',role:'submit-info',
  note:'Submit through the UnitedHealthcare Provider Portal per the current instructions; confirm whether the plan delegates review (for example Hawaiʻi Medicare Advantage via MDX).'},
 {id:'uhc-ma-medical',payer:'UnitedHealthcare',benefit:'Medical',programs:['medicare-advantage'],
  name:'UnitedHealthcare Medicare Advantage prior authorization requirements and portal',
  url:'https://www.uhcprovider.com/en/prior-auth-advance-notification.html',role:'check',
  note:'Select the Medicare Advantage / Dual Complete requirements for the exact plan. Many Hawaiʻi UHC MA members are delegated to MDX Hawaiʻi; the MDX drug PA list is shown separately and delegation must be verified.'},
 {id:'ohana-quest-medical',payer:'ʻOhana / Wellcare',benefit:'Medical',programs:['quest'],
  name:'ʻOhana / Wellcare QUEST authorization lookup',
  url:'https://www.wellcare.com/en/Hawaii/Providers/Authorization-Lookup',role:'check',
  note:'Code-level lookup for QUEST Integration members. Authorization does not guarantee payment; confirm eligibility and the exact member product (QUEST membership ends 12/31/2026).'},
 {id:'ohana-quest-submit',payer:'ʻOhana / Wellcare',benefit:'Medical',programs:['quest'],
  name:'ʻOhana QUEST authorization submission requirements',
  url:'https://www.ohanahealthplan.com/providers/medicaid/authorizations.html',role:'submit-info',
  note:'Published submission record requirements (member, provider, facility, dates, diagnosis and CPT codes). Submit only through the approved clinical system.'},
 {id:'ohana-quest-pharmacy',payer:'ʻOhana / Wellcare',benefit:'Pharmacy',programs:['quest'],
  name:'ʻOhana QUEST pharmacy services and preferred drug list',
  url:'https://www.ohanahealthplan.com/members/medicaid/quest-medicaid/pharmacy-services.html',role:'check',
  note:'Published 2026 PDL and drug finder; verify the 2027 Medicaid plan transition before applying this source.'},
 {id:'kaiser-hawaii-rx',payer:'Kaiser Permanente',benefit:'Pharmacy',programs:['commercial','exchange','quest','medicare-advantage'],
  name:'Kaiser Hawaiʻi formulary and pharmacy restriction instructions',
  url:'https://healthy.kaiserpermanente.org/hawaii/health-wellness/drug-formulary',
  role:'check',note:'Use the exact HMO or Marketplace drug list and contact the Kaiser pharmacy/prescribing team for PA/exception routing. Public tier/flag alone is not authorization.'},
 {id:'curative-rx',payer:'Curative',benefit:'Pharmacy',programs:['commercial'],
  name:'Curative searchable drug formulary and benefit review',
  url:'https://curative.com/drugs',
  role:'check',note:'Use the member’s exact Curative employer plan and drug category; prescribing restrictions and prior-auth submission may differ. Do not infer benefit from generic drug names.'},
 {id:'hmaa-rx',payer:'HMAA',benefit:'Pharmacy',programs:['commercial'],
  name:'HMAA prescription formulary / PBM resources (OptumRx through 2026; CVS Caremark from 2027-01-01)',
  url:'https://www.hmaa.com/healthplans/prescription-plan-info/',
  role:'check',note:'Employer-specific drug list and actual HMAA plan must be checked; the partial 2026 OptumRx Premium extract is not a complete member formulary and does not apply in 2027.'},
 {id:'hmaa-medical',payer:'HMAA',benefit:'Medical',programs:['commercial'],
  name:'HMAA provider authorization forms and medical benefit',
  url:'https://www.hmaa.com/providers/forms-and-information/',
  role:'submit-info',note:'Verify exact procedure and medical-benefit PA with HMAA/manager, not the pharmacy benefit manager alone.'},
 {id:'humana-medical',payer:'Humana',benefit:'Medical',programs:['medicare-advantage'],
  name:'Humana current provider prior authorization search',
  url:'https://provider.humana.com/coverage-claims/prior-authorizations/prior-authorizations-search-tool',
  role:'check',note:'MA plan, service, code and actual delegated medical group determine requirements. Do not assume MDX delegation.'},
 {id:'humana-rx',payer:'Humana',benefit:'Pharmacy',programs:['medicare-advantage','part-d'],
  name:'Humana provider pharmacy prior authorization instructions',
  url:'https://provider.humana.com/pharmacy-resources/prior-authorizations',
  role:'submit-info',note:'Find correct Humana Medicare Part D plan/drug and prior-auth/exception route, separate from medical benefits.'},
 {id:'mdx-delegate',payer:'MDX Hawaiʻi',benefit:'Medical',programs:['delegated'],
  name:'MDX Hawaiʻi health plan and delegated PA contacts',
  url:'https://mdxhawaii.com/health-plan-customer-service/',
  role:'check',note:'MDX is not the underlying insurance carrier. Identify actual MA plan, delegated authorization responsibility and current contract before submitting.'},
 {id:'kaiser-hawaii',payer:'Kaiser Permanente',benefit:'Medical',programs:['commercial','exchange','quest','medicare-advantage'],
  name:'Kaiser Hawaiʻi contracted/out-of-plan referral and authorization manual',
  url:'https://healthy.kaiserpermanente.org/content/dam/kporg/final/documents/community-providers/hi/ever/HI-NDA-2026-Hawaii-Provider-Manual-FINAL.pdf',
  role:'submit-info',note:'Kaiser referral/authorization and eligibility procedures vary by contracted status and inpatient/out-of-plan site. The manual is not a member-specific approval.'},
 {id:'va-community',payer:'Veterans Affairs',benefit:'Medical',programs:['veterans'],
  name:'VA Community Care referral and authorization rules',
  url:'https://www.va.gov/COMMUNITYCARE/',role:'submit-info',
  note:'Confirm issued referral, authorized services, site and dates. A VA formulary status alone cannot authorize surgery.'},
 {id:'tricare',payer:'TRICARE',benefit:'Medical',programs:['military'],
  name:'TRICARE covered service, referral and prior authorization',
  url:'https://www.tricare.mil/CoveredServices/IsItCovered',
  role:'check',note:'Prime/Select, regional contractor and service network determine referral and authorization requirements.'},
 {id:'tricare-rx',payer:'TRICARE',benefit:'Pharmacy',programs:['military'],
  name:'TRICARE pharmacy formulary, PA and medical necessity forms',
  url:'https://www.tricare.mil/FormularySearch',
  role:'check',note:'Search exact product/formulation and PA/tier, then use correct prescription pharmacy authorization route.'},
 {id:'medicare-mcd',payer:'Traditional Medicare',benefit:'Medical',programs:['original-medicare'],
  name:'CMS Medicare Coverage Database for NCD/LCD and billing articles',
  url:'https://www.cms.gov/medicare-coverage-database/search.aspx',
  role:'check',note:'Original Medicare is not a commercial insurer PA portal; check actual coverage and applicable service-specific prior-authorization programs only.'},
 {id:'workers-comp-hi',payer:'Workers compensation',benefit:'Medical',programs:['delegated'],
  name:'Hawaiʻi workers’ compensation medical benefit rules',
  url:'https://labor.hawaii.gov/dcd/home/about-division/workers-compensation/',
  role:'check',note:'Claim/carrier acceptance, treating physician authorization and relatedness are required; there is no statewide universal pharmacy formulary.'}
]);
export function staffAuthResources({payer,program,benefit,serviceType,year}){
 if(typeof payer!=='string'||typeof program!=='string'||!['Medical','Pharmacy'].includes(benefit))return [];
 return STAFF_AUTH_RESOURCES.filter(x=>x.payer===payer&&x.benefit===benefit&&x.programs.includes(program)&&(!x.appliesTo||x.appliesTo===serviceType)).map(x=>{
  if(year===2027&&x.id==='hmaa-rx')return {...x,name:'HMAA 2027 CVS Caremark pharmacy and prescription PA transition',note:'HMAA announces the new PBM and prescription reviewer effective January 1, 2027 (provider/member directory checked 2026-11-27). Confirm actual group, formulary and submission route; no 2027 drug extract imported.'};
  if(year===2027&&x.id==='hmaa-medical')return {...x,note:'Verify exact procedure and medical-benefit PA with HMAA or the actual medical reviewer. The 2027 prescription PBM change does not establish medical-benefit drug routing.'};
  return x;
 });
}
export function validateStaffAuthResources(){
 const ids=new Set();
 for(const x of STAFF_AUTH_RESOURCES){
  if(ids.has(x.id))throw Error('Duplicate payer authorization resource');
  ids.add(x.id);
  const url=new URL(x.url);
  if(url.protocol!=='https:'||url.username||url.password||url.hash)throw Error('Invalid public PA resource URL');
  if(!['check','submit-info'].includes(x.role)||!x.programs.length)throw Error('Invalid authorization lookup role');
 }
 return true;
}
validateStaffAuthResources();
