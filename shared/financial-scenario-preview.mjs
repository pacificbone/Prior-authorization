import {financialScenario} from './financial-clearance.mjs';
import {reviewSupplierQuote} from './supplier-quote-review.mjs';
// Fixed fictional examples only: no patient, payer or supplier inputs.
export function financialExamples(){
 const quote=reviewSupplierQuote({packageCost:10000,packageQuantity:60,doseQuantity:90,billingUnitQuantity:1,freight:500,quoteDate:'2026-11-01',expires:'2026-12-31',serviceDate:'2026-11-27'});
 return [
 {label:'Buy-and-bill: positive contribution',route:'buy-and-bill',drugAllowed:30000,administrationAllowed:5000,acquisitionCost:quote.acquisitionCost,directCost:2000,expectedUncollected:1000},
 {label:'Buy-and-bill: loss',route:'buy-and-bill',drugAllowed:18000,administrationAllowed:5000,acquisitionCost:quote.acquisitionCost,directCost:2000,expectedUncollected:1000},
 {label:'Specialty pharmacy: administration only',route:'specialty-pharmacy',drugAllowed:0,administrationAllowed:5000,acquisitionCost:0,directCost:2000,expectedUncollected:1000}
 ].map(x=>({...x,...financialScenario(x)}));
}
