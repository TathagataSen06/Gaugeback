'use strict';
const {randomBytes,timingSafeEqual}=require('node:crypto');
const {requireThat,shape,secret,checkTicket}=require('./http');
const {uid,proof,digest,founder,load,verify,append,checkpoint,restoreData,commit}=require('./team-store');
const TTL=2*60*60*1000, INVITE=24*60*60*1000;
const forbid=()=>requireThat(false,'This account cannot do that.',403);
const allow=ok=>{if(!ok)forbid()};
const login=ok=>requireThat(ok,'Sign in again or check your access key.',401);
const ready=ok=>requireThat(ok,'This company changed. Refresh and try again.',409);
const isGlobal=role=>['owner','admin','auditor'].includes(role);
const canEdit=role=>['owner','admin','reviewer'].includes(role);
const manages=role=>['owner','admin'].includes(role);
const access=(m,site)=>isGlobal(m.role)||m.sites.includes(site);
function label(s){
  requireThat(typeof s==='string'&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,31}$/u.test(s)&&s===s.trim(),
    'Use a short alias with letters, numbers, spaces, dots, hyphens or underscores.');
  return s;
}
function unique(list,name){
  requireThat(!list.some(i=>i.name.toLowerCase()===name.toLowerCase()),'That alias is already in use.',409);
}
function newSecret(prefix,id){
  return prefix+'.'+id+'.'+randomBytes(32).toString('hex');
}
const hash=s=>digest('credential',s);
const same=(a,b)=>typeof a==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
function member(name,role,sites){
  return {id:uid(),name,role,sites,status:'invited'};
}
function invite(co,m,now){
  const value=newSecret('join',co.id);
  m.invitation=hash(value);m.until=now+INVITE;
  return value;
}
function company(id,name,site,owner,now){
  const first=member(owner,'owner',[]);
  const co={v:1,id,name,sites:[{id:uid(),name:site}],members:[first],reviews:[],log:[],copies:[]};
  append(co,'system','company.created',{owner:first.id,site:co.sites[0].id},now);
  return co;
}
function signIn(co,m,now){
  const sid=newSecret('session',co.id);
  m.session=hash(sid);m.expires=now+TTL;
  return sid;
}
function issueKey(co,m){
  const val=newSecret('key',co.id);m.key=hash(val);return val;
}
function projection(co,m){
  const manager=manages(m.role),audits=manager||m.role==='auditor';
  const reviews=co.reviews.filter(r=>access(m,r.from)||access(m,r.to));
  const shared=new Set(reviews.flatMap(r=>[r.from,r.to]));
  const me={id:m.id,name:m.name,role:m.role,expires:m.expires};
  return {id:co.id,name:co.name,rev:co.log.length,me,primary:co.id===founder()&&m.role==='owner',
    sites:co.sites.filter(s=>canEdit(m.role)||access(m,s.id)||shared.has(s.id)).map(s=>({...s,assigned:access(m,s.id)})),
    reviews,
    ...(manager?{members:co.members.map(({id,name,role,sites,status,until})=>({id,name,role,sites,status,until}))}:{}),
    ...(audits?{log:co.log,head:verify(co),copies:co.copies,proof:proof(co)}:{})};
}
function assignment(co,actor,role,sites){
  allow(['admin','reviewer','viewer','auditor'].includes(role)&&(actor.role==='owner'||['reviewer','viewer'].includes(role)));
  requireThat(Array.isArray(sites)&&sites.length===new Set(sites).size&&sites.every(s=>co.sites.some(f=>f.id===s))&&
    (isGlobal(role)?sites.length===0:sites.length>0),'Check the factory assignment.');
}
function counts(c){
  shape(c,['flag','gap','stable','out']);
  const values=Object.values(c);
  requireThat(values.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000)&&values.reduce((a,b)=>a+b)>0,
    'Use nonnegative whole counts and include at least one reading.');
  return c;
}
const transitions={
  accept:['sent','to','reviewing'],question:['reviewing','to','needs evidence'],
  resubmit:['needs evidence','from','sent'],finish:['reviewing','to','reviewed'],
  close:['reviewed','from','closed'],reopen:['closed','from','sent']
};
async function dispatch(driver,input,session='',now=Date.now()){
  const {action}=input;
  requireThat(typeof action==='string');
  let co,m,etag,sid,code,old=[],details={},event=action;
  if(action==='launch'){
    shape(input,['action','ticket']);
    checkTicket(input.ticket,'owner',secret('GB_OWNER_KEY'),600000,now);
    const id=founder();
    const saved=await load(driver,id);
    co=saved?.data||company(id,'Gaugeback research','Main site','Founder',now);
    etag=saved?.etag;m=co.members[0];sid=signIn(co,m,now);
  }else if(action==='login'){
    shape(input,['action','code']);
    const codeIn=input.code;
    login(typeof codeIn==='string'&&/^(join|key)\.[0-9a-f]{32}\.[0-9a-f]{64}$/.test(codeIn));
    const [type,id]=codeIn.split('.');
    const saved=await load(driver,id);
    login(saved);
    co=saved.data;etag=saved.etag;
    const h=hash(codeIn);
    if(type==='join'){
      m=co.members.find(x=>x.status==='invited'&&x.until>now&&same(x.invitation,h));
      login(m);m.status='active';delete m.invitation;delete m.until;
      code=issueKey(co,m);event='invitation.accepted';
    }else{
      m=co.members.find(x=>x.status==='active'&&same(x.key,h));login(m);
    }
    sid=signIn(co,m,now);
  }else{
    login(typeof session==='string'&&/^session\.[0-9a-f]{32}\.[0-9a-f]{64}$/.test(session));
    const saved=await load(driver,session.split('.')[1]);login(saved);
    co=saved.data;etag=saved.etag;
    const h=hash(session);
    m=co.members.find(x=>x.status==='active'&&same(x.session,h)&&x.expires>now);
    login(m);
    if(action==='view'){shape(input,['action']);return {body:projection(co,m)}}
    if(action==='logout'){
      shape(input,['action','company']);ready(input.company===co.id);
      delete m.session;delete m.expires;sid='';
    }else{
      ready(input.company===co.id&&input.rev===co.log.length);
      const fields=(...extra)=>shape(input,['action','company','rev',...extra]);
      const manager=manages(m.role);
      if(action==='provision'){
        fields('name','site','owner');allow(co.id===founder()&&m.role==='owner');
        requireThat(co.log.filter(e=>e.action==='provision').length<12,'Research company limit reached.',409);
        // One company per founder revision. A stale retry cannot silently create two.
        const id=digest('provision',co.id+'/'+input.rev).slice(0,32);
        const other=company(id,label(input.name),label(input.site),label(input.owner),now);
        code=invite(other,other.members[0],now);
        details={id,name:other.name,site:other.sites[0].name,owner:other.members[0].name};
        append(co,m.id,action,details,now);
        await commit(driver,co,etag);
        await commit(driver,other);
        return {body:{...projection(co,m),code}};
      }else if(action==='reissue'){
        fields('id');allow(co.id===founder()&&m.role==='owner');
        const item=co.log.find(x=>x.action==='provision'&&x.details.id===input.id)?.details;
        allow(item);
        const saved=await load(driver,item.id);
        const other=saved?.data||company(item.id,item.name,item.site,item.owner,now);
        requireThat(other.members[0].status==='invited','The company owner already joined.',409);
        code=invite(other,other.members[0],now);
        append(other,'system','invitation.reissued',{},now);
        details={id:item.id};
        append(co,m.id,action,details,now);
        await commit(driver,co,etag);
        await commit(driver,other,saved?.etag);
        return {body:{...projection(co,m),code}};
      }else if(action==='rotate'){
        fields();allow(!(co.id===founder()&&m.role==='owner'));
        code=issueKey(co,m);sid=signIn(co,m,now);
      }else if(action==='site'){
        fields('name');allow(manager);
        requireThat(co.sites.length<24,'Factory limit reached.',409);
        const name=label(input.name);unique(co.sites,name);
        const site={id:uid(),name};co.sites.push(site);details=site;
      }else if(action==='invite'){
        fields('name','role','sites');allow(manager);
        assignment(co,m,input.role,input.sites);
        requireThat(co.members.length<100,'Member limit reached.',409);
        const name=label(input.name);unique(co.members,name);
        const target=member(name,input.role,input.sites);
        co.members.push(target);code=invite(co,target,now);
        details={member:target.id,role:target.role,sites:target.sites};
      }else if(['permissions','revoke','renew'].includes(action)){
        if(action==='permissions')fields('id','role','sites');else fields('id');
        const target=co.members.find(x=>x.id===input.id);
        allow(manager&&target&&target!==m&&target.role!=='owner'&&target.status!=='removed'&&
          (m.role==='owner'||['reviewer','viewer'].includes(target.role)));
        details={member:target.id,previousRole:target.role,previousSites:target.sites};
        if(action==='permissions'){
          assignment(co,m,input.role,input.sites);
          target.role=input.role;target.sites=input.sites;
          Object.assign(details,{role:target.role,sites:target.sites});
          delete target.session;delete target.expires;
          if(target.status==='invited')code=invite(co,target,now);
        }else{
          for(const k of ['key','session','expires','invitation','until'])delete target[k];
          target.status=action==='renew'?'invited':'removed';
          if(action==='renew')code=invite(co,target,now);
        }
      }else if(action==='send'){
        fields('from','to','counts','topic','source');
        const {from,to,source,topic}=input;
        allow(canEdit(m.role)&&access(m,from));
        requireThat(from!==to&&[from,to].every(s=>co.sites.some(f=>f.id===s)),'Select two different factories.');
        requireThat(['practice','approved'].includes(source)&&['trace','calibration','comparison'].includes(topic));
        requireThat(co.reviews.length<300,'Review limit reached.',409);
        const row={id:uid(),from,to,topic,source,counts:counts(input.counts),state:'sent',created:now,updated:now};
        co.reviews.unshift(row);details={review:row.id,from,to,topic,source,counts:row.counts};
      }else if(Object.hasOwn(transitions,action)){
        fields('id');
        const row=co.reviews.find(x=>x.id===input.id);
        const [before,side,after]=transitions[action];
        allow(row&&canEdit(m.role)&&access(m,row[side]));
        ready(row.state===before);row.state=after;row.updated=now;
        details={review:row.id,actingSite:row[side],before,after};
      }else if(action==='backup'){
        fields();allow(m.role==='owner');
        const result=await checkpoint(driver,co,'manual',now);
        old=result.old;details={id:result.ref.id,count:result.ref.count};
      }else if(action==='restore'){
        fields('id','head');allow(m.role==='owner');
        const ref=co.copies.find(r=>r.id===input.id);
        ready(ref&&ref.head===input.head);
        const copy=await restoreData(driver,co,ref);
        const safety=await checkpoint(driver,co,'safety',now);old=safety.old;
        // Restore board data only. Never roll back identities, sessions, ACLs or the ledger.
        co.reviews=copy.reviews;
        details={source:ref.id,count:ref.count,safety:safety.ref.id};
      }else requireThat(false,'Unsupported operation.');
    }
  }
  if(action==='launch')m.status='active';
  append(co,m.id,event,details,now);
  await commit(driver,co,etag,old);
  return {sid,body:action==='logout'?{signedOut:true}:{...projection(co,m),...(code?{code}:{})}};
}
module.exports={dispatch,TTL};
