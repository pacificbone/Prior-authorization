import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAdministrationBridge} from '../server/admin-evidence.mjs';
import {administrationCandidates,administrationScope,validateAdministrationEvidence} from '../shared/admin-evidence.mjs';
import {renderAdministrationEvidence} from '../public/admin-evidence-panel.mjs';
import {findAuthTemplate} from '../shared/authorization-template-catalog.mjs';
const q={code:'96372',year:2027,qp:false};
const evidence={...q,locality:'HI',setting:'office',allowedPerService:22.12,source:'Synthetic final release',status:'published-allowance-only',coverageVerified:false,unitsVerified:false,patientQuoteReady:false,applyAutomatically:false,orderingAllowed:false};
const req=(body=q,headers={},method='POST')=>new Request('https://example.com/api/staff/admin',{method,headers:{Origin:'https://example.com','Content-Type':'application/json',...headers},...(method==='POST'?{body:JSON.stringify(body)}:{})});
let forwarded;
const env={CUP_PRICE_BRIDGE_TOKEN:'x'.repeat(40),CUP_PRICE_SERVICE:{fetch:async request=>{forwarded=request;return Response.json({...evidence,extra:'never forwarded'});}}};
const handler=createAdministrationBridge({verify:async()=>({configured:true,verified:true})});
test('protected bridge forwards only exact code/year/QP and strips upstream extras',async()=>{
 const response=await handler(req(),env);assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');assert.deepEqual(await response.json(),evidence);
 assert.equal(new URL(forwarded.url).pathname,'/api/staff-drug-pricing/admin');assert.equal(forwarded.headers.get('X-PBJ-Staff-Bridge'),env.CUP_PRICE_BRIDGE_TOKEN);assert.deepEqual(await forwarded.json(),q);
});
test('query rejects unknown codes, absent QP, extra fields and invalid years',async()=>{
 for(const body of [{...q,code:'99214'},{...q,qp:undefined},{...q,year:'2027'},{...q,year:2027.5},{...q,year:2100},{...q,memberId:'blocked'},null,[]])assert.equal((await handler(req(body),env)).status,400);
});
test('identity, method, origin and configuration gates precede upstream',async()=>{
 const noCall={...env,CUP_PRICE_SERVICE:{fetch:()=>{throw Error('Must not call');}}};
 assert.equal((await handler(req(q,{},'GET'),noCall)).status,405);
 for(const headers of [{Origin:'https://other.example'},{'Sec-Fetch-Site':'cross-site'}])assert.equal((await handler(req(q,headers),noCall)).status,403);
 for(const [identity,status] of [[{configured:false},503],[{configured:true,verified:false},403]])assert.equal((await createAdministrationBridge({verify:async()=>identity})(req(),noCall)).status,status);
 assert.equal((await handler(req(),{})).status,503);
 assert.equal((await handler(req(),{...noCall,CUP_PRICE_BRIDGE_TOKEN:'short'})).status,503);
});
test('no fallback: valid unavailable response stays unknown; scope or safety mismatch fails closed',async()=>{
 const unavailable={...evidence,allowedPerService:null,source:null,status:'unavailable'};
 assert.equal(validateAdministrationEvidence(unavailable,q).allowedPerService,null);
 for(const patch of [{year:2026},{code:'20611'},{qp:true},{locality:'CA'},{setting:'facility'},{allowedPerService:0},{allowedPerService:-1},{allowedPerService:'22.12'},{source:null},{status:'unavailable'},...['coverageVerified','unitsVerified','patientQuoteReady','applyAutomatically','orderingAllowed'].map(key=>({[key]:true}))]){
  const response=await handler(req(),{...env,CUP_PRICE_SERVICE:{fetch:async()=>Response.json({...evidence,...patch})}});assert.equal(response.status,503,JSON.stringify(patch));
 }
});
test('bad and oversized upstream responses and request bodies fail closed',async()=>{
 for(const response of [new Response('offline',{status:503}),new Response('bad json'),new Response('x'.repeat(4001))])assert.equal((await handler(req(),{...env,CUP_PRICE_SERVICE:{fetch:async()=>response}})).status,503);
 assert.equal((await handler(req({...q,extra:'x'.repeat(201)}),env)).status,400);
});
const template={codes:['J0897','96372','20611']};
const state={year:2027,serviceDateSource:'entered',serviceDate:'2027-01-10'};
test('panel uses only candidate admin codes, a real calendar date and exact service year',()=>{
 for(const patch of [{serviceDate:'2027-02-29'},{serviceDate:'2027-02-30'},{serviceDate:'2026-11-28'},{serviceDateSource:'default'}])assert.equal(administrationScope(template,{...state,...patch}),null);
 assert.deepEqual(administrationScope(template,state),{codes:['96372','20611'],year:2027});
 assert.equal(renderAdministrationEvidence({codes:['J0897']},state),'');
 const html=renderAdministrationEvidence(template,{...state,adminLookup:{...q,result:evidence}});
 assert.match(html,/22\.12 per service/);assert.match(html,/Non-QP/);assert.doesNotMatch(html,/J0897/);
 assert.doesNotMatch(renderAdministrationEvidence(template,{...state,adminLookup:{...q,year:2026,result:evidence}}),/22\.12/);
 assert.match(renderAdministrationEvidence(template,{...state,adminLookup:{...q,result:{...evidence,allowedPerService:null,source:null}}}),/Unknown/);
 assert.match(renderAdministrationEvidence(template,{...state,adminLookup:{...q,result:{...evidence,source:'<script>'}}}),/&lt;script&gt;/);
});

test('real product templates offer manual administration choices without assuming the performed procedure',()=>{
 assert.deepEqual(administrationCandidates(findAuthTemplate('bone-prolia')),['96372','96365','96374']);
 assert.deepEqual(administrationCandidates(findAuthTemplate('gel-synvisc-one')),['20610','20611']);
 assert.deepEqual(administrationCandidates(findAuthTemplate('bone-alendronate')),[]);
 const html=renderAdministrationEvidence(findAuthTemplate('bone-prolia'),state);
 assert.match(html,/Select administration code/);
 assert.match(html,/data-action="staff-load-admin" disabled/);
});
