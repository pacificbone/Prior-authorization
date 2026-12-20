import test from 'node:test';
import assert from 'node:assert/strict';
import {assessPayerAuthorization} from '../shared/payer-authorization-preflight.mjs';
import {prepareAuthorizationPacket} from '../shared/authorization-packet-preflight.mjs';
const policy={id:'hmsa-verified-test',policyId:'hmsa-test',payer:'HMSA',planId:'hmsa-quest',line:'QUEST / Medicaid',
 serviceId:'prolia',productId:'bone-prolia',benefit:'Medical',setting:'Office',state:'HI',
 effectiveFrom:'2026-01-01',effectiveTo:'2026-12-31',verified:true,
 sourceUrl:'https://www.hmsa.com/prc/pharmacy/medical-specialty-drug-policies/',
 sourceSha256:'a'.repeat(64),version:'2026-01-01',reviewedBy:'Synthetic reviewer',
 reviewedAt:'2026-11-01',reviewDue:'2026-11-30',criteria:[{id:'indication',label:'Indication',sourceSection:'Section A'}]};
const input={payer:'HMSA',planId:'hmsa-quest',line:'QUEST / Medicaid',serviceId:'prolia',
 productId:policy.productId,benefit:policy.benefit,setting:policy.setting,state:policy.state,
 serviceDate:'2026-11-08',asOf:'2026-11-08',policies:[policy]};
const adoption={payer:policy.payer,planId:policy.planId,line:policy.line,productId:policy.productId,
 benefit:policy.benefit,setting:policy.setting,state:policy.state,policyId:policy.id,
 effectiveFrom:'2026-01-01',effectiveTo:'2026-12-31',verified:true,planPrecision:'exact-product',
 policyVersion:policy.version,policySha256:policy.sourceSha256,sourceSha256:'b'.repeat(64),
 sourceUrl:'https://www.hmsa.com/prc/pharmacy/medical-specialty-drug-policies/',
 reference:'Synthetic plan adoption',reviewedBy:'Synthetic reviewer',reviewedAt:'2026-11-01',reviewDue:'2026-11-30'};
test('public real-payer policy without independently reviewed adoption blocks',()=>{
 assert.equal(assessPayerAuthorization(input).status,'blocked');
});
test('unreviewed adoption cannot verify criteria',()=>{
 assert.equal(assessPayerAuthorization({...input,adoptions:[{...adoption,verified:false}]}).status,'blocked');
});
test('mismatched policy fingerprint cannot verify criteria',()=>{
 assert.equal(assessPayerAuthorization({...input,adoptions:[{...adoption,policySha256:'c'.repeat(64)}]}).status,'blocked');
});
test('synthetic matching adoption still never clears submission',()=>{
 const result=assessPayerAuthorization({...input,adoptions:[adoption],
  evidence:{indication:{reviewed:true,meetsCriterion:true,recordReference:'Test note',finding:'Synthetic example'}}});
 assert.equal(result.status,'criteria-documented');
 assert.equal(result.submissionReady,false);
});

test('independent request scope must match the adopted policy',()=>{
 for(const change of [{productId:'bone-evenity'},{benefit:'Pharmacy'},{setting:'ASC'},{state:'CA'},{productId:undefined}]){
  assert.equal(assessPayerAuthorization({...input,...change,adoptions:[adoption]}).status,'blocked',JSON.stringify(change));
 }
});
test('real payer cannot use fictional registry bypass',()=>{
 assert.equal(assessPayerAuthorization({...input,allowSyntheticRegistry:true}).status,'blocked');
});
test('a negative finding does not meet the criterion',()=>{
 const result=assessPayerAuthorization({...input,adoptions:[adoption],
  evidence:{indication:{reviewed:true,recordReference:'Synthetic note',finding:'No qualifying indication',meetsCriterion:false}}});
 assert.equal(result.status,'documentation-incomplete');
 assert.equal(result.satisfied.length,0);
 assert.equal(result.submissionReady,false);
});
test('preflight cannot bypass source-section validation from intake',()=>{
 const result=assessPayerAuthorization({...input,adoptions:[adoption],
  policies:[{...policy,criteria:[{id:'indication',label:'Indication'}]}],
  evidence:{indication:{reviewed:true,meetsCriterion:true,recordReference:'Test note',finding:'Synthetic example'}}});
 assert.equal(result.status,'blocked');
 assert.equal(result.payerCriteriaVerified,false);
});
test('packet rejects a clinical template for a different product or procedure',()=>{
 const result=prepareAuthorizationPacket({templateId:'procedure-total-knee',
  policyRequest:{...input,adoptions:[adoption]}});
 assert.equal(result.status,'blocked');
 assert.equal(result.ready,false);
 assert.equal(result.note,null);
 assert.match(result.blockers.join(' '),/template must match/i);
});
test('matching packet retains criterion review without enabling submission',()=>{
 const result=prepareAuthorizationPacket({templateId:'bone-prolia',policyRequest:{...input,adoptions:[adoption],
  evidence:{indication:{reviewed:true,meetsCriterion:true,recordReference:'Test note',finding:'Synthetic example'}}}});
 assert.equal(result.payer.status,'criteria-documented');
 assert.equal(result.ready,false);
 assert.equal(result.payer.submissionReady,false);
});
