import test from 'node:test';
import assert from 'node:assert/strict';
import {financialExamples} from '../shared/financial-scenario-preview.mjs';
test('fixed examples combine package costs and route-specific contribution',()=>{const [a,b,c]=financialExamples();assert.equal(a.acquisitionCost,20500);assert.equal(a.contribution,11500);assert.equal(b.contribution,-500);assert.ok(b.blockers.length);assert.equal(c.contribution,2000);assert.ok([a,b,c].every(x=>x.clearanceAllowed===false&&x.orderingAllowed===false))});
