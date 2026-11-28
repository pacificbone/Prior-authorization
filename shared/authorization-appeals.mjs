// Blank documentation prompts and fixed denial categories. No real clinical
// assertions, insurer decision or filing deadline is created by this module.
export const DENIAL_REASONS=Object.freeze({
 unknown:'Reason not yet verified',
 'missing-records':'Missing or insufficient documentation',
 'medical-necessity':'Medical necessity / criteria not met',
 'step-therapy':'Step therapy or preferred-product exception',
 'benefit-exclusion':'Excluded or investigational benefit',
 'coding-scope':'Code, units, laterality or site mismatch',
 'network-referral':'Network, referral or delegated authorizer',
 'administrative':'Administrative error or untimely filing',
 'quantity-limit':'Quantity / frequency / visit limit'
});
const instructions=Object.freeze({
 unknown:['Obtain the complete written determination and exact denial language.','Confirm the actual appeal/reconsideration/peer-to-peer route and deadline before acting.'],
 'missing-records':['Identify each missing record in the denial; obtain the dated chart or imaging report.','Map each missing item to the actual policy criterion and confirm resubmission versus formal appeal.'],
 'medical-necessity':['Obtain the precise criterion and policy version cited in the decision.','Map the clinician-authored findings, functional impact, imaging and prior treatment response to each disputed criterion.','Document any supported exception; do not claim an unmet criterion is satisfied.'],
 'step-therapy':['Verify the actual preferred products and exception pathway for this member plan and benefit.','Document prior treatment dates, dose, duration, response, contraindication or intolerance if present.','Have the clinician explain why the requested product is appropriate without inventing treatment failures.'],
 'benefit-exclusion':['Distinguish a contractual exclusion from medical-necessity denial and investigational status.','Obtain the exact benefit language and any allowed exception or review process.','Confirm whether an appeal is available; clinical rationale alone does not override an exclusion.'],
 'coding-scope':['Compare original request and denial against exact CPT/HCPCS/NDC, units, laterality, provider, facility and dates.','Correct documented errors using the authorized route; verify whether a new request is required.'],
 'network-referral':['Confirm exact member product, network, referral, ordering/rendering provider, facility and delegated administrator.','Resolve network exception or referral requirements through the correct administrator.'],
 administrative:['Reconcile submission receipt, timestamp, attachment confirmation and actual denial reason.','Verify correction, reconsideration, timely-filing exception or formal appeal options and actual deadlines.'],
 'quantity-limit':['Confirm approved units/visits, used units/visits, dates, remaining allowance and frequency rule.','Document response, objective progress, measurable goals and clinical rationale for additional requested units.']
});
export function appealReviewPlan(reason='unknown'){
 if(!Object.hasOwn(DENIAL_REASONS,reason))throw Error('Choose a recognized denial category');
 return {reason,label:DENIAL_REASONS[reason],prompts:[...instructions[reason]],appealReady:false,syntheticOnly:true};
}
export function blankAppealWorksheet(reason='unknown'){
 const a=appealReviewPlan(reason);
 return ['SYNTHETIC BLANK DENIAL / APPEAL REVIEW — NOT FOR SUBMISSION',
  'Category: '+a.label+' (review category only; not a payer finding)',
  'Complete actual patient, claim, authorization and clinical details only in approved clinical systems.',
  'Written determination, receipt date, reference, payer policy/version and exact reason: [VERIFY]',
  'Available correction / reconsideration / peer-to-peer / appeal route, filing deadline, urgency and authorized representative: [VERIFY FROM NOTICE]',
  'Requested service, product, codes, units, laterality, rendering provider, facility and dates: [VERIFY]',
  '', 'REASON-SPECIFIC REVIEW',...a.prompts.map(x=>'- '+x),
  '', 'LETTER SKELETON — COMPLETE AND REVIEW IN APPROVED CLINICAL SYSTEM',
  'To: [Verified payer or delegated reviewer]',
  'Re: [Actual denial reference and request scope]',
  'We request review of the determination dated [DATE] concerning [EXACT REQUEST].',
  'The stated reason is [QUOTE ACTUAL DETERMINATION]. The applicable policy and disputed criterion are [VERIFIED POLICY / CRITERION].',
  'The supporting record contains [DATED CLINICIAN-VERIFIED FINDINGS AND REFERENCES].',
  'The specific requested resolution is [CORRECTED REQUEST / RECONSIDERATION / APPEAL RELIEF].',
  'Attachments: [ACTUAL NOTICE, POLICY, RECORDS AND REQUIRED FORMS].',
  'Clinician review, signature, filing deadline and delivery confirmation: [VERIFY]',
  'No submission is authorized here. Do not guess a deadline or state unsupported clinical facts.'].join('\n');
}
