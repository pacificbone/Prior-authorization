import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAuthorizationPolicyIntake} from '../shared/authorization-policy-intake.mjs';
const base={id:'p1',policyId:'published-1',payer:'HMSA',planId:'hmsa-quest',line:'QUEST / Medicaid',
 serviceId:'prolia',productId:'bone-prolia',benefit:'Medical',setting:'Office',state:'HI',version:'1',
 reviewedBy:'Clinical reviewer',sourceUrl:'https://www.hmsa.com/prc/pharmacy/medical-specialty-drug-policies/',
 sourceSha256:'a'.repeat(64),effectiveFrom:'2026-11-01',effectiveTo:'2026-12-31',
 reviewedAt:'2026-11-01',reviewDue:'2026-11-30',verified:true,
 criteria:[{id:'indication',label:'Indication documented',sourceSection:'Section A'}]};
const adoption={payer:base.payer,planId:base.planId,line:base.line,productId:base.productId,
 benefit:base.benefit,setting:base.setting,state:base.state,policyId:base.id,
 effectiveFrom:base.effectiveFrom,effectiveTo:base.effectiveTo,verified:true,planPrecision:'exact-product',
 policyVersion:base.version,policySha256:base.sourceSha256,sourceSha256:'b'.repeat(64),
 sourceUrl:base.sourceUrl,reference:'Synthetic plan adoption',reviewedBy:'Synthetic reviewer',
 reviewedAt:'2026-11-01',reviewDue:'2026-11-30'};
test('dated source-bound intake remains reviewable without enabling submission or ordering',()=>{
 const result=validateAuthorizationPolicyIntake({policy:base,adoption,asOf:'2026-11-08'});
 assert.equal(result.valid,true);
 assert.equal(result.submissionReady,false);
 assert.equal(result.orderingAllowed,false);
 assert.equal(result.memberCoverageVerified,false);
});
test('policy intake refuses missing source section',()=>{
 const p={...base,criteria:[{id:'indication',label:'Indication documented'}]};
 assert.equal(validateAuthorizationPolicyIntake({policy:p,asOf:'2026-11-08'}).valid,false);
});
test('policy intake refuses unsupported plan adoption',()=>{
 const r=validateAuthorizationPolicyIntake({policy:base,asOf:'2026-11-08'});
 assert.equal(r.valid,false);assert.match(r.errors.join(' '),/adoption/i);
});
test('policy intake refuses missing document fingerprint',()=>{
 const r=validateAuthorizationPolicyIntake({policy:{...base,sourceSha256:null},asOf:'2026-11-08'});
 assert.equal(r.valid,false);
});
test('policy review itself must be current and bounded independently of adoption',()=>{
 for(const patch of [
  {reviewedAt:'2027-01-01',reviewDue:'2027-02-01'},
  {reviewedAt:'2026-10-01',reviewDue:'2026-11-01'},
  {reviewedAt:'2026-01-01',reviewDue:'2026-11-30'}
 ]){
  const result=validateAuthorizationPolicyIntake({policy:{...base,...patch},adoption,asOf:'2026-11-08'});
  assert.equal(result.valid,false,JSON.stringify(patch));
  assert.match(result.errors.join(' '),/review/i);
 }
 assert.equal(validateAuthorizationPolicyIntake({policy:base,adoption,asOf:'invalid'}).valid,false);
});
test('malformed policy criteria return invalid intake instead of throwing',()=>{
 for(const criteria of [[null],[undefined],[{}],[],null]){
  const result=validateAuthorizationPolicyIntake({policy:{...base,criteria},adoption,asOf:'2026-11-08'});
  assert.equal(result.valid,false);
 }
});
