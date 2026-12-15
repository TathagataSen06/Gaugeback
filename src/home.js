'use strict';
(()=>{
const $=selector=>document.querySelector(selector);
const paths={
 down:'m6 9 6 6 6-6',menu:'M3 8h18M3 16h18',close:'M6 6l12 12M6 18 18 6',
 play:'M5 4Q5 1 8 3L20 11Q21 12 20 13L8 21Q5 23 5 20Z',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5',
 code:'M7 6 1 12l6 6m10-12 6 6-6 6M14 4l-4 16',
 list:'M9 5h12M9 12h12M9 19h12M3 5h.9M3 12h.9M3 19h.9',
 gauge:'M3.8 18a10 10 0 1 1 16.4 0H3.8ZM12 14l4-5M6 13h.3M8 8l.4.6M12 6v.8M18 13h-.3',
 grid:'M4.3 3h4.4Q10 3 10 4.3v4.4Q10 10 8.7 10H4.3Q3 10 3 8.7V4.3Q3 3 4.3 3ZM15.3 3h4.4Q21 3 21 4.3v4.4q0 1.3-1.3 1.3h-4.4Q14 10 14 8.7V4.3Q14 3 15.3 3ZM4.3 14h4.4q1.3 0 1.3 1.3v4.4Q10 21 8.7 21H4.3Q3 21 3 19.7v-4.4Q3 14 4.3 14ZM15.3 14h4.4q1.3 0 1.3 1.3v4.4q0 1.3-1.3 1.3h-4.4Q14 21 14 19.7v-4.4Q14 14 15.3 14Z',
 layers:'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 file:'M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2Zm7 0v6h6M8 12h7m-7 4h5',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 11h18',
 flask:'M8 3h8M9 3v7L3 19q-1 2 2 2h14q3 0 2-2l-6-9V3M7 14h10',
 flag:'M5 21V4q3-3 7 0t8 0v10q-4 3-8 0t-7 0',
 gap:'M15 7l2-2a4 4 0 0 1 6 6l-3 3M9 17l-2 2a4 4 0 0 1-6-6l3-3M3 3l18 18M8 3l1 2m-6 3 2 1M16 21l-1-2m6-3-2-1',
 meter:'M4 19v-6M10 19V5M16 19V9M22 19V3',
 check:'M4 12l5 5L20 6',info:'M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20Zm0-6v-5m0-4v.3',
 clock:'M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20Zm0-16v6l4 2',
};
const icon=name=>`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="${name==='play'?'currentColor':'none'}"><path d="${paths[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
document.querySelectorAll('[data-view]').forEach(el=>{el.title=el.textContent.trim();el.setAttribute('aria-label',el.title)});
const menu=$('#menu'),more=$('#resource'),toggle=$('.toggle');
function resource(open){more.setAttribute('aria-expanded',open);$('#downloads').hidden=!open}
function navigation(open){toggle.setAttribute('aria-expanded',open);menu.classList.toggle('open',open);toggle.innerHTML=icon(open?'close':'menu');if(!open)resource(false)}
toggle.onclick=()=>navigation(!menu.classList.contains('open'));
more.onclick=()=>resource($('#downloads').hidden);
document.addEventListener('click',e=>{
 if(!e.target.closest('.more'))resource(false);
 if(!e.composedPath().includes(toggle)&&(!e.target.closest('#menu')||e.target.closest('a')))navigation(false);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!$('#downloads').hidden){resource(false);more.focus()}
  else if(menu.classList.contains('open')){navigation(false);toggle.focus()}
 }
});
const sample=closures.rows,cfg={...closures.settings};
const profile=[
 ['Maya Rao','Quality engineer','Review flagged readings','Compare the recorded values with the proposed error range. Confirm the review window and check the original specifications.','flag'],
 ['Arjun Shah','Metrology lead','Check the instrument','Match the calibration record to a specific gauge and measuring range. Verify the direction of the error and any extra margin.','fleet'],
 ['Sofia Chen','Quality analyst','Find missing records','Check the original inspection sheets for a reliable gauge ID. Leave any uncertain entries unlinked.','queue']
];
const labels={overview:'Overview',records:'Inspections',gauges:'Gauges',evidence:'Evidence',reports:'Reports',gap:'Unlinked',flag:'Flagged',stable:'Unchanged'};
let view='overview',period=4,metric='mean',data,days,subset='visible',page=0,offset=25;
const screen=$('#screen'),dialog=$('#detail'),body=$('#content');
function dates(days){return {from:days===3?'2026-11-03':'2026-11-02',to:days===2?'2026-11-03':'2026-11-05'}}
function refresh(){
 Object.assign(cfg,dates(period));
 data=GB.replay(sample,cfg);
 days=[...new Set(data.visible.map(x=>x.sheet))].map(sheet=>data.visible.filter(x=>x.sheet===sheet));
}
const pathFor=(open='')=>'./workspace.html?case=caps&span='+period+(open?'&open='+open:'');
const avatar=i=>`<span class="avatar" aria-hidden="true" style="--pos:${i*50}%"></span>`;
const row=(k,v)=>`<div class="pair"><span>${k}</span><b>${v}</b></div>`;
const inputLink=(type,text)=>`<a class="pill" href="${pathFor(type)}">${text}</a>`;
function line(values,low,high,width,height){
 const pts=values.map((n,i)=>[i*width/(values.length-1),height*(1-(n-low)/(high-low))]);
 const slopes=pts.map((p,i)=>{
   const a=p[1]-pts[Math.max(0,i-1)][1],b=pts[Math.min(pts.length-1,i+1)][1]-p[1];
   return a*b>0?2*a*b/(a+b):0;
 });
 return pts.reduce((d,[x,y],i)=>{
   if(!i)return 'M0 '+y;
   const [px,py]=pts[i-1],dx=(x-px)/3;
   return d+`C${px+dx} ${py+slopes[i-1]/3} ${x-dx} ${y-slopes[i]/3} ${x} ${y}`;
 },'');
}
function series(id,values,low,high,color,w,h,opacity){
 const d=id==='trend'?values.map((v,i)=>(i?'L':'M')+i*w/(values.length-1)+' '+(h*(1-(v-low)/(high-low)))).join(' '):line(values,low,high,w,h);
 return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity=".015"/></linearGradient></defs><path d="${d}L${w} ${h}H0Z" fill="url(#${id})"/><path d="${d}" stroke="${color}" pathLength="1" fill="none" stroke-width="${id==='trend'?2.5:1.85}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>`;
}
function stat(type,title,num,mark,color){
 const vals=type==='visible'?Array.from({length:20},(_,i)=>data.visible.filter(x=>Math.min(19,Math.floor((x.v-x.l)/5000))===i).length):days.map(d=>d.filter(x=>x.status===type).length);
 const description=type==='visible'?'Reading counts by diameter, in 5 µm intervals':'Sheet '+title.toLowerCase()+' readings';
 return `<button class="metric" style="--i:${({visible:0,flag:1,gap:2})[type]}" data-filter="${type}" title="Inspect ${num} ${title.toLowerCase()} readings"><span class="label">${icon(mark)}${title}</span><strong>${num}</strong><svg class="spark" width="100" height="45" viewBox="0 -3 100 48" preserveAspectRatio="none" role="img" aria-label="${description}"><title>${description}</title>${series('s'+type,vals,Math.min(...vals)-.6,Math.max(...vals)+.5,color,100,37,.31)}</svg></button>`
}
const choose=(id,aria,entries,current)=>`<div class="date"><select aria-label="${aria}" id="${id}">${Object.entries(entries).map(([k,v])=>`<option value="${k}" ${current===k?'selected':''}>${v}</option>`).join('')}</select>${icon('down')}</div>`;
function overview(){
 screen.innerHTML=`<div class="metrics">${stat('visible','In scope',data.visible.length,'meter','#9565ec')}${stat('flag','Flagged',data.counts.flag,'flag','#ff874a')}${stat('gap','Unlinked',data.counts.gap,'gap','#eb76b1')}</div>
 <div class="lower"><div class="panel chart-panel"><div class="card-head"><h3>Deviation <span style="font-size:.83em;font-weight:400;color:#6d6a73">(µm)</span></h3>${choose('metric','Deviation per sheet',{mean:'Sheet mean',peak:'Sheet peak'},metric)}</div><div class="chart" id="plot" role="slider" aria-label="Absolute deviation from 28 mm by inspection sheet" tabindex="0"></div></div>
 <div class="panel team"><div class="card-head"><h3>Sample team</h3><span class="count">3</span></div>${profile.map(([name,role],i)=>`<button class="member" data-person="${i}">${avatar(i)}<span><b>${name}</b><small>${role}</small></span></button>`).join('')}</div></div>`;
 draw();$('#metric').onchange=e=>{metric=e.target.value;draw()};
}
function draw(){
 const period=days.length,first=Number(days[0][0].sheet.slice(3));
 const plot=$('#plot'),v=days.map(group=>group.map(x=>Math.abs(x.v-28000000)/1000)).map(a=>metric==='mean'?a.reduce((s,x)=>s+x,0)/a.length:Math.max(...a));
 const high=50,step=high/5;
 const ticks=Array.from({length:6},(_,i)=>i*step);
 const tickCount=Math.min(v.length,5);
 const labelPoints=Array.from({length:tickCount},(_,i)=>Math.round(i*(period-1)/(tickCount-1)));
 plot.innerHTML=`<svg viewBox="0 0 500 150" preserveAspectRatio="none" aria-hidden="true">${ticks.map(t=>`<path d="M0 ${150-150*t/high}h500" fill="none" stroke="#e9e8ef" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`).join('')}${series('trend',v,0,high,'#ef9965',500,150,.33)}</svg>
 ${ticks.map(t=>`<span aria-hidden="true" class="tick" style="top:${100-100*t/high}%">${t}</span>`).join('')}
 ${labelPoints.map((j,i)=>`<span aria-hidden="true" class="xtick" style="left:${100*j/(period-1)}%;${i===0?'transform:translateX(-20%)':''}">QC-${first+j}</span>`).join('')}<div class="cross"><i></i><output></output></div>`;
 const track=plot.querySelector('.cross'),label=plot.querySelector('output');
 let current;
 plot.setAttribute('aria-valuemin',first);plot.setAttribute('aria-valuemax',first+period-1);
 function update(i){
   current=Math.max(0,Math.min(period-1,i));
   const x=current*100/(period-1),y=100-v[current]*100/high;
   track.style.left=x+'%';track.style.setProperty('--y',y+'%');
   track.className='cross'+(x<13?' start':x>87?' end':'');
   label.textContent=v[current].toFixed(metric==='mean'?1:0)+' µm';
   plot.querySelectorAll('.xtick').forEach(t=>t.classList.toggle('highlight',t.textContent==='QC-'+(first+current)));
   plot.setAttribute('aria-valuenow',first+current);
   plot.setAttribute('aria-valuetext','QC-'+(first+current)+', '+label.textContent);
   plot.title='Absolute deviation from 28 mm · '+plot.getAttribute('aria-valuetext');
 }
 function point(e){const b=plot.getBoundingClientRect();update(Math.round((e.clientX-b.left)*(period-1)/b.width));label.textContent=plot.getAttribute('aria-valuetext')}
 plot.onpointermove=point;plot.onpointerdown=point;plot.onpointerleave=()=>update(current);
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();update(e.key==='Home'?0:e.key==='End'?period-1:current+(e.key==='ArrowLeft'?-1:1))}};
 update(period===20?11:Math.floor(period*.56))
}
function inspections(){
 const list=data.visible.filter(x=>subset==='visible'||x.status===subset),n=5;
 const start=page*n;
 screen.innerHTML=`<div class="panel"><div class="card-head"><h3>${list.length} readings</h3>${choose('filter','Filter readings',{visible:'All in scope',flag:'Flagged',gap:'Unlinked',stable:'Unchanged'},subset)}</div>
 ${list.slice(start,start+n).map(x=>`<button class="row row-btn" data-record="${x.index}"><span><b>${x.id}</b><small>${x.lot}</small></span><span>${GB.mm(x.v)} mm</span><span class="status ${x.status}">${labels[x.status]}</span></button>`).join('')}
 <div class="controls"><button data-page="-1" ${!page?'disabled':''}>Previous</button>${list.length?start+1:0}–${Math.min(start+n,list.length)} of ${list.length}<button data-page="1" ${start+n>=list.length?'disabled':''}>Next</button></div></div>`;
 $('#filter').onchange=e=>{subset=e.target.value;page=0;inspections();$('#filter').focus()}
}
function action(mark,title,description,attrs,suffix=''){
 return `<button class="action-row" ${attrs}>${icon(mark)}<span><b>${title}</b><small>${description}</small></span>${suffix}</button>`;
}
function render(){
 $('#panelTitle').textContent=labels[view];
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
 screen.classList.remove('swap');void screen.offsetWidth;screen.classList.add('swap');
 if(view==='overview')return overview();
 if(view==='records')return inspections();
 if(view==='gauges'){
 const items=GB.fleet(sample,cfg);
 screen.innerHTML=`<div class="panel"><h3>Compare gauges</h3><p class="helper">Each row applies the same +25 µm scenario to a different instrument. The overview follows MC-07.</p>${items.map(g=>action('gauge',g.gauge,g.n+' linked readings · '+g.lots.size+' lots','data-gauge="'+g.gauge+'"',g.flag+' flagged')).join('')}</div>`;
 }
 if(view==='evidence'){
 screen.innerHTML=`<div class="panel"><h3>${data.tasks.length} ${data.tasks.length===1?'sheet':'sheets'} to verify</h3><p class="helper">Check each original sheet before assigning a gauge ID.</p>${data.tasks.map((t,i)=>action('file',t.id,t.rows.length+' unlinked readings','data-sheet="'+i+'"',t.hits+' possible '+(t.hits===1?'flag':'flags'))).join('')}</div>`;
 }
 if(view==='reports'){
 screen.innerHTML=`<div class="panel"><h3>Sample case · MC-07</h3><p class="helper">These exports use simulated readings. Choose a CSV here or open the complete review for a printable report.</p>${action('download','Results CSV','All 120 rows with scope and status','data-results')}${action('layers','Input CSV','Original sample with blank IDs','data-sample')}<a class="action-row" href="${pathFor('export')}">${icon('file')}<span><b>Review report</b><small>Open export options in the workspace</small></span></a></div>`;
 }
}
function switchTab(target,filter='visible'){
 view=target;page=0;subset=filter;render();
}
$('#days').onchange=e=>{period=Number(e.target.value);refresh();page=0;render()};
function csv(name,text){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function popup(title,html,context='Sample case · MC-07'){
 $('#context').textContent=context;body.innerHTML='<h2 id="dialogTitle" tabindex="-1">'+title+'</h2>'+html;
 if(!dialog.open)dialog.showModal();
 else $('#dialogTitle').focus({preventScroll:true});
 dialog.scrollTop=0
}
function inspect(index){
 const x=data.results[index];
 const desc=x.status==='gap'?'The gauge ID is missing. The range below applies only if the sheet confirms MC-07.':x.status==='flag'?'The simulated range crosses a limit. An engineer needs to check the evidence.':'The full range stays within both limits in this scenario.';
 popup(x.id+' · '+labels[x.status],`<p>${desc}</p><div class="casebox">${row('Recorded',GB.mm(x.v)+' mm')}${row('Scenario range',GB.mm(x.min)+' – '+GB.mm(x.max)+' mm')}${row('Limits','27.950 – 28.050 mm')}${row('Inspection sheet',x.sheet)}${row('Gauge',x.gauge||'Unknown')}</div>${inputLink(x.status,'Review in workspace')}`)
}
function detail(b){
 const d=b.dataset;
 if(d.person!==undefined){
  const [name,role,task,explanation,action]=profile[d.person];
  popup(task,`<div class="member">${avatar(d.person)}<span><b>${name}</b><small>${role}</small></span></div><p>${explanation}</p>${inputLink(action,'Explore this task')}`,'Sample team · Illustrative role')
 }
 if(d.record!==undefined)inspect(+d.record);
 if(d.gauge){
  const g=GB.fleet(sample,cfg).find(g=>g.gauge===d.gauge);
  popup(g.gauge,`<p>Apply a simulated error from zero to +25 µm with a ±2 µm margin to the linked readings for this gauge.</p><div class="casebox">${row('Linked readings',g.n)}${row('Flagged for review',g.flag)}${row('Unchanged',g.n-g.flag)}</div>${inputLink('fleet','Open gauge fleet')}`,'Sample gauge comparison')
 }
 if(d.sheet!==undefined){
  const t=data.tasks[d.sheet];
  popup('Sheet '+t.id,`<p>If this sheet confirms MC-07, the flagged count would change from ${data.counts.flag} to ${data.counts.flag+t.hits}. Verify the original record first.</p><div class="casebox">${row('Lot',[...t.lots].join(', '))}${row('Unlinked readings',t.rows.length)}${row('Possible flags',t.hits)}</div>${inputLink('queue','Review sheets in workspace')}`)
 }
}
const sampleConfig=()=>({...cfg,...dates(4),err:offset*1000});
function walkthrough(step){
 const config=sampleConfig(),a=GB.replay(sample,config),t=a.tasks.find(x=>x.id==='QC-18'),linked=GB.replay(sample,config,new Map([[t.id,'MC-07']]));
 const head='Guided demo · '+step+' of 3';
 const sign=n=>(n>0?'+':'')+n;
 if(step===1){
  popup('Replay a calibration error',`<p>Imagine gauge MC-07 reads high or low. Move the slider to see how many readings could cross a limit in the four-day sample.</p>
  <div class="casebox"><div class="pair"><label for="offset">Gauge error</label><b id="amount">${sign(offset)} µm</b></div>
  <input type="range" id="offset" min="-50" max="50" value="${offset}" step="1">
  <div class="pair"><span>−50 µm</span><span>+50 µm</span></div></div>
  <div class="casebox"><div class="pair"><span>Flagged for review</span><b class="big" id="flagCount" aria-live="polite">${a.counts.flag}</b></div>${row('Missing gauge IDs',a.counts.gap)}</div>
  <p class="aside-note">The scenario includes drift from zero and an extra ±2 µm margin.</p>
  <div class="step-nav"><button class="text-btn" data-close>Close demo</button><button class="pill" data-step="2">Check a sheet</button></div>`,head);
  $('#offset').oninput=e=>{offset=Number(e.target.value);$('#amount').textContent=sign(offset)+' µm';$('#flagCount').textContent=GB.replay(sample,sampleConfig()).counts.flag}
 }
 if(step===2){
  popup('Check the missing gauge ID',`<p>Sheet QC-18 has ${t.rows.length} readings without a gauge ID. Suppose the original sheet confirms that all six belong to MC-07.</p>
  <div class="casebox">${row('Simulated sheet','QC-18')}${row('Gauge on sheet','MC-07')}${row('Additional flags',t.hits)}</div>
  <p class="aside-note">The demo uses a fictional confirmation. In a real case, leave the ID blank until you have evidence.</p>
  <div class="step-nav"><button class="text-btn" data-step="1">Back</button><button class="pill" data-step="3">Simulate link</button></div>`,head);
 }
 if(step===3){
  popup('Review the result',`<p>Linking the six readings ${t.hits?'adds '+t.hits+' to the flagged count':'leaves the flagged count unchanged'}. Every reading in scope now has a gauge ID.</p>
  <div class="casebox">${row('Error setting',sign(offset)+' µm')}${row('In scope',linked.visible.length)}${row('Flagged',linked.counts.flag)}${row('Unchanged',linked.counts.stable)}${row('Still unlinked',linked.counts.gap)}</div>
  <p class="aside-note">Open this simulated case to inspect individual readings and export the review. A flag alone cannot establish a defect.</p>
  <div class="step-nav"><button class="text-btn" data-step="2">Back</button><a class="pill" href="./workspace.html?case=caps&example=linked&offset=${offset}">Open this case</a></div>`,head)
 }
}
function reveal(){
 $('#product').scrollIntoView({block:'start'});const t=document.querySelector('.tools [aria-pressed=true]');t.focus({preventScroll:true});t.parentNode.scrollLeft=Math.max(0,t.offsetLeft-50)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.tour!==undefined){offset=25;walkthrough(1)}
 if(d.step)walkthrough(+d.step);
 if(d.close!==undefined)dialog.close();
 if(d.view)switchTab(d.view);
 if(d.show){period=4;$('#days').value=4;refresh();switchTab(d.show);reveal()}
 if(d.filter){switchTab('records',d.filter);$('#filter').focus({preventScroll:true})}
 if(d.page){page+=+d.page;inspections();const t=document.querySelector('[data-page="'+d.page+'"]');(t.disabled?$('#filter'):t).focus({preventScroll:true})}
 if(d.results!==undefined)csv('Gaugeback-sample-results.csv',GB.output(data,cfg));
 if(d.sample!==undefined||b.id==='template')csv('Gaugeback-sample.csv',closures.csv);
 detail(b);
});
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()});
// Three precision studies. Shapes are drawn locally, independently of customer data.
const studies=document.querySelectorAll('.sculpture');
studies.forEach((holder,index)=>{
 const ramps=['#a585ed','#ffc4a7','#fff5ef','#ffb5cb','#ce9de0','#fff1ef','#9f93df'];
 const stops=ramps.map((color,j)=>`<stop offset="${j/(ramps.length-1)}" stop-color="${color}"/>`).join('');
 const contours=Array.from({length:index===1?24:86},(_,i)=>{
  const u=i/(index===1?23:85),flat=index===1;
  const cx=index===0?149:150+30*Math.sin(u*5.2);
  const cy=index===0?140-59*u:flat?172-115*u:214-203*u;
  const angle=index===0?-24:flat?-13+26*u:154*u-32;
  const shape=flat?'<rect x="-89" y="-63" rx="13" width="178" height="126" transform="scale(1 .57) skewX(-25)"/>':index===0?'<ellipse rx="107" ry="48"/>' :'<ellipse rx="'+(51+42*Math.sin(u*3.14))+'" ry="28"/>';
  return `<g transform="translate(${cx} ${cy}) rotate(${angle})" fill="url(#alloy${index})" fill-opacity="${flat?'.34':'.16'}" stroke="url(#edge${index})" stroke-width="${flat?1.6:.85}">${shape}</g>`
 }).join('');
 holder.innerHTML=`<svg viewBox="0 0 300 240"><defs><linearGradient id="alloy${index}" x2="1" y2=".45">${stops}</linearGradient><linearGradient id="edge${index}" x1="1" x2="0" y2=".2">${stops}</linearGradient></defs>${contours}</svg>`;
});
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting){
    e.target.classList.add('in-view');observer.unobserve(e.target)
   }
 },{threshold:.08});
 for(const e of document.querySelectorAll('.section h2,.flow article,.faq details,.closing')){e.classList.add('reveal');observer.observe(e)}
}
refresh();render();
})();
