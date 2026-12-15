// The record is exported at the operator's request. Do not persist the independent
// review, supervisor, certificate or the record itself in the editable GB-1 case.
const paperTrail=(()=>{
 const status=['Not assessed','Open','Recorded in shop system','Not applicable'];
 const controls=['Stock at site','Shipped lots','Rechecks','Customer notification'];
 function prepare(input,scope){
  const {sample,compared,gaps,unresolved}=scope;
  const data={};
  for(const [key,label] of [['reviewer','reviewer alias'],['revision','revision reference'],['certificate','calibration evidence'],['basis','basis for the error and margin'],['notes','open questions and action references']]){
   const s=String(input[key]??'').trim();
   if(!s||s.length>360)throw Error('Enter the '+label+' (up to 360 characters).');
   data[key]=s;
  }
  data.actions=controls.map((name,i)=>{
   const value=input['action'+i];
   if(!status.includes(value))throw Error('Choose an action status.');
   return [name,value];
  });
  if(!['draft','open','checked'].includes(input.stage))throw Error('Choose the review status.');
  if(input.stage==='checked'&&(!compared||gaps||unresolved||!input.checked))throw Error('Compare the archive, resolve missing coverage and confirm the differences before recording the review.');
  if(data.actions.some(([,v])=>v==='Recorded in shop system')&&!input.ref?.trim())throw Error('Add the shop action record reference.');
  data.ref=String(input.ref||'').trim().slice(0,200);
  data.stage=({draft:'Draft',open:'Open questions',checked:'Comparison reviewed'})[input.stage];
  data.mode=sample?'Practice only · no field evidence':'Offline evaluation · operator statements only';
  return data;
 }
 async function digest(buffer){
  if(!globalThis.crypto?.subtle)throw Error('SHA-256 is unavailable in this browser. Use a supported desktop browser.');
  const hash=await globalThis.crypto.subtle.digest('SHA-256',buffer);
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
 }
 return {prepare,controls,status,digest};
})();
if(typeof module==='object'&&module.exports)module.exports=paperTrail;

