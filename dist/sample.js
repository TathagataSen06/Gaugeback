/* All calculations use integer nanometres. One record = one measurement.
   Input contract: an accepted numeric reading, single characteristic, inclusive limits. */
const GB=(()=>{
 const columns=['id','date','lot','gauge','sheet','reading_mm','lower_mm','upper_mm'];
 const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
 const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const validId=s=>typeof s==='string'&&/^[\p{L}0-9][\p{L}\p{N} ._/()#-]{0,63}$/u.test(s);
 function nm(s,loc='Value'){
   assert(typeof s==='string'&&/^(?:0|[1-9]\d{0,6})(?:\.\d{1,6})?$/.test(s),loc+' needs a nonnegative measurement in mm, with up to 6 decimal places.');
   let [i,f='']=s.split('.');return Number(i)*1e6+Number(f.padEnd(6,'0'));
 }
 const mm=x=>(x/1e6).toFixed(6).replace(/(\.\d{3}\d*?)0+$/,'$1');
 function table(data){
   assert(typeof data==='string'&&data.length>0&&data.length<=8000000,'Choose a nonempty CSV under 8 MB.');
   const text=data.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
   let rows=[],row=[],cur='',state=0;
   for(let i=0;i<=text.length;i++){
    const c=text[i]??'\n';
    if(state===1){
     if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else state=2}
     else cur+=c;
    }else if(c===','||c==='\n'){
     row.push(cur.trim());cur='';state=0;
     assert(row.length<=50,'Unexpected number of columns.');
     if(c==='\n'){if(row.length>1||row[0])rows.push(row);row=[]}
    }else if(c==='"'&&!cur&&!state)state=1;
    else {assert(c!=='"'&&(state!==2||/\s/.test(c)),'Invalid CSV quoting. Check record '+(rows.length+1)+'.');cur+=c}
    assert(rows.length<=50001,'Maximum 50,000 records per file.');
   }
   assert(state!==1,'Unclosed quote in CSV.');
   assert(rows.length>=2,'Include a header and at least one reading.');
   const headers=rows.shift().map(h=>h.toLowerCase());
   assert(new Set(headers).size===headers.length,'Remove duplicate column headings.');
   return {headers,rows}
 }
 function parseCSV(data){
   const {headers,rows}=table(data);
   const missing=columns.filter(k=>!headers.includes(k));
   assert(!missing.length,'Missing columns: '+missing.join(', ')+'. Use the CSV template.');
   const indices=columns.map(k=>headers.indexOf(k)),seen=new Set();
   const items=rows.map((r,i)=>{
    const where='Record '+(i+1)+' · ';
    assert(r.length===headers.length,where+'column count differs from the header.');
    let [id,date,lot,gauge,sheet,reading,lo,hi]=indices.map(j=>r[j]);
    assert(validId(id)&&validId(lot)&&(!gauge||validId(gauge))&&(!sheet||validId(sheet)),where+'invalid identifier. Start with a letter or digit and use 64 characters or fewer.');
    assert(!seen.has(id),where+'duplicate ID '+id+'.');seen.add(id);
    assert(validDate(date),where+'enter the date as YYYY-MM-DD.');
    assert(gauge||sheet,where+'a missing gauge needs a sheet ID.');
    let v=nm(reading,where+'reading_mm'),l=nm(lo,where+'lower_mm'),h=nm(hi,where+'upper_mm');
    assert(h>l,where+'upper limit must exceed lower limit.');
    assert(v>=l&&v<=h,where+'only accepted readings within both limits are supported.');
    return {id,date,lot,gauge,sheet,v,l,h,index:i};
   });
   assert(new Set(items.map(r=>r.gauge).filter(Boolean)).size<=250,'Split this file into groups of at most 250 gauges.');
   return items;
 }
 function inspectionCSV(data){
    const records=parseCSV(data);
    // Validated IDs, decimal measurements and ISO dates cannot include delimiters.
    return [columns.join(','),...records.map(x=>[x.id,x.date,x.lot,x.gauge,x.sheet,mm(x.v),mm(x.l),mm(x.h)].join(','))].join('\n');
 }
 function dates(rows){
   let from=rows[0].date,to=from;
   for(let r of rows){if(r.date<from)from=r.date;if(r.date>to)to=r.date}
   return {from,to};
 }
 function validate(c){
  assert(validDate(c.from)&&validDate(c.to)&&c.from<=c.to,'Select a valid, ordered date range.');
  assert(validId(c.gauge),'Select a valid target gauge ID.');
  assert(Number.isInteger(c.err)&&Math.abs(c.err)<=1000000&&Number.isInteger(c.margin)&&c.margin>=0&&c.margin<=1000000,'Enter an error and margin up to 1000 µm with at most three decimal places.');
  assert(typeof c.drift==='boolean','Invalid error mode.');
 }
 function band(c){
  const {err,margin,drift}=c;
  return [(drift?Math.min(0,err):err)-margin,(drift?Math.max(0,err):err)+margin];
 }
 const byHits=(x,y)=>y.hits-x.hits||y.rows.length-x.rows.length||(x.id<y.id?-1:x.id>y.id?1:0);
 // Shared interval check, including public observations that lack an instrument ID.
 function interval(r,a,b){
   const min=r.v-b,max=r.v-a;
   return {min,max,hit:min<r.l||max>r.h};
 }
 function replay(rows,c,links=new Map()){
  validate(c);
  let [a,b]=band(c),counts={flag:0,gap:0,stable:0,out:0},lots=new Map(),sheets=new Map(),support=new Map(),results=[],visible=[];
  for(const r of rows){
   const gauge=r.gauge||links.get(r.sheet)||'',inDate=r.date>=c.from&&r.date<=c.to;
   if(inDate&&gauge){
    if(!support.has(r.lot))support.set(r.lot,{n:0,target:0});
    let g=support.get(r.lot);g.n++;g.target+=Number(gauge===c.gauge);
   }
   const {min,max,hit}=interval(r,a,b);
   const status=!inDate||gauge&&gauge!==c.gauge?'out':!gauge?'gap':hit?'flag':'stable';
   const x={...r,effective:gauge,min,max,hit,status,inDate};
   counts[status]++;results.push(x);
   if(status==='out')continue;
   visible.push(x);
   if(!lots.has(r.lot))lots.set(r.lot,[]);
   lots.get(r.lot).push(x);
   if(status==='gap'){
    if(!sheets.has(r.sheet))sheets.set(r.sheet,{id:r.sheet,rows:[],hits:0,lots:new Set()});
    const s=sheets.get(r.sheet);s.rows.push(x);s.hits+=Number(hit);s.lots.add(r.lot);
   }
  }
  // Smoothing keeps unseen instruments and unseen lots in contention. This is
  // a retrieval priority, never a probability, classification or imputed ID.
  for(const t of sheets.values()){
   t.priority=0;
   for(const x of t.rows)if(x.hit){
    const g=support.get(x.lot)||{n:0,target:0};
    t.priority+=(g.target+1)/(g.n+2);
   }
  }
  const tasks=[...sheets.values()].sort((x,y)=>y.priority-x.priority||byHits(x,y));
  return {counts,lots,results,visible,tasks,a,b};
 }
 function fleet(rows,c,links=new Map()){
   validate(c);
   const ids=new Set([c.gauge,...rows.map(r=>r.gauge).filter(Boolean),...links.values()]);
   const groups=new Map([...ids].map(g=>[g,{gauge:g,n:0,flag:0,lots:new Set(),plus:Infinity,minus:Infinity}]));
   const [a,b]=band(c);
   for(let r of rows){
     if(r.date<c.from||r.date>c.to)continue;
     let g=groups.get(r.gauge||links.get(r.sheet));if(!g)continue;
     g.n++;g.lots.add(r.lot);g.flag+=Number(r.v-b<r.l||r.v-a>r.h);
     g.plus=Math.min(g.plus,r.v-r.l); g.minus=Math.min(g.minus,r.h-r.v);
   }
   return [...groups.values()].sort((a,b)=>b.flag-a.flag||b.n-a.n||a.gauge.localeCompare(b.gauge));
 }
 function csv(table){return table.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')}
 function output(r,c){
   return csv([[...columns,'effective_gauge','target','from','to','error_um','margin_um','include_zero','classification','scenario_min_mm','scenario_max_mm','if_target_crosses_limit'],...r.results.map(x=>[x.id,x.date,x.lot,x.gauge,x.sheet,mm(x.v),mm(x.l),mm(x.h),x.effective,c.gauge,c.from,c.to,c.err/1000,c.margin/1000,c.drift,x.status,...(x.status==='out'?['','','']:[mm(x.min),mm(x.max),x.hit])])]);
 }
 function history(events,rows){
   assert(Array.isArray(events)&&events.length<=10000,'Invalid case history.');
   const original=new Set(rows.filter(r=>!r.gauge).map(r=>r.sheet)),links=new Map();
   for(let e of events){
    assert(original.has(e.sheet)&&(validId(e.gauge)||e.gauge==='')&&typeof e.note==='string'&&e.note.trim().length>=3&&e.note.length<=240&&typeof e.time==='string'&&e.time.length===24&&Number.isFinite(Date.parse(e.time)),'Invalid sheet update.');
    if(e.gauge)links.set(e.sheet,e.gauge);else links.delete(e.sheet);
   }
   return links;
 }
 // Hold out whole sheets in five folds, ordered by first occurrence.
 // Support for the target is recomputed from the remaining sheets in each fold.
 function drill(rows,c){
   validate(c);
   const groups=new Map();
   for(const x of rows){
    if(!x.sheet)continue;
    if(!groups.has(x.sheet))groups.set(x.sheet,{gauge:x.gauge,complete:true});
    const g=groups.get(x.sheet);
    if(!x.gauge||x.gauge!==g.gauge)g.complete=false;
   }
   const window=rows.filter(x=>x.date>=c.from&&x.date<=c.to);
   const original=window.filter(x=>x.sheet&&groups.get(x.sheet).complete);
   const ids=[...new Set(original.map(x=>x.sheet))];
   const folds=Math.min(5,Math.max(1,Math.floor(ids.length/4)));
   const foldOf=new Map(ids.map((id,i)=>[id,i%folds]));
   const labels=new Map();
   for(let x of replay(original,c).visible)if(x.status==='flag')labels.set(x.sheet,(labels.get(x.sheet)||0)+1);
   const total=[...labels.values()].reduce((a,b)=>a+b,0),runs=[];
   for(let fold=0;fold<folds;fold++){
    const masked=original.map(x=>foldOf.get(x.sheet)===fold?{...x,gauge:''}:x);
    const ranked=replay(masked,c).tasks;
    const fileOrder=[...ranked].sort((a,b)=>a.rows[0].index-b.rows[0].index);
    const simple=[...ranked].sort(byHits);
    const sum=t=>labels.get(t.id)||0;
    const foldTotal=ranked.reduce((v,t)=>v+sum(t),0);
    runs.push({ranked,fileOrder,simple,foldTotal});
   }
   const scores=[];
   for(let pct=5;pct<=100;pct+=5){
    let found=0,baseline=0,naive=0,random=0,opened=0;
    for(const run of runs){
     const k=Math.max(1,Math.ceil(run.ranked.length*pct/100));
     const sum=arr=>arr.slice(0,k).reduce((v,t)=>v+(labels.get(t.id)||0),0);
     opened+=k;found+=sum(run.ranked);baseline+=sum(run.fileOrder);naive+=sum(run.simple);
     random+=run.foldTotal*k/run.ranked.length;
    }
    scores.push({pct,opened,found,baseline,naive,random});
   }
   return {scores:ids.length?scores:[],total,folds,sheets:ids.length,eligible:original.length,excluded:window.length-original.length};
 }
 return {interval,drill,mm,nm,columns,table,inspectionCSV,parseCSV,validDate,validId,dates,band,validate,replay,fleet,csv,output,history};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=GB;

const sampleData=(()=>{
 const headers=GB.columns;
 let seed=7259;
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const gaps=new Map([[9,'TR-882'],[10,'TR-882'],[11,'TR-882'],[48,'TR-889'],[49,'TR-889'],[50,'TR-889'],[51,'TR-889'],[52,'TR-889'],[53,'TR-889'],[113,'TR-904'],[114,'TR-904'],[115,'TR-904'],[172,'TR-915'],[173,'TR-915']]);
 let rows=[headers];
 for(let [ix,gauge] of ['MX-204','MX-118','MX-076'].entries()){
   for(let i=1;i<=[200,100,80][ix];i++){
     let lot=Math.ceil(i/20)+ix*10;
     let delta=Math.round((random()+random()-1)*49);
     if(!ix&&gaps.has(i))delta=[48,50,52,114,172].includes(i)?-39:11;
     const day=String(1+Math.floor((lot-1)%10*2+i%2)).padStart(2,'0');
     rows.push(['S-'+(1000+ix*200+i),'2026-11-'+day,'LT-'+(420+lot),ix===0&&gaps.has(i)?'':gauge,!ix&&gaps.has(i)?gaps.get(i):'TR-'+(700+ix*150+Math.ceil(i/6)),GB.mm(25000000+delta*1000),'24.950','25.050'])
   }
 }
 // Phase I piston ring diameters. Montgomery via qcc, first 25 subgroups of five.
 const residuals=[30,2,19,-8,8,-5,-8,1,11,4,-12,24,21,5,2,2,-4,-7,15,9,-8,7,15,-11,14,9,-6,-3,-15,-7,-5,6,-6,0,5,-15,3,-7,15,-12,8,-5,9,5,4,-2,0,-10,7,-5,-6,-2,-6,-5,-10,4,0,7,0,-4,-17,2,-2,-3,12,6,-33,-6,0,-16,12,14,-2,-1,7,0,-16,5,-2,-4,-6,12,-14,5,7,6,10,18,3,0,-16,2,3,5,-3,0,10,13,20,3,-12,1,9,5,-4,4,-1,-10,6,9,10,-11,-10,9,14,15,8,-7,0,10,-18,-16,-5,17,13];
 let rings=[headers,...residuals.map((x,i)=>['R-'+(i+1),'2026-10-'+String(1+Math.floor(i/5)).padStart(2,'0'),'Set '+String(1+Math.floor(i/5)).padStart(2,'0'),'BORE-1','',GB.mm(74000000+x*1000),'73.950','74.050'])];
 return {demo:GB.csv(rows),rings:GB.csv(rings)}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=sampleData;
