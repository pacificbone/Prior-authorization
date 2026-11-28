import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorklist,advanceWorklist,assignWorklistOwner,allowedWorklistActions,worklistAlerts,worklistSummary,filterWorklist,addWorklistDays} from '../shared/authorization-worklist.mjs';
import {renderAuthorizationWorklist} from '../public/authorization-worklist-page.mjs';
const day='2026-11-27',model=()=>createWorklist(day);
const get=(m,id)=>m.cases.find(c=>c.id===id);
test('fixed fictional queue alerts and metrics include PT, denial and expiring approval',()=>{
 const m=model(),s=worklistSummary(m,day);
 assert.equal(s.active,8);assert.equal(s.pt,2);assert.equal(s.denied,2);assert.equal(s.waiting,2);
 assert.ok(worklistAlerts(get(m,'DEMO-006'),day).some(a=>a.code==='visits-exhausted'));
 assert.ok(worklistAlerts(get(m,'DEMO-002'),day).some(a=>a.code==='overdue-follow-up'));
 assert.ok(worklistAlerts(get(m,'DEMO-004'),day).some(a=>a.code==='appeal-soon'));
 assert.equal(filterWorklist(m,'pt',day).length,2);
 assert.equal(filterWorklist(m,'denials',day).length,2);
 assert.throws(()=>filterWorklist(m,'anything',day));
});
test('new case cannot jump directly to approval; simulated records and submission are separate',()=>{
 let m=model();assert.throws(()=>advanceWorklist(m,'DEMO-007','approve',day));
 m=advanceWorklist(m,'DEMO-007','locate-records',day);
 assert.equal(get(m,'DEMO-007').status,'ready');
 m=advanceWorklist(m,'DEMO-007','submit',day);
 assert.equal(get(m,'DEMO-007').submittedOn,day);
 m=advanceWorklist(m,'DEMO-007','approve',day);
 const c=get(m,'DEMO-007');assert.equal(c.status,'approved');assert.equal(c.approvalEnd,'2026-12-27');assert.match(c.decisionReference,/^DEMO-/);
 assert.equal(get(model(),'DEMO-007').status,'new');
});
test('PT units cannot exceed allowance or be used after expiry',()=>{
 let m=model();m=advanceWorklist(m,'DEMO-005','visit',day);m=advanceWorklist(m,'DEMO-005','visit',day);
 assert.equal(get(m,'DEMO-005').visitsUsed,12);
 assert.throws(()=>advanceWorklist(m,'DEMO-005','visit',day));
 assert.throws(()=>advanceWorklist(m,'DEMO-006','visit',day));
 assert.throws(()=>advanceWorklist(model(),'DEMO-005','visit','2027-01-01'));
});
test('renewal creates a separate request without reusing prior approval or units',()=>{
 const m=advanceWorklist(model(),'DEMO-006','renew',day);
 const old=get(m,'DEMO-006'),child=get(m,old.renewalId);
 assert.equal(old.visitsUsed,8);assert.equal(child.renewalOf,old.id);assert.equal(child.requestType,'Renewal');assert.equal(child.status,'new');assert.equal(child.approvedVisits,null);assert.equal(child.approvalEnd,null);assert.equal(child.decisionReference,null);
 assert.throws(()=>advanceWorklist(m,old.id,'renew',day));assert.throws(()=>advanceWorklist(m,child.id,'visit',day));
});
test('appeal deadlines are fictional, missing or past dates do not permit routine appeal simulation',()=>{
 const m=model();
 assert.throws(()=>advanceWorklist(m,'DEMO-004','appeal','2026-12-15'));
 const a=advanceWorklist(m,'DEMO-004','appeal',day);assert.equal(get(a,'DEMO-004').status,'appeal-pending');
 assert.equal(get(advanceWorklist(a,'DEMO-004','approve',day),'DEMO-004').status,'approved');
});
test('fixed role assignments and closed cases cannot be edited arbitrarily',()=>{
 const m=assignWorklistOwner(model(),'DEMO-001','Clinical team',day);
 assert.equal(get(m,'DEMO-001').owner,'Clinical team');assert.throws(()=>assignWorklistOwner(m,'DEMO-001','unlisted person',day));
 const closed=advanceWorklist(m,'DEMO-001','cancel',day);
 assert.deepEqual(allowedWorklistActions(get(closed,'DEMO-001'),day),[]);
 assert.throws(()=>assignWorklistOwner(closed,'DEMO-001','PT team',day));
});
test('calendar-relative fixtures work across leap day and year rollover',()=>{
 assert.equal(addWorklistDays('2028-02-28',1),'2028-02-29');
 for(const d of ['2026-12-31','2027-01-01','2028-02-29'])assert.equal(worklistSummary(createWorklist(d),d).active,8);
});
test('worklist rendering is synthetic-only with no editable identifiers or free text',()=>{
 const html=renderAuthorizationWorklist(model(),'all',day);
 assert.match(html,/Synthetic training only/);assert.match(html,/DEMO-006/);assert.match(html,/No authorized PT visits remaining/);assert.match(html,/No information is sent, saved or submitted/);
 assert.doesNotMatch(html,/<(?:input|textarea)\b/);assert.doesNotMatch(html,/<form\b/);
 assert.match(renderAuthorizationWorklist(model(),'pt',day),/2 of 8 fictional cases/);
});
