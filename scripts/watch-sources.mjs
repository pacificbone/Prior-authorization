// Watches payer listing pages for documents Coverage Desk has not seen yet (for example HMAA's next
// OptumRx formulary edition). It only reports: a NEW link means a person must read the document and
// update the catalog extract by hand (docs/SOURCE-MAINTENANCE.md). Nothing is downloaded or imported.
// Usage: npm run sources:watch  (behind an HTTPS proxy on Node 22.21+: NODE_USE_ENV_PROXY=1 npm run sources:watch)
// Exit status: 1 any NEW link, 2 none new but a page UNREACHABLE, 0 otherwise.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {pageHrefs,USER_AGENT,TIMEOUT_MS} from './check-sources.mjs';
// known = document paths already reviewed; pattern = which links on the page count as editions of the document set.
export const WATCHED_PAGES=Object.freeze([
 {id:'hmaa-optumrx-formulary',payer:'HMAA',title:'HMAA OptumRx formulary, exclusions, UM updates and preventive lists',
  url:'https://www.hmaa.com/healthplans/prescription-plan-info/',pattern:/\/OptumRx-[^/]*\.pdf$/i,
  known:['/wp-content/uploads/2026/06/OptumRx-Formulary-List-07-2026.pdf','/wp-content/uploads/2026/06/OptumRx-Formulary-Exclusions-List-07-2026.pdf',
   '/wp-content/uploads/2026/06/OptumRx-Formulary-Benefit-UM-Updates-07-2026.pdf','/wp-content/uploads/2026/06/OptumRx-HCR-Preventive-Care-Med-07-2026.pdf'],
  note:'The catalog extract HMAA-OPTUMRX-PREMIUM-2026-H2 ends 2026-12-31. HMAA posts its own Optum variant (not the national Premium Standard booklet); import only from HMAA\'s file.'}
]);
// Links on the page that match the pattern, same host only, as sorted unique pathnames.
export function matchingLinks(html,page){
 const out=new Set();
 for(const href of pageHrefs(html)){
  let u;try{u=new URL(href,page.url);}catch{continue;}
  if(u.protocol==='https:'&&u.hostname===new URL(page.url).hostname&&page.pattern.test(u.pathname))out.add(u.pathname);
 }
 return [...out].sort();
}
export async function watchSources({fetcher=fetch,pages=WATCHED_PAGES}={}){
 const results=[];
 for(const page of pages){
  const base={id:page.id,payer:page.payer,title:page.title,url:page.url,note:page.note||''};
  let html;
  try{
   const res=await fetcher(page.url,{headers:{'User-Agent':USER_AGENT},redirect:'follow',signal:AbortSignal.timeout(TIMEOUT_MS)});
   if(!res.ok){results.push({...base,status:'UNREACHABLE',reason:`HTTP ${res.status}`,fresh:[],gone:[]});continue;}
   html=(await res.text()).slice(0,5*1024*1024);
  }catch(e){results.push({...base,status:'UNREACHABLE',reason:e?.name==='TimeoutError'?'TimeoutError':(e?.name||'Error'),fresh:[],gone:[]});continue;}
  const found=matchingLinks(html,page);
  const fresh=found.filter(p=>!page.known.includes(p)),gone=page.known.filter(p=>!found.includes(p));
  // A page with none of the expected links at all is a layout change or an error page, not "no news".
  if(!found.length)results.push({...base,status:'UNREACHABLE',reason:'no matching document links on the page (layout changed?)',fresh,gone});
  else results.push({...base,status:fresh.length?'NEW':'UNCHANGED',fresh,gone});
 }
 const count=s=>results.filter(x=>x.status===s).length;
 return {results,exitCode:count('NEW')?1:count('UNREACHABLE')?2:0};
}
export function watchSourcesText({results}){
 return ['SOURCE LISTING WATCH — looks for payer documents not yet reviewed. Nothing is downloaded or imported.','',
  ...results.flatMap(x=>[`${x.status.padEnd(12)}${x.id} — ${x.payer}: ${x.title}${x.reason?' · '+x.reason:''}`,
   ...x.fresh.map(p=>`  NEW      ${new URL(p,x.url).href}`),...(x.status==='NEW'?x.gone.map(p=>`  no longer linked: ${p}`):[]),
   ...(x.status==='NEW'&&x.note?['  '+x.note]:[])]),'',
  'NEW = read the document, update the catalog extract and its dates by hand, then add the path to WATCHED_PAGES.known in scripts/watch-sources.mjs.',
  'Guide: docs/SOURCE-MAINTENANCE.md'].join('\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const result=await watchSources();
 console.log(watchSourcesText(result));
 process.exitCode=result.exitCode;
}
