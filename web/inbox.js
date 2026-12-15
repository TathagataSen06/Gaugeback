'use strict';
const company=document.querySelector('#company');
let token=location.hash.slice(1);
history.replaceState(null,'',location.pathname);
const rows=document.querySelector('#rows'), note=document.querySelector('#note'), refresh=document.querySelector('#refresh');
const words={review:'Synthetic test pack review',support:'Product support',privacy:'Privacy or deletion request',shop:'Manufacturer',lab:'Calibration lab',other:'Other',feedback:'Feedback by email',interview:'10-minute interview',pilot:'Pilot discussion',trace:'Traceability',calibration:'Calibration',comparison:'Archived review',new:'New',contacted:'Contacted',closed:'Closed',stop:'Do not contact'};
function element(parent,kind,label){
  const item=document.createElement(kind); item.textContent=label; parent.append(item);return item;
}
function display(list){
  rows.replaceChildren();
  note.textContent=list.length?list.length+(list.length===1?' request · ':' requests · ')+list.filter(r=>r.status==='new').length+' new':'No requests yet.';
  for(const item of list){
    const row=element(rows,'article','');row.className='card';
    element(row,'small',words[item.role]+' · '+new Date(item.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST');
    element(row,'h2',words[item.purpose]);
    element(row,'p',words[item.topic]+' · '+words[item.status]);
    element(row,'strong',item.email);
    const actions=element(row,'div','');actions.className='actions';
    const choices={new:['contacted','closed','stop'],contacted:['closed','stop'],closed:['stop'],stop:[]};
    for(const status of [...choices[item.status],'erase']){
      const label={erase:'Erase contact',closed:'Close',stop:'Stop contact',contacted:'Mark contacted'}[status];
      element(actions,'button',label).onclick=()=>{
        if(status==='erase'&&!confirm('Permanently erase all inbox requests for this email, including any stop marker? This cannot be undone.'))return;
        if(status==='stop'&&!confirm('Mark all inbox requests from this email as do not contact? Apply the same stop in Fieldwork.'))return;
        load({id:item.id,status,version:item.version});
      };
    }
  }
}
function lock(){
  token='';company.hidden=refresh.hidden=true;rows.replaceChildren();
  note.textContent='Open this inbox from private Fieldwork. Access lasts ten minutes.';
}
let busy=false;
async function load(body){
  if(!token)return lock();
  if(busy)return;
  busy=true;note.textContent='Checking inbox…';
  const headers={Authorization:'Bearer '+token};
  try{
    const options={cache:'no-store',headers};
    if(body){headers['Content-Type']='application/json';headers['X-Gaugeback']='1';options.method='POST';options.body=JSON.stringify(body)}
    const res=await fetch('/api/inbox',options);
    const json=await res.json();
    if(!token||res.status===401)return lock();
    if(!res.ok)throw Error(json.error);
    company.hidden=refresh.hidden=false;display(json.requests);
  }catch(err){rows.replaceChildren();refresh.hidden=!token;note.textContent=err.message||'Inbox unavailable.'}
  finally{busy=false}
}
company.onclick=async()=>{
  if(!token)return lock();
  company.disabled=true;
  try{
    const r=await fetch('/api/team',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Gaugeback':'1'},body:JSON.stringify({action:'launch',ticket:token})});
    if(r.status===401)return lock();
    if(!r.ok)throw Error();
    location.assign('/teams.html');
  }catch{note.textContent='Could not open the company workspace. Refresh and try again.'}
  finally{company.disabled=false}
};
refresh.onclick=()=>load();
if(/^owner\.\d{13}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token)){
  const remaining=Number(token.split('.')[1])+600000-Date.now();
  if(remaining>0){setTimeout(lock,Math.min(600000,remaining));load()}else lock();
}else lock();
addEventListener('pagehide',lock);
