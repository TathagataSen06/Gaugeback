// The only permitted network inputs here are built-in demo controls.
(()=>{
 const query=s=>document.querySelector(s);
 function snapshot(study){
   if(study==='shafts')return {study,error:Number(query('#offset').value),days:20};
   if(study==='pins')return {study,error:Number(query('#pinError').value)};
   if(study==='optics')return {study,day:Number(query('[data-day][aria-pressed=true]').dataset.day)};
   if(study==='probes')return {study,probe:query('#probePick').value,run:query('#runPick').value};
   return {study:'comparison'};
 }
 function format(args,s){
   if(args.study==='shafts')return s.flag+' flagged · '+s.gap+' unlinked';
   if(args.study==='pins')return s.crossings+' new crossings · '+s.inside+' still inside';
   if(args.study==='optics')return 'Day '+args.day+' · '+s.outside+' of '+s.records+' outside control limits';
   if(args.study==='probes')return s.records+' summaries · '+s.repeatKeys+' repeated keys';
   return s.agreed+' matches · '+s.differences+' differences';
 }
 function reset(){
   document.querySelectorAll('.server-result').forEach(el=>el.textContent='');
 }
 document.addEventListener('input', reset);
 document.addEventListener('change',reset);
 document.addEventListener('click',async e=>{
   if(e.target.closest('[data-offset],[data-day]'))reset();
   const button=e.target.closest('[data-server-check]');
   if(!button||button.disabled)return;
   const out=button.parentNode.querySelector('.server-result');
   const study=button.dataset.serverCheck;
   button.disabled=true;out.textContent='Checking…';
   try{
     const body=JSON.stringify(snapshot(study));
     const res=await fetch('/api/replay',{method:'POST',headers:{'Content-Type':'application/json','X-Gaugeback':'1'},body});
     if(!res.ok)throw Error();
     const data=await res.json();
     if(!button.isConnected||body!==JSON.stringify(snapshot(study)))return;
     const line=format(snapshot(study),data.summary);
     const local=query('#nResult strong');
     if((local&&line!==local.textContent)||(study==='shafts'&&Number(query('#flagCount').textContent)!==data.summary.flag)){
       out.textContent='Results differ. Refresh the demo before comparing.';return;
     }
     out.textContent='Server replay · '+line;
   }catch{out.textContent='Server check unavailable. The local result is still visible.'}
   finally{button.disabled=false}
 });
})();
