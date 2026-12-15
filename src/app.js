'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const shapes={
 meter:'M3 19a10 10 0 1 1 18 0ZM12 15l5-6M5 12h1m6-6v1m6 5h1',
 save:'M5 3h11l5 5v13H3V3ZM7 3v6h9V3M7 21v-8h10v8',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
 file:'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 0v6h6M8 12h7m-7 4h5',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 down:'m6 9 6 6 6-6',next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 11h18',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 1 1 10 0v3m-5 5v2',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 graph:'M3 3v18h18M6 15l5-6 4 3 6-8',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
 close:'M6 6l12 12M18 6 6 18',info:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm0-11v6m0-10v.4',
 stack:'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 search:'M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm6-2 6 6',
 check:'M4 12l5 5 11-11', clock:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20Zm0-16v6l4 2',
 edit:'M3 21l5-1L21 7l-4-4L4 16l-1 5ZM14 6l4 4',
 list:'M8 5h13M8 12h13M8 19h13M3 5h1m-1 7h1m-1 7h1'
};
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const num=x=>x.toLocaleString('en-US'),signed=x=>(x>0?'+':'')+(x/1000),mm=GB.mm;
const date=(s,year=false)=>new Date(s+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',...(year?{year:'numeric'}:{}),timeZone:'UTC'});
const labels={flag:'Flagged',gap:'Unlinked',stable:'Unchanged',out:'Out of scope',all:'All records',visible:'In scope'};
const chip=(s)=>`<span class="status"><span class="key ${s}"></span>${labels[s]}</span>`;
let queueMode='file',src,source,rows,c,events,links,r,fleet,view='replay',pane='map',page=0,pageR=0,filter='visible',query='',dirty=false,timer,activeTask,fromRow;
const modal=$('#modal'),tip=$('#tooltip');
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3400)}
function popup(title,html,wide=false){
 tip.hidden=true;modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button class="icon" data-action="close" aria-label="Close">${icon('close',21)}</button></div><div class="inside">${html}<div class="error" role="alert"></div></div>`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function error(e){let box=$('.error');if(modal.open&&box){box.textContent=e.message;box.scrollIntoView({block:'nearest'})}else toast(e.message)}
function save(name,text,type='text/plain'){
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function initial(data){return {...GB.dates(data),gauge:data.find(x=>x.gauge)?.gauge||'Target',err:25000,margin:2000,drift:true}}
function load(data,name,settings,history=[],order){
 let parsed=GB.parseCSV(data),cfg=settings||initial(parsed);
 GB.validate(cfg);let next=GB.history(history,parsed);history=history.map(({sheet,gauge,note,time})=>({sheet,gauge,note,time}));
 src=data;source=name;queueMode=['lot','file','hits'].includes(order)?order:data===sampleData.demo?'lot':'file';rows=parsed;c={from:cfg.from,to:cfg.to,gauge:cfg.gauge,err:cfg.err,margin:cfg.margin,drift:cfg.drift};events=history;links=next;dirty=false;
 pane='map';filter='visible';query='';page=pageR=0;view='replay';modal.close();render();
}
const demo=()=>src===sampleData.demo,rings=()=>src===sampleData.rings;
// Identify the exact exercise even after an XLSX import or a JSON restore.
function isClosures(){
 return rows.length===closures.rows.length&&rows.every((row,i)=>
  ['id','lot','date','sheet','gauge','v','l','h'].every(k=>row[k]===closures.rows[i][k]));
}
function practiceStrip(){
 if(!isClosures())return '';
 const assigned=links.get('QC-18');
 return '<section class="clip-case"><div><b>Practice · Moulded caps</b>'+
  '<span>Simulated register · QC-18 used MC-07 for six readings.</span>'+
  (assigned?'<small>Current link · '+esc(assigned)+'</small>':'')+'</div>'+
  (assigned?'<button class="btn primary" data-action="closureCompare">Compare with practice archive</button>':
   '<button class="btn primary" data-action="closureLink">Confirm QC-18 → MC-07</button>')+'</section>';
}
const sourceText=()=>isClosures()?'Practice · Moulded caps':demo()?'Demo · Shafts':rings()?'Benchmark · Rings':source;
function header(){
 $$('.views button').forEach(el=>el.setAttribute('aria-current',el.dataset.action===view?'page':'false'));
 $('#head').innerHTML=`<div class="heading"><h1>${{replay:'Gauge review',fleet:'Gauge fleet',records:'Inspection records'}[view]}</h1><button class="dataset" data-action="source">${icon('stack',16)}<span>${esc(sourceText())}</span>${icon('down',15)}</button></div>
 <div class="actions"><button class="btn" data-action="dates">${icon('calendar',17)}${date(c.from,c.from.slice(0,4)!==c.to.slice(0,4))} – ${date(c.to,true)}${icon('down',15)}</button><button class="btn primary" data-action="export">${icon('file',17)}Export report</button></div>`;
 $('#device').innerHTML=`<button data-action="gauge" class="instrument"><span class="gauge"><b>${esc(c.gauge)}</b>${icon('down',16)}</span><small>${demo()?'Outside micrometer':rings()?'Bore gauge':'Dimensional gauge'}</small>${demo()||rings()?instrumentArt(rings()):''}</button>`;
 $('#people').innerHTML=demo()?`<button data-action="team"><span class="faces">${[0,1,2].map(i=>'<span class="portrait" style="--i:'+i+'"></span>').join('')}</span>Sample team</button>`:'';
 activateRail();
}
function render(){
 tip.hidden=true;r=GB.replay(rows,c,links);fleet=GB.fleet(rows,c,links);orderTasks();header();
 if(view==='records')return records();
 if(view==='fleet')return fleetPage();
 $('#page').innerHTML=`${practiceStrip()}<div class="stats" id="stats"></div><div class="workspace">
 <section class="card trend"><div class="line"><h2>Lot breakdown</h2><select id="series" aria-label="Readings by lot">${['flag','gap','stable','visible'].map(k=>'<option value="'+k+'" '+(trendKey===k?'selected':'')+'>'+labels[k]+'</option>').join('')}</select></div>
 <div id="trend"></div><small id="trendNote"></small></section>
 <section class="card controls">
 <div class="line"><h2>Error scenario</h2><button class="link" data-action="reset">${icon('reset',15)}Reset</button></div>
 ${slider('err','Gauge error',-50000,50000)}${slider('margin','Extra margin',0,10000)}
 <div class="switchline"><label class="switch"><input type="checkbox" id="drift" ${c.drift?'checked':''}><span></span>Include drift from zero</label><button data-action="method" aria-label="About error bounds">${icon('info',17)}</button></div>
 <div id="bounds"></div><button class="link cert-link" data-action="certificate">Check a certificate</button></section></div><section id="impact" class="card"></section><section id="tasks" tabindex="-1" class="card"></section>`;
 $('#series').onchange=e=>{trendKey=e.target.value;lotChart()};
 refresh();
 const t=$('.trend');t.classList.add('animate');
 setTimeout(()=>t.classList.remove('animate'),1300)
}
function slider(key,label,start,end){
 let extent=Math.max(Math.abs(c[key]),end);let min=start===0?0:-extent;
 return `<div class="slider"><div class="line"><label for="${key}">${label}</label><button class="readout" id="${key}Val" data-action="exact" title="Edit ${label.toLowerCase()}"></button></div>
 <input type="range" id="${key}" min="${min}" max="${extent}" step="1" value="${c[key]}">
 <div class="ticks"><span>${signed(min)}</span><span>${(extent+min)/2000}</span><span>${key==='err'?'+':''}${extent/1000}</span></div></div>`;
}
function refresh(){
 $(".trend")?.classList.remove("animate");
 for(let key of ['err','margin']){
  const el=$('#'+key),x=c[key],min=+el.min,max=+el.max,pct=v=>100*(v-min)/(max-min)+'%';
  $('#'+key+'Val').innerHTML=(key==='err'?signed(x):'±'+x/1000)+' <span>µm</span>';
  const readout=$('#'+key+'Val');readout.setAttribute('aria-label',readout.title+' '+readout.textContent);
  el.style.setProperty('--a',pct(Math.min(0,x)));el.style.setProperty('--b',pct(Math.max(0,x)));
  el.setAttribute('aria-valuetext',x/1000+' micrometres');
 }
 $('#bounds').innerHTML=`<span>Error range</span><strong>${signed(r.a)} to ${signed(r.b)} µm</strong>`;
 $('.thimble')?.style.setProperty('--travel',(c.err/Math.max(50000,Math.abs(c.err))*10)+'px');
 summaryStats();lotChart();
 $('#impact').innerHTML=`<div class="line"><h2>Impact map</h2><div class="segments"><button data-action="map" aria-pressed="${pane==='map'}">${icon('grid',16)}Lot grid</button><button data-action="curve" aria-pressed="${pane==='curve'}">${icon('graph',16)}Sensitivity</button></div></div>
 <div id="plot"></div><div class="mapnote">${icon('info',16)}<span>${pane==='map'?'Select a reading to inspect the calculation.':'Select a point to replay that error.'}</span><button class="link" data-action="records">View records</button></div>`;
 if(pane==='map')grid();else curve();
 orderTasks();let done=links.size;
 $('#tasks').innerHTML=`<div class="line"><div class="taskhead"><h2>Evidence queue</h2><span class="count">${r.tasks.length}</span></div><button class="link" data-action="log">${icon('clock',16)}History${events.length?' ('+events.length+')':''}</button></div>
 ${r.tasks.length?`${evidenceOrder()}
 <div class="queue">${r.tasks.slice(0,6).map((t,i)=>`<div class="task"><span class="doc">${icon('file',20)}</span><div class="taskname"><strong>${esc(t.id)}</strong><small>${t.lots.size} lot${t.lots.size===1?'':'s'} · ${t.rows.length} unlinked</small></div><div class="potential"><b>${t.hits} possible flag${t.hits===1?'':'s'}</b> if the sheet names ${esc(c.gauge)}</div><button class="btn" data-action="resolve" data-i="${i}">Review sheet</button></div>`).join('')}</div>${r.tasks.length>6?'<button class="link more" data-action="queue">View all sheets</button>':''}`:
 `<p>No unlinked readings in this window.${done?' Open History to review your links.':''}</p>`}`;
}
function pages(p,n,prefix){
 return n<=1?'':`<div class="pager"><button data-action="${prefix}prev" ${p===0?'disabled':''} aria-label="Previous page">${icon('prev',15)}</button>${p+1} / ${n}<button data-action="${prefix}next" ${p===n-1?'disabled':''} aria-label="Next page">${icon('next',15)}</button></div>`
}
function grid(){
 const lines=[];let cols=0;
 for(let [lot,data] of r.lots){
  for(let i=0;i<data.length;i+=20){
   const chunk=data.slice(i,i+20);
   lines.push({lot,chunk,offset:i});cols=Math.max(cols,chunk.length)
  }
 }
 if(!lines.length){$('#plot').innerHTML='<div class="empty">No readings in scope. Change the gauge or date range.</div>';return}
 const n=Math.ceil(lines.length/10);
 page=Math.min(page,n-1);
 $('#plot').innerHTML=`<div class="matrix" style="--cols:${cols};min-width:min(670px,calc(80px + ${cols} * 17px))" ><div class="matrix-row axis"><span>Lot ID</span><div class="blocks">${Array.from({length:cols},(_,i)=>'<span>'+String(i+1).padStart(2,'0')+'</span>').join('')}</div><span>Flags</span></div>
 ${lines.slice(page*10,page*10+10).map(({lot,chunk,offset})=>`<div class="matrix-row"><button class="lot" title="${esc(lot)}" data-action="lot" data-i="${chunk[0].index}">${esc(lot)}${offset?' +'+offset:''}</button><div class="blocks">${chunk.map(x=>`<button class="cell ${x.status}" data-action="inspect" data-i="${x.index}" aria-label="${esc(x.id)} · ${labels[x.status]} · ${mm(x.v)} mm"></button>`).join('')}</div><span class="rownum">${chunk.filter(x=>x.status==='flag').length}</span></div>`).join('')}</div>${pages(page,n,'plot')}`;
}
function curve(){
 const known=r.visible.filter(x=>x.status!=='gap');
 if(!known.length){$('#plot').innerHTML='<div class="empty">Link a gauge to view sensitivity.</div>';return}
 let limit=Math.max(50000,Math.abs(c.err)),data=[];
 for(let i=-20;i<=20;i++){
   let err=Math.round(i*limit/20),[a,b]=GB.band({...c,err});
   data.push({err,n:known.reduce((n,x)=>n+Number(x.v-b<x.l||x.v-a>x.h),0)});
 }
 let peak=Math.max(1,...data.map(p=>p.n)),first=GB.fleet(known,c,links).find(g=>g.gauge===c.gauge);
 $('#plot').innerHTML=`<div class="curve"><div class="line"><b>Flagged readings</b><span>${peak} max on chart</span></div><div class="bars">${data.map(p=>`<button data-action="point" data-value="${p.err}" data-tip="${signed(p.err)} µm · ${p.n} flagged" aria-label="${signed(p.err)} µm, ${p.n} flagged" class="${p.err===c.err?'current':''}"><span style="height:${Math.max(1,100*p.n/peak)}%"></span></button>`).join('')}</div><div class="line"><span>−${limit/1000} µm</span><span>0</span><span>+${limit/1000} µm</span></div><p>${Math.min(first.plus,first.minus)<c.margin?'The margin alone can cross a limit.':`The first flag appears above +${(first.plus-c.margin)/1000} µm or below −${(first.minus-c.margin)/1000} µm.`} Excludes unlinked readings.</p></div>`;
}
function tableLabels(){
 const titles=$$('#page th').map(x=>x.textContent);
 $$('#page tbody td').forEach(el=>{if(titles[el.cellIndex])el.dataset.label=titles[el.cellIndex]})
}
function records(){
 $('#page').innerHTML=`<div class="stats" id="stats"></div><section class="card pad"><div class="line rec-head"><div class="search">${icon('search')}<input type="search" id="search" value="${esc(query)}" placeholder="Search ID, lot, gauge or sheet" aria-label="Search records"></div><select id="filter" aria-label="Filter records">${['all','visible','flag','gap','stable','out'].map(s=>`<option value="${s}" ${s===filter?'selected':''}>${labels[s]}</option>`).join('')}</select><button class="link" data-action="csv">Export all CSV</button></div><p>${esc(c.gauge)} · ${signed(r.a)} to ${signed(r.b)} µm · Select any row for the source and calculation.</p><div id="results"></div></section>`;
 recordTable();
}
function recordTable(){
 summaryStats();
 let found=r.results.filter(x=>(filter==='all'||(filter==='visible'?x.status!=='out':x.status===filter))&&(!query||[x.id,x.lot,x.effective,x.sheet].some(t=>t.toLowerCase().includes(query.toLowerCase()))));
 if(!found.length){$('#results').innerHTML='<div class="empty">No readings match these filters.</div>';return}
 let n=Math.max(1,Math.ceil(found.length/15));pageR=Math.min(pageR,n-1);
 $('#results').innerHTML=`<div class="tablewrap"><table><thead><tr><th>Reading ID</th><th>Lot</th><th>Gauge</th><th>Date</th><th>Reading, mm</th><th>Scenario range, mm</th><th>Result</th></tr></thead><tbody>
 ${found.slice(pageR*15,pageR*15+15).map(x=>`<tr data-action="inspect" data-i="${x.index}"><td><button class="link">${esc(x.id)}</button></td><td>${esc(x.lot)}</td><td>${esc(x.effective||'—')}</td><td>${x.date}</td><td>${mm(x.v)}</td><td>${x.status==='out'?'—':mm(x.min)+' – '+mm(x.max)+(x.status==='gap'?' *':'')}</td><td>${chip(x.status)}</td></tr>`).join('')}
 </tbody></table></div><div class="line below"><span>${num(found.length)} reading${found.length===1?"":"s"}</span>${pages(pageR,n,'rec')}</div><small>* Conditional on a match to the target gauge. “Out of scope” includes other gauges and dates.</small>`;tableLabels();
}
let trial;
function blind(){
 trial=GB.drill(rows,c);
 if(!trial.scores.length){popup('Blind review drill','<p>This drill needs completed sheets with a single recorded gauge ID on every row. Supply the original sheet and gauge IDs to test prioritization.</p>');return}
 let n=trial.scores.length,k=4;
 popup('Blind review drill',`<p>For ${esc(c.gauge)}, test ${trial.sheets} completed sheets in ${trial.folds} round${trial.folds===1?'':'s'}. Hide each sheet’s gauge ID once, rank it alongside other hidden sheets, then check the revealed IDs.</p>
 <div class="line"><label for="budget">Review budget</label><b id="amount"></b></div>
 <input id="budget" type="range" min="1" max="${n}" value="${k}" style="--a:0%">
 <div id="score"></div>
 <p>${num(trial.eligible)} readings used. ${num(trial.excluded)} excluded because the sheet was missing, mixed or incomplete. Each round uses every ${trial.folds===1?'sheet':trial.folds+({2:'nd',3:'rd'}[trial.folds]||'th')+' sheet'} in file order. Budgets round up per round. Manual links are ignored. Random is the average for uniform sampling.</p>
 <p>Flags are simulated from your current bounds. This measures search order only. It cannot validate a real defect or establish time saved.</p>
 <div class="pilot-end"><button class="link" data-action="control">When lot history misleads</button><button class="btn" data-action="drillcsv">Export comparison CSV</button></div>`,true);
 $('#budget').oninput=drillChart;drillChart()
}
function drillChart(){
 const el=$('#budget'),k=+el.value,n=trial.scores.length,score=trial.scores[k-1];
 el.style.setProperty('--b',(n===1?100:100*(k-1)/(n-1))+'%');
 $('#amount').textContent=score.pct+'% · '+score.opened+' of '+trial.sheets+' sheets';
 $('#score').innerHTML=`<div class="callout"><b>Scenario flags recovered out of ${trial.total}</b>
 ${[['Lot + flags',score.found],['Flags only',score.naive],['File order',score.baseline],['Random average',score.random]].map(([label,v])=>`<div class="compare"><span>${label}</span><span class="track"><span style="width:${100*v/(trial.total||1)}%"></span></span><b>${Number(v.toFixed(1))}</b></div>`).join('')}</div>
 ${trial.total?'<p>'+(score.found>Math.max(score.baseline,score.naive)?'Lot weighting found more flags than both alternatives at this budget. Verify this on a separate case.':score.found<Math.max(score.baseline,score.naive)?'Lot weighting lost to a simpler order at this budget. Compare the alternatives before choosing a queue.':'Lot weighting has no lead over the best simple order at this budget.')+'</p>':'<p>No target flags among the eligible readings. Try another gauge or scenario.</p>'}`;
}
function fleetPage(){
 $('#page').innerHTML=`<div class="stats overview">
 ${[['Gauges',fleet.length],['Linked readings',fleet.reduce((n,g)=>n+g.n,0)],['Unlinked',r.counts.gap],['With flags',fleet.filter(g=>g.flag>0).length]].map(([name,n],i)=>`<div style="--i:${i}"><span>${name}</span><strong>${num(n)}</strong></div>`).join('')}</div>
 <section class="card pad"><div class="line"><h2>Compare instruments</h2><button class="btn" data-action="exact">${icon('edit',15)}Edit error</button></div>
 <p>Same error range for each gauge, ${signed(r.a)} to ${signed(r.b)} µm. The ${r.counts.gap} unlinked readings are counted separately.</p>
 <div class="tablewrap"><table><thead><tr><th>Gauge ID</th><th>Lots</th><th>Linked readings</th><th>Flagged</th><th>Share flagged</th><th></th></tr></thead><tbody>
 ${fleet.map((g,i)=>`<tr data-action="choose" data-i="${i}"><td><strong>${esc(g.gauge)}</strong></td><td>${g.lots.size}</td><td>${num(g.n)}</td><td>${num(g.flag)}</td><td><span class="track"><span style="width:${100*g.flag/(g.n||1)}%"></span></span>${g.n?(100*g.flag/g.n).toFixed(1)+'%':'—'}</td><td><button class="link">Replay</button></td></tr>`).join('')}</tbody></table></div>
 <p>Use a comparable group of gauges. Equal errors can have very different effects on parts with different tolerances.</p></section><section class="card pad drill"><h2>Which sheets would you open first?</h2><p>Test the ranking on completed sheets. Hide their gauge IDs and compare the flags recovered against reviewing sheets in file order.</p><button class="btn primary" data-action="blind">Run blind drill · ${esc(c.gauge)}</button></section>`;tableLabels();
}
const pair=(a,b)=>`<div class="pair"><span>${a}</span><b>${b}</b></div>`;
const submit=text=>`<div class="end"><button type="button" class="btn" data-action="close">Cancel</button><button type="submit" class="btn primary">${text}</button></div>`;
const choice=(name,title,description,i='')=>`<button class="choice" data-action="${name}" data-i="${i}"><span><b>${title}</b><small>${description}</small></span>${icon('next',17)}</button>`;
function inspect(x){
 const conditional=x.status==='gap',out=x.status==='out';
 let message=out?(!x.inDate?'Outside the selected dates.':'A different gauge is recorded.'):conditional?'The gauge ID is missing. If the sheet names '+esc(c.gauge)+', this reading '+(x.hit?'could cross a limit.':'stays within both limits in this scenario.'):x.hit?(x.max<x.l||x.min>x.h?'The entire scenario range falls outside the limits.':'Part of the scenario range falls outside the limits.'):'The full scenario range stays within the limits.';
 popup('Reading '+x.id,`<div class="line">${chip(x.status)}<small>${x.date}</small></div><p>${message}</p>
 ${pair('Lot',esc(x.lot))}${pair('Sheet',esc(x.sheet||'—'))}${pair('Gauge',esc(x.effective||'Unknown')+(x.effective&&!x.gauge?' · linked':''))}${pair('Recorded',mm(x.v)+' mm')}${pair('Limits',mm(x.l)+' – '+mm(x.h)+' mm')}
 ${out?'':`<div class="callout"><b>${conditional?'If linked · ':''}Scenario range</b><h3>${mm(x.min)} – ${mm(x.max)} mm</h3><div class="formula">${mm(x.v)} − (${signed(r.b)} µm ÷ 1000) = ${mm(x.min)}<br>${mm(x.v)} − (${signed(r.a)} µm ÷ 1000) = ${mm(x.max)}</div></div>`}
 <p>Source record ${x.index+1} · ${esc(sourceText())}</p>
 ${conditional?`<button class="btn primary" data-action="resolve" data-i="${r.tasks.findIndex(t=>t.id===x.sheet)}">Review sheet</button>`:''}`);
}
function resolve(t){
 activeTask=t;
 const affected=rows.filter(x=>!x.gauge&&x.sheet===t.id);
 popup('Sheet '+t.id,`<p>${t.rows.length} unlinked readings in this window across ${t.lots.size} lot${t.lots.size===1?'':'s'}. Confirm the tool from the original inspection sheet. ${queueMode==='lot'?'The lot-based score is '+t.priority.toFixed(2)+'. Only the source record can confirm the ID.':''}</p>
 ${pair('If it names '+esc(c.gauge),r.counts.flag+' → '+(r.counts.flag+t.hits)+' flagged')}${pair('If it names another gauge',t.rows.length+' leave scope')}
 <div class="readinglist">${t.rows.slice(0,100).map(x=>`<button data-action="inspect" data-i="${x.index}"><span>${esc(x.id)} · ${mm(x.v)} mm</span>${x.hit?'Possible flag':'Within range'}</button>`).join('')}${t.rows.length>100?'First 100 shown':''}</div>
 <form id="linkForm"><label>Verified gauge ID<input name="gauge" list="options" placeholder="Enter the ID on the sheet" required maxlength="64"></label>
 <datalist id="options">${fleet.map(g=>`<option value="${esc(g.gauge)}"></option>`).join('')}</datalist>
 <label>Evidence reference<input name="note" maxlength="240" required minlength="3" placeholder="Sheet scan, page or reviewer note"></label>
 <p>Applies to all ${affected.length} blank gauge IDs on this sheet, including other dates. Only link if they share one gauge. You can undo this in Gauge links.</p>
 ${demo()?'<p class="samplehint">Demo exercise · Try MX-204 and enter “simulated check” as the reference.</p>':''}
 ${submit('Link readings')}</form>`);
}
function log(){
 popup('Gauge links',`<p>Updates belong to this case. Save a case file before closing the tab to keep the history.</p>
 ${[...links].map(([sheet,gauge],i)=>`<div class="line entry"><b>${esc(sheet)} · ${esc(gauge)}</b><button class="link" data-action="unlink" data-i="${i}">Undo link</button></div>`).join('')}
 ${events.length?[...events].reverse().map(e=>`<article><b>${esc(e.sheet)} · ${esc(e.gauge||'Unlinked')}</b><p>${esc(e.note)}</p><small>${esc(e.time)}</small></article>`).join(''):'<p>No gauge links have been changed yet.</p>'}`);
}
const sourceDetails=()=>isClosures()?'Synthetic cap diameters, gauge error, register entry and archived review.':rings()?'Published Montgomery piston-ring measurements, subgroups 1–25. Dates, gauge ID and error are simulated. Limits are 74 ± 0.05 mm.':demo()?'Synthetic shaft inspections and simulated gauge failure.':source==='Practice · CSV'?'Synthetic inspection records for import practice.':'Imported records. The operator must verify the scope and error assumptions.';
const refs=`<p><a target="_blank" rel="noreferrer" href="https://luca-scr.github.io/qcc/reference/pistonrings.html">qcc dataset</a> · <a target="_blank" rel="noreferrer" href="https://gist.github.com/praveenn77/fbdf87ec2d716e5fa949ee4bbcfa5a63">Diameter values</a> · <a target="_blank" rel="noreferrer" href="https://support.minitab.com/en-us/datasets/capability-data-sets/piston-ring-diameters/">Minitab limits</a></p>`;
function guide(){
 popup('How replay works',`<p>Choose a gauge, the dates under review and a plausible error range. Each square is one previously accepted reading. Select it to check the arithmetic.</p>
 <button class="btn" data-action="verify">Run the known-answer checks</button><h3>What the colours mean</h3>
 ${[['flag','The calculated range extends beyond at least one limit. Review the reading.'],['gap','The tool ID is blank. The sheet may identify the tool. The queue prioritizes possible flags using the known gauges in each lot.'],['stable','The range stays within the inclusive limits under your assumptions.']].map(([s,d])=>`<div class="explain">${chip(s)}<p>${d}</p></div>`).join('')}
 <h3>Which sheet comes first?</h3><p>For each possible flag, add one to the number of matching gauge readings in its lot and divide by the number of linked readings in that lot plus two. Add those weights for the sheet. This gives a ranking only. It never fills in a gauge ID. Ties use possible flags, then sheet size and ID.</p><button class="link" data-action="control">When lot history misleads</button><p>Imported data starts in file order. Under Evidence queue you can also order by possible flags or by lot history. Run the drill to compare before relying on the order. These controls never change classifications.</p>
 <h3>Compare a closed case</h3><p>Open Compare IDs with a simulated archive. Use only the offline app for any authorised closed case. Check scope and differences with the quality owner. Only the optional summary omits IDs.</p><button class="link" data-action="practice">Try the comparison</button>
 <h3>Error direction</h3><p>A positive error means the tool reads high. We subtract the error from the recorded reading. A recorded 27.968 mm with a +25 µm error gives 27.943 mm before adding any margin.</p>
 <p>“Include drift from zero” tests every error between zero and your setting. Turn it off to test a constant offset. Extra margin widens both ends. Select either error or margin value for exact values. The sample uses ±2 µm to demonstrate sensitivity. For a real evaluation, the quality owner must document a justified allowance for this method and range, check what the uncertainty budget already includes and avoid double counting. An unsupported margin leaves the result exploratory.</p>
 <p>The latest calibration cannot establish the error history. Use bounds supported by evidence. The standard review uses one additive error range. For several characteristics or errors that vary by date or position, assign bounds explicitly to each reading.</p><button class="btn" data-action="profiles">Open profile review</button><p>Neither review infers how the instrument drifted.</p>
 <h3>Limits of the result</h3><p>Confirm that the data covers every use and that IDs and limits are correct. Missing tools are candidates for every gauge in the same date window. The grid wraps after 20 readings per lot. Gauge fleet includes a blind drill to test the queue on completed sheets. A flag is a reason for qualified review. This tool cannot authorize release, recall or changes to containment.</p>
 <h3>Current source</h3><p>${sourceDetails()}</p>${rings()?refs:''}<p>Processing stays in memory. Save a case file before closing or replacing the data.</p><button class="btn" data-action="offline">Offline tools</button>`,true)
}
function importDialog(){
 popup('Import inspection data',`<p><b>{{usage}}</b></p><button class="choice" data-action="profiles"><b>Review several characteristics or units →</b><br>Use a separate error range per reading, in mm or inches.</button><p>Check a CSV or a plain Excel worksheet (.xlsx) before replacing your case, or restore a saved JSON case with its evidence notes. Files are read on this device.</p>
 <button class="drop" id="drop" data-action="pick">${icon('upload',26)}<b>Choose a file or drop it here</b><small>Up to 50,000 rows · 8 MB CSV or XLSX · 24 MB case</small></button>
 <div class="pilot-end quick-import"><button class="btn" data-action="tryimport">Try a practice CSV</button><button class="link" data-action="template">Download CSV template</button></div>
 <p>Go/no-go gauges and pass/fail alone have no numerical value to test. Follow the shop’s separate procedure for them.</p><p>For one characteristic, choose millimetres or inches. Use a unique reading ID and inclusive limits. Dates default to YYYY-MM-DD. Select day-first or month-first for dates with slashes. Keep the gauge cell empty when unknown and supply a sheet ID. Each sheet must use one gauge for its missing entries.</p>
 <p>Template headings</p><small>You can match other column names after choosing your file.</small><code>${GB.columns.join(', ')}</code>
 <p>New inspections start with +25 µm and a 2 µm margin. Set your own bounds before reviewing. Opening a checked file or restoring JSON replaces the current case.</p>${dirty?'<button class="btn" data-action="save">Save current case first</button>':''}`);
 const drop=$('#drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');readFile(e.dataTransfer.files[0])};
}
async function readFile(file){
 if(!file)return;
 const originalDrop=$('#drop');
 try{
  if(file.size>24000000)throw Error('File exceeds 24 MB.');
  if(/\.xlsx$/i.test(file.name)){await openWorkbook(file,originalDrop);return}
  const data=await file.text();
  if(!modal.open||!originalDrop?.isConnected)return;
  if(/\.json$/i.test(file.name)){
   const obj=JSON.parse(data);
   if(obj.version!=='GB-1'||typeof obj.name!=='string'||!obj.settings||!Array.isArray(obj.history))throw Error('Choose a Gaugeback case file.');
   load([sampleData.demo,sampleData.rings].includes(obj.csv)?obj.csv:GB.inspectionCSV(obj.csv),obj.name==='Practice · CSV'?'Practice · CSV':'Restored case',obj.settings,obj.history,obj.order)
  }else{if(file.size>8000000)throw Error('CSV exceeds 8 MB.');reviewColumns(data);return}
  toast(num(rows.length)+' readings loaded. Check your error settings.');
 }catch(e){error(e)}
}
function report(){
 const lines=r.visible.filter(x=>x.status!=='stable');
 const cells=arr=>'<tr>'+arr.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>';
 const tbl=(labels,data)=>`<table><thead>${cells(labels)}</thead><tbody>${data.map(cells).join('')}</tbody></table>`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gaugeback review · ${esc(c.gauge)}</title>
 <style>body{margin:5% auto;padding:0 20px;max-width:960px;color:#171719;font:16px/1.5 Arial,sans-serif;overflow-wrap:anywhere}header,b,a{color:#18161b}header{font-weight:bold;letter-spacing:.08em}h1{font-size:clamp(28px,4vw,46px);line-height:1.1;letter-spacing:-.052em}h2{font-size:21px;margin:32px 0 6px;break-after:avoid}table{width:100%;font-size:14px;border-collapse:collapse;display:block;overflow:auto}td{padding:8px;border-bottom:1px solid #ebe8eb}thead{background:#f6f5f6;font-weight:bold}tr{break-inside:avoid}aside{padding:16px;background:linear-gradient(108deg,#ffe3cd,#fbe0ed,#e5ddfc);border-radius:14px} @media print{table{display:table;font-size:9pt}body{font-size:10pt}td{padding:5px}thead{display:table-header-group}}</style>
 <header>Gaugeback · Quality review</header><h1>Calibration replay · ${esc(c.gauge)}</h1>
 <p>${c.from} through ${c.to}, inclusive · ${esc(sourceText())}<br>Generated ${new Date().toISOString()} · Engine GB-1 · App v{{version}}</p>
 <aside>${r.visible.length} in scope &nbsp; / &nbsp; <b>${r.counts.flag} flagged</b> &nbsp; / &nbsp; ${r.counts.gap} unlinked &nbsp; / &nbsp; ${r.counts.stable} unchanged &nbsp; / &nbsp; ${r.counts.out} outside scope</aside>
 <p>${sourceDetails()}</p>${rings()?refs:''}
 <h2>Scenario and limitations</h2><p>Assumed reading error ${signed(c.err)} µm, ${c.drift?'including drift from zero':'constant offset'}, plus ±${c.margin/1000} µm extra margin. Subtract errors from ${signed(r.a)} to ${signed(r.b)} µm from each reading. Flag linked readings if any result falls outside the inclusive limits. Missing gauge IDs are conditional candidates across all gauges in this window.</p>
 <p>Verify source coverage, history, decision rules and bounds independently. This uniform additive model does not estimate real drift or measurement uncertainty. No release or recall decision is authorized.</p>
 <h2>Evidence queue</h2><p>Sheet order · ${({file:'File order',hits:'Possible flags',lot:'Lot + flags'})[queueMode]}. Check each source sheet independently.</p>${r.tasks.length?tbl(['Sheet','Unlinked','Possible new flags','Lots'],r.tasks.map(t=>[t.id,t.rows.length,t.hits,[...t.lots].join(', ')])):'No unlinked readings in scope.'}
 <h2>Lot summary</h2>${tbl(['Lot','In scope','Flagged','Unlinked','Unchanged'],[...r.lots].map(([lot,x])=>[lot,x.length,...['flag','gap','stable'].map(s=>x.filter(z=>z.status===s).length)]))}
 <h2>Review list</h2><p>Ranges for unlinked readings apply only if the target gauge is confirmed. All dimensions in mm.</p>
 ${lines.length?tbl(['ID','Date','Lot','Sheet','Reading','Limits','Range','Status'],lines.map(x=>[x.id,x.date,x.lot,x.sheet,mm(x.v),mm(x.l)+' – '+mm(x.h),mm(x.min)+' – '+mm(x.max),labels[x.status]])):'No flagged or unlinked readings.'}
 <h2>Gauge link history</h2>${events.length?tbl(['UTC','Sheet','Gauge','Reference'],events.map(e=>[e.time,e.sheet,e.gauge||'Removed',e.note])):'No changes recorded.'}
 <h2>Engineering review</h2><p>Reviewed by ____________________ &nbsp; Date ______________</p><p>Decision record _________________________________________</p></html>`;
}
function changeLink(sheet,gauge,note){
 const updated=[...events,{sheet,gauge,note,time:new Date().toISOString()}];
 links=GB.history(updated,rows);events=updated;dirty=true;modal.close();render();toast(gauge?'Readings linked · Saved in this session':'Gauge link removed')
}
function switchView(name){
 view=name;modal.close();render();window.scrollTo(0,0)
}
function selectGauge(gauge){c.gauge=gauge;dirty=true;page=0;switchView('replay')}
function runAction(action,el){
 const i=Number(el.dataset.i);
 switch(action){
 case 'pins':case 'probes':case 'optics':publicPanel(action);break;
 case 'menu':popup('Workspace tools',choice('optics','NIST studies','Explore three NIST studies without changing your case')+choice('method','Review guide','How to read the results')+choice('compare','Compare IDs','Check an independent review')+choice('log','Gauge links','Review or undo sheet matches')+choice('verify','Verify calculations','Run 23 synthetic examples with known answers')+choice('save','Save case','Download this session as JSON')+choice('offline','Offline tools','Work without a connection'));break;
 case 'team':team();break;
 case 'evidence':jumpToEvidence();break;
 case 'compare':compareDialog();break;
 case 'verify':verifyEngine();break;
 case 'snapshot':snapshotDialog();break;
 case 'verifyRecord':checkSnapshot();break;
 case 'certificate':certificateDialog();break;
 case 'closures':load(closures.csv,'Practice · Moulded caps',closures.settings);break;
 case 'closureLink':if(isClosures()&&!links.has('QC-18'))changeLink('QC-18','MC-07',closures.evidence.note);break;
 case 'closureCompare':if(isClosures())compareResults(comparison.run(r,comparison.read(closures.archive)),true,false);break;
 case 'control':controlDialog();break;
 case 'reference':save('Gaugeback-reference-template.csv','id,review\r\nR01,flag\r\nR02,unchanged\r\nR03,unknown\r\n','text/csv');break;
 case 'practice':compareResults(comparison.example(),true,true);break;
 case 'blind':blind();break;
 case 'drillcsv':save('Gaugeback-drill.csv',GB.csv([['gauge','from','to','low_error_um','high_error_um','budget_percent','sheets_opened','total_sheets','rounds','lot_plus_flags','flags_only','file_order','expected_random','total_scenario_flags'],...trial.scores.map((t,i)=>[c.gauge,c.from,c.to,r.a/1000,r.b/1000,t.pct,t.opened,trial.sheets,trial.folds,t.found,t.naive,t.baseline,t.random.toFixed(3),trial.total])]),'text/csv');break;
 case 'close':modal.close();break;
 case 'replay':case 'fleet':switchView(action);break;
 case 'records':case 'filter':case 'lot':filter=el.dataset.key||'visible';query=action==='lot'?r.results[i].lot:'';pageR=0;switchView('records');break;
 case 'map':case 'curve':pane=action;refresh();$('.segments [aria-pressed=true]').focus({preventScroll:true});break;
 case 'point':c.err=Number(el.dataset.value);dirty=true;render();break;
 case 'reset':dirty=true;Object.assign(c,{err:25000,margin:2000,drift:true});render();break;
 case 'recprev':case 'recnext':pageR+=action.endsWith('next')?1:-1;recordTable();break;
 case 'plotprev':case 'plotnext':page+=action.endsWith('next')?1:-1;grid();break;
 case 'inspect':inspect(r.results[i]);break;
 case 'resolve':resolve(r.tasks[i]);break;
 case 'log':log();break;
 case 'queue':popup('All missing sheets',r.tasks.map((t,i)=>choice('resolve',esc(t.id),t.hits+' possible flags · '+t.rows.length+' unlinked',i)).join(''));break;
 case 'unlink':changeLink([...links.keys()][i],'','Manual reversal');break;
 case 'method':guide();break;
 case 'source':popup('Inspection data',`<p>${sourceDetails()} Loading a replacement case clears this session.</p>${dirty?'<button class="btn" data-action="save">Save current case</button>':''}${choice('optics','Public NIST datasets','Separate view · Photomasks, steel pins and wafer probes. Keeps your case open.')}${choice('closures','Moulded caps','Synthetic practice · 120 readings and a saved review')}${choice('demo','Shaft diameters','Synthetic · Three gauges, 380 readings and four missing sheets')}${choice('rings','Piston ring benchmark','125 published diameters · Simulated failure')}${choice('import','Open a local file','CSV data or a saved JSON case')}${choice('sourcecsv','Download current input','Eight inspection columns only')}`);break;
 case 'demo':case 'rings':load(sampleData[action],action==='demo'?'Shaft diameters':'Piston ring benchmark');break;
 case 'gauge':popup('Select a gauge',`<p>Linked readings within the selected dates</p>${fleet.map((g,i)=>choice('choose',esc(g.gauge),num(g.n)+' readings'+(g.gauge===c.gauge?' · Current':''),i)).join('')}<form id="targetForm"><label>Or enter another gauge ID<input name="gauge" required maxlength="64" placeholder="Target gauge ID"></label>${submit('Use gauge')}</form>`);break;
 case 'choose':selectGauge(fleet[i].gauge);break;
 case 'exact':popup('Error scenario',`<form id="exactForm"><p>The sample’s ±2 µm margin is illustrative. Use the quality owner’s documented allowance. Check how the result changes at zero and at the justified bound. Use a positive error when the gauge reads high. Enter up to three decimal places in micrometres.</p><label>Gauge error (µm)<input type="number" name="err" step="0.001" min="-1000" max="1000" value="${c.err/1000}" required></label><label>Extra margin (µm)<input type="number" name="margin" step="0.001" min="0" max="1000" value="${c.margin/1000}" required></label>${submit('Apply scenario')}</form>`);break;
 case 'dates':popup('Review window',`<form id="dateForm"><p>Include readings from both dates. Confirm the last known good check and last use with the quality team.</p><label>Start date<input type="date" name="from" value="${c.from}" required></label><label>End date<input type="date" name="to" value="${c.to}" required></label><button type="button" class="link more" data-action="fulldates">Use full data range</button>${submit('Apply dates')}</form>`);break;
 case 'fulldates':for(let [key,value] of Object.entries(GB.dates(rows)))$('#dateForm [name='+key+']').value=value;break;
 case 'export':popup('Export review',`<p>${esc(c.gauge)} · ${r.counts.flag} flagged · ${r.counts.gap} unlinked</p>${choice('snapshot','Save review record','Add evidence, reviewer, revision, action status and a checksum')}${choice('verifyRecord','Verify a saved record','Compare a review file with a separately stored SHA-256')}${choice('report','Review report · HTML','Printable lot summaries, flagged readings, assumptions and history')}${choice('csv','All results · CSV','Every input row, including records outside the selected scope')}${choice('save','Save case · JSON','Inspection data, settings and link history for reopening here')}${choice('compare','Compare against the original review','Check coverage and mismatches. Save a record with the differences from that screen.')}<p>Exports stay on your device. Keep cases private. Cases contain measurement IDs, readings and history. Evidence notes may contain sensitive details.</p>`);break;
 case 'report':save('Gaugeback-review.html',report(),'text/html');break;
 case 'csv':save('Gaugeback-results.csv',GB.output(r,c),'text/csv');break;
 case 'save':save('Gaugeback-case.json',JSON.stringify({version:'GB-1',name:source,csv:src,settings:c,history:events,order:queueMode}),'application/json');dirty=false;break;
 case 'template':save('Gaugeback-template.csv',closures.csv,'text/csv');break;
 case 'sourcecsv':save('Gaugeback-source.csv',src,'text/csv');break;
 case 'offline':popup('Offline tools',`<p>v{{version}} · 15 December 2026 · Desktop Chromium. Other browsers are unverified. This release adds known-answer checks and a review record.</p><button class="btn" data-action="verify">Run 23 checks</button><p>Run the same engine on a disconnected workstation. The offline app includes the same file check and practice data. No case data is bundled.</p>${location.protocol==='file:'?'<b>You are using a local copy.</b>':'<a class="btn primary" download href="./Gaugeback-offline.html">Download offline app</a> <a class="btn" href="./release.html">Check version &amp; SHA-256</a><h3>Batch processing</h3><p>Save the Node.js script and run it beside your CSV. It writes the result CSV to standard output and the gauge comparison to standard error.</p><code>node gaugeback.cjs checks.csv MX-204 25 2 &gt; results.csv</code><a class="btn" download href="./gaugeback.cjs">Download batch script</a><h3>Source and tests</h3><p>Inspect the calculation engine, rebuild the app or run the tests locally. Requires Node.js 18 or later.</p><a class="btn" download href="./Gaugeback-source.zip">Download source ZIP</a>'}`);break;
 case 'tryimport':reviewColumns(readiness.example,true);break;
 case 'profiles':profileDialog();break;
 case 'import':importDialog();break;
 case 'pick':$('#pick').click();break;
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');if(!el)return;
 tip.hidden=true;try{runAction(el.dataset.action,el)}catch(e){error(e)}
});
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()});
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX!==0){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}});
document.addEventListener('submit',e=>{
 e.preventDefault();let form=e.target,d=Object.fromEntries(new FormData(form));try{
 if(form.id==='linkForm'){changeLink(activeTask.id,d.gauge.trim(),d.note.trim());return}
 if(form.id==='targetForm'){if(!GB.validId(d.gauge.trim()))throw Error('Use a valid gauge identifier.');selectGauge(d.gauge.trim());return}
 let next={...c,...(form.id==='dateForm'?d:{err:Math.round(Number(d.err)*1000),margin:Math.round(Number(d.margin)*1000)})};GB.validate(next);c=next;page=pageR=0;dirty=true;modal.close();render()
 }catch(e){error(e)}
});
$('#pick').onchange=e=>{readFile(e.target.files[0]);e.target.value=''};
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='sheetOrder'){queueMode=el.value;r=GB.replay(rows,c,links);refresh();$('#sheetOrder')?.focus();return}
 if(el.id==='search'){query=el.value;pageR=0;recordTable();return}
 if(el.id==='filter'){filter=el.value;pageR=0;recordTable();return}
 if(['err','margin','drift'].includes(el.id)){
 c[el.id]=el.id==='drift'?el.checked:Math.max(+el.min,Math.min(+el.max,Math.round(+el.value/1000)*1000));if(el.id!=='drift')el.value=c[el.id];
 dirty=true;r=GB.replay(rows,c,links);refresh()
 }
});
document.addEventListener('keydown',e=>{
 if(['err','margin'].includes(e.target.id)&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
 e.preventDefault();e.target.value=+e.target.value+(['ArrowLeft','ArrowDown'].includes(e.key)?-1000:1000);e.target.dispatchEvent(new Event('input',{bubbles:true}))
 }
});
function tooltip(el){
 if(!el||!el.matches('.cell,[data-tip]'))return;
 if(el.dataset.tip)tip.textContent=el.dataset.tip;
 else {const x=r.results[+el.dataset.i];tip.innerHTML='<b>'+esc(x.id)+' · '+labels[x.status]+'</b><br>'+mm(x.v)+' mm · '+esc(x.sheet||x.lot)}
 tip.hidden=false;const b=el.getBoundingClientRect();
 tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,b.left+b.width/2-tip.offsetWidth/2))+'px';
 tip.style.top=(b.top>tip.offsetHeight+12?b.top-tip.offsetHeight-8:b.bottom+8)+'px'
}
document.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')tooltip(e.target.closest('.cell,[data-tip]'))});
document.addEventListener('focusin',e=>tooltip(e.target));
for(let event of ['focusout','pointerout','scroll'])document.addEventListener(event,()=>tip.hidden=true);
load(closures.csv,'Practice · Moulded caps',closures.settings);
