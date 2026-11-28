import test from 'node:test';
import assert from 'node:assert/strict';
import {scopedSubmissionRequirements} from '../shared/payer-submission-requirements.mjs';
import {buildSubmissionPacket,renderSubmissionPacket} from '../shared/authorization-submission-packet.mjs';
import {DENIAL_REASONS,appealReviewPlan,blankAppealWorksheet} from '../shared/authorization-appeals.mjs';
import {createWorklist,advanceWorklist,classifyWorklistDenial,allowedWorklistActions} from '../shared/authorization-worklist.mjs';
const day='2026-11-27';
const state={payer:'UnitedHealthcare',planId:'uhc-commercial',year:2026,serviceId:'total-knee',benefit:'Medical',setting:'Hospital outpatient',serviceDate:day,serviceDateSource:'entered',requestType:'Initial'};
test('UHC knee records list is scoped to knee products and medical benefit, not hip or medications',()=>{
 const p=buildSubmissionPacket(state,day);
 assert.equal(p.sources.length,1);assert.equal(p.submissionReady,false);
 for(const change of [{serviceId:'total-hip'},{serviceId:'prolia'},{serviceId:'carpal-open'},{serviceDateSource:'default'}])assert.equal(buildSubmissionPacket({...state,...change},day).sources.length,0);
 const scope=p.scope;
 assert.equal(scopedSubmissionRequirements({...scope,line:'Individual Exchange'},day).length,1);
 assert.equal(scopedSubmissionRequirements({...scope,benefit:'Pharmacy'},day).length,0);
 assert.equal(scopedSubmissionRequirements({...scope,serviceDate:'2026-01-01'},day).length,0);
 assert.equal(scopedSubmissionRequirements({...scope,year:2027,serviceDate:'2027-06-01'},day)[0].reviewState,'review-ends-before-service');
 assert.equal(scopedSubmissionRequirements({...scope,year:2027},day).length,0);
});
test('Ohana discontinued QUEST record is not a CCS or 2027 submission checklist',()=>{
 const s={payer:'ʻOhana / Wellcare',line:'QUEST / Medicaid',planId:'ohana-quest',year:2026,benefit:'Medical',productId:'procedure-total-knee',serviceDate:day};
 assert.equal(scopedSubmissionRequirements(s,day).length,1);
 assert.equal(scopedSubmissionRequirements({...s,planId:'ohana-ccs'},day).length,0);
 assert.equal(scopedSubmissionRequirements({...s,year:2027,serviceDate:'2027-01-01'},day).length,0);
});
test('submission packet distinguishes public routes, candidate drug codes and blank clinical review',()=>{
 const p=buildSubmissionPacket({...state,payer:'HMSA',planId:'hmsa-select-choice',serviceId:'prolia'},day);
 assert.ok(p.codes.includes('J0897'));
 assert.ok(p.routes.some(r=>r.name.includes('HMSA')));
 assert.ok(p.routes.every(r=>!r.name.includes('UnitedHealthcare')));
 const t=renderSubmissionPacket(p);
 assert.match(t,/SUBMISSION CLEARED: NO/);
 assert.match(t,/practice checklist, not payer-stated requirements/);
 assert.match(t,/No applicable dated service-specific records checklist/);
 assert.doesNotMatch(t,/clinical criteria satisfied|payment guaranteed/i);
});
test('continuation and appeal require distinct supporting material',()=>{
 const r=renderSubmissionPacket(buildSubmissionPacket({...state,requestType:'Repeat / continuation',serviceId:'office-pt'},day));
 assert.match(r,/remaining allowance/);assert.match(r,/measurable goals/);
 const a=renderSubmissionPacket(buildSubmissionPacket({...state,requestType:'Reconsideration / appeal'},day));
 assert.match(a,/QUOTE ACTUAL DETERMINATION/);assert.match(a,/Do not guess a deadline/);
 for(const reason of Object.keys(DENIAL_REASONS)){
  assert.equal(appealReviewPlan(reason).appealReady,false);
  assert.match(blankAppealWorksheet(reason),/NOT FOR SUBMISSION/);
 }
 assert.throws(()=>appealReviewPlan('invented'));
});
test('new fictional denial cannot advance to appeal until classified',()=>{
 let m=createWorklist(day);
 m=advanceWorklist(m,'DEMO-002','deny',day);
 const c=()=>m.cases.find(x=>x.id==='DEMO-002');
 assert.equal(c().denialReason,'unknown');
 assert.ok(!allowedWorklistActions(c(),day).includes('appeal'));
 assert.throws(()=>advanceWorklist(m,'DEMO-002','appeal',day));
 m=classifyWorklistDenial(m,'DEMO-002','coding-scope',day);
 assert.ok(allowedWorklistActions(c(),day).includes('appeal'));
 assert.throws(()=>classifyWorklistDenial(m,'DEMO-007','coding-scope',day));
 m=advanceWorklist(m,'DEMO-002','appeal',day);
 assert.equal(c().status,'appeal-pending');
});
