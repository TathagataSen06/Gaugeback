function reviewColumns(text,exercise=false,kind='Local CSV'){
 const table=GB.table(text);
 if(table.headers.some(h=>['error_min_um','error_max_um','margin_um'].includes(h)))return profileDialog(text);
 if(table.headers.some(h=>['unit','units','characteristic'].includes(h)))throw Error('Use the profile template for unit or characteristic columns. Do not discard row-specific settings.');
 const guess=readiness.propose({...table,headers:table.headers.map(h=>h.replace(/(^|[^a-z])(in|inches|inch)(?=[^a-z]|$)/gi,'$1mm'))});
 let result=null;
 const options=i=>table.headers.map((name,j)=>`<option value="${j}" ${guess[i]===j?'selected':''}>${j+1}. ${esc(name.slice(0,65)||'(no heading)')}</option>`).join('');
 popup(exercise?'Practice import':'Match inspection columns',`
 <div class="validation-hero"><div><strong>${num(table.rows.length)}</strong> records</div><div><strong>${table.headers.length}</strong> columns</div><span>${exercise?'Synthetic example':esc(kind)}</span></div>
 <p>${exercise?'Try a six-reading example with two missing gauge IDs and two extra columns. ':''}Check each proposed match. Use individual accepted measurements and absolute limits for one characteristic. The workspace and its exports use millimetres. Inch values convert at exactly 25.4 mm per inch.</p>
 <div class="format"><label for="unitChoice">Reading and limits</label><select id="unitChoice"><option value="mm">Millimetres</option><option value="in">Inches</option></select></div>
 <div id="columns">${readiness.names.map((name,i)=>`<label>${name.replace(' (mm)','')}<select data-column="${i}"><option value="-1">Choose column</option>${[3,4].includes(i)?'<option value="-2">Absent</option>':''}${options(i)}</select></label>`).join('')}</div>
 <div class="format"><label for="dateStyle">Date format</label><select id="dateStyle"><option value="iso">YYYY-MM-DD</option><option value="dmy" ${exercise?'selected':''}>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option></select></div>
 <div class="pilot-end"><span id="matched"></span><button class="btn primary" id="validateFile">Check all records</button></div>
 <section id="feedback" aria-live="polite"></section>
 <div class="pilot-end"><button class="link more" data-action="import">Choose another file</button>
 ${dirty?'<button class="btn" data-action="save">Save current case</button>':''}</div>`,true);
 const feedback=$('#feedback'),fields=$$('[data-column]'),format=$('#dateStyle');
 const mapping=()=>fields.map(f=>Number(f.value));
 function clear(){
  result=null;feedback.replaceChildren();
  const picked=mapping(),used=new Set(picked.filter(n=>n>=0));
  $('#matched').textContent=(picked.filter(n=>n!==-1).length)+' of 8 fields set · '+(table.headers.length-used.size)+' unused columns';
 }
 fields.forEach(f=>f.onchange=clear);format.onchange=clear;const unit=$('#unitChoice');unit.onchange=clear;clear();
 $('#validateFile').onclick=()=>{
  clear();
  try{result=readiness.check(profiles.convert(table,mapping(),unit.value),mapping(),format.value)}
  catch(e){feedback.innerHTML=`<p class="issue">${esc(e.message)}</p>`;feedback.scrollIntoView({block:'nearest'});return}
  const d=result;
  if(d.block){
    feedback.innerHTML=`<div class="issue"><h3>${d.bad?num(d.bad)+' of '+num(d.total)+' records need attention':'Check the file'}</h3>
     <p>${esc(d.block)}</p>${d.errors.length?'<small>Record 1 is the first row after the header.</small>':''}
     ${d.errors.map(x=>`<div class="fault"><b>${esc(x.msg)}</b><small>${num(x.count)} affected · Record${x.at.length===1?'':'s'} ${x.at.join(', ')}${x.count>x.at.length?' and more':''}</small></div>`).join('')}</div>`
  }else{
   feedback.innerHTML=`<div class="preflight">
    <h3>${num(d.total)} records passed the format checks</h3>
    <p>${unit.value==='in'?'Converted from inches to millimetres. ':'Millimetres. '}First reading · ${GB.mm(GB.parseCSV(d.csv)[0].v)} mm</p>
    <p>${date(d.dates.from,true)} – ${date(d.dates.to,true)}</p>
    <div class="counts">${[[d.gaugeCount,'Known gauges'],[d.missing,'Missing IDs'],[d.open,'Sheets to check']].map(([n,name])=>`<div><strong>${num(n)}</strong>${name}</div>`).join('')}</div>
    <p>${d.excluded?num(d.excluded)+' unused column'+(d.excluded===1?' is':'s are')+' excluded. ':''}${d.gaugeCount?'':'No gauge IDs were supplied. Choose the target manually and check source sheets. '}${d.missing?'Blank IDs stay unlinked until you verify the sheet. ':''}Verify the dates, units and scope before replacing your current case.</p>
    <div class="end"><button class="btn" id="summaryFile">Save counts only</button><button class="btn primary" id="applyImport">${exercise?'Open practice case':'Open checked case'}</button></div></div>`;
   $('#summaryFile').onclick=()=>save('Gaugeback-format-check.txt',readiness.summary(d,exercise));
   $('#applyImport').onclick=()=>{
    if(result!==d||!d.csv)return;
    load(d.csv,exercise?'Practice · CSV':unit.value==='in'?'Inches converted to mm':'Local inspection data');
    window.scrollTo(0,0);toast((exercise?'Practice · ':'')+num(d.total)+' readings loaded. Verify the gauge and error range.')
   };
  }
  feedback.scrollIntoView({block:'nearest'})
 };
}
