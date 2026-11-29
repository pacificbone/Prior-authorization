import {staffGetPlan,staffPlanProgramLine,staffPrimaryClaimPayer,staffContext} from '../shared/staff-workflow.mjs';
import {evidenceDigestStatus,payerEvidenceFor,payerVerificationWorksheet} from '../shared/payer-policy-evidence.mjs';
import {policyDay} from '../shared/plan-adoption.mjs';
import {AUTH_TEMPLATE_CATALOG,authTemplateForService,findAuthTemplate,renderAuthTemplateNote} from '../shared/authorization-template-catalog.mjs';
import {renderFinancialCalculator} from './financial-calculator.mjs';
import {renderAdministrationEvidence} from './admin-evidence-panel.mjs';
import {renderAspEvidence} from './asp-evidence-panel.mjs';
import {renderSupplierEvidence} from './supplier-evidence-panel.mjs';
import {financialExamples} from '../shared/financial-scenario-preview.mjs';
import {financialClearanceWorksheet} from '../shared/financial-clearance.mjs';
import {resolveFulfillment,fulfillmentChecklist,procurementReviewWorksheet} from '../shared/fulfillment-policy.mjs';
import {prepareAuthorizationPacket,renderAuthorizationPreflightSummary} from '../shared/authorization-packet-preflight.mjs';
import {documentationBranchesFor} from '../shared/payer-documentation-branches.mjs';
import {payerRoutingFor} from '../shared/hawaii-payer-routing.mjs';
import {scopedSubmissionRequirements} from '../shared/payer-submission-requirements.mjs';
import {buildSubmissionPacket,renderSubmissionPacket} from '../shared/authorization-submission-packet.mjs';
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function selectedClinicalTemplate(state){
 return state.clinicalTemplateId?findAuthTemplate(state.clinicalTemplateId):authTemplateForService(state.serviceId,state.gelProductId);
}
// A Medigap supplement is read through Original Medicare, which decides the primary claim. A date the page
// filled in (serviceDateSource 'default') is policy context only and is never printed as the planned date.
export function staffVerificationScope(state){
 const template=selectedClinicalTemplate(state),plan=staffGetPlan(state.payer,state.planId,state.year||2026);
 const primary=plan?staffPrimaryClaimPayer(plan):state.payer;
 return {payer:primary,...(primary!==state.payer?{secondaryPayer:state.payer}:{}),planId:state.planId,line:staffPlanProgramLine(plan),benefit:state.benefit,
  productId:template?.id,setting:state.setting||'Office',state:'HI',serviceDate:state.serviceDate,serviceDateDefaulted:state.serviceDateSource==='default'&&!!state.serviceDate,
  medication:!!template&&['viscosupplementation','bone-health'].includes(template.category),requestType:state.requestType||'Initial'};
}
export function plannedDateLabel(state){
 return !state.serviceDate?'[DATE NOT SELECTED]':state.serviceDateSource==='default'?'[DATE NOT SELECTED — policy context used '+state.serviceDate+']':state.serviceDate;
}
// Review-state wording for one payer evidence record (shared/payer-policy-evidence.mjs reviewState). '' when current.
const inDays=n=>n===0?'today':n===1?'in 1 day':'in '+n+' days';
export function reviewStateText(s){
 return s.reviewState==='overdue'?`Review overdue (due ${s.reviewDue})`
  :s.reviewState==='ends-before-service'?`Reviewed ${s.retrievedAt}; this review window ends ${s.reviewDue}, before the service date: re-check closer to the date of service`
  :s.reviewState==='due-soon'?`Review due ${s.reviewDue} (${inDays(s.reviewDueInDays)})`:'';
}
// Short amber badge for the record's <summary>, so the state shows without expanding it.
export function reviewBadgeText(s){
 return s.reviewState==='overdue'?'Review overdue':s.reviewState==='ends-before-service'?'Review window ends before service'
  :s.reviewState==='due-soon'?'Review due '+inDays(s.reviewDueInDays):'';
}
function reviewHelper(s){
 const kind=s.directoryOnly?'Directory entry / web document':'Fingerprinted snapshot',text=reviewStateText(s);
 if(!text)return `${kind} ${s.directoryOnly?'checked':'reviewed'} ${h(s.retrievedAt)}; plan applicability unverified.`;
 return `${s.reviewState==='ends-before-service'?kind+'.':`${kind} ${s.directoryOnly?'checked':'reviewed'} ${h(s.retrievedAt)}.`} <strong class="review-flag">${h(text)}</strong>. Plan applicability unverified.`;
}
export const ADDENDUM_PROMPTS_HEADING='Payer-policy documentation prompts (public reference; plan adoption not verified)';
const primaryClaimNote=scope=>scope.secondaryPayer?`Original Medicare primary claim (${scope.secondaryPayer} pays secondary): these are Original Medicare's references; the supplement's own terms are not verified.`:'';
const ANSWER_LINE='  [COMPLETE IN APPROVED CLINICAL SYSTEM]';
// Matching documentation branches for the printed addendum. Each prompt is followed by a placeholder, never a
// handwriting line: the addendum stays blank by design and is completed only in an approved clinical system.
export function addendumDocumentationPrompts(state,asOf=policyDay()){
 const scope=staffVerificationScope(state),refs=payerEvidenceFor(scope,asOf);
 const branches=refs.length?documentationBranchesFor(refs.map(r=>r.id),scope.requestType,scope.productId||''):[];
 const source=new Map(refs.map(r=>[r.id,r.title+' ('+r.version+')']));
 return {branches,lines:[ADDENDUM_PROMPTS_HEADING,'Request type: '+scope.requestType,...(scope.secondaryPayer?[primaryClaimNote(scope)]:[]),
  'Blank by design: complete each line only in the approved clinical system. These prompts restate published payer policy text; they do not establish coverage, authorization, eligibility or plan adoption.',
  ...(branches.length?branches.flatMap(b=>['',b.title,'Source: '+source.get(b.evidenceId),...b.fields.flatMap(f=>['- '+f.label,ANSWER_LINE]),...(b.notes?['Note: '+b.notes]:[])])
   :[refs.length?'No documentation branch matches this request type and product; review the source policy manually.'
    :'No public payer reference matches this insurer, plan line, treatment and planned service date; obtain the exact policy before documenting criteria.'])]};
}
function templateOverride(state){
 const template=selectedClinicalTemplate(state);
 const derived=state.serviceId?authTemplateForService(state.serviceId,state.gelProductId):null;
 return state.clinicalTemplateId&&template&&derived&&derived.id!==template.id?{template,derived}:null;
}
// Reviewed criteria extracts that live in the medication catalog (no PDF fingerprint) for the same selection.
export function catalogCriteriaExtracts(state,asOf=policyDay()){
 if(!state.payer||!state.planId||!state.serviceId)return [];
 try{return staffContext({payer:state.payer,planId:state.planId,year:state.year||2026,serviceId:state.serviceId,benefit:state.benefit||'Medical',serviceDate:state.serviceDate,asOf}).matchedPolicies;}catch{return [];}
}
export function staffVerificationWorksheet(state,asOf=policyDay()){
 const lines=payerVerificationWorksheet(staffVerificationScope(state),asOf).split('\n');
 const override=templateOverride(state);
 if(override)lines.splice(1,0,'TEMPLATE OVERRIDE: this worksheet is for '+override.template.name+'; the step-2 selection is '+override.derived.name+'.');
 const extracts=override?[]:catalogCriteriaExtracts(state,asOf);
 if(extracts.length){
  const at=lines.findIndex(l=>l.startsWith('Verification attachments'));
  lines.splice(at<0?lines.length:at,0,...extracts.flatMap(p=>['',`CATALOG CRITERIA EXTRACT (no PDF fingerprint): ${p.title}`,`Policy: ${p.policyNumber||'n/a'}; effective ${p.effective||'n/a'}; reviewed ${p.reviewed}; ${p.locator||''}`,p.url,p.limitations]),'');
 }
 const template=selectedClinicalTemplate(state);
 if(template&&['viscosupplementation','bone-health','product'].includes(template.category))lines.push('',procurementReviewWorksheet(template.name,state.benefit),'',financialClearanceWorksheet());
 return lines.join('\n');
}
export function staffClinicalAddendum(state,asOf=policyDay()){
 const template=selectedClinicalTemplate(state);
 if(!template)throw new Error('Choose a clinical template first');
 // Blank export by design: clinical findings must be entered in an approved system.
 const lines=renderAuthTemplateNote(template.id,{}, {plan:state.payer&&state.planId?state.payer+' / '+state.planId+' (member product not verified)':'[NOT VERIFIED]',date:plannedDateLabel(state)}).split('\n');
 const at=lines.findIndex(l=>l.startsWith('Clinician review/signature'));
 lines.splice(at<0?lines.length:at,0,'',...addendumDocumentationPrompts(state,asOf).lines,'');
 return lines.join('\n');
}
export function renderClinicalAddendumPanel(state,asOf=policyDay()){
 const template=selectedClinicalTemplate(state);
 const scope=staffVerificationScope(state);
 const fulfillment=resolveFulfillment(scope);
 const refs=payerEvidenceFor(scope,asOf);
 const override=templateOverride(state);
 const branches=documentationBranchesFor(refs.map(r=>r.id),scope.requestType,template?.id||'');
 const flagged=refs.filter(s=>reviewBadgeText(s)).length;
 const promptFields=template?addendumDocumentationPrompts(state,asOf).branches.reduce((n,b)=>n+b.fields.length,0):0;
 const extracts=override?[]:catalogCriteriaExtracts(state,asOf);
 const routes=payerRoutingFor({payer:scope.payer,line:scope.line,category:scope.medication?'medication':'surgery'});
 const submissionFields=scope.serviceDateDefaulted?[]:scopedSubmissionRequirements({...scope,year:state.year||2026},asOf);
 let submissionPacket=null;
 if(!override&&state.payer&&state.planId&&state.serviceId){try{submissionPacket=buildSubmissionPacket(state,asOf);}catch{/* incomplete selection */}}
 // No unverified reference documents are promoted into authoritative criteria.
 const packet=prepareAuthorizationPacket({templateId:template?.id,policyRequest:{
   payer:scope.payer,planId:scope.planId,line:scope.line,
   serviceId:state.serviceId,productId:scope.productId,benefit:scope.benefit,setting:scope.setting,state:scope.state,serviceDate:scope.serviceDate,policies:[]
 }});
 const groups=[['viscosupplementation','Viscosupplementation (gel brands)'],['bone-health','Bone health medications'],['surgery','Procedures'],['injection','Office injections & biologics'],['product','Cell / implant product authorization'],['diagnostic','Imaging & diagnostics'],['therapy','Therapy & DME']];
 return `<section class="panel staff-stage" id="staff-clinical-addendum"><div class="panel-title-row"><h2 class="section-title"><span class="staff-number">6</span> Blank clinical addendum, payer evidence & supply route</h2></div><div class="panel-content">
 <p class="notice amber"><strong>Synthetic only — not for submission.</strong> Print a blank product-specific or procedure-specific addendum to complete in an approved clinical system. No patient information or clinical findings are entered here.</p>
 <label>Clinical template library<select id="staff-clinical-template"><option value="">Use selected treatment (choose a gel brand when applicable)</option>${groups.map(([cat,label])=>`<optgroup label="${h(label)}">${AUTH_TEMPLATE_CATALOG.filter(t=>t.category===cat).map(t=>`<option value="${h(t.id)}" ${state.clinicalTemplateId===t.id?'selected':''}>${h(t.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
 ${override?`<p class="notice amber"><strong>Template override:</strong> the addendum, payer references, supply-route review and worksheet below are for <strong>${h(override.template.name)}</strong>, not the step-2 selection (${h(override.derived.name)}). Choose “Use selected treatment” to return to the selected service.</p>`:''}
 ${template?`<h3>${h(template.name)}</h3><p class="helper">${h(template.notes)} Candidate codes: ${h(template.codes.join(', ')||'Coding determination required')}.</p><details><summary>Preview blank clinical addendum (${template.fields.length} fields${promptFields?` + ${promptFields} payer-policy prompts`:''})</summary><pre class="clinical-template-preview">${h(staffClinicalAddendum(state,asOf))}</pre></details><div class="local-buttons"><button class="button secondary" data-action="staff-print-addendum">Print / Save addendum as PDF</button><button class="button secondary" data-action="staff-download-addendum">Download blank clinical addendum</button></div>`:'<p class="helper">Choose a supported treatment or a template from the library.</p>'}
 <section id="staff-auth-preflight"><h3>Authorization packet preflight</h3>
 <p class="notice amber"><strong>${h(packet.status)} — not cleared for submission.</strong> The clinical template is available, but no verified exact-plan authorization criteria or patient-specific evidence have been loaded.</p>
 <div class="staff-answer"><strong>Clinical documentation</strong><span>${h(packet.clinical?.status||"Select a template")}${packet.clinical?.missing?.length?" · "+packet.clinical.missing.length+" fields to document":""}</span></div>
 <div class="staff-answer"><strong>Exact-plan payer criteria</strong><span>${h(packet.payer?.status||"blocked")} · no verified plan policy loaded</span></div>
 <details><summary>Missing clinical fields and authorization blockers</summary>
 <ul>${(packet.clinical?.missing||[]).map(x=>`<li>${h(x.label)}</li>`).join("")}
 ${(packet.payer?.missing||[]).map(x=>`<li>${h(typeof x==="string"?x:x.label)}</li>`).join("")}
 ${packet.blockers.map(x=>`<li>${h(x)}</li>`).join("")}</ul>
 <pre class="clinical-template-preview">${h(renderAuthorizationPreflightSummary(packet))}</pre></details>
 <p class="helper">This is a synthetic checklist preview. Clinical findings and patient records must remain in an approved clinical system; selecting checkboxes elsewhere does not satisfy payer criteria.</p>
 </section>
 <section id="staff-submission-fields"><h3>Payer submission record checklist</h3>
 ${submissionFields.length?submissionFields.map(r=>`<details><summary>${h(r.payer)} — public submission records checklist</summary><p>${h(r.note)}</p><p class="helper">${h(r.sourceSection)} · reviewed ${h(r.reviewedAt)} · ${h(r.reviewState)}. Exact-plan applicability not verified.</p><ul>${r.fields.map(f=>`<li>${h(f.label)}</li>`).join("")}</ul><a href="${h(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">Published payer guidance</a></details>`).join(""):"<p class=\"helper\">No payer-specific submission record checklist imported; confirm current requirements with the insurer.</p>"}
 ${submissionPacket?`<details><summary>Preview complete blank submission packet</summary><pre class="clinical-template-preview">${h(renderSubmissionPacket(submissionPacket))}</pre></details><div class="local-buttons"><button class="button secondary" data-action="staff-download-submission">Download blank submission packet</button></div>`:''}
 <p class="helper">Checklist only. Do not enter patient identifiers in this synthetic trial.</p></section>
 <section id="staff-payer-routing"><h3>Other Hawaiʻi payer authorization routing</h3>
 ${routes.length?routes.map(r=>`<div class="staff-source"><strong>${h(r.title)}</strong><p>${h(r.note)}</p><a href="${h(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">Payer source</a>${r.secondaryUrl?` · <a href="${h(r.secondaryUrl)}" target="_blank" rel="noopener noreferrer">Additional policy</a>`:""}</div>`).join(""):"<p class=\"helper\">No reviewed payer routing reference for this combination. Confirm with the payer.</p>"}
 <p class="helper">Public routing information only. Exact member product, delegated administrator, code-level PA and buy-and-bill or pharmacy sourcing remain unverified.</p></section>
 <section id="staff-policy-evidence"><h3>Source verification and exact-plan adoption${flagged?` <span class="pill amber review-badge">${flagged} ${flagged===1?'reference needs':'references need'} review</span>`:''}</h3>
 <p><strong>Exact-plan adoption: NOT VERIFIED.</strong> Public document retrieval does not confirm the member's plan, benefits or supply permissions.</p>
 ${scope.secondaryPayer?`<p class="notice amber">${h(primaryClaimNote(scope))}</p>`:''}
 ${refs.length?refs.map(s=>`<details class="payer-evidence-entry"><summary>${h(s.title)} · ${h(s.version)}${reviewBadgeText(s)?` <span class="pill amber review-badge" data-review-state="${h(s.reviewState)}">${h(reviewBadgeText(s))}</span>`:''}</summary><p>${h(s.summary)}</p><p>${h(s.limitations)}</p><p class="helper">${h(s.locator)}. ${reviewHelper(s)} ${s.versionConfirmationRequired?'Current guideline version requires confirmation.':''}${s.referenceType==='sourcing'?' Sourcing reference only — not a coverage or criteria source.':''}</p><p class="helper policy-fingerprint">Document fingerprint: ${h(s.sourceSha256||(evidenceDigestStatus(s)==='unbound-pending-reverification'?'register digest '+s.registerSha256+' pending re-verification (not bound)':'none — directory entry or web document'))}</p><a class="source-link" href="${h(s.sourceUrl)}" target="_blank" rel="noopener noreferrer">Open authoritative source / directory</a></details>`).join(''):'<p class="helper">Enter a valid service date in step 3, and select a plan and treatment. If no reference matches, obtain the exact payer policy.</p>'}
 ${extracts.length?`<details class="staff-sources" open><summary>Reviewed criteria extracts from the medication catalog (${extracts.length}) — no PDF fingerprint</summary>${extracts.map(p=>`<section class="payer-evidence-entry"><strong>${h(p.title)}</strong><p class="helper">${h(p.policyNumber||'')}; effective ${h(p.effective||'n/a')}; reviewed ${h(p.reviewed)}; ${h(p.locator||'')}</p><p>${h(p.summary)}</p><p class="helper">${h(p.limitations)}</p><a href="${h(p.url)}" target="_blank" rel="noopener noreferrer">Open policy directory</a></section>`).join('')}</details>`:''}
 <details class="staff-sources"><summary>Source-linked documentation prompts (${branches.length})</summary>
 <p class="helper">Research aids only: the exact member plan has not been confirmed to adopt these criteria. Verify the current policy before submission.</p>
 ${branches.map(b=>`<section class="payer-evidence-entry"><strong>${h(b.title)}</strong><ul>${b.fields.map(f=>`<li>${h(f.label)}</li>`).join("")}</ul><p class="helper">${h(b.notes)}</p></section>`).join("")||"<p>No matching branch for this request type; review the source policy manually.</p>"}
 </details>
 <div class="local-buttons"><button class="button secondary" data-action="staff-print-verification">Print payer verification worksheet</button></div></section>
 <h3>Supply route: ${h(fulfillment.path)} / ${fulfillment.verified?'policy verified':'unverified'}</h3>
 <p><strong>Ordering blocked.</strong> No verified exact-plan procurement policy is loaded. A formulary result or completed checklist cannot authorize purchasing, dispensing or shipment.</p>
 <ul>${fulfillment.blockers.map(x=>`<li>${h(x)}</li>`).join('')}</ul>
 ${template&&['viscosupplementation','bone-health','product'].includes(template.category)?`<details><summary>Medication / product procurement verification worksheet</summary><pre class="clinical-template-preview">${h(procurementReviewWorksheet(template.name,state.benefit))}</pre><p class="helper">Included in the printable payer verification worksheet. Enter actual information only in approved clinical and billing systems.</p></details>`:''}
 ${template&&['viscosupplementation','bone-health','product'].includes(template.category)?`${renderSupplierEvidence(template,state)}${renderAspEvidence(template,state)}${renderAdministrationEvidence(template,state)}${renderFinancialCalculator()}<details><summary>Fictional medication profitability examples</summary><p class="helper">Fixed training examples only. No actual reimbursement or patient responsibility is shown. Amounts are dollars; allowed amounts already include patient share.</p>${financialExamples().map(x=>`<details><summary>${h(x.label)}</summary><dl>${[['Drug allowed',x.drugAllowed],['Administration allowed',x.administrationAllowed],['Acquisition cost',x.acquisitionCost],['Direct expenses',x.directCost],['Expected uncollected',x.expectedUncollected],['Contribution (not profit)',x.contribution]].map(([label,value])=>`<dt>${h(label)}</dt><dd>${value===null?'Unknown':h((value/100).toFixed(2))}</dd>`).join('')}</dl><p>${h(x.blockers.join('; ')||'Illustrative positive contribution only')}</p><strong>Financial clearance and ordering blocked.</strong></details>`).join('')}</details><details><summary>Financial clearance worksheet</summary><pre class="clinical-template-preview">${h(financialClearanceWorksheet())}</pre></details>`:''}
 <details><summary>Buy-and-bill versus specialty pharmacy checks</summary><ul>${fulfillmentChecklist(fulfillment).map(x=>`<li>${h(x)}</li>`).join('')}</ul><p>Buy-and-bill requires provider acquisition and drug reimbursement verification. Specialty pharmacy requires the designated supplier, permitted delivery route and administration-only versus drug billing review. If either route is allowed, select one and prevent duplicate drug claims.</p></details>
 </div></section>`;
}
