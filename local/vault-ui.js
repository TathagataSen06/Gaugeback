// Only injected by the local server. The session key is never persisted in a case.
(()=>{
 const key=location.hash.slice(1);
 history.replaceState(null,'','/');
 let current=null;
 const launch=document.createElement('button');
 launch.className='btn';launch.textContent='Local cases';
 Object.assign(launch.style,{margin:'12px 0 0',background:'#f2ebff'});
 document.querySelector('main').prepend(launch);
 const doc=()=>({version:'GB-1',name:source,csv:src,settings:c,history:events,order:queueMode});
 async function call(action,data={}){
   if(!/^[a-f0-9]{64}$/.test(key))throw Error('Reopen the link printed by the local server.');
   const response=await fetch('/vault/'+action,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(data)});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Local server unavailable.');
   return result;
 }
 function action(fn){
   return async e=>{
     const button=e.currentTarget;
     button.disabled=true;
     try{await fn()}catch(err){error(err)}finally{button.disabled=false}
   };
 }
 async function show(){
   const {versions}=await call('list');
   if(current?.rows!==rows)current=null;
   popup('Local cases','<p>Saved on this workstation only. Reference files stay out of the database.</p>'+
     '<label>Case label<input id="vaultName" maxlength="80" placeholder="Use a short, de-identified label"></label>'+
     '<div class="pilot-end"><button type="button" class="btn" id="newCase">'+(current?'Save separate case':'Save case locally')+'</button>'+
     (current?'<button type="button" class="btn primary" id="reviseCase">Save revision</button>':'')+'</div>'+
     '<button class="link more" type="button" id="localCheck">Replay on this workstation</button><p id="localResult" role="status"></p>'+
     '<div class="pilot-end"><button class="btn" id="localBackup">Back up now</button> <button class="btn" id="localAudit">Export activity</button></div>'+
     '<p>Each save and deletion triggers a backup. The latest seven copies can contain deleted records. Export counts shares no IDs. Only send totals with permission.</p>'+
     '<h3>Saved revisions</h3><div id="revisions"></div>',true);
   const name=$('#vaultName');name.value=current?.title||'';
   async function persist(revise){
     const label=name.value.trim();
     if(!label)throw Error('Enter a case label.');
     const snapshot=JSON.stringify(doc());
     const original=rows;
     const reply=await call('save',{doc:JSON.parse(snapshot),id:revise?current.id:null,version:revise?current.version:0,title:label});
     if(original===rows&&snapshot===JSON.stringify(doc())){
       current={rows,id:reply.id,version:reply.version,title:label};dirty=false;
     }
     if(name.isConnected)modal.close();
     if(reply.backup.ok)toast('Saved locally · revision '+reply.version+' · backed up');
     else alert('Saved locally, but the backup failed. Check disk space and access, then use Back up now.');
   }
   $('#newCase').onclick=action(()=>persist(false));
   if(current)$('#reviseCase').onclick=action(()=>persist(true));
   $('#localCheck').onclick=action(async()=>{
     const out=$('#localResult');
     const result=await call('replay',{doc:doc()});
     out.textContent=result.counts.flag+' flagged · '+result.counts.gap+' unlinked · '+result.sheets+' sheets to check';
   });
   $('#localBackup').onclick=action(async()=>{
     const b=await call('backup');
     if(!b.ok)throw Error('Backup failed. Check storage and folder access.');
     $('#localResult').textContent='Backup verified · '+new Date(b.at).toLocaleString();
   });
   $('#localAudit').onclick=action(async()=>save('Gaugeback-local-activity.json',JSON.stringify(await call('audit'),null,2),'application/json'));
   const container=$('#revisions');
   if(!versions.length)container.textContent='No saved cases yet.';
   const seen=new Set();
   for(const record of versions){
     const {id,version,title,saved}=record;
     const block=document.createElement('div');
     const label=document.createElement('p');
     label.textContent=title+' · '+id.slice(0,8)+' · revision '+version+' · '+new Date(saved).toLocaleString();
     block.append(label);
     const latest=!seen.has(id);seen.add(id);
     function add(text,fn){
       const b=document.createElement('button');b.className='btn';b.style.margin='0 8px 10px 0';b.textContent=text;
       b.onclick=action(fn);block.append(b);
     }
     add('Open',async()=>{
       if(dirty&&!confirm('Replace the unsaved review with this revision?'))return;
       const item=await call('load',{id,version});
       if(!name.isConnected||!modal.open)return;
       const d=item.doc;load(d.csv,d.name,d.settings,d.history,d.order);
       current=latest?{id,version,rows,title:item.title}:null;
       toast(latest?'Opened saved case':'Earlier version · save changes as a separate case');
     });
     add('Export results',async()=>save('Gaugeback-r'+version+'.csv',(await call('export',{id,version})).csv,'text/csv'));
     add('Export counts',async()=>{
       const {counts}=await call('replay',{id,version});
       save('Gaugeback-counts.json',JSON.stringify({format:'GB-counts-1',counts}),'application/json');
     });
     if(latest)add('Delete case',async()=>{
       if(!confirm('Delete all live revisions? Copies can remain in the last seven backups and in exports.'))return;
       const reply=await call('delete',{id,version});
       if(!reply.backup.ok)alert('Case deleted. Backup failed. Check the backup folder.');
       if(current?.id===id){current=null;dirty=true}
       await show();
     });
     container.append(block);
   }
 }
 launch.onclick=action(show);
})();
