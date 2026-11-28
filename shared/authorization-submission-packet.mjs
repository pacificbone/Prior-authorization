// Staff-facing blank packet built only from the current public catalog selection.
import {staffContext,staffPrimaryClaimPayer,staffRequestDateBlocked} from './staff-workflow.mjs';
import {authTemplateForService} from './authorization-template-catalog.mjs';
import {scopedSubmissionRequirements} from './payer-submission-requirements.mjs';
import {policyDay,validPolicyDate} from './plan-adoption.mjs';
import {blankAppealWorksheet} from './authorization-appeals.mjs';
const baseFields=[
 'Exact member plan, coverage year, active eligibility, medical or pharmacy benefit and actual PA delegate / PBM.',
 'Treating and rendering provider, NPI, network status, facility/site, and separate professional versus facility authorization if required.',
 'Requested procedure or drug, diagnosis/ICD-10, laterality, codes, modifiers, units, requested dates and service setting.',
 'Actual payer code lookup and current plan-adopted policy, including the source version, date, applicable clinical pathway and required forms.',
 'Dated clinician-authored records and supporting documents; staff record location is not evidence that a criterion is met.',
 'Verified submission destination, reviewer approval, transmission receipt, determination reference, valid dates and follow-up ownership.',
 'Separate financial clearance and patient-specific benefits; PA is not a promise of payment.'
];
export function buildSubmissionPacket(state={},asOf=policyDay()){
 const {payer,planId,year,serviceId,benefit='Medical',requestType='Initial',setting='Office',gelProductId='',guidance='without-ultrasound',serviceDate,serviceDateSource}=state;
 if(!validPolicyDate(asOf))throw Error('Choose a valid review date');
 const ctx=staffContext({payer,planId,year,serviceId,benefit,requestType,gelProductId,guidance,serviceDate,serviceDateSource,asOf});
 const template=authTemplateForService(serviceId,gelProductId);
 if(!ctx.plan||!ctx.service)throw Error('Choose payer, plan and treatment first');
 const actualPayer=staffPrimaryClaimPayer(ctx.plan),actualDate=serviceDateSource!=='default'&&validPolicyDate(serviceDate)?serviceDate:null;
 const mismatch=staffRequestDateBlocked({year,serviceDate,serviceDateSource});
 const scope={payer:actualPayer,planId,line:ctx.planLine,benefit,productId:template?.id||null,serviceDate:actualDate,year};
 const sources=mismatch||!actualDate?[]:scopedSubmissionRequirements(scope,asOf);
 const codes=[...new Set([...ctx.possibleCodes.map(x=>x.code),...(ctx.service.type==='medication'?template?.codes||[]:[])])];
 const prompts=[...baseFields];
 if(ctx.service.type==='medication'||serviceId==='knee-gel'||serviceId==='maci-cell-product')prompts.push('Confirm exact formulation and dose, NDC/HCPCS and billing units, prior therapy and product preference; independently verify acquisition, supplier, route and drug claimant.');
 if(serviceId==='office-pt')prompts.push('Document therapy evaluation, plan of care, measurable goals, frequency, requested visits, start/end dates, prior visits used and remaining allowance.');
 if(requestType==='Repeat / continuation')prompts.push('Obtain prior authorization/decision, treatment dates, response and objective progress, prior quantity or visits used, remaining allowance, requested additional units and continued medical necessity; do not reuse expired approval.');
 if(requestType==='Reconsideration / appeal')prompts.push('Obtain actual written determination and appeal options; classify the reason, verify actual deadline, and address each cited criterion or administrative issue.');
 const blockers=['Exact member plan adoption and member eligibility not verified.','No real patient record, payer decision or human submission review has been entered.','Live submission and financial clearance remain blocked.'];
 if(!actualDate||mismatch)blockers.unshift('Select an actual service date within the selected coverage year before using a dated source checklist.');
 if(!template)blockers.push('No service-specific blank clinical template indexed; obtain applicable records and coding review.');
 return {scope,service:ctx.service.name,plan:ctx.plan.name,setting,requestType,serviceDateLabel:actualDate||'[DATE NOT SELECTED — policy context only]',codes,templateId:template?.id||null,
  prompts,clinicalPrompts:ctx.criteria.map(c=>c.label),sources,routes:ctx.authorizationResources.map(r=>({name:r.name,url:r.url,role:r.role,note:r.note})),
  blockers,submissionReady:false,syntheticOnly:true};
}
export function renderSubmissionPacket(packet){
 return ['PACIFIC BONE & JOINT — SYNTHETIC BLANK SUBMISSION PACKET','NOT FOR SUBMISSION — complete actual records only in an approved clinical system.',
  'Payer: '+packet.scope.payer+' | selected plan directory: '+packet.plan+' | '+packet.scope.year,
  'Service: '+packet.service+' | '+packet.requestType+' | '+packet.scope.benefit+' | '+packet.setting,
  'Planned service date: '+packet.serviceDateLabel,
  'Candidate codes (verify current coding; not a billing determination): '+(packet.codes.join(', ')||'[CODING REVIEW REQUIRED]'),
  '', 'CORE ADMINISTRATIVE RECORDS (practice checklist, not payer-stated requirements)',...packet.prompts.map(x=>'- '+x+' [VERIFY IN APPROVED SYSTEM]'),
  '', 'CLINICAL DOCUMENTATION TO LOCATE',...packet.clinicalPrompts.map(x=>'- '+x+' [LOCATE AND REVIEW]'),
  '', 'MATCHED PUBLIC PAYER RECORDS CHECKLISTS (plan adoption unverified)',
  ...(packet.sources.length?packet.sources.flatMap(r=>[r.payer+' | '+r.sourceSection+' | '+r.reviewState+' | reviewed '+r.reviewedAt,r.sourceUrl,...r.fields.map(x=>'- '+x.label),r.note]):['No applicable dated service-specific records checklist imported. Obtain the current payer instructions.']),
  '', 'PUBLIC AUTHORIZATION ROUTES (not verified destinations)',...(packet.routes.length?packet.routes.flatMap(r=>[r.name+' — '+r.role,r.url,r.note]):['No route indexed for this selection. Confirm with the actual payer/delegate.']),
  ...(packet.requestType==='Reconsideration / appeal'?['',blankAppealWorksheet()]:[]),
  '', 'OPEN BLOCKERS',...packet.blockers.map(x=>'- '+x),'SUBMISSION CLEARED: NO'].join('\n');
}
