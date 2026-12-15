// Separate from the one-gauge workspace. Keep every reviewed row's assumptions in its export.
const profiles=(gb=>{
 const fields=['id','date','lot','gauge','sheet','characteristic','unit','reading','lower','upper','error_min_um','error_max_um','margin_um'];
 const sample=gb.csv([fields,
  ['C003','2026-11-02','Lot A','MC-07','QC-10','Diameter','mm','27.968','27.950','28.050','0','25','2'],
  ['C042','2026-11-03','Lot B','MC-07','QC-16','Diameter','mm','27.974','27.950','28.050','0','12','2'],
  ['H003','2026-11-02','Lot A','MC-07','QC-10','Height','in','0.501','0.500','0.505','0','25','2'],
  ['H042','2026-11-03','Lot B','MC-07','QC-16','Height','in','0.503','0.500','0.505','-10','5','2'],
  ['H049','2026-11-03','Lot B','','QC-18','Height','in','0.502','0.500','0.505','0','25','2']
 ]);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 function dimension(s,unit,at='Measurement'){
  if(unit==='mm')return gb.nm(s,at);
  check(unit==='in',at+' needs unit mm or in.');
  check(typeof s==='string'&&/^(0|[1-9]\d{0,5})(\.\d{1,9})?$/.test(s),at+' needs nonnegative decimal inches.');
  const [whole,fraction='']=s.split('.');
  const scaled=BigInt(whole+fraction)*25400000n,denominator=10n**BigInt(fraction.length);
  check(scaled%denominator===0n,at+' cannot be represented in whole nanometres. No rounding was applied.');
  const result=Number(scaled/denominator);
  check(result<1e13,at+' exceeds the measurement range.');
  return result;
 }
 function convert(table,map,unit){
  check(['mm','in'].includes(unit),'Choose the reading unit.');
  const cols=map.slice(5);
  for(const j of cols){
   const header=table.headers[j]||'';
   const inches=/(^|[^a-z])(in|inch|inches)($|[^a-z])|["″]/i.test(header),metric=/(^|[^a-z])(mm|millimet[er]+s?)($|[^a-z])/i.test(header);
   check(!(unit==='in'?metric:inches),'Check the column headings against the selected unit. Use profile review for mixed units.');
  }
  if(unit==='mm')return table;
  check(new Set(cols).size===3&&cols.every(j=>j>=0),'Match three distinct measurement columns first.');
  return {headers:table.headers,rows:table.rows.map((row,i)=>{
   check(row.length===table.headers.length,'Record '+(i+1)+' has the wrong number of columns.');
   const converted=[...row];
   for(const j of cols)converted[j]=gb.mm(dimension(row[j],unit,'Record '+(i+1)+' · '+table.headers[j]));
   return converted;
  })};
 }
 function bound(s,at){
  check(/^[+-]?(0|[1-9]\d{0,3})(\.\d{1,3})?$/.test(s),at+'enter error bounds and margin in µm with up to three decimals.');
  const [w,f='']=s.replace(/^[-+]/,'').split('.');
  const n=Number(w)*1000+Number(f.padEnd(3,'0'));
  check(n<=1000000,at+'maximum absolute bound is 1,000 µm.');
  return s.startsWith('-')?-n:n;
 }
 function review(text){
  const {headers,rows}=gb.table(text);
  check(rows.length<=1000,'Use up to 1,000 readings per profile.');
  check(headers.length===fields.length&&fields.every(k=>headers.includes(k)),'Use the 13 profile template headings exactly, with no extra columns.');
  const order=fields.map(k=>headers.indexOf(k));
  const aggregates=new Map(),seen=new Set(),output=[[...fields,'scenario_low_mm','scenario_high_mm','status']];
  const records=rows.map((source,i)=>{
   const at='Record '+(i+1)+' · ';
   check(source.length===fields.length,at+'check the column count.');
   const raw=order.map(j=>source[j]);
   const [id,date,lot,gauge,sheet,feature,unit,reading,lower,upper,a,b,m]=raw;
   check([id,lot,feature].every(gb.validId)&&(!gauge||gb.validId(gauge))&&(!sheet||gb.validId(sheet))&&(gauge||sheet),at+'check identifiers and include a gauge or sheet.');
   check(gb.validDate(date),at+'use a valid YYYY-MM-DD date.');
   check(!seen.has(id),at+'use one unique reading ID across all characteristics.');seen.add(id);
   check(!/^(?:go|no[- ]?go|pass|fail|yes|no|ok|ng)$/i.test(reading),at+'go/no-go and pass/fail results cannot be evaluated numerically.');
   const [v,l,h]=[reading,lower,upper].map(s=>dimension(s,unit,at+'reading or limit'));
   check(h>l&&v>=l&&v<=h,at+'use accepted readings and ordered inclusive limits.');
   const [lo,hi,margin]=[a,b,m].map(s=>bound(s,at));
   check(lo<=hi&&margin>=0,at+'order the signed error bounds and use a nonnegative margin.');
   const interval=gauge?gb.interval({v,l,h},lo-margin,hi+margin):null;
   const status=interval?(interval.hit?'flag':'stable'):'gap';
   if(!aggregates.has(feature))aggregates.set(feature,{feature,flag:0,stable:0,gap:0});
   aggregates.get(feature)[status]++;
   const min=interval?gb.mm(interval.min):'',max=interval?gb.mm(interval.max):'';
   output.push([...raw,min,max,status]);
   return {id,date,feature,gauge,reading,unit,min,max,status};
  });
  return {records,groups:[...aggregates.values()],csv:gb.csv(output)};
 }
 return {fields,sample,review,dimension,convert};
})(typeof module==='object'&&module.exports?require('./engine'):GB);
if(typeof module==='object'&&module.exports)module.exports=profiles;

function profileDialog(text){
 popup('Profile review', '<p><b>{{usage}}</b> Test several characteristics together. Each reading has its own signed error bounds and margin in µm. For changes by date or position, supply the applicable bounds on each row. No error history is inferred.</p>'+
 '<div class="profile-buttons"><button class="btn primary" id="pSample">Try cap diameter and height</button><button class="btn" id="pTemplate">Get profile CSV</button><button class="btn" id="pChoose">Open CSV or Excel</button><input type="file" id="pInput" accept=".csv,.xlsx" hidden></div>'+
 '<details class="profile-help"><summary>File format and limits</summary><p>All rows are included. Select the intended instruments and dates before import. Use up to 1,000 accepted readings with unique IDs, ISO dates and units mm or in. Use exact decimal values representable in whole nanometres. One inch equals 25.4 mm. A positive error means the gauge read high. Leave unknown gauge IDs blank with a sheet reference.</p><code>'+profiles.fields.join(', ')+'</code></details>'+
 '<p>This separate calculation leaves the main case untouched. Save the results before closing. A flag needs qualified review.</p><div id="pResult" aria-live="polite"></div>',true);
 const dest=$('#pResult'),input=$('#pInput'),alertBox=modal.querySelector('.error');
 let request=0;
 function reset(){request++;dest.replaceChildren();alertBox.textContent=''}
 function show(csv,exercise=false){
  reset();
  try{
   const d=profiles.review(csv);
   dest.innerHTML='<h3>'+(exercise?'Synthetic cap exercise · separate assumptions':'File review')+' · '+d.records.length+' readings</h3>'+
   '<div class="profile-table" tabindex="0" role="region" aria-label="Totals by characteristic"><table><thead><tr><th>Characteristic</th><th>Flagged</th><th>Unchanged</th><th>Unlinked</th></tr></thead><tbody>'+
   d.groups.map(g=>'<tr><td>'+esc(g.feature)+'</td><td>'+g.flag+'</td><td>'+g.stable+'</td><td>'+g.gap+'</td></tr>').join('')+'</tbody></table></div>'+
   '<div class="profile-table" tabindex="0" role="region" aria-label="Readings"><table><thead><tr><th>ID</th><th>Characteristic</th><th>Gauge</th><th>Recorded</th><th>Range in mm</th><th>Result</th></tr></thead><tbody>'+
   d.records.map(x=>'<tr><td>'+esc(x.id)+'</td><td>'+esc(x.feature)+'</td><td>'+esc(x.gauge||'Unknown')+'</td><td>'+esc(x.reading+' '+x.unit)+'</td><td>'+(x.min?x.min+' – '+x.max:'—')+'</td><td>'+chip(x.status)+'</td></tr>').join('')+'</tbody></table></div>'+
   '<button class="btn primary" id="pExport">Save all rows and assumptions · CSV</button><p>Includes identifiers. Keep the file on this device.</p>';
   for(const table of dest.querySelectorAll('table')){
    const names=[...table.querySelectorAll('th')].map(h=>h.textContent);
    for(const cell of table.querySelectorAll('td'))cell.dataset.name=names[cell.cellIndex];
   }
   $('#pExport').onclick=()=>save(exercise?'Gaugeback-synthetic-profile.csv':'Gaugeback-profile-results.csv',d.csv,'text/csv');
   dest.scrollIntoView({block:'nearest'});
  }catch(e){error(e)}
 }
 $('#pSample').onclick=()=>show(profiles.sample,true);
 $('#pTemplate').onclick=()=>save('Gaugeback-synthetic-cap-profile.csv',profiles.sample,'text/csv');
 $('#pChoose').onclick=()=>input.click();
 input.onchange=async()=>{
  const file=input.files[0];input.value='';if(!file)return;
  reset();const token=request;
  try{
   if(file.size>8000000||!/\.(xlsx|csv)$/i.test(file.name))throw Error('Choose a CSV or XLSX file under 8 MB.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!dest.isConnected||!modal.open||token!==request)return;
   if(/\.csv$/i.test(file.name))return show(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   const book=inspectionWorkbook(bytes,window.fflate,DOMParser);
   dest.textContent='Choose a worksheet';
   book.names.forEach((name,i)=>{
    const b=document.createElement('button');b.className='choice';b.textContent=name;
    b.onclick=()=>{try{show(GB.csv(book.read(i)))}catch(e){error(e)}};
    dest.append(b);
   });
  }catch(e){if(dest.isConnected&&modal.open&&token===request)error(e)}
 };
 if(text)show(text);
}
