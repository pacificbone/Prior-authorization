import {verifyStaffAccess} from './access.mjs';
import {readBoundedJson} from './security.mjs';
export function createAdminEvidenceBridge({verify=verifyStaffAccess}={}){
 return async(request,env={})=>{
 const u=new URL(request.url),reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==(env.APP_ORIGIN||u.origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'Same-origin request required'},403);
 const identity=await verify(request,env);
 if(!identity.configured)return reply({error:'Staff Access unavailable'},503);
 if(!identity.verified)return reply({error:'Verified staff required'},403);
 if(typeof env.CUP_PRICE_SERVICE?.fetch!=='function'||typeof env.CUP_PRICE_BRIDGE_TOKEN!=='string'||env.CUP_PRICE_BRIDGE_TOKEN.length<32||env.CUP_PRICE_BRIDGE_TOKEN.length>400)return reply({error:'Pricing bridge unavailable'},503);
 let q;try{q=await readBoundedJson(request,200);}catch{return reply({error:'Invalid query'},400);}
 if(!q||Object.keys(q).length!==3||!['96372','96365','96374','20610','20611'].includes(q.code)||!Number.isInteger(q.year)||q.year<2000||q.year>2099||typeof q.qp!=='boolean')return reply({error:'Exact administration code, year and QP status required'},400);
 try{
 const r=await env.CUP_PRICE_SERVICE.fetch(new Request('https://cup-optimize.internal/api/staff-drug-pricing/admin',{method:'POST',headers:{'Content-Type':'application/json','X-PBJ-Staff-Bridge':env.CUP_PRICE_BRIDGE_TOKEN},body:JSON.stringify(q)}));
 if(!r.ok)throw Error('Upstream unavailable');
 const raw=await r.text();if(raw.length>4000)throw Error('Oversized response');
 const x=JSON.parse(raw),v=x.allowedPerService;
 if(x.code!==q.code||x.year!==q.year||x.qp!==q.qp||x.locality!=='HI'||x.setting!=='office'||x.patientQuoteReady!==false||x.applyAutomatically!==false||x.orderingAllowed!==false||x.unitsVerified!==false||x.coverageVerified!==false||!(x.source===null||(typeof x.source==='string'&&x.source.length<=500))||!(v===null||(typeof v==='number'&&Number.isFinite(v)&&v>0))||x.status!==(v===null?'unavailable':'published-allowance-only')||(v!==null&&!x.source))throw Error('Invalid evidence');
 return reply({code:q.code,year:q.year,qp:q.qp,locality:'HI',setting:'office',allowedPerService:v,source:x.source,status:x.status,unitsVerified:false,coverageVerified:false,patientQuoteReady:false,applyAutomatically:false,orderingAllowed:false});
 }catch{return reply({error:'Hawaii administration evidence unavailable'},503);}
 };
}
export const handleAdminEvidenceRequest=createAdminEvidenceBridge();
