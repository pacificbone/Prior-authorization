import {createPublishedFormularyService,validateSearchInput} from './formulary.mjs';
import {samples} from '../shared/fixtures.mjs';
import {policies} from '../shared/catalog.mjs';
import {applyPolicyPathway} from '../shared/domain.mjs';
import {aiConfiguration,extractEvidence} from './ai.mjs';
import {handleStaffRateRequest,pricingBridgeConfigured} from './pricing.mjs';
import {accessConfigured} from './access.mjs';
import {handleAdministrationRequest} from './admin-evidence.mjs';
import {handleAspEvidenceRequest} from './asp-evidence.mjs';
import {handleSupplierEvidenceRequest} from './supplier-evidence.mjs';
import {json,logFailure,readBoundedJson,secureResponse,tokenMatches} from './security.mjs';
// Trial rate limiting is per process/isolate, not a production distributed control.
const SEARCH_LIMIT=30;
export function createApi({fetcher=fetch,now=()=>Date.now()}={}) {
  let calls=[],searches=[];
  const searchPublicFormulary=createPublishedFormularyService({fetcher,now});
  return async function handle(request,env={}) {
    const url=new URL(request.url);
    const reply=(data,status=200)=>secureResponse(json(data,status),request.url);
    // Unauthenticated: expose only what the client renders, never configuration detail.
    if(url.pathname==='/api/status'&&request.method==='GET'){const {provider,configured}=aiConfiguration(env);return reply({provider,configured,accessConfigured:accessConfigured(env),accessRequired:env.REQUIRE_ACCESS==='true',pricingBridgeConfigured:pricingBridgeConfigured(env),mode:'synthetic-only',phiRelease:'blocked'});}
    if(url.pathname==='/api/staff/admin')return secureResponse(await handleAdministrationRequest(request,env),request.url);
    if(url.pathname==='/api/staff/asp')return secureResponse(await handleAspEvidenceRequest(request,env),request.url);
    if(url.pathname==='/api/staff/supplier-quotes')return secureResponse(await handleSupplierEvidenceRequest(request,env),request.url);
    if(url.pathname==='/api/staff/rates')
      return secureResponse(await handleStaffRateRequest(request,env),request.url);
    if(url.pathname==='/api/formulary/search') {
      if(request.method!=='POST')return reply({error:'Method not allowed.'},405);
      const origin=request.headers.get('origin');
      const allowed=env.APP_ORIGIN||url.origin;
      if(!origin||origin!==allowed||request.headers.get('sec-fetch-site')==='cross-site')
        return reply({error:'Same-origin requests are required.'},403);
      let input;
      try{input=await readBoundedJson(request);validateSearchInput(input);}
      catch{return reply({error:'Use a drug name or RxNorm identifier, not patient information.'},400);}
      searches=searches.filter(t=>now()-t<60000);
      if(searches.length>=SEARCH_LIMIT) return reply({error:'Trial limit reached. Try again in a minute.'},429);
      searches.push(now());
      try{return reply(await searchPublicFormulary(input));}
      catch(error){logFailure(url.pathname,503,error);return reply({error:'The official published list could not be verified right now. No formulary conclusion is available. Use the payer source link and try again later.'},503);}
    }
    if(url.pathname!=='/api/ai/extract') return reply({error:'Not found.'},404);
    // Legacy AI evidence extractor: absent unless LEGACY_TOOLS is exactly 'on' (`npm start -- --legacy-tools`); wrangler.jsonc keeps it off.
    if(env.LEGACY_TOOLS!=='on') return reply({error:'Not available in this build.'},404);
    if(request.method!=='POST') return reply({error:'Method not allowed.'},405);
    const origin=request.headers.get('origin');
    const allowed=env.APP_ORIGIN||url.origin;
    if(!origin||origin!==allowed||request.headers.get('sec-fetch-site')==='cross-site') return reply({error:'Same-origin requests are required.'},403);
    if(!aiConfiguration(env).configured) return reply({error:'AI is not connected. The server operator must configure the provider, model, trial token and trial switch described in docs/CLOUDFLARE-TRIAL.md. Local letter drafting works without AI.'},503);
    if(!await tokenMatches(request.headers.get('x-trial-token'),env.TRIAL_ACCESS_TOKEN)) return reply({error:'Enter the trial access token in Connection settings.'},401);
    let input;
    try{input=await readBoundedJson(request);}catch{return reply({error:'Invalid JSON or oversized request.'},400);}
    // Accept identifiers only. Arbitrary notes, uploaded files and custom policies cannot cross this boundary.
    if(!input||Object.keys(input).some(k=>!['sampleId','policyId'].includes(k))||typeof input.sampleId!=='string'||typeof input.policyId!=='string') return reply({error:'Only bundled synthetic case and policy IDs are accepted. Patient notes are blocked.'},400);
    const sample=Object.hasOwn(samples,input.sampleId)?samples[input.sampleId]:null;
    const policy=policies.find(p=>p.id===input.policyId);
    if(!sample||!policy||!policy.drugIds.includes(sample.drugId)||policy.payer!==sample.payer||!policy.lines.includes(sample.line)||policy.benefit!==sample.benefit) return reply({error:'Unknown or mismatched synthetic case/policy.'},400);
    calls=calls.filter(t=>now()-t<60000);
    if(calls.length>=5) return reply({error:'Trial limit reached. Try again in a minute.'},429);
    calls.push(now());
    try {
      const evidence=await extractEvidence(sample,applyPolicyPathway(policy,sample.pathwayId,sample.drugId),env,fetcher);
      return reply({evidence,provider:env.AI_PROVIDER,synthetic:true,requiresClinicianReview:true});
    } catch(error) {logFailure(url.pathname,502,error);return reply({error:'AI extraction failed or returned unsupported evidence. No changes were applied. Check provider/model permissions and server configuration.'},502);}
  };
}
export const handleApi=createApi();
