import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewSupplierQuote} from '../shared/supplier-quote-review.mjs';
const base={packageCost:10000,packageQuantity:60,doseQuantity:60,billingUnitQuantity:1,freight:500,quoteDate:'2026-11-01',expires:'2026-12-31',serviceDate:'2026-11-27'};
test('complete package and freight cost',()=>{const r=reviewSupplierQuote({...base,doseQuantity:90});assert.equal(r.packages,2);assert.equal(r.acquisitionCost,20500);assert.equal(r.unusedQuantity,30);assert.equal(r.billingUnits,90);assert.equal(r.orderingAllowed,false)});
test('expired quote and fractional units block calculation',()=>{for(const change of [{expires:'2026-11-26'},{billingUnitQuantity:7},{packageQuantity:0},{freight:null}])assert.equal(reviewSupplierQuote({...base,...change}).acquisitionCost,null)});
