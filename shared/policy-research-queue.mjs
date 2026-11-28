// Browser-safe inventory of public research gaps. Counts are service-line-benefit
// combinations, NOT distinct member plans, patient volumes, or insurance denials.
import {buildScopedCoverageReport} from './scoped-coverage-report.mjs';
import {staffPlansForPayer,staffPlanProgramLine,STAFF_PAYERS} from './staff-workflow.mjs';
import {policyDay,validPolicyDate,validPublicSource} from './plan-adoption.mjs';
import {policyYearNotices} from './policy-year-notices.mjs';
const priorityPayers=['HMSA','UnitedHealthcare','UHA','HMAA','Kaiser Permanente','MDX Hawaiʻi','HMA / Verdegard','Curative','Traditional Medicare','Humana','AlohaCare','ʻOhana / Wellcare'];
const priorityServices=new Set(['prolia','jubbonti','bildyos','enoby','stoboclo','evenity','zoledronic-acid','knee-gel','total-knee','total-hip','partial-knee','revision-knee','revision-hip','office-pt','carpal-balloon','carpal-ultrasound-other','trigger-finger-percutaneous','maci-implant','si-joint-fusion','pns-knee','iovera']);
export const RESEARCH_TASKS=Object.freeze({
 'refresh':'Re-read stale or conflicting-version public references',
 'year-edition':'Obtain selected-year formulary or confirm new PBM',
 'policy':'Obtain current clinical policy / PA code list',
 'formulary':'Obtain exact-plan pharmacy formulary and restrictions',
 'adoption':'Verify exact-plan adoption, setting and member benefit'
});
export function defaultResearchDate(year,asOf=policyDay()){
 if(!validPolicyDate(asOf)||![2026,2027].includes(year))throw Error('Invalid research date');
 return year===Number(asOf.slice(0,4))?asOf:year>Number(asOf.slice(0,4))?year+'-01-01':year+'-12-31';
}
function taskKind(c,notices){
 if(c.sourceEditionWarning||notices.some(n=>n.kind==='routing-change'&&n.payer===c.payer&&n.line===c.line&&n.benefit===c.benefit))return 'year-edition';
 if(c.status==='stale'||c.flags.some(x=>x==='stale'||x==='version-confirmation-required'))return 'refresh';
 if(c.benefit==='Pharmacy'&&c.formulary.state!=='live-source')return 'formulary';
 if(['missing','routing-only','partial'].includes(c.status))return 'policy';
 return 'adoption';
}
function uniqueSources(rows,plans){
 const list=[...rows.flatMap(c=>[...c.records.map(r=>({title:r.title,url:r.sourceUrl,version:r.version,due:r.reviewDue||r.expires||null})),...c.routes.map(r=>({title:r.name,url:r.sourceUrl,version:null,due:null}))]),...plans.map(p=>({title:p.name,url:p.sourceUrl,version:p.year,due:null}))];
 const map=new Map();
 for(const s of list)if(validPublicSource(s.url)&&!map.has(s.url))map.set(s.url,s);
 return [...map.values()];
}
export function buildPolicyResearchQueue({year=2027,asOf=policyDay(),serviceDate=defaultResearchDate(year,asOf),payer='all'}={}){
 if(payer!=='all'&&!STAFF_PAYERS.some(p=>p.name===payer))throw Error('Unknown payer filter');
 const report=buildScopedCoverageReport({year,asOf,serviceDate,...(payer==='all'?{}:{payers:[payer]})});
 const notices=policyYearNotices({year,payer:payer==='all'?null:payer});
 const applicable=report.rows.filter(c=>c.status!=='n/a'),groups=new Map();
 for(const c of applicable){
  const task=taskKind(c,notices),key=[c.payer,c.line,c.benefit,c.group,task].join('|');
  if(!groups.has(key))groups.set(key,{id:key,payer:c.payer,line:c.line,benefit:c.benefit,group:c.group,task,rows:[]});
  groups.get(key).rows.push(c);
 }
 const tasks=[...groups.values()].map(t=>{
  const plans=staffPlansForPayer(t.payer,year).filter(p=>staffPlanProgramLine(p)===t.line);
  const services=t.rows.map(c=>({label:c.label,serviceId:c.serviceId,gelProductId:c.gelProductId,status:c.status,codes:c.codes,flags:c.flags}));
  const priority=t.rows.some(c=>priorityServices.has(c.serviceId))&&priorityPayers.includes(t.payer)&&t.benefit==='Medical'?'high':t.task==='year-edition'?'high':'standard';
  const sources=uniqueSources(t.rows,plans);
  const {rows,...rest}=t;
  return {...rest,priority,services,planNames:plans.map(p=>p.name),sources,affected:rows.length,
   nextAction:RESEARCH_TASKS[t.task],exactPlanAdoption:'not verified',submissionReady:false,
   reviewBy:sources.map(s=>s.due).filter(validPolicyDate).sort()[0]||null};
 });
 const ranks={'year-edition':0,refresh:1,policy:2,formulary:3,adoption:4};
 tasks.sort((a,b)=>(a.priority==='high'?0:1)-(b.priority==='high'?0:1)||ranks[a.task]-ranks[b.task]||b.affected-a.affected||a.payer.localeCompare(b.payer)||a.id.localeCompare(b.id));
 return {year,asOf,serviceDate,payer,notices,tasks,metrics:{researchRows:applicable.length,missingOrRouting:applicable.filter(c=>['missing','routing-only'].includes(c.status)).length,stale:applicable.filter(c=>c.status==='stale').length,
  exactPlanUnverified:applicable.length,highPriority:tasks.filter(t=>t.priority==='high').length,taskGroups:tasks.length},syntheticOnly:true};
}
export function filterResearchTasks(queue,filter='all'){
 if(filter==='all')return queue.tasks;
 if(filter==='high')return queue.tasks.filter(t=>t.priority==='high');
 if(!Object.hasOwn(RESEARCH_TASKS,filter))throw Error('Unknown research task filter');
 return queue.tasks.filter(t=>t.task===filter);
}
const csv=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
export function researchQueueCsv(queue,filter='all'){
 const header=['Coverage year','As of','Research service date','Payer','Line','Benefit','Service group','Priority','Research action','Affected service','Public evidence state','Candidate codes','Earliest recorded source review due','Public source URLs','Exact plan adoption','Submission ready'];
 const rows=filterResearchTasks(queue,filter).flatMap(t=>t.services.map(s=>[queue.year,queue.asOf,queue.serviceDate,t.payer,t.line,t.benefit,t.group,t.priority,t.nextAction,s.label,s.status,s.codes.join('; '),t.reviewBy||'not dated',t.sources.map(x=>x.url).join('; '),'not verified','NO']));
 return [header,...rows].map(r=>r.map(csv).join(',')).join('\r\n')+'\r\n';
}
