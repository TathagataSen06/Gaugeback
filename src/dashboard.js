// Pure aggregation keeps large files readable without discarding small lots.
function lotSeries(lots,key,limit=18){
 const groups=[],count=lots.size,size=Math.min(count,limit);
 let i=0;
 for(const [lot,group] of lots){
  const bin=Math.floor(i++*size/count);
  if(!groups[bin])groups[bin]={first:lot,last:lot,lots:0,n:0};
  const point=groups[bin];point.lots++;point.last=lot;
  for(const x of group)if(key==='visible'||x.status===key)point.n++;
 }
 return groups
}
let trendKey='flag';
function lotChart(){
 const chart=$('#trend'),series=lotSeries(r.lots,trendKey),len=series.length;
 if(!len){$('#trendNote').textContent='';chart.innerHTML='<div class="empty">No lots in this review window.</div>';return}
 const step=Math.max(1,Math.ceil(Math.max(...series.map(x=>x.n))/4));
 const val=i=>len===1?50:i*100/(len-1);
 const top=n=>100-25*n/step;
 const shape=len===1?'M0 '+top(series[0].n)+'H100':series.map(({n},i)=>(i?'L':'M')+val(i)+' '+top(n)).join(' ');
 const points=[...new Set([0,Math.floor((len-1)/2),len-1])];
 const title=p=>p.first+(p.lots>1?' – '+p.last:'');
 chart.innerHTML=`<div class="trace" role="slider" aria-label="${esc($('#series').selectedOptions[0].textContent)} by lot" aria-valuemin="1" aria-valuemax="${len}" tabindex="0">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="apricot" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--tone)" stop-opacity=".49"/><stop offset="1" stop-color="var(--tone)" stop-opacity=".03"/></linearGradient></defs>
 <path d="M0 0H100M0 25H100M0 50H100M0 75H100M0 100H100" stroke="#e9e6e8" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
 <path class="wash" d="${shape}V100H0Z" fill="url(#apricot)"/><path class="stroke" d="${shape}" fill="none" stroke="var(--tone)" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" pathLength="1"/>
 </svg>
 ${[0,1,2,3,4].map(i=>`<span class="yaxis" aria-hidden="true" style="bottom:${i*25}%">${num(i*step)}</span>`).join('')}
 ${points.map(i=>`<span class="xaxis" aria-hidden="true" style="left:${val(i)}%">${esc(series[i].first)}</span>`).join('')}
 <div class="marker"><i></i><output></output></div></div>`;
 const graph=chart.firstChild,marker=graph.querySelector('.marker');
 graph.style.setProperty('--tone',({flag:'#ef8e59',gap:'#af85df',stable:'#61a295',visible:'#71648a'})[trendKey]);
 let current=0;
 function seek(i){
  current=Math.max(0,Math.min(len-1,i));
  const p=series[current],x=val(current),y=top(p.n);
  marker.style.left=x+'%';marker.style.setProperty('--height',y+'%');
  marker.style.setProperty('--shift',x<22?'-14%':x>78?'-86%':'-50%');
  const value=title(p)+' · '+num(p.n);
  graph.setAttribute('aria-valuenow',current+1);graph.setAttribute('aria-valuetext',value);
  marker.querySelector('output').textContent=value;
 }
 graph.onpointerdown=graph.onpointermove=e=>{const b=graph.getBoundingClientRect();seek(Math.round((e.clientX-b.left)*(len-1)/b.width))};
 graph.onkeydown=e=>{
  const next={ArrowLeft:current-1,ArrowRight:current+1,ArrowUp:current+1,ArrowDown:current-1,Home:0,End:len-1}[e.key];
  if(Number.isInteger(next)){e.preventDefault();seek(next)}
 };
 seek(Math.floor(len*.57));
 $('#trendNote').textContent=len<r.lots.size?num(r.lots.size)+' lots in '+len+' groups, in file order':'Readings across '+num(len)+(len===1?' lot':' lots')+' in file order';
}
function summaryStats(){
 const all=r.visible.length;
 const stats=[['visible',all,'In scope',num(r.lots.size)+(r.lots.size===1?' lot':' lots')],['flag',r.counts.flag,'Flagged','Check limits'],['gap',r.counts.gap,'Unlinked',num(r.tasks.length)+(r.tasks.length===1?' sheet':' sheets')],['stable',r.counts.stable,'Unchanged','Within limits']];
 const zone=$('#stats');
 if(!zone.children.length)zone.innerHTML=stats.map(([key,n,label],i)=>`<button data-action="filter" data-key="${key}" style="--i:${i}"><span class="status">${i?'<span class="key '+key+'"></span>':icon('graph',15)}${label}</span><strong></strong><small></small></button>`).join('');
 stats.forEach(([key,n,label,desc],i)=>{
  const el=zone.children[i],value=el.querySelector('strong');
  if(value.textContent!==num(n)){
    if(value.textContent&&!matchMedia('(prefers-reduced-motion: reduce)').matches)value.animate?.([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:175});
    value.textContent=num(n)
  }
  el.querySelector('small').textContent=desc;
  if(view==='records')el.setAttribute('aria-pressed',key===filter?'true':'false')
 })
}
function team(){
 if(!demo())return;
 popup('Sample review team',`<p>These three fictional roles show who might check each part of a case. No one else has access to your data.</p>
 ${[['Maya Rao','Quality engineer','Check flagged readings','filter'],['Arjun Shah','Metrology lead','Compare gauges','fleet'],['Sofia Chen','Quality analyst','Trace missing IDs','evidence']].map(([name,role,action,id],i)=>`<button class="choice" data-action="${id}" data-key="flag"><span class="portrait" style="--i:${i}"></span><span><b>${name}</b><small>${role} · ${action}</small></span>${icon('next',16)}</button>`).join('')}`)
}
function jumpToEvidence(){
 if(view!=='replay'){view='replay';render()}
 modal.close();
 const section=$('#tasks');section.focus({preventScroll:true});
 section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
}
function activateRail(){
 const active=$('.views [aria-current=page]'),bar=$('.views');
 if(!active)return;
 bar.style.setProperty('--x',active.offsetLeft+'px');bar.style.setProperty('--y',active.offsetTop+'px');
 bar.style.setProperty('--w',active.offsetWidth+'px');bar.style.setProperty('--h',active.offsetHeight+'px')
}
if(typeof window!=='undefined'){
 window.addEventListener('resize',activateRail);
 document.fonts?.ready.then(activateRail);
}else if(typeof module!=='undefined')module.exports={lotSeries};

