import test from 'node:test';
import assert from 'node:assert/strict';
import {financialScenario,financialClearanceWorksheet} from '../shared/financial-clearance.mjs';
const base={route:'buy-and-bill',drugAllowed:100000,administrationAllowed:10000,acquisitionCost:90000,directCost:5000,expectedUncollected:2000};
test('contribution includes administration and collection loss',()=>{const r=financialScenario(base);assert.equal(r.contribution,13000);assert.equal(r.clearanceAllowed,false);assert.equal(r.orderingAllowed,false)});
test('unknown or invalid values cannot become zero',()=>{for(const x of [null,undefined,-1,NaN,1.5,'100'])assert.equal(financialScenario({...base,acquisitionCost:x}).contribution,null)});
test('loss and specialty pharmacy duplicate claims are flagged',()=>{assert.ok(financialScenario({...base,acquisitionCost:120000}).blockers.length);assert.equal(financialScenario({...base,route:'specialty-pharmacy'}).contribution,null);assert.equal(financialScenario({...base,route:'specialty-pharmacy',drugAllowed:0,acquisitionCost:0}).contribution,3000)});
test('worksheet is not a quote or clearance',()=>assert.match(financialClearanceWorksheet(),/FINANCIAL CLEARANCE AND ORDERING BLOCKED/));
