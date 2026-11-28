// Full-catalog evidence inventory. This is research coverage, not insurance coverage.
// The existing priority matrix and its committed snapshot remain unchanged.
import {MATRIX_PRIORITY_SERVICES,MATRIX_LINE_ORDER,MATRIX_STATUSES,assessCoverageCell} from './coverage-matrix.mjs';
import {STAFF_SERVICES,STAFF_PAYERS,STAFF_YEARS,staffPlansForPayer,staffPlanProgramLine,staffDefaultBenefit,STAFF_CATEGORY_LABELS} from './staff-workflow.mjs';
import {policyDay,validPolicyDate} from './plan-adoption.mjs';
export const FULL_CATALOG_SERVICES=Object.freeze([
 ...MATRIX_PRIORITY_SERVICES,
 ...STAFF_SERVICES.filter(s=>!MATRIX_PRIORITY_SERVICES.some(e=>e.serviceId===s.id)).map(s=>Object.freeze({serviceId:s.id,label:s.name,group:STAFF_CATEGORY_LABELS[s.category]||s.category,gelProductId:''}))
]);
const countsFor=rows=>Object.fromEntries(Object.keys(MATRIX_STATUSES).map(k=>[k,rows.filter(c=>c.status===k).length]));
export function buildScopedCoverageReport({year,asOf=policyDay(),serviceDate,payers=STAFF_PAYERS.map(p=>p.name),services=FULL_CATALOG_SERVICES}={}){
 if(!STAFF_YEARS.includes(year)||!validPolicyDate(asOf)||!validPolicyDate(serviceDate)||Number(serviceDate.slice(0,4))!==year)throw Error('Specify a supported coverage year, valid as-of date and service date within that year.');
 const rows=[];
 for(const payer of payers){
  if(!STAFF_PAYERS.some(p=>p.name===payer))throw Error('Unknown payer '+payer);
  const plans=staffPlansForPayer(payer,year);
  const lines=MATRIX_LINE_ORDER.filter(line=>plans.some(p=>staffPlanProgramLine(p)===line));
  for(const entry of services){
   const service=STAFF_SERVICES.find(s=>s.id===entry.serviceId);
   if(!service)throw Error('Unknown service '+entry.serviceId);
   // Both channels are research candidates for drugs, not assertions that a drug is billable under either.
   // Gel, devices and procedures use the medical service lane; separate procurement review is still required.
   const benefits=service.type==='medication'?['Medical','Pharmacy']:['Medical'];
   for(const line of lines)for(const benefit of benefits){
    const cell=assessCoverageCell({payer,line,entry,asOf,year,requestedBenefit:benefit,serviceDate});
    rows.push({...cell,coverageYear:year,serviceDate,benefitIsDefault:benefit===staffDefaultBenefit(service),
     settingApplicability:'not verified',benefitApplicability:'not verified',coverageYearPolicyAdoption:'not verified',
     sourceEditionWarning:cell.plans.some(p=>p.status==='source-link-other-edition')?'Prior-edition pharmacy resource only; no exact lookup for this year.':null});
   }
  }
 }
 const applicable=rows.filter(c=>c.status!=='n/a');
 return {year,asOf,serviceDate,catalogEntries:services.length,distinctServices:new Set(services.map(s=>s.serviceId)).size,
  counts:countsFor(rows),byPayer:payers.map(payer=>({payer,counts:countsFor(rows.filter(c=>c.payer===payer))})),
  noExactPlanAdoption:applicable.length,unverifiedProcurement:applicable.length,
  caveat:'Full-catalog research inventory. Both drug benefit lanes are investigation candidates. Public source availability, even a reviewed record, never verifies the requested plan year, member benefit, clinical criteria, setting, reimbursement, procurement or authorization. No patient data.',
  rows};
}
