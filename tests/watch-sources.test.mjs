import test from 'node:test';
import assert from 'node:assert/strict';
import {watchSources,watchSourcesText,matchingLinks,WATCHED_PAGES} from '../scripts/watch-sources.mjs';
// No network: fixed HTML through a fake fetcher.
const page={id:'p',payer:'Fictional payer',title:'Fictional lists',url:'https://www.example.org/rx/',pattern:/\/List-[^/]*\.pdf$/i,known:['/files/List-07-2026.pdf'],note:'Read it by hand.'};
const serve=html=>async()=>new Response(html,{status:200,headers:{'content-type':'text/html'}});
test('links are matched on the same host only and returned as unique sorted paths',()=>{
 const html='<a href="/files/List-07-2026.pdf">a</a><a href="https://www.example.org/files/List-07-2026.pdf">dup</a><a href="https://evil.example/files/List-01-2027.pdf">other host</a><a href="/files/other.pdf">x</a>';
 assert.deepEqual(matchingLinks(html,page),['/files/List-07-2026.pdf']);
});
test('only known links: UNCHANGED, exit 0',async()=>{
 const r=await watchSources({fetcher:serve('<a href="/files/List-07-2026.pdf">a</a>'),pages:[page]});
 assert.equal(r.results[0].status,'UNCHANGED');assert.equal(r.exitCode,0);
});
test('a link not yet reviewed is NEW with exit 1, and the text names it without importing anything',async()=>{
 const r=await watchSources({fetcher:serve('<a href="/files/List-01-2027.pdf">new</a>'),pages:[page]});
 assert.equal(r.results[0].status,'NEW');assert.equal(r.exitCode,1);
 assert.deepEqual(r.results[0].fresh,['/files/List-01-2027.pdf']);assert.deepEqual(r.results[0].gone,['/files/List-07-2026.pdf']);
 const text=watchSourcesText(r);
 assert.match(text,/NEW\s+https:\/\/www\.example\.org\/files\/List-01-2027\.pdf/);assert.match(text,/Read it by hand\./);assert.match(text,/Nothing is downloaded or imported/);
});
test('an error status, a thrown fetch or a page with no matching links is UNREACHABLE with exit 2, never "no news"',async()=>{
 for(const fetcher of [async()=>new Response('no',{status:403}),async()=>{throw new TypeError('fetch failed');},serve('<p>maintenance</p>')]){
  const r=await watchSources({fetcher,pages:[page]});
  assert.equal(r.results[0].status,'UNREACHABLE');assert.equal(r.exitCode,2);
 }
});
test('the HMAA watch covers every PDF now linked and catches a new drug list under any file name',()=>{
 const hmaa=WATCHED_PAGES.find(p=>p.id==='hmaa-prescription-documents');
 assert.equal(hmaa.known.length,8);assert.ok(hmaa.known.every(p=>hmaa.pattern.test(p)));
 const html=hmaa.known.map(p=>`<a href="${p}">x</a>`).join('')+'<a href="https://www.hmaa.com/wp-content/uploads/2026/12/CVS-Caremark-Drug-List-01-2027.pdf">new</a><a href="https://www.caremarkrxplaninfo.com/hwmg.html">other host</a>';
 const found=matchingLinks(html,hmaa);
 assert.deepEqual(found.filter(p=>!hmaa.known.includes(p)),['/wp-content/uploads/2026/12/CVS-Caremark-Drug-List-01-2027.pdf']);
 assert.match(hmaa.note,/CVS Caremark/);
});
