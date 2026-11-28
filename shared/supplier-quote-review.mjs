// Synthetic package economics. Integer cents and integer dose quantities in the same unit.
import {validPolicyDate} from './plan-adoption.mjs';
export function reviewSupplierQuote({packageCost,packageQuantity,doseQuantity,billingUnitQuantity,freight,quoteDate,expires,serviceDate}={}){
 const blockers=[];
 const positive=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000000;
 const nonnegative=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
 if(![packageQuantity,doseQuantity,billingUnitQuantity].every(positive)||![packageCost,freight].every(nonnegative))blockers.push('Verify package, dose, billing unit and complete costs');
 if(![quoteDate,expires,serviceDate].every(validPolicyDate)||quoteDate>serviceDate||expires<serviceDate||expires<quoteDate)blockers.push('Quote does not cover service date');
 if(blockers.length)return {blockers,acquisitionCost:null,billingUnits:null,orderingAllowed:false,syntheticOnly:true};
 const packages=Math.ceil(doseQuantity/packageQuantity),acquisitionCost=packages*packageCost+freight;
 if(!Number.isSafeInteger(acquisitionCost)||acquisitionCost>1000000000)blockers.push('Cost exceeds scenario bounds');
 if(doseQuantity%billingUnitQuantity!==0)blockers.push('Fractional billing units require coding review; no automatic rounding');
 return {packages,unusedQuantity:packages*packageQuantity-doseQuantity,acquisitionCost:blockers.length?null:acquisitionCost,billingUnits:blockers.length?null:doseQuantity/billingUnitQuantity,blockers,orderingAllowed:false,syntheticOnly:true};
}
