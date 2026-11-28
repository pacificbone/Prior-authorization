// Fixed fictional workflow scenarios. Not an EHR or payer connection.
// No free text, real identifiers, custom records, persistence or network operations.
import {policyDay,validPolicyDate} from './plan-adoption.mjs';
import {DENIAL_REASONS} from './authorization-appeals.mjs';
export const WORKLIST_STATUS=Object.freeze({
 'new':'New request','missing-records':'Missing documentation','ready':'Ready for staff review','submitted':'Submitted (simulated)','pending':'Payer review (simulated)','denied':'Denied (simulated)','appeal-pending':'Appeal pending (simulated)','approved':'Approved (simulated)','no-pa':'PA not required (simulated)','cancelled':'Cancelled','completed':'Completed'
});
export const WORKLIST_OWNERS=Object.freeze(['Front desk','Authorization team','Clinical team','PT team','Billing team']);
export const WORKLIST_FILTERS=Object.freeze({'all':'All cases','action':'Needs action','waiting':'Awaiting payer','pt':'Physical therapy','denials':'Denials & appeals','approved':'Simulated approvals','closed':'Closed'});
export const WORKLIST_ACTIONS=Object.freeze({
 'locate-records':'Simulate records located','need-records':'Simulate missing records','submit':'Simulate submission','pending':'Simulate payer review','approve':'Simulate approval','no-pa':'Simulate no-PA decision','deny':'Simulate denial','appeal':'Simulate appeal submission','visit':'Record one fictional PT visit','renew':'Create fictional renewal','complete':'Mark sample completed','cancel':'Cancel sample'
});
const DAYS=86400000;
export function addWorklistDays(day,offset){
 if(!validPolicyDate(day)||!Number.isInteger(offset))throw Error('Invalid fictional workflow date');
 return new Date(Date.parse(day+'T00:00:00Z')+offset*DAYS).toISOString().slice(0,10);
}
const age=(from,to)=>(Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/DAYS;
const terminal=c=>['completed','cancelled'].includes(c.status);
const waiting=c=>['submitted','pending','appeal-pending'].includes(c.status);
const approval=c=>c.status==='approved';
const open=c=>!terminal(c);
const idFor=n=>'DEMO-'+String(n).padStart(3,'0');
const scenarios=Object.freeze([
 {service:'Primary total knee arthroplasty',payer:'HMSA',plan:'Fictional employer plan',site:'Hospital outpatient',kind:'procedure',owner:'Authorization team',status:'missing-records',scheduled:14,followUp:1},
 {service:'Revision total hip arthroplasty',payer:'UnitedHealthcare',plan:'Fictional commercial plan',site:'Hospital inpatient',kind:'procedure',owner:'Authorization team',status:'pending',scheduled:10,followUp:-1},
 {service:'Prolia injection',payer:'HMSA',plan:'Fictional Medicare Advantage plan',site:'Office',kind:'drug',owner:'Clinical team',status:'approved',scheduled:3,start:-20,end:5},
 {service:'Knee viscosupplementation',payer:'HMAA',plan:'Fictional employer plan',site:'Office',kind:'drug',owner:'Authorization team',status:'denied',scheduled:21,appealDue:5,denialReason:'step-therapy'},
 {service:'Outpatient PT — knee rehabilitation',payer:'UHA',plan:'Fictional employer plan',site:'Office',kind:'pt',owner:'PT team',status:'approved',scheduled:1,start:-20,end:12,visits:12,used:10},
 {service:'Outpatient PT — hip rehabilitation',payer:'HMSA',plan:'Fictional commercial plan',site:'Office',kind:'pt',owner:'PT team',status:'approved',scheduled:2,start:-30,end:-1,visits:8,used:8},
 {service:'Ultrasound-guided carpal tunnel release',payer:'Kaiser Permanente',plan:'Fictional Added Choice plan',site:'Office',kind:'procedure',owner:'Front desk',status:'new',scheduled:30,followUp:2},
 {service:'Evenity injection',payer:'Traditional Medicare',plan:'Fictional medical benefit',site:'Office',kind:'drug',owner:'Billing team',status:'appeal-pending',scheduled:7,followUp:2,appealDue:10,denialReason:'medical-necessity'}
]);
function sample(s,i,day){
 const id=idFor(i+1),d=x=>Number.isInteger(x)?addWorklistDays(day,x):null;
 return {id,syntheticOnly:true,service:s.service,payer:s.payer,plan:s.plan,site:s.site,kind:s.kind,owner:s.owner,status:s.status,requestType:'Initial',
  createdOn:d(-30),scheduledOn:d(s.scheduled),followUpOn:d(s.followUp),submittedOn:waiting(s)||['approved','denied'].includes(s.status)?d(-22):null,
  decisionOn:['approved','denied','appeal-pending'].includes(s.status)?d(-15):null,approvalStart:d(s.start),approvalEnd:d(s.end),approvedVisits:s.kind==='pt'?s.visits??null:null,
  visitsUsed:s.used??0,appealDueOn:d(s.appealDue),denialReason:s.denialReason||'unknown',decisionReference:s.status==='approved'?'DEMO-APPROVAL-'+id:s.status==='denied'||s.status==='appeal-pending'?'DEMO-DENIAL-'+id:null,
  renewalOf:null,renewalId:null,history:[{on:d(-30),action:'sample-loaded'}]};
}
export function createWorklist(day=policyDay()){
 if(!validPolicyDate(day))throw Error('Invalid fictional workflow date');
 return {syntheticOnly:true,cases:scenarios.map((s,i)=>sample(s,i,day)),nextId:scenarios.length+1};
}
export function worklistAlerts(c,day=policyDay()){
 if(!validPolicyDate(day)||!c?.syntheticOnly)throw Error('Invalid fictional workflow context');
 if(terminal(c))return [];
 const out=[];
 const flag=(code,label,level='warning')=>out.push({code,label,level});
 if(c.followUpOn&&age(day,c.followUpOn)<0)flag('overdue-follow-up','Follow-up overdue','urgent');
 else if(c.followUpOn&&age(day,c.followUpOn)<=2)flag('follow-up-soon','Follow-up due within 2 days');
 if(c.status==='missing-records')flag('missing-records','Missing clinical records');
 if(c.status==='denied'){
  if(c.denialReason==='unknown')flag('denial-reason-unknown','Obtain and classify actual denial reason','urgent');
  if(!c.appealDueOn)flag('appeal-deadline-unknown','Confirm appeal deadline','urgent');
  else if(age(day,c.appealDueOn)<0)flag('appeal-overdue','Fictional appeal deadline passed','urgent');
  else if(age(day,c.appealDueOn)<=7)flag('appeal-soon','Fictional appeal deadline within 7 days','urgent');
 }
 if(approval(c)){
  if(!c.approvalEnd||age(day,c.approvalEnd)<0)flag('expired','Approval expired or date missing','urgent');
  else if(age(day,c.approvalEnd)<=14)flag('expires-soon','Approval expires within 14 days');
  if(c.approvalStart&&c.scheduledOn<c.approvalStart||c.approvalEnd&&c.scheduledOn>c.approvalEnd)flag('scheduled-outside','Scheduled date outside approval period','urgent');
  if(c.kind==='pt'){
   if(!Number.isInteger(c.approvedVisits)||c.visitsUsed>=c.approvedVisits)flag('visits-exhausted','No authorized PT visits remaining','urgent');
   else if(c.approvedVisits-c.visitsUsed<=2)flag('visits-low','2 or fewer PT visits remaining');
  }
 }
 if(c.renewalId)flag('renewal-open','Separate renewal requested','info');
 if(c.scheduledOn&&age(day,c.scheduledOn)<=7&&!['approved','no-pa'].includes(c.status))flag('scheduled-soon','Service within 7 days or past due; decision not cleared','urgent');
 return out;
}
export function allowedWorklistActions(c,day=policyDay()){
 if(!c?.syntheticOnly||terminal(c))return [];
 const actions={
  'new':['need-records','locate-records','cancel'],
  'missing-records':['locate-records','cancel'],
  'ready':['need-records','submit','cancel'],
  'submitted':['pending','approve','no-pa','deny','cancel'],
  'pending':['approve','no-pa','deny','cancel'],
  'denied':['appeal','cancel'],
  'appeal-pending':['approve','deny','cancel'],
  'approved':['complete','cancel'],
  'no-pa':['complete','cancel']
 }[c.status]||[];
 const alerts=worklistAlerts(c,day);
 if(c.status==='denied'&&(!c.appealDueOn||day>c.appealDueOn||!Object.hasOwn(DENIAL_REASONS,c.denialReason)||c.denialReason==='unknown'))return actions.filter(a=>a!=='appeal');
 if(approval(c)){
  if(c.kind==='pt'&&Number.isInteger(c.approvedVisits)&&c.visitsUsed<c.approvedVisits&&c.approvalStart&&c.approvalEnd&&day>=c.approvalStart&&day<=c.approvalEnd)actions.unshift('visit');
  if(!c.renewalId&&alerts.some(a=>['expired','expires-soon','visits-low','visits-exhausted','scheduled-outside'].includes(a.code)))actions.unshift('renew');
 }
 return actions;
}
export function advanceWorklist(model,id,action,day=policyDay()){
 if(!model?.syntheticOnly||!Array.isArray(model.cases)||!validPolicyDate(day))throw Error('Use the fixed fictional worklist only');
 const c=model.cases.find(c=>c.id===id);
 if(!c||!allowedWorklistActions(c,day).includes(action))throw Error('That simulated workflow action is not available');
 if(c.history.at(-1)?.on>day)throw Error('Cannot backdate a fictional action');
 const next={...c,history:[...c.history,{on:day,action}]};
 const d=n=>addWorklistDays(day,n);
 switch(action){
  case 'need-records': next.status='missing-records';next.followUpOn=d(1);break;
  case 'locate-records':next.status='ready';next.followUpOn=d(1);break;
  case 'submit':next.status='submitted';next.submittedOn=day;next.followUpOn=d(3);break;
  case 'pending':next.status='pending';next.followUpOn=d(3);break;
  case 'approve':Object.assign(next,{status:'approved',decisionOn:day,decisionReference:'DEMO-APPROVAL-'+id,approvalStart:day,approvalEnd:d(30),approvedVisits:c.kind==='pt'?12:null,visitsUsed:0,followUpOn:null,appealDueOn:null});break;
  case 'no-pa':Object.assign(next,{status:'no-pa',decisionOn:day,decisionReference:'DEMO-NO-PA-'+id,followUpOn:null,appealDueOn:null});break;
  case 'deny':Object.assign(next,{status:'denied',decisionOn:day,decisionReference:'DEMO-DENIAL-'+id,appealDueOn:d(15),denialReason:'unknown',followUpOn:null});break;
  case 'appeal':next.status='appeal-pending';next.followUpOn=d(3);break;
  case 'visit':next.visitsUsed++;break;
  case 'complete':next.status='completed';next.followUpOn=null;break;
  case 'cancel':next.status='cancelled';next.followUpOn=null;break;
  case 'renew':{
   const childId=idFor(model.nextId);
   next.renewalId=childId;
   const child={...c,id:childId,status:'new',requestType:'Renewal',createdOn:day,scheduledOn:c.scheduledOn>=day?c.scheduledOn:d(1),followUpOn:d(1),submittedOn:null,decisionOn:null,decisionReference:null,approvalStart:null,approvalEnd:null,approvedVisits:null,visitsUsed:0,appealDueOn:null,denialReason:'unknown',renewalOf:id,renewalId:null,history:[{on:day,action:'renewal-created'}]};
   return {...model,nextId:model.nextId+1,cases:[...model.cases.map(x=>x.id===id?next:x),child]};
  }
  default:throw Error('Unknown fictional action');
 }
 return {...model,cases:model.cases.map(x=>x.id===id?next:x)};
}
export function classifyWorklistDenial(model,id,reason,day=policyDay()){
 if(!model?.syntheticOnly||!Array.isArray(model.cases)||!Object.hasOwn(DENIAL_REASONS,reason)||!validPolicyDate(day))throw Error('Choose a fictional denial category');
 const c=model.cases.find(x=>x.id===id);
 if(!c?.syntheticOnly||!['denied','appeal-pending'].includes(c.status)||c.history.at(-1)?.on>day)throw Error('No simulated denial to classify');
 if(c.denialReason===reason)return model;
 return {...model,cases:model.cases.map(x=>x.id===id?{...x,denialReason:reason,history:[...x.history,{on:day,action:'denial-category-'+reason}]}:x)};
}
export function assignWorklistOwner(model,id,owner,day=policyDay()){
 if(!model?.syntheticOnly||!Array.isArray(model.cases)||!WORKLIST_OWNERS.includes(owner)||!validPolicyDate(day))throw Error('Choose a fictional workflow role');
 const c=model.cases.find(x=>x.id===id);
 if(!c||terminal(c)||!c.syntheticOnly||c.history.at(-1)?.on>day)throw Error('Cannot assign this fictional case');
 if(c.owner===owner)return model;
 return {...model,cases:model.cases.map(x=>x.id===id?{...x,owner,history:[...x.history,{on:day,action:'owner-assigned'}]}:x)};
}
export function worklistSummary(model,day=policyDay()){
 const cases=model?.cases||[],active=cases.filter(open);
 return {total:cases.length,active:active.length,action:active.filter(c=>worklistAlerts(c,day).some(a=>a.level!=='info')).length,
  waiting:active.filter(waiting).length,denied:active.filter(c=>['denied','appeal-pending'].includes(c.status)).length,
  expiring:active.filter(c=>worklistAlerts(c,day).some(a=>['expired','expires-soon','visits-exhausted','visits-low'].includes(a.code))).length,
  pt:active.filter(c=>c.kind==='pt').length};
}
export function filterWorklist(model,filter='all',day=policyDay()){
 if(!Object.hasOwn(WORKLIST_FILTERS,filter))throw Error('Unknown worklist filter');
 const cases=model?.cases||[];
 const predicates={all:()=>true,action:c=>open(c)&&worklistAlerts(c,day).some(a=>a.level!=='info'),waiting,pt:c=>open(c)&&c.kind==='pt',denials:c=>['denied','appeal-pending'].includes(c.status),approved:approval,closed:terminal};
 const rank=c=>{const a=worklistAlerts(c,day);return a.some(x=>x.level==='urgent')?0:a.some(x=>x.level==='warning')?1:open(c)?2:3};
 return cases.filter(predicates[filter]).sort((a,b)=>rank(a)-rank(b)||String(a.followUpOn||a.scheduledOn).localeCompare(String(b.followUpOn||b.scheduledOn))||a.id.localeCompare(b.id));
}
