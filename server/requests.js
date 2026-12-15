'use strict';
const {randomUUID}=require('node:crypto');
const {shape,requireThat,mac,secret,checkTicket}=require('./http');
const statuses=['new','contacted','closed','stop'];
function parseRequest(input){
  shape(input,['ticket','email','role','purpose','topic','permission','website']);
  const id=checkTicket(input.ticket,'form',secret(),1800000);
  requireThat(input.website==='' && input.permission===true,'Please consent to a reply.');
  const {role,purpose,topic}=input;
  requireThat(['shop','lab','other'].includes(role) && ['interview','pilot','feedback','support','privacy','review'].includes(purpose)
    && ['trace','calibration','comparison','other'].includes(topic),'Select a role, purpose and topic.');
  requireThat(typeof input.email==='string' && input.email.length<=254,'Check your email.');
  const email=input.email.trim().toLowerCase();
  const [user,host,...excess]=email.split('@');
  requireThat(!excess.length && host?.includes('.') && user.length<=64 && !user.includes('..') &&
    /^[a-z0-9][a-z0-9._+-]*$/.test(user) && !user.endsWith('.') && host.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
    && /^[a-z]{2,63}$/.test(host.split('.').at(-1)),'Enter a valid reply email.');
  return {email,role,purpose,topic,id};
}
function insert(input,ip){
  const {email,role,purpose,topic,id}=parseRequest(input);
  return (state,now)=>{
    // Equal response for repeat requests and stopped contacts, with no lookup oracle.
    const result={received:true};
    const hour=Math.floor(now/3600000);
    const bucket=mac(secret(),'hour/'+hour+'/'+ip);
    if(state.limits.hour!==hour)state.limits={hour,sources:{},total:0};
    const l=state.limits;
    const token=mac(secret(),'form/'+id);
    if(state.rows.some(row=>row.token===token))return {result,write:false};
    requireThat((l.sources[bucket]||0)<5 && l.total<40,'Please try again later.',429);
    const hash=mac(secret(),'email/'+email);
    const duplicate=state.rows.find(row=>row.contact===hash && ((row.status==='stop'&&purpose!=='privacy')||
      (row.purpose===purpose && row.created>now-86400000)));
    if(duplicate)return {result,write:false};
    requireThat(state.rows.length<300,'Requests are temporarily paused.',503);
    l.sources[bucket]=(l.sources[bucket]||0)+1;l.total++;
    state.rows.unshift({id:randomUUID(),email,contact:hash,role,purpose,topic,created:now,updated:now,
      status:'new',permission:'reply-v1',version:1,token});
    return {result,write:true};
  };
}
function view(state){
  return {result:{requests:state.rows.map(({contact,token,...row})=>row)},write:false};
}
function update(input){
  shape(input,['id','version','status']);
  requireThat(typeof input.id==='string' && Number.isSafeInteger(input.version) &&
    [...statuses.slice(1),'erase'].includes(input.status));
  return (state,now)=>{
    const row=state.rows.find(r=>r.id===input.id);
    requireThat(row,'Request no longer available.',404);
    requireThat(row.version===input.version,'Refresh to see the latest status.',409);
    const same=r=>r.contact===row.contact;
    if(input.status==='erase'){
      state.rows=state.rows.filter(r=>!same(r));
    }else{
      requireThat(row.status!=='stop' && (input.status==='stop'|| row.status==='new' ||
        (row.status==='contacted'&& input.status==='closed')),'Invalid status change.',409);
      for(const item of state.rows){
        if(input.status==='stop'?same(item):item===row){
          item.status=input.status;item.version++;item.updated=now;
        }
      }
    }
    return {...view(state),write:true};
  };
}
module.exports={insert,view,update,parseRequest};
