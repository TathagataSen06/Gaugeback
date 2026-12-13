'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs');
const {issue}=require('../server/http');
const {dispatch,TTL}=require('../server/team');
const {daily,load,verify,archive,founder,path}=require('../server/team-store');
for(const name of ['GB_OWNER_KEY','GB_TEAM_KEY','CRON_SECRET'])process.env[name]=crypto.randomBytes(32).toString('hex');
const NOW=Date.UTC(2026,11,13), DAY=86400000;
function fake(){
  const files=new Map();let version=0;
  return {files,async get(key,options){
    assert.equal(options.access,'private');assert.equal(options.useCache,false);
    const saved=files.get(key);
    return saved?{statusCode:200,blob:{etag:saved.etag},stream:Buffer.from(saved.data)}:null;
  },async put(key,data,options){
    assert.equal(options.access,'private');assert.equal(options.addRandomSuffix,false);
    const old=files.get(key);
    if(old?(options.ifMatch!==old.etag||!options.allowOverwrite):options.allowOverwrite)throw Object.assign(Error('Conflict'),{status:412});
    const etag='v'+(++version);files.set(key,{data:Buffer.from(data),etag});return {etag};
  },async del(key){files.delete(key)},
    async list({prefix}){return {blobs:[...files.keys()].filter(k=>k.startsWith(prefix)).map(pathname=>({pathname}))}}};
}
function use(d,session){
  return async (action='view',data={},now=NOW)=>{
    const view=()=>dispatch(d,{action:'view'},session,now);
    const prev=action==='view'?{}:{company:(await view()).body.id,...(action!=='logout'?{rev:(await view()).body.rev}:{})};
    return (await dispatch(d,{action,...prev,...data},session,now)).body;
  };
}
const enter=(d,code,t=NOW)=>dispatch(d,{action:'login',code},'',t);
async function setup(){
  const d=fake();
  const {sid,body}=await dispatch(d,{action:'launch',ticket:issue('owner',process.env.GB_OWNER_KEY,NOW)},'',NOW);
  const owner=use(d,sid);
  await owner('site',{name:'West'});
  const result=await owner('site',{name:'South'});
  const [a,b,c]=result.sites.map(s=>s.id);
  const join=async(name,role,sites=[])=>{
    const {code}=await owner('invite',{name,role,sites});
    const r=await enter(d,code);
    return {user:use(d,r.sid),key:r.body.code,id:r.body.me.id,sid:r.sid,code};
  };
  return {d,sid,owner,a,b,c,join,body};
}
const sample=(from,to)=>({from,to,topic:'trace',source:'practice',counts:{flag:25,gap:14,stable:161,out:180}});
const denied=(fn,status=403)=>assert.rejects(fn,{status});
test('launcher authentication, private encrypted state and session expiration',async()=>{
  const {d,sid,owner}=await setup();
  await denied(dispatch(d,{action:'launch',ticket:issue('form',process.env.GB_OWNER_KEY,NOW)},'',NOW),401);
  await denied(dispatch(d,{action:'view'}),401);
  await denied(dispatch(d,{action:'view'},sid,NOW+TTL),401);
  await denied(owner('rotate'));
  const data=d.files.get(path(founder())).data;
  for(const term of ['Gaugeback research','Founder',sid,'West'])assert(!data.includes(term));
  assert.equal((await owner()).primary,true);
  await owner('logout');await denied(owner(),401);
});
test('invitation is used once, expires and can be renewed. Rotation and removal end sessions',async()=>{
  const {d,owner,a,join}=await setup();
  const {user,key,id,code}=await join('Fox','reviewer',[a]);
  assert(!JSON.stringify(await owner()).includes(key));
  await denied(enter(d,code),401);
  const rotated=await user('rotate');await denied(enter(d,key),401);await denied(user(),401);
  const active=await enter(d,rotated.code);
  await owner('permissions',{id,role:'viewer',sites:[a]});
  await denied(use(d,active.sid)(),401);assert.equal((await enter(d,rotated.code)).body.me.role,'viewer');
  const invite=await owner('renew',{id});await denied(enter(d,invite.code,NOW+DAY),401);
  await denied(enter(d,rotated.code),401);
  const active2=await enter(d,invite.code);
  await owner('revoke',{id});await denied(use(d,active2.sid)(),401);
  await denied(enter(d,active2.body.code),401);
});
test('separate company activation and isolation, no founder access after claiming',async()=>{
  const {d,owner,a,b}=await setup();
  const first=await owner('provision',{name:'Second Co',owner:'Opal',site:'Test'});
  const id=first.log.at(-1).details.id;
  const next=await owner('reissue',{id});
  await denied(enter(d,first.code),401);
  const out=await enter(d,next.code);
  const separate=use(d,out.sid);
  await denied(owner('reissue',{id}),409);
  assert.equal(out.body.primary,false);assert.equal(out.body.id,id);
  await denied(separate('provision',{name:'Other',site:'Test',owner:'Owner'}));
  await denied(separate('send',sample(a,b)),400);
  await owner('send',sample(a,b));
  assert.equal((await separate()).reviews.length,0);
  await denied(separate('site',{name:'New',company:founder()}),409);
  assert.equal((await owner()).sites.length,3);
  const foreign=out.body.code.replace(id,founder());await denied(enter(d,foreign),401);
  const summary=await daily(d,NOW);assert.equal(summary.completed,2);
  await denied(separate('restore',{id:(await owner()).copies[0].id,head:(await owner()).copies[0].head}),409);
});
test('only assigned reviewers may act, including both sides of a cross-factory handoff',async()=>{
  const {a,b,c,join}=await setup();
  const {user:sender}=await join('Alpha','reviewer',[a]);
  const {user:receiver}=await join('Beta','reviewer',[b]);
  const {user:other}=await join('Delta','reviewer',[c]);
  const {user:viewer}=await join('Reader','viewer',[b]);
  const {user:audit}=await join('Audit','auditor');
  const {reviews}=await sender('send',sample(a,b));const {id}=reviews[0];
  assert.equal((await other()).reviews.length,0);assert.equal((await viewer()).reviews.length,1);
  assert.equal((await sender()).log,undefined);assert.equal((await other()).members,undefined);
  assert.equal((await viewer()).sites.some(s=>s.id===c),false);assert((await audit()).log.length);
  await denied(other('send',sample(a,c)));await denied(other('accept',{id}));await denied(sender('accept',{id}));
  await denied(viewer('accept',{id}));await denied(audit('send',sample(a,b)));await denied(audit('backup'));
  await denied(receiver('finish',{id}),409);await receiver('accept',{id});await receiver('question',{id});
  await denied(receiver('resubmit',{id}));await sender('resubmit',{id});await receiver('accept',{id});
  await receiver('finish',{id});await denied(receiver('close',{id}));await sender('close',{id});
  assert.equal((await viewer()).reviews[0].state,'closed');
  await sender('reopen',{id});assert.equal((await receiver()).reviews[0].state,'sent');
});
test('role escalation, unexpected attachments, invalid counts and stale edits fail',async()=>{
  const {a,b,join,owner}=await setup();
  const {user:admin,id}=await join('Admin','admin');
  await denied(admin('invite',{role:'admin',name:'New',sites:[]}));
  await denied(admin('permissions',{id,role:'reviewer',sites:[a]}));
  await denied(admin('revoke',{id:(await owner()).me.id}));
  await denied(admin('backup'));await denied(owner('invite',{role:'owner',name:'New',sites:[]}));
  await denied(admin('invite',{role:'viewer',name:'New',sites:[]}),400);
  await denied(owner('site',{name:'<svg>'}),400);
  await denied(owner('send',{...sample(a,b),csv:'file'}),400);
  await denied(owner('send',{...sample(a,b),counts:{...sample(a,b).counts,secret:'test'}}),400);
  await denied(owner('send',{...sample(a,b),counts:{flag:-1,gap:1,stable:0,out:1}}),400);
  await denied(owner('site',{name:'North',rev:1}),409);
  const proposed=await Promise.allSettled(['One','Two'].map(name=>owner('site',{name})));
  assert.equal(proposed.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(proposed.find(r=>r.status==='rejected').reason.status,409);
});
test('daily rotation, restore, pre-restore safety copy and preserved membership revocation',async()=>{
  const {a,b,join,owner,d}=await setup();
  const teammate=await join('Former','viewer',[b]);
  const view=await owner('send',sample(a,b));
  const {id}=view.reviews[0];const manual=(await owner('backup')).copies[0];
  await owner('revoke',{id:teammate.id});await owner('accept',{id});
  const before=await owner();const after=await owner('restore',{id:manual.id,head:manual.head});
  assert.equal(after.reviews[0].state,'sent');assert.equal(after.copies[0].kind,'safety');
  assert.deepEqual(after.log.slice(0,-1),before.log);await denied(enter(d,teammate.key),401);
  const {id:sid,head}=after.copies[0];
  assert.equal((await owner('restore',{id:sid,head})).reviews[0].state,'reviewing');
  for(let i=0;i<9;i++)assert.equal((await daily(d,NOW+i*DAY)).completed,1);
  assert.equal((await daily(d,NOW+8*DAY)).skipped,1);
  const current=(await load(d,founder())).data;
  assert.equal(current.copies.filter(x=>x.kind==='daily').length,7);
  assert.equal(d.files.size,1+current.copies.length);
  assert.equal(verify(current),current.log.at(-1).hash);
  current.log[0].actor='fake';assert.throws(()=>verify(current));
});
test('corrupt backup blocks restoration without modifying active history',async()=>{
  const {owner,d}=await setup();const s=await owner('backup');const {id,head}=s.copies[0];
  d.files.get(archive(s.id,id)).data[50]^=1;
  await assert.rejects(owner('restore',{id,head}));assert.equal((await owner()).head,s.head);
});
test('cron rejects anonymous requests and team routes require matching origin',async()=>{
  const backup=require('../api/team-backup'),team=require('../api/team');
  const res={setHeader(){},end(){}};
  await backup({url:'/api/team-backup',method:'GET',headers:{}},res);assert.equal(res.statusCode,401);
  await team({url:'/api/team',method:'POST',headers:{origin:'https://example.invalid'}},res);assert.equal(res.statusCode,403);
  await team({url:'/api/team',method:'POST',headers:{origin:'https://gaugeback.vercel.app','x-gaugeback':'1','content-type':'application/json'},body:{action:'view'}},res);
  assert.equal(res.statusCode,401);
});
test('hosted team UI stays separate from the offline application and has no signing secret',()=>{
  if(!fs.existsSync('public-demo'))return;
  for(const f of ['teams.js','teams.html','teams.css','inbox.js','index.html']){
    const data=fs.readFileSync('public-demo/'+f,'utf8');assert(!/GB_TEAM_KEY|CRON_SECRET/.test(data));
  }
  assert(!fs.readFileSync('public-demo/Gaugeback-offline.html','utf8').includes('/api/team'));
});

test('offline signature verifies full history and detects rollback against an earlier export',async()=>{
  const {check}=require('../verify-audit.cjs');
  const {owner}=await setup();
  const exportData=({id:company,log,head,proof})=>JSON.parse(JSON.stringify({company,head,log,proof}));
  const first=exportData(await owner()),latest=exportData(await owner('backup'));
  assert.equal(check(first),check(latest,first));
  assert.throws(()=>check(first,latest));
  latest.log[0].action='changed';assert.throws(()=>check(latest),/Signature mismatch/);
});
