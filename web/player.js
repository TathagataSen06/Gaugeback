(()=>{
 const find=s=>document.querySelector(s),canvas=find('canvas'),film=createShowcase(canvas,closures);
 const player=find('#player'),play=find('#play'),slider=find('input'),expand=find('#expand');
 let active=-1,t=0,playing=false,start=0,request=0,lastPaint=-100;
 const clock=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
 const chapters=film.chapters.map((name,i)=>{
  const button=document.createElement('button'),item=document.createElement('li');
  item.textContent=clock(film.timepoints[i])+'  '+film.captions[i].join(' ');
  find('ol').append(item);button.textContent=name;button.onclick=()=>seek(film.timepoints[i]+(playing?0:i===4?6:5));
  find('nav').append(button);return button;
 });
 function paint(){
  const i=film.draw(t===0&&!playing?4:t);
  slider.value=t;find('#clock').textContent=clock(t);
  if(i!==active){
   active=i;chapters.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));
   find('#caption').textContent=film.captions[i].join(' ');
  }
 }
 function tick(now){
  if(!playing)return;
  t=Math.min(90,Math.max(0,(now-start)/1000));
  if(t>=90){paint();pause();return}
  if(now-lastPaint>=1000/30){paint();lastPaint=now}
  request=requestAnimationFrame(tick);
 }
 function seek(v){t=v;start=performance.now()-t*1000;paint();if(t===90)pause();else if(!playing)play.textContent='Play'}
 function pause(){playing=false;cancelAnimationFrame(request);play.textContent=t>=90?'Replay':'Play'}
 function toggle(){
  if(playing)return pause();
  playing=true;play.textContent='Pause';seek(t>=90?0:t);request=requestAnimationFrame(tick);
 }
 play.onclick=canvas.onclick=toggle;slider.oninput=()=>seek(Number(slider.value));
 expand.hidden=!document.fullscreenEnabled;
 expand.onclick=()=>document.fullscreenElement?document.exitFullscreen():player.requestFullscreen();
 document.onfullscreenchange=()=>expand.textContent=document.fullscreenElement?'Exit':'Full screen';
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 for(const key of ['inspection','archive'])find('#'+key).onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([key==='inspection'?closures.csv:closures.archive],{type:'text/csv'}));
  a.download='Gaugeback-synthetic-'+key+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 paint();document.fonts.ready.then(paint);
 if(!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle();
})();
