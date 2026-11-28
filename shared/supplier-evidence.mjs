// Exact brand mapping to Cuptomize procurement catalog. No fuzzy or shared-HCPCS fallback.
// The combined Hyalgan / Supartz / Visco-3 catalog entry is deliberately not mapped.
import {validPolicyDate} from './plan-adoption.mjs';
const PRODUCTS=Object.freeze({
 'bone-prolia':'Prolia (denosumab)','bone-evenity':'Evenity (romosozumab)',
 'bone-jubbonti':'Jubbonti (denosumab-bbdz)','bone-stoboclo':'Stoboclo (denosumab-bmwo)',
 'bone-bildyos':'Bildyos (denosumab-nxxp)','bone-enoby':'Enoby (denosumab-qbde)',
 'bone-reclast':'Reclast (zoledronic acid)','bone-boniva-iv':'Boniva IV (ibandronate)',
 'gel-durolane':'Durolane','gel-euflexxa':'Euflexxa','gel-gel-one':'Gel-One','gel-gelsyn-3':'Gelsyn-3',
 'gel-genvisc':'GenVisc 850','gel-hymovis':'Hymovis','gel-monovisc':'Monovisc','gel-orthovisc':'Orthovisc',
 'gel-synvisc':'Synvisc','gel-synvisc-one':'Synvisc-One','gel-trivisc':'TriVisc','gel-synojoynt':'Synojoynt','gel-triluron':'Triluron'
});
export function supplierProduct(templateId){return Object.hasOwn(PRODUCTS,templateId)?PRODUCTS[templateId]:null;}
const str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
export function shapeSupplierEvidence(data,product){
 if(data?.status!=='supplier-quote-evidence-only'||data.product!==product||data.patientQuoteReady!==false||data.applyAutomatically!==false||data.orderingAllowed!==false||!Array.isArray(data.quotes)||data.quotes.length>100)throw Error('Invalid supplier evidence scope');
 const quotes=data.quotes.filter(q=>q&&q.product===product&&str(q.id,100)&&str(q.vendor,120)&&str(q.sourceLabel,300)&&str(q.receivedAt,40)&&Number.isFinite(Date.parse(q.receivedAt))&&typeof q.costPerDose==='number'&&Number.isFinite(q.costPerDose)&&q.costPerDose>0&&q.costPerDose<=1e8&&Number.isSafeInteger(q.minimumOrderDoses)&&q.minimumOrderDoses>0&&(q.effectiveDate===null||validPolicyDate(q.effectiveDate))&&(q.validThrough===null||validPolicyDate(q.validThrough))).map(q=>({id:q.id,product:q.product,vendor:q.vendor,costPerDose:q.costPerDose,minimumOrderDoses:q.minimumOrderDoses,sourceLabel:q.sourceLabel,receivedAt:q.receivedAt,effectiveDate:q.effectiveDate,validThrough:q.validThrough}));
 return {status:'supplier-quote-evidence-only',product,quotes,truncated:data.truncated===true,patientQuoteReady:false,applyAutomatically:false,orderingAllowed:false};
}
export function quoteDateStatus(q,serviceDate){
 if(!validPolicyDate(serviceDate))return 'Planned date not selected';
 if(!validPolicyDate(q.effectiveDate)||!validPolicyDate(q.validThrough))return 'Validity not documented';
 if(q.effectiveDate>q.validThrough||q.effectiveDate>serviceDate||q.validThrough<serviceDate)return 'Outside quote validity';
 return 'Date range matches; verify package and terms';
}
