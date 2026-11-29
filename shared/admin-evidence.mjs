export const ADMIN_CODES=['96372','96365','96374','20610','20611'];
export function administrationCandidates(template){
 const explicit=(template?.codes||[]).filter(code=>ADMIN_CODES.includes(code));
 if(explicit.length)return explicit;
 // Drug templates list product codes, not the performed administration service.
 // Offer manual choices; no procedure, dose, units or fee is selected from the brand.
 if(template?.category==='viscosupplementation')return ['20610','20611'];
 if(template?.category==='bone-health'&&(template.codes||[]).some(code=>/^[JQ][0-9]{4}$/.test(code)))return ['96372','96365','96374'];
 return [];
}
export function administrationScope(template,state){
 const codes=administrationCandidates(template);
 const date=state.serviceDate;
 if(!codes.length||state.serviceDateSource!=='entered'||typeof date!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(date))return null;
 const parsed=new Date(date+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||Number(date.slice(0,4))!==Number(state.year))return null;
 return {codes,year:Number(date.slice(0,4))};
}
export function validateAdministrationEvidence(x,q){
 if(!x||x.code!==q.code||x.year!==q.year||x.qp!==q.qp||x.locality!=='HI'||x.setting!=='office')throw Error('Mismatched administration evidence');
 const amount=x.allowedPerService;
 if(!(amount===null||(typeof amount==='number'&&Number.isFinite(amount)&&amount>0))||x.status!==(amount===null?'unavailable':'published-allowance-only'))throw Error('Invalid allowance');
 if(!(x.source===null||(typeof x.source==='string'&&x.source.length>0&&x.source.length<=500))||(amount!==null&&x.source===null))throw Error('Invalid source');
 for(const key of ['coverageVerified','unitsVerified','patientQuoteReady','applyAutomatically','orderingAllowed'])if(x[key]!==false)throw Error('Invalid evidence scope');
 return {code:x.code,year:x.year,qp:x.qp,locality:'HI',setting:'office',allowedPerService:amount,source:x.source,status:x.status,coverageVerified:false,unitsVerified:false,patientQuoteReady:false,applyAutomatically:false,orderingAllowed:false};
}
