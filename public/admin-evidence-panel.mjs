import {administrationCandidates,administrationScope} from '../shared/admin-evidence.mjs';
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderAdministrationEvidence(template,state){
 if(!administrationCandidates(template).length)return '';
 const scope=administrationScope(template,state);
 if(!scope)return '<p class="helper">Enter a valid planned service date in the selected coverage year to look up Hawaiʻi administration fees.</p>';
 const lookup=state.adminLookup||{},code=scope.codes.includes(lookup.code)?lookup.code:'',qp=lookup.qp===true;
 const result=lookup.code===code&&lookup.year===scope.year&&lookup.qp===qp?lookup.result:null;
 return `<section><h3>Hawaiʻi Medicare administration allowance</h3><p class="helper">${h(scope.year)} · Hawaiʻi · Office (nonfacility) · Unmodified code, per service. This reference does not establish the selected plan’s contracted rate.</p>
 <label>Performed administration CPT (verify technique)<select id="staff-admin-code" data-year="${h(scope.year)}"><option value="">Select administration code</option>${scope.codes.map(c=>`<option value="${h(c)}" ${c===code?'selected':''}>${h(c)}</option>`).join('')}</select></label>
 <label>Medicare conversion factor<select id="staff-admin-qp"><option value="false" ${qp?'':'selected'}>Non-QP</option><option value="true" ${qp?'selected':''}>Qualifying APM participant (QP) — verify status</option></select></label>
 <button class="button secondary" data-action="staff-load-admin" ${lookup.busy||!code?'disabled':''}>Find administration allowance</button>
 ${lookup.error?'<p class="notice amber">Administration evidence unavailable. No other year was substituted.</p>':''}
 ${result?`<p><strong>${h(result.code)} · ${h(result.year)} · ${qp?'QP':'Non-QP'}: ${result.allowedPerService===null?'Unknown — exact-year fee unavailable':'$'+h(result.allowedPerService.toFixed(2))+' per service'}</strong></p><p class="helper">${h(result.source||'No matching final fee schedule')}</p>`:''}
 <p>Verify the performed procedure, setting, units, modifiers, coverage and QP status. No rate is copied into the cost estimate or financial calculator.</p></section>`;
}
