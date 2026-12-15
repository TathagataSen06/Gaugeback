const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const {issue,secret,checkTicket,mac}=require('../server/http');
const {transact,open,seal,cleanInbox}=require('../server/storage');
const {view,update,insert,parseRequest}=require('../server/requests');
const api={inbox:require('../api/inbox'),requests:require('../api/requests'),replay:require('../api/replay'),health:require('../api/health')};
process.env.GB_DATA_KEY=crypto.randomBytes(32).toString('hex');
process.env.GB_OWNER_KEY=crypto.randomBytes(32).toString('hex');
function fake(){
 let saved, version=0;
 return {
   get:async(path,opts)=>{
     assert.equal(opts.access,'private');assert.equal(opts.useCache,false);
     return saved?{statusCode:200,stream:saved,blob:{etag:String(version)}}:null;
   },
   put:async(path,data,opts)=>{
     assert.equal(opts.access,'private');
     if((!opts.allowOverwrite&&saved)||(opts.allowOverwrite&&opts.ifMatch!==String(version)))throw Object.assign(Error('Conflict'),{status:412});
     saved=data;version++;return {etag:String(version)};
   }, bytes:()=>saved
 };
}
function sample(email='qa@example.invalid',params={}){
 return {email,role:'shop',purpose:'interview',topic:'trace',ticket:issue('form',secret()),permission:true,website:'',...params};
}
async function request(name,body,headers={},method='POST'){
 let result;const response={setHeader(){},end(text){result=JSON.parse(text)}};
 await api[name]({url:'/api/'+name,method,headers:{'content-type':'application/json',origin:'https://gaugeback.vercel.app','x-gaugeback':'1',...headers},body},response);
 return {status:response.statusCode,...result};
}
test('no public list or owner writes without a valid owner launch',async()=>{
 const r=await request('requests',null,{},'GET');
 assert.deepEqual(Object.keys(r).sort(),['status','ticket']);
 for(const method of ['GET','POST']){
   for(const token of ['',r.ticket,issue('owner',secret()),issue('owner',secret('GB_OWNER_KEY'),Date.now()-610000)]){
     assert.equal((await request('inbox',{},{authorization:'Bearer '+token},method)).status,401);
   }
 }
});
test('short-lived owner tickets match the private launcher signature',async()=>{
 const key=secret('GB_OWNER_KEY');
 const raw='owner.'+Date.now()+'.'+crypto.randomUUID();
 const enc=new TextEncoder();
 const sign=await crypto.webcrypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=Buffer.from(await crypto.webcrypto.subtle.sign('HMAC',sign,enc.encode(raw))).toString('hex');
 assert.equal(signature,mac(key,raw));
 assert.equal(checkTicket(raw+'.'+signature,'owner',key,600000),raw.split('.')[2]);
 assert.throws(()=>checkTicket(raw+'.'+signature,'owner',key,600000,Date.now()+601000));
});
test('input limits, content type, origin and method enforced',async()=>{
 assert.equal((await request('requests',sample(),{origin:'https://example.invalid'})).status,403);
 assert.equal((await request('requests',sample(),{'content-type':'multipart/form-data'})).status,415);
 assert.equal((await request('requests',sample(),{'content-length':'8192'})).status,413);
 assert.equal((await request('requests',sample(),{},'DELETE')).status,405);
 assert.equal((await request('requests','{')).status,400);
 for(const override of [{csv:'id,reading'},{permission:false},{email:'a@x\nbcc:x@x.com'},{website:'hello'},{role:'owner'},{purpose:'complete'},{email:'bad@'}]){
   assert.equal((await request('requests',sample(undefined,override))).status,400);
 }
});
test('sample verification accepts only the built-in data and bounded controls',async()=>{
 const one=async input=>(await request('replay',input)).summary;
 assert.deepEqual(await one({study:'pins',error:25}),{records:180,originalOutside:20,crossings:27,inside:133});
 assert.deepEqual(await one({study:'optics',day:4}),{records:3,outside:3});
 assert.deepEqual(await one({study:'probes',probe:'all',run:'all'}),{records:300,repeatKeys:48});
 assert.equal((await one({study:'comparison'})).differences,2);
 assert.equal((await one({study:'shafts',days:20,error:25})).flag,25);
 for(const args of [{study:'pins',error:51},{study:'pins',error:'0'},{study:'optics',day:1,rows:[]},{study:'comparison',file:'raw'},{study:'other'}]){
   assert.equal((await request('replay',args)).status,400);
 }
});
test('request data is sealed and modification invalidates the record',()=>{
 const b=seal({v:1,rows:[sample()],limits:{}});
 assert(!b.includes('qa@example.invalid'));assert.equal(open(b).rows.length,1);
 b[30]^=1;assert.throws(()=>open(b));
});
test('first write, idempotency, owner state, suppression, erasure',async()=>{
 const d=fake(), submit=p=>transact(insert(p,'192.0.2.2'),d);
 const a=sample();
 assert.deepEqual(await submit(a),{received:true});
 await submit(a);await submit(sample('QA@example.invalid'));
 assert(!d.bytes().includes('192.0.2.2'));
 const rows=async()=>(await transact(view,d)).requests;
 const initial=await rows();assert.equal(initial.length,1);
 const {id,version}=initial[0];
 assert.equal(initial[0].status,'new');assert(!initial[0].token);
 await transact(update({id,version,status:'contacted'}),d);
 await assert.rejects(transact(update({id,version,status:'closed'}),d),{status:409});
 await transact(update({id,version:2,status:'stop'}),d);
 await submit(sample(undefined,{purpose:'pilot'}));
 assert.equal((await rows()).length,1);
 await submit(sample(undefined,{purpose:'support'}));
 assert.equal((await rows()).length,1);
 await submit(sample(undefined,{purpose:'privacy'}));
 assert.equal((await rows()).length,2);
 assert.equal((await rows())[0].purpose,'privacy');
 await transact(update({id,version:3,status:'erase'}),d);
 assert.equal((await rows()).length,0);
});
test('review opt-in stays separate from a shop interview, pilot and approval',async()=>{
 const driver=fake();
 await transact(insert(sample(undefined,{purpose:'review',role:'lab'}),'test'),driver);
 const {requests}=await transact(view,driver);
 assert.equal(requests.length,1);
 assert.equal(requests[0].purpose,'review');assert.equal(requests[0].status,'new');
});
test('competing updates retry without discarding either contact',async()=>{
 const d=fake();
 await Promise.all(['a','b'].map(name=>transact(insert(sample(name+'@example.invalid'),'test'),d)));
 assert.equal((await transact(view,d)).requests.length,2);
});
test('hourly cap, no raw addresses for rate keys, record expiry',async()=>{
 const d=fake(),now=Date.now();
 for(let i=0;i<5;i++)await transact(insert(sample('s'+i+'@example.invalid'),'192.0.2.1'),d,now);
 await assert.rejects(transact(insert(sample(),'192.0.2.1'),d,now),{status:429});
 assert(!JSON.stringify(open(d.bytes())).includes('192.0.2.1'));
 assert.equal((await transact(view,d,now+91*86400000)).requests.length,0);
});
test('maintenance purges at 90 days during inactivity, keeps newer rows and is repeatable',async()=>{
 const d=fake(),start=Date.now(),limit=90*86400000;
 await cleanInbox(d,start);assert.equal(d.bytes(),undefined);
 await transact(insert(sample('old@example.invalid'),'test'),d,start);
 await transact(insert(sample('new@example.invalid'),'test'),d,start+1000);
 await cleanInbox(d,start+limit-1);assert.equal(open(d.bytes()).rows.length,2);
 await cleanInbox(d,start+limit);
 assert.deepEqual(open(d.bytes()).rows.map(r=>r.email),['new@example.invalid']);
 assert.deepEqual(open(d.bytes()).limits,{});
 const prior=d.bytes();await cleanInbox(d,start+limit);assert.equal(d.bytes(),prior);
 await cleanInbox(d,start+limit+1000);assert.equal(open(d.bytes()).rows.length,0);
});
test('missing production configuration blocks requests and storage',async()=>{
 const old=secret();delete process.env.GB_DATA_KEY;
 try{
   assert.equal((await request('requests',null,{},'GET')).status,503);
   await assert.rejects(transact(view,fake()),{status:503});
 }finally{process.env.GB_DATA_KEY=old}
});
test('hosted changes never add the feedback client to offline files',()=>{
 if(!fs.existsSync('public-demo'))return;
 for(const file of ['index.html','workspace.html','Gaugeback-offline.html']){
  const page=fs.readFileSync('public-demo/'+file,'utf8');
  assert(!page.includes('Gaugeback-source.zip'));
  assert.equal(page.includes('/check.js'),file!=='Gaugeback-offline.html');
 }
 for(const f of fs.readdirSync('public-demo')){
  const body=fs.readFileSync('public-demo/'+f);
  assert(!body.includes('GB_DATA_KEY')&&!body.includes('BLOB_READ_WRITE_TOKEN')&&!body.includes('GB_OWNER_KEY'));
 }
});
