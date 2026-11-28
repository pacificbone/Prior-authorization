import {verifyStaffAccess} from './access.mjs';
import {readBoundedJson,logFailure} from './security.mjs';
import {supplierProduct,shapeSupplierEvidence} from '../shared/supplier-evidence.mjs';
export function createSupplierEvidenceBridge({verify=verifyStaffAccess}={}){
 return async (request,env={})=>{
  const u=new URL(request.url),reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  if(u.pathname!=='/api/staff/supplier-quotes')return null;
  if(request.method!=='POST')return reply({error:'Method not allowed'},405);
  if(request.headers.get('Origin')!==(env.APP_ORIGIN||u.origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'Same-origin staff request required.'},403);
  const identity=await verify(request,env);
  if(!identity.configured)return reply({error:'Staff Access is not configured.'},503);
  if(!identity.verified)return reply({error:'Verified staff session required.'},403);
  if(typeof env.CUP_PRICE_SERVICE?.fetch!=='function'||typeof env.CUP_PRICE_BRIDGE_TOKEN!=='string'||env.CUP_PRICE_BRIDGE_TOKEN.length<32||env.CUP_PRICE_BRIDGE_TOKEN.length>400)return reply({error:'Protected supplier quote bridge is not configured.'},503);
  let input;
  try{input=await readBoundedJson(request,500);}catch{return reply({error:'Invalid non-patient query.'},400);}
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==1||typeof input.templateId!=='string'||!supplierProduct(input.templateId))return reply({error:'Choose an exact supported product; patient data are not accepted.'},400);
  const product=supplierProduct(input.templateId);
  try{
   const response=await env.CUP_PRICE_SERVICE.fetch(new Request('https://cup-optimize.internal/api/staff-procurement/quotes',{method:'POST',headers:{'Content-Type':'application/json','X-PBJ-Staff-Bridge':env.CUP_PRICE_BRIDGE_TOKEN},body:JSON.stringify({product})}));
   if(!response.ok)return reply({error:'Protected supplier quote evidence is unavailable.'},503);
   const raw=await response.text();if(raw.length>100000)throw Error('Oversized supplier response');
   return reply(shapeSupplierEvidence(JSON.parse(raw),product));
  }catch(error){logFailure(u.pathname,503,error);return reply({error:'Supplier quote evidence could not be validated.'},503);}
 };
}
export const handleSupplierEvidenceRequest=createSupplierEvidenceBridge();
