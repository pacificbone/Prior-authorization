import {financialScenario} from '../shared/financial-clearance.mjs';
const choices=[0,500,1000,2000,5000,10000,18000,20500,30000,50000,100000,200000];
const fields=[['drugAllowed','Drug allowed',30000],['administrationAllowed','Administration allowed',5000],['acquisitionCost','Acquisition cost',20500],['directCost','Direct expenses',2000],['expectedUncollected','Expected uncollected',1000]];
export function renderFinancialCalculator(){
 return '<details id="synthetic-financial-calculator"><summary>Adjust fictional medication economics</summary><p>Training only. Fixed fictional dollar choices; no actual patient or contract data. Allowed amounts include patient share.</p><label>Supply route<select data-financial-field="route"><option value="buy-and-bill">Buy-and-bill</option><option value="specialty-pharmacy">Specialty pharmacy</option></select></label>'+fields.map(([key,label,initial])=>'<label>'+label+'<select data-financial-field="'+key+'">'+choices.map(v=>'<option value="'+v+'"'+(v===initial?' selected':'')+'>$'+(v/100).toFixed(2)+'</option>').join('')+'</select></label>').join('')+'<p><strong>Modeled contribution: </strong><output data-financial-result>$115.00</output></p><p data-financial-warning>Illustrative only; financial clearance and ordering blocked.</p></details>';
}
export function updateFinancialCalculator(root){
 const input={};
 for(const el of root.querySelectorAll('[data-financial-field]')){
 const key=el.dataset.financialField;
 if(key==='route')input.route=el.value;
 else if(fields.some(f=>f[0]===key))input[key]=choices.includes(Number(el.value))?Number(el.value):null;
 }
 const specialty=input.route==='specialty-pharmacy';
 for(const key of ['drugAllowed','acquisitionCost']){
 const el=root.querySelector('[data-financial-field="'+key+'"]');
 if(specialty){el.value='0';input[key]=0;}el.disabled=specialty;
 }
 const r=financialScenario(input);
 root.querySelector('[data-financial-result]').textContent=r.contribution===null?'Unknown':(r.contribution<0?'-':'')+'$'+(Math.abs(r.contribution)/100).toFixed(2);
 root.querySelector('[data-financial-warning]').textContent=[...r.blockers,'Illustrative only; financial clearance and ordering blocked.'].join(' ');
}
