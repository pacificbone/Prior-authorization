// Fictional financial scenarios only. No actual clearance or patient quote.
const money=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
export function financialScenario({route,drugAllowed,administrationAllowed,acquisitionCost,directCost,expectedUncollected}={}){
 const blockers=[];
 if(!['buy-and-bill','specialty-pharmacy'].includes(route))blockers.push('Verify supply route');
 const values={drugAllowed,administrationAllowed,acquisitionCost,directCost,expectedUncollected};
 for(const [key,value] of Object.entries(values))if(!money(value))blockers.push('Missing or invalid cents: '+key);
 if(route==='specialty-pharmacy'&&(drugAllowed!==0||acquisitionCost!==0))blockers.push('Specialty pharmacy scenario must exclude practice drug claim and acquisition');
 const revenue=drugAllowed+administrationAllowed;
 if(money(expectedUncollected)&&expectedUncollected>revenue)blockers.push('Collection loss exceeds allowed revenue');
 const contribution=blockers.length?null:revenue-acquisitionCost-directCost-expectedUncollected;
 if(contribution!==null&&contribution<=0)blockers.push('Nonpositive modeled contribution; financial review required');
 return {contribution,blockers,clearanceAllowed:false,orderingAllowed:false,syntheticOnly:true};
}
export function financialClearanceWorksheet(){
 return [
 'FINANCIAL CLEARANCE — BLANK WORKSHEET / NOT AN ORDER OR PATIENT QUOTE',
 'Complete actual information only in approved billing systems.',
 'Verify exact plan, benefit, year, site, provider, service date, authorization and permitted supply route.',
 'Verify HCPCS/NDC, dose, units per package, billable units and documented wastage.',
 'Obtain dated supplier quote for complete dose, including freight and nonrecoverable waste. Record supplier, product/NDC, package quantity, dose in matching units, package price, quote date and expiration. Calculate whole packages required; do not assume leftover drug is reusable or billable. Verify fractional billing units separately.',
 'Obtain exact contracted drug and administration allowed amounts for all billable units, including modifiers and payment year. Payer-wide Cuptomize evidence is not a contracted plan rate.',
 'Specialty pharmacy: exclude drug acquisition and drug reimbursement from practice revenue; verify administration billing separately.',
 'Verify patient responsibility and expected collection in Cuptomize; avoid counting patient share twice in total allowed revenue.',
 'Contribution = drug allowed + administration allowed - acquisition cost - direct expenses - expected uncollected allowed amounts.',
 'Review nonpositive contribution, unknown inputs, claim denial risk and source validity. Contribution is not net profit.',
 'Document billing reviewer and clinician decision in approved systems. FINANCIAL CLEARANCE AND ORDERING BLOCKED HERE.'
 ].join('\n');
}
