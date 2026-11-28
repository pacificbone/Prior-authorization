import test from 'node:test';
import assert from 'node:assert/strict';
import {FULL_CATALOG_SERVICES,buildScopedCoverageReport} from '../shared/scoped-coverage-report.mjs';
import {STAFF_SERVICES} from '../shared/staff-workflow.mjs';
const asOf='2026-11-27';
const r26=buildScopedCoverageReport({year:2026,serviceDate:'2026-11-27',asOf});
const r27=buildScopedCoverageReport({year:2027,serviceDate:'2027-01-05',asOf});
const cell=(r,payer,line,serviceId,benefit)=>r.rows.find(c=>c.payer===payer&&c.line===line&&c.serviceId===serviceId&&c.benefit===benefit);
test('full inventory includes all catalog services and distinct gel products without duplicate rows',()=>{
 assert.deepEqual(new Set(FULL_CATALOG_SERVICES.map(s=>s.serviceId)),new Set(STAFF_SERVICES.map(s=>s.id)));
 assert.ok(FULL_CATALOG_SERVICES.length>44);
 const keys=r26.rows.map(c=>[c.payer,c.line,c.serviceId,c.gelProductId,c.benefit,c.coverageYear].join('|'));
 assert.equal(new Set(keys).size,keys.length);
});
test('2026 live formulary cannot be borrowed into 2027',()=>{
 const old=cell(r26,'HMSA','QUEST / Medicaid','alendronate','Pharmacy');
 const future=cell(r27,'HMSA','QUEST / Medicaid','alendronate','Pharmacy');
 assert.equal(old.formulary.state,'live-source');
 assert.notEqual(future.formulary.state,'live-source');
 assert.ok(future.plans.every(p=>p.exactPlanId===null));
 assert.match(future.sourceEditionWarning,/Prior-edition/);
 // The terminated QUEST product must disappear; the separate CCS administrator reference remains.
 assert.ok(r27.rows.every(c=>!c.plans.some(p=>p.id==='ohana-quest')));
 const ccs=r27.rows.filter(c=>c.payer==='ʻOhana / Wellcare'&&c.line==='QUEST / Medicaid');
 assert.ok(ccs.length>0);
 assert.ok(ccs.every(c=>c.plans.every(p=>p.id==='ohana-ccs')&&c.exactPlanAdoption==='not verified'));
});
test('drug research benefits are independent and cannot verify member or setting',()=>{
 const medical=cell(r26,'HMSA','Commercial','prolia','Medical');
 const pharmacy=cell(r26,'HMSA','Commercial','prolia','Pharmacy');
 assert.equal(medical.benefitIsDefault,true);
 assert.equal(pharmacy.benefitIsDefault,false);
 assert.ok(medical.records.some(r=>r.id==='hmsa-prolia-cq-2026'));
 assert.ok(!pharmacy.records.some(r=>r.id==='hmsa-prolia-cq-2026'));
 for(const r of [r26,r27])for(const c of r.rows){
  assert.equal(c.exactPlanAdoption,'not verified');
  assert.equal(c.settingApplicability,'not verified');
  assert.equal(c.procurement,'unknown');
  assert.equal(c.priorAuthorizationDecision,'not determined');
 }
});
test('different coverage year and service date fails closed',()=>{
 assert.throws(()=>buildScopedCoverageReport({year:2027,serviceDate:'2026-11-27',asOf}),/coverage year/);
});
test('references whose review window ends before treatment are flagged stale',()=>{
 const report=buildScopedCoverageReport({year:2027,serviceDate:'2027-12-01',asOf,payers:['HMSA']});
 const c=cell(report,'HMSA','Commercial','prolia','Medical');
 assert.ok(c.records.filter(r=>r.kind==='reviewed-snapshot').every(r=>r.flags.includes('stale')));
 assert.notEqual(c.status,'reviewed');
});
