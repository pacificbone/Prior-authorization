import {verifyStaffAccess} from './access.mjs';
import {readBoundedJson} from './security.mjs';
import {ADMIN_CODES,validateAdministrationEvidence} from '../shared/admin-evidence.mjs';
export function createAdministrationBridge({verify=verifyStaffAccess}={}){
 return async(request,env={})=>{
  const url=new URL(request.url),reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
  if(request.method!=='POST')return reply({error:'Method not allowed'},405);
  if(request.headers.get('Origin')!==(env.APP_ORIGIN||url.origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'Same-origin request required'},403);
  const identity=await verify(request,env);
  if(!identity.configured)return reply({error:'Staff Access unavailable'},503);
  if(!identity.verified)return reply({error:'Verified staff required'},403);
  if(typeof env.CUP_PRICE_SERVICE?.fetch!=='function'||typeof env.CUP_PRICE_BRIDGE_TOKEN!=='string'||env.CUP_PRICE_BRIDGE_TOKEN.length<32||env.CUP_PRICE_BRIDGE_TOKEN.length>400)return reply({error:'Pricing bridge unavailable'},503);
  let q;try{q=await readBoundedJson(request,200);}catch{return reply({error:'Invalid query'},400);}
  if(!q||Array.isArray(q)||Object.keys(q).length!==3||!ADMIN_CODES.includes(q.code)||!Number.isInteger(q.year)||q.year<2000||q.year>2099||typeof q.qp!=='boolean')return reply({error:'Exact administration code, year and QP status required'},400);
  try{
   const response=await env.CUP_PRICE_SERVICE.fetch(new Request('https://cup-optimize.internal/api/staff-drug-pricing/admin',{method:'POST',headers:{'Content-Type':'application/json','X-PBJ-Staff-Bridge':env.CUP_PRICE_BRIDGE_TOKEN},body:JSON.stringify(q)}));
   if(!response.ok)throw Error('Upstream unavailable');
   const raw=await response.text();if(raw.length>4000)throw Error('Oversized evidence');
   return reply(validateAdministrationEvidence(JSON.parse(raw),q));
  }catch{return reply({error:'Hawaii administration evidence unavailable'},503);}
 };
}
export const handleAdministrationRequest=createAdministrationBridge();