function snapshotFields(){
 return '<div class="snapshot-fields">'+
 '<label>Reviewer alias<input name="reviewer" maxlength="64" placeholder="Use a shop-approved alias"></label>'+
 '<label>Revision reference<input name="revision" maxlength="64" placeholder="Case and revision"></label>'+
 '<label>Calibration evidence<input name="certificate" maxlength="180" placeholder="Report reference, point and range"></label>'+
 '<label>Error and margin basis<input name="basis" maxlength="240" placeholder="Decision rule and source"></label></div>'+
 '<h3>Follow-up status</h3><p>Copy the current status from the shop’s controlled records. This tool issues no instructions or notices.</p>'+
 '<div class="snapshot-fields">'+paperTrail.controls.map((name,i)=>'<label>'+name+'<select name="action'+i+'">'+paperTrail.status.map(x=>'<option>'+x+'</option>').join('')+'</select></label>').join('')+'</div>'+
 '<label>Action references, including relevant lots<input name="ref" maxlength="200" placeholder="Required for actions recorded in the shop system"></label>'+
 '<label>Open questions, findings and next steps<textarea rows="3" name="notes" maxlength="360" placeholder="Identify disputed readings and explain any changes."></textarea></label>'+
 '<label>Review status<select name="stage"><option value="draft">Draft</option><option value="open">Open questions</option><option value="checked">Comparison reviewed</option></select></label>'+
 '<label class="tick"><input type="checkbox" name="confirmed"><span>I checked all differences against the evidence and recorded my findings.</span></label>'+
 '<button type="button" class="btn primary" id="makeSnapshot">Save review record · HTML</button><div id="snapState" role="status"></div>';
}
function snapshotPanel(){
 return '<details id="snapshot"><summary>Save a review record with evidence and actions</summary>'+
 '<p><b>{{usage}}</b> Record what happened. The file contains reading IDs, notes and gauge history. Keep it on the approved device. Closing this panel’s dialog discards its entries.</p>'+
 snapshotFields()+'</details>';
}
function hookSnapshot(res=null,sample=true){
 const box=$('#snapshot'),button=$('#makeSnapshot'),state=$('#snapState');
 let revision=0;
 const clear=()=>{revision++;state.replaceChildren()};
 const scope=box.closest('form')||box;
 scope.addEventListener('input',clear);
 button.onclick=async()=>{
  const rev=++revision;
  state.textContent='';button.disabled=true;
  try{
   const data=Object.fromEntries([...box.querySelectorAll('[name]')].map(el=>[el.name,el.type==='checkbox'?el.checked:el.value]));
   const s=res?.summary;
   const record=paperTrail.prepare({...data,checked:data.confirmed},{sample,compared:s?.compared,gaps:r.counts.gap,unresolved:s?.unresolved});
   const times=res?Object.fromEntries(new FormData($('#timeForm'))):{};
   const summary=res?comparison.aggregate(res,times,sample)+(sample?'':pilotRecord(times,s)):'No archived review compared. Coverage remains unverified.';
   const diff=res?.details.filter(d=>!d.reason.startsWith('agree'))||[];
   const tr=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
   const date=new Date().toISOString();
   const appendix='<h2>Reviewer record · '+esc(record.stage)+'</h2><p>'+esc(record.mode)+' · '+date+'</p>'+
    '<table><tbody>'+[['Reviewer alias',record.reviewer],['Revision',record.revision],['Calibration evidence',record.certificate],['Error and margin basis',record.basis],...record.actions,['Action references',record.ref||'None entered'],['Findings',record.notes],['Difference check',data.confirmed&&res?'Reported by reviewer':'Unconfirmed']].map(tr).join('')+'</tbody></table>'+
    '<h2>Scope and comparison</h2><p style="white-space:pre-wrap">'+esc(summary)+'</p>'+
    (diff.length?'<table><thead>'+tr(['ID','Archive','Replay','Issue'])+'</thead><tbody>'+diff.map(x=>tr([x.id,x.review,x.replay,comparison.reasons[x.reason]])).join('')+'</tbody></table>':'')+
    '<p>Statuses and names are operator statements. This file grants no approval or authority to release product. The independent decision and formal sign-off remain with the shop.</p>';
   const html=report().replace('<h2>Engineering review</h2>',()=>appendix+'<h2>Shop review reference</h2>');
   const bytes=new TextEncoder().encode(html);
   const hash=await paperTrail.digest(bytes);
   if(!button.isConnected||!modal.open||rev!==revision)return;
   save('Gaugeback-record-'+hash.slice(0,12)+'.html',html,'text/html');
   state.innerHTML='<p>Store this SHA-256 separately with the controlled record. Recheck it under Export report → Verify a saved record.</p><code>'+hash+'</code><p>Changes can be detected with that trusted copy. This file is editable and has no identity signature.</p>';
  }catch(e){if(state.isConnected)state.textContent=e.message}
  finally{button.disabled=false}
 };
}
function checkSnapshot(){
 popup('Verify a saved record','<p>{{usage}} Compare with the full SHA-256 recorded separately when you saved the report. The file is read as bytes and never executed.</p>'+
  '<label>Expected SHA-256<input type="text" id="recordHash" maxlength="64" autocomplete="off"></label><label>Saved HTML record<input id="recordFile" type="file" accept=".html"></label>'+
  '<button class="btn" id="verifyRecord">Check saved copy</button><p id="recordStatus" role="status"></p>');
 const result=$('#recordStatus'),field=$('#recordHash'),file=$('#recordFile');
 let revision=0;
 field.oninput=file.onchange=()=>{revision++;result.textContent=''};
 $('#verifyRecord').onclick=async()=>{
  const item=file.files[0],expected=field.value.trim().toLowerCase(),rev=++revision;
  try{
   if(!item||item.size>100000000||!/\.html$/i.test(item.name)||!/^[a-f0-9]{64}$/.test(expected))throw Error('Choose an HTML file up to 100 MB and enter a full 64-character checksum.');
   result.textContent='Checking…';
   const hash=await paperTrail.digest(await item.arrayBuffer());
   if(rev===revision)result.textContent=hash===expected?'Match. The bytes agree with your reference. Reviewer identity is unverified.':'Mismatch. Check the original record before continuing.';
  }catch(e){if(rev===revision)result.textContent=e.message}
 };
}
function snapshotDialog(){
 popup('Capture this review','<p>For a record with the archive differences, start from Compare IDs and save it inside the results. This record captures the current standard case only.</p>'+snapshotPanel(),true);
 $('#snapshot').open=true;
 hookSnapshot(null,/*SAMPLE_MODE*/isClosures()||demo()||rings()||source==='Practice · CSV');
}
