'use strict';
(()=>{
const $=s=>document.querySelector(s);
const kinds={trace:'Trace a missing gauge',calibration:'Check a calibration',comparison:'Compare an archived review'};
const roles={owner:'Owner',admin:'Administrator',reviewer:'Reviewer',viewer:'Viewer',auditor:'Auditor'};
const actions={sent:['accept','to','Accept review'],reviewing:['finish','to','Mark reviewed'],reviewed:['close','from','Close review'],closed:['reopen','from','Reopen'],'needs evidence':['resubmit','from','Resubmit after checking']};
const e=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const time=t=>new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
const area=(title,body)=>'<section class="card"><h2>'+e(title)+'</h2>'+body+'</section>';
const btn=(a,title,id='',style='pale')=>'<button type="button" class="'+style+'" data-op="'+a+'" data-id="'+e(id)+'">'+e(title)+'</button>';
const opts=(arr,pick)=>arr.map(([id,v])=>'<option value="'+e(id)+'" '+(id===pick?'selected':'')+'>'+e(v)+'</option>').join('');
const input=(key,title)=>'<label>'+title+'<input name="'+key+'" required maxlength="32" autocomplete="off"></label>';
const form=(op,body,label,id='')=>'<form data-form="'+op+'" data-id="'+e(id)+'">'+body+'<button>'+e(label)+' <span>↗</span></button></form>';
const cardGrid=(main,side)=>'<div class="grid"><div class="stack">'+main+'</div><div class="stack">'+side+'</div></div>';
let model,tab='Reviews',busy=false,expiry,filter='',noticeTimer;
function notice(text){
  clearTimeout(noticeTimer);$('#status').textContent=text;
  if(text)noticeTimer=setTimeout(()=>$('#status').textContent='',10500);
}
function lock(){
  clearTimeout(expiry);model=null;tab='Reviews';filter='';
  $('#desk').replaceChildren();$('#desk').hidden=true;$('#gate').hidden=false;
  $('#refresh').hidden=$('#logout').hidden=true;$('#login').reset();
  $('#oneKey').value='';$('#reveal').close();
}
function reveal(code){
  const join=code.startsWith('join.');
  $('#keyTitle').textContent=join?'One-use invitation':'Your personal sign-in key';
  $('#keyInfo').textContent=join?'Send this privately to the intended person with the team sign-in page. It expires in 24 hours. No email has been sent.':'Save this key in a password manager before you continue. It appears only once. Keep it private.';
  $('#oneKey').value=code;$('#copyKey').textContent='Copy key';$('#reveal').showModal();
}
$('#dismiss').onclick=()=>{$('#oneKey').value='';$('#reveal').close()};
$('#reveal').oncancel=ev=>ev.preventDefault();
$('#copyKey').onclick=async()=>{
  try{await navigator.clipboard.writeText($('#oneKey').value);$('#copyKey').textContent='Copied'}catch{$('#oneKey').select();$('#copyKey').textContent='Select and copy'}
};
async function call(action,fields={}){
  if(busy)return;
  busy=true;const old=model;
  const body={action,...fields};
  if(old&&action!=='view'){body.company=old.id;if(action!=='logout')body.rev=old.rev}
  $('#desk').inert=true;$('#login').inert=true;notice('Working…');
  try{
    const response=await fetch('/api/team',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Gaugeback':'1'},body:JSON.stringify(body)});
    const data=await response.json();
    if(!response.ok){
      if(response.status===401){lock();notice(action==='view'&&!old?'':data.error);return}
      throw Error(data.error||'Request failed.');
    }
    if(action==='logout'){lock();notice('Signed out.');return}
    const {code,...view}=data;
    if(!old||old.id!==view.id){tab='Reviews';filter=''}
    model=view;clearTimeout(expiry);
    expiry=setTimeout(()=>{lock();notice('Session ended. Sign in to continue.')},Math.max(1,view.me.expires-Date.now()));
    $('#login').reset();$('#gate').hidden=true;$('#desk').hidden=$('#refresh').hidden=$('#logout').hidden=false;
    render();if(code)reveal(code);
    notice(action==='view'||action==='login'?'':action==='restore'?'Review board restored. Accounts and permissions were preserved.':action==='backup'?'Backup saved and verified.':'Saved.');
  }catch(err){if(!model)lock();notice(err.message||'Could not reach the server. Refresh before retrying.')}
  finally{busy=false;$('#desk').inert=false;$('#login').inert=false}
}
const name=id=>model.sites.find(s=>s.id===id)?.name||id;
const assigned=id=>model.sites.some(s=>s.id===id&&s.assigned);
const editor=()=>['reviewer','owner','admin'].includes(model.me.role);
const siteOpts=sites=>opts(sites.map(s=>[s.id,s.name]));
function report(row){
  const [op,side,title]=actions[row.state];
  const allowed=editor()&&assigned(row[side]);
  const c=row.counts;
  return '<div class="item"><div class="line"><h3>'+e(name(row.from))+' → '+e(name(row.to))+'</h3><span class="chip '+e(row.state)+'">'+e(row.state)+'</span></div>'+
  '<p>'+e(kinds[row.topic])+'</p><small>'+e(row.source==='practice'?'Practice':'Shared totals')+' · '+row.id.slice(0,8)+' · '+e(time(row.updated))+'</small>'+
  '<div class="tags"><span>'+c.flag+' flagged</span><span>'+c.gap+' unlinked</span><span>'+c.stable+' within</span><span>'+c.out+' outside scope</span></div>'+
  (allowed?'<div class="bar">'+btn(op,title,row.id,'')+(row.state==='reviewing'?btn('question','Request evidence check',row.id):'')+'</div>':
    row.state==='closed'?'':'<p class="small">Next step at '+e(name(row[side]))+'</p>')+'</div>';
}
function reviews(){
  const visible=model.sites.filter(s=>s.assigned);
  const rows=model.reviews.filter(r=>!filter||[r.from,r.to].includes(filter));
  const pending=rows.filter(r=>r.state!=='closed'&&assigned(r[actions[r.state][1]]));
  const stats=['Shared reviews','Awaiting your site','Closed'].map((s,i)=>'<article><strong>'+[rows.length,pending.length,rows.filter(r=>r.state==='closed').length][i]+'</strong><small>'+s+'</small></article>').join('');
  const select='<label>Filter by factory<select id="filter">'+opts([['','All assigned factories'],...visible.map(s=>[s.id,s.name])],filter)+'</select></label>';
  const dest=model.sites.filter(s=>s.id!==visible[0]?.id);
  const fields=['flag','gap','stable','out'].map((k,i)=>'<label>'+['Flagged','Unlinked','Within limits','Outside scope'][i]+'<input name="'+k+'" type="number" min="0" max="1000000" step="1" required value="'+[25,14,161,180][i]+'"></label>').join('');
  const sender=!editor()?'<p>Your account has read access. A reviewer can send or respond to a handoff.</p>':!dest.length?
    '<p>Add a second factory in Team to send the first review.</p>':
    form('send','<label>From<select name="from">'+siteOpts(visible)+'</select></label><label>To<select name="to">'+siteOpts(dest)+'</select></label>'+
    '<label>Question<select name="topic">'+opts(Object.entries(kinds))+'</select></label>'+
    '<label>Source<select name="source"><option value="practice">Practice · synthetic shafts</option><option value="approved">Approved totals</option></select></label>'+
    '<div id="loadCounts" hidden><label>Optional counts file from Local cases<input type="file" accept=".json" id="countsFile"></label><small>Only four counts are sent. No case file or ID is uploaded.</small></div>'+
    '<div class="counts">'+fields+'</div><label id="consent" hidden class="check"><input type="checkbox" name="allowed">I have permission to share these totals with this factory.</label>','Send for review');
  return '<div class="tiles">'+stats+'</div>'+cardGrid(area('Review board',select+'<hr>'+(rows.map(report).join('')||'<p>No handoffs in this view.</p>')),
    area('New handoff',sender)+area('How it works','<p class="small">The receiving factory accepts the review, then requests an evidence check or marks the review complete. The sender closes it. Use Refresh to see another person’s updates.</p>'));
}
function accessFields(m={}){
  const all=model.me.role==='owner';
  const options=Object.entries(roles).filter(([k])=>['reviewer','viewer'].includes(k)||(all&&['admin','auditor'].includes(k)));
  const role=m.role||'reviewer';
  return '<label>Role<select name="role">'+opts(options,role)+'</select></label><fieldset '+(['admin','auditor'].includes(role)?'hidden':'')+'><legend>Assigned factories</legend>'+
    model.sites.map(s=>'<label class="check"><input type="checkbox" name="sites" value="'+s.id+'" '+(m.sites?.includes(s.id)?'checked':'')+'>'+e(s.name)+'</label>').join('')+'</fieldset>';
}
function team(){
  const roster=model.members.map(m=>{
    const can=m.status!=='removed'&&m.id!==model.me.id&&m.role!=='owner'&&(model.me.role==='owner'||['reviewer','viewer'].includes(m.role));
    const summary=m.sites.length?m.sites.map(name).join(', '):'All factories';
    return '<div class="item"><div class="line"><h3>'+e(m.name)+'</h3><span class="chip">'+e(m.status==='invited'&&m.until<Date.now()?'expired':m.status)+'</span></div><p>'+roles[m.role]+' · '+e(summary)+'</p>'+
      (can?'<details><summary>Manage access</summary>'+form('permissions',accessFields(m),'Update access',m.id)+'<div class="bar">'+btn('renew','Replace invitation or key',m.id)+btn('revoke','Remove access',m.id,'danger')+'</div></details>':'')+'</div>';
  }).join('');
  const sites='<div class="tags">'+model.sites.map(s=>'<span>'+e(s.name)+'</span>').join('')+'</div>';
  return cardGrid(area('People',roster)+area('Factories',sites+form('site',input('name','Factory alias'),'Add factory')),
    area('Invite a teammate',form('invite',input('name','Member alias')+accessFields(),'Create invitation')+
    '<p class="small">Reviewers can send and reply at assigned sites. Viewers can read those handoffs. Auditors see all reviews and history. Administrators also manage factories, reviewers and viewers.</p>'));
}
function audit(){
  const pretty=id=>model.members?.find(m=>m.id===id)?.name||(id==='system'?'System':id.slice(0,8));
  const list=model.log.slice().reverse().map(r=>'<div class="item"><div class="line"><h3>'+r.seq+' · '+e(r.action.replaceAll('.',' '))+'</h3><small>'+e(time(r.at))+'</small></div><small>'+e(pretty(r.actor))+'</small><details><summary>Event details</summary><p class="mono">'+e(JSON.stringify(r.details))+'</p><p class="mono">'+r.hash+'</p></details></div>').join('');
  return cardGrid(area('Activity',list),area('Verified history','<p>'+model.log.length+' events checked by the server.</p><p class="mono">'+model.head+'</p><p class="small">Save a first copy separately. Compare later signed exports with it using verify-audit.cjs.</p><div class="bar">'+btn('download','Export signed audit')+'</div>'));
}
function backups(){
  const owner=model.me.role==='owner';
  const list=model.copies.map(r=>'<div class="item"><div class="line"><h3>'+e(time(r.at))+'</h3><span class="chip">'+e(r.kind)+'</span></div><p>'+r.count+' reviews · through event '+r.seq+'</p>'+(owner?'<div class="bar">'+btn('restore','Restore review board',r.id)+'</div>':'')+'</div>').join('');
  return cardGrid(area('Restore points',list||'<p>No backups yet. The daily job saves the first copy automatically.</p>'),
    area('Encrypted backups','<p>Seven daily copies, three manual copies and one pre-restore copy are retained in private storage.</p><p class="small">A restore replaces the entire company review board. It keeps factories, current permissions and history. Local inspection files stay on the workstation.</p>'+(owner?'<div class="bar">'+btn('backup','Back up now','','')+'</div>':'<p>Only the owner can restore reviews.</p>')));
}
function companies(){
  const records=model.log.filter(x=>x.action==='provision').reverse();
  return cardGrid(area('Company invitations',records.map(x=>'<div class="item"><h3>'+e(x.details.name)+'</h3><p>'+e(x.details.owner)+' · '+e(time(x.at))+'</p><div class="bar">'+btn('reissue','Reissue if unclaimed',x.details.id)+'</div></div>').join('')||'<p>No other companies have been invited.</p>'),
    area('Set up another company',form('provision',input('name','Company alias')+input('site','First factory alias')+input('owner','Owner alias'),'Create owner invitation')+'<p class="small">Share the code with the owner privately. After they join, you cannot use Fieldwork to open their account.</p>'));
}
function render(){
  const panels={Reviews:reviews};
  if(model.members)panels.Team=team;
  if(model.log){panels.Activity=audit;panels.Backups=backups}
  if(model.primary)panels.Companies=companies;
  if(!Object.hasOwn(panels,tab))tab='Reviews';
  $('#desk').innerHTML='<div class="line"><span class="eyebrow">'+e(model.me.name)+' · '+roles[model.me.role]+'</span><div class="bar"><small>Session ends '+e(time(model.me.expires))+'</small>'+
    (!model.primary?btn('rotate','Change key'):'')+'</div></div><h1>'+e(model.name)+'</h1><nav aria-label="Company views">'+
    Object.keys(panels).map(k=>'<button data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+k+'</button>').join('')+'</nav>'+panels[tab]();
  const send=$('form[data-form=send]');
  if(send)for(const k of ['flag','gap','stable','out'])send.elements[k].readOnly=true;
}
$('#desk').addEventListener('change',async ev=>{
  const el=ev.target,f=el.form;
  if(el.id==='filter'){filter=el.value;render();return}
  if(el.name==='role')f.querySelector('fieldset').hidden=['admin','auditor'].includes(el.value);
  if(el.name==='from')f.elements.to.innerHTML=siteOpts(model.sites.filter(s=>s.id!==el.value));
  if(el.name==='source'){
    const approved=el.value==='approved';
    $('#loadCounts').hidden=$('#consent').hidden=!approved;f.elements.allowed.required=approved;f.elements.allowed.checked=false;
    $('#countsFile').value='';
    ['flag','gap','stable','out'].forEach((k,i)=>{f.elements[k].readOnly=!approved;f.elements[k].value=approved?'':[25,14,161,180][i]});
  }
  if(el.id==='countsFile'&&el.files[0]){
    try{
      if(el.files[0].size>512)throw Error();
      const obj=JSON.parse(await el.files[0].text());
      if(obj.format!=='GB-counts-1'||Object.keys(obj).length!==2||Object.keys(obj.counts).sort().join(',')!=='flag,gap,out,stable'||
        !Object.values(obj.counts).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))throw Error();
      if(f.elements.source.value!=='approved')return;
      for(const [k,v] of Object.entries(obj.counts))f.elements[k].value=v;
      f.elements.allowed.checked=false;notice('Four counts loaded locally. Check them before sharing.');
    }catch{el.value='';notice('Choose an exported counts file. Full case files are rejected.')}
  }
});
$('#login').onsubmit=ev=>{ev.preventDefault();call('login',{code:ev.target.elements.code.value.trim()})};
$('#refresh').onclick=()=>call('view');
$('#logout').onclick=()=>call('logout');
$('#desk').onsubmit=ev=>{
  ev.preventDefault();const f=ev.target,op=f.dataset.form,d=new FormData(f);
  let p=Object.fromEntries(d);
  if(f.dataset.id)p.id=f.dataset.id;
  if(['invite','permissions'].includes(op)){
    p.sites=['admin','auditor'].includes(p.role)?[]:d.getAll('sites');
    if(op==='permissions'&&!confirm('Change access and end this person’s session? An unused invite will be replaced.'))return;
  }
  if(op==='send'){
    const {from,to,topic,source}=p;
    if(source==='approved'&&!p.allowed)return;
    p={from,to,topic,source,counts:Object.fromEntries(['flag','gap','stable','out'].map(k=>[k,Number(p[k])]))};
    if(!confirm('Share these counts with '+name(to)+'? Both sites will see the review.'))return;
  }
  call(op,p);
};
$('#desk').onclick=ev=>{
  const b=ev.target.closest('button');if(!b||busy)return;
  const {tab:next,op,id}=b.dataset;
  if(next){tab=next;render();return}
  if(!op)return;
  if(op==='download'){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({company:model.id,head:model.head,log:model.log,proof:model.proof},null,2)],{type:'application/json'}));
    a.download='Gaugeback-audit-'+model.rev+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return;
  }
  const confirmText={restore:'Replace all company handoffs with this backup? The current board will be saved first.',revoke:'Remove access immediately? The existing sign-in key will no longer work.',renew:'Invalidate the current key and issue a replacement invitation?',rotate:'Replace your personal key now? Save the new key before leaving.',reissue:'Replace an unclaimed company invitation? The earlier code will stop working.'};
  if(confirmText[op]&&!confirm(confirmText[op]))return;
  const params=id?{id}:{};
  if(op==='restore')params.head=model.copies.find(c=>c.id===id).head;
  call(op,params);
};
addEventListener('pagehide',lock);
addEventListener('pageshow',ev=>{if(ev.persisted)call('view')});
call('view');
})();
