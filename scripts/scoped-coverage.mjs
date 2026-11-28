import {buildScopedCoverageReport} from '../shared/scoped-coverage-report.mjs';
import {policyDay} from '../shared/plan-adoption.mjs';
const args=process.argv.slice(2);
const get=(flag)=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
const year=Number(get('--year'));
const asOf=get('--as-of')||policyDay();
const serviceDate=get('--service-date')||(String(year)===asOf.slice(0,4)?asOf:year>Number(asOf.slice(0,4))?year+'-01-01':year+'-12-31');
const report=buildScopedCoverageReport({year,asOf,serviceDate});
if(args.includes('--json'))console.log(JSON.stringify(report,null,2));
else{
 console.log('Coverage research inventory — '+year+'; service date '+serviceDate+'; reviewed as of '+asOf);
 console.log(report.caveat);
 console.log(report.catalogEntries+' catalog entries; '+report.distinctServices+' distinct services');
 console.log(JSON.stringify(report.counts));
 console.log('Exact-plan adoption unverified: '+report.noExactPlanAdoption+' applicable research rows.');
 console.table(report.byPayer.map(r=>({payer:r.payer,...r.counts})));
}
