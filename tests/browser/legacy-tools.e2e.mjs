// Legacy-tools build: starts its OWN local server with --legacy-tools on a free port and checks that the
// note-paste letter builder and vault controls come back, so the hidden-by-default switch is proven both ways.
// Install Playwright separately or set PBJ_PLAYWRIGHT_MODULE to its module path.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
const playwright=await import(process.env.PBJ_PLAYWRIGHT_MODULE||'playwright');
const {chromium}=playwright.chromium?playwright:playwright.default;
if(!chromium)throw new Error('Playwright module did not expose chromium; set PBJ_PLAYWRIGHT_MODULE to the installed package entry');
const port=await new Promise((resolve,reject)=>{const s=createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
const origin=`http://localhost:${port}`;
const server=spawn(process.execPath,[fileURLToPath(new URL('../../server/local.mjs',import.meta.url)),'--port',String(port),'--legacy-tools'],{stdio:['ignore','pipe','pipe']});
await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error('local server did not start')),15000);server.stdout.on('data',d=>{if(/localhost:/.test(String(d))){clearTimeout(t);resolve();}});server.on('exit',c=>{clearTimeout(t);reject(new Error('local server exited '+c));});});
const browser=await chromium.launch({headless:true,...(process.env.PBJ_CHROME_PATH?{executablePath:process.env.PBJ_CHROME_PATH}:{})});
try{
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 if(process.env.PBJ_FAKE_NOW)await context.clock.setFixedTime(new Date(process.env.PBJ_FAKE_NOW));
 const errors=[],external=[],mutations=[];
 context.on('request',r=>{const url=new URL(r.url());if(url.origin!==origin)external.push(r.url());if(r.method()!=='GET')mutations.push(r.url());});
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/');
 await page.locator('#staff-payer').waitFor();
 assert.equal(await page.locator('meta[name="pbj-legacy-tools"]').getAttribute('content'),'on');
 // The staff workup stays the landing page; the letter builder is offered again from it.
 assert.equal(await page.locator('[data-page="authorization"]').count()>0,true,'letter builder entry is offered with legacy tools on');
 await page.goto(origin+'/#authorization');
 await page.waitForFunction(()=>location.hash==='#authorization');
 assert.equal(await page.locator('#staff-payer').count(),0,'#authorization opens the letter builder, not the staff workup');
 assert.ok(await page.locator('[data-action="sample"]').count()>0,'sample case control is back');
 // Vault controls return (save in the workspace, restore on the lock screen is covered by the same switch).
 assert.ok(await page.locator('[data-action="save"],[data-action="restore-file"]').count()>0,'vault controls are back');
 // The synthetic-only boundary is unchanged by the switch.
 assert.match(await page.locator('body').innerText(),/synthetic/i);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(mutations,[]);
 console.log('PASS: legacy tools on (local --legacy-tools server): letter builder page, sample case and vault controls return; synthetic labels kept; no external requests or data writes.');
}finally{await browser.close();server.kill();}
