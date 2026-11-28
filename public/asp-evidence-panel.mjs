const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderAspEvidence(template,state){
 const codes=(template?.codes||[]).filter(c=>/^[JQ][0-9]{4}$/.test(c));
 if(!codes.length)return '';
 const date=state.serviceDateSource==='entered'?state.serviceDate:'';
 if(!/^20[0-9]{2}-(0[1-9]|1[0-2])-[0-9]{2}$/.test(date)||Number(date.slice(0,4))!==Number(state.year))return '<p class="helper">Enter the planned service date in the selected coverage year to look up Medicare ASP.</p>';
 const quarter=date.slice(0,4)+'Q'+Math.ceil(Number(date.slice(5,7))/3),lookup=state.aspLookup||{},r=lookup.quarter===quarter&&codes.includes(lookup.code)?lookup.result:null;
 return '<section><h3>Medicare drug reimbursement evidence</h3><p class="helper">Published ASP payment limit for '+h(quarter)+' only. Not a contracted plan rate or patient quote.</p><label>Candidate HCPCS<select id="staff-asp-code" data-quarter="'+h(quarter)+'">'+codes.map(c=>'<option '+(lookup.code===c?'selected ':'')+'value="'+h(c)+'">'+h(c)+'</option>').join('')+'</select></label><button class="button secondary" data-action="staff-load-asp" '+(lookup.busy?'disabled':'')+'>Find Medicare ASP</button>'+(lookup.error?'<p class="notice amber">Reimbursement evidence unavailable.</p>':'')+(r?'<p><strong>'+h(r.code)+' · '+h(r.quarter)+': '+(r.paymentLimitPerBillingUnit===null?'Unknown':'$'+h(r.paymentLimitPerBillingUnit)+' per billing unit')+'</strong></p><p class="helper">'+h(r.source)+'</p>':'')+'<p>Historical billing units, administration reimbursement and coverage are unverified. Do not multiply by dose or compare directly with supplier cost per dose. Financial clearance remains blocked.</p></section>';
}
