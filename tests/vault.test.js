const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {vault}=require('../local/cases.cjs');
const {start}=require('../local/start.cjs');
const {demo}=require('../src/examples');
const doc={version:'GB-1',name:'Demo · Shafts',csv:demo,settings:{gauge:'MX-204',from:'2026-11-01',to:'2026-11-20',err:25000,margin:2000,drift:true},history:[],order:'lot'};
const sample={doc,title:'A private example',version:0,id:null};
function directory(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gb-check-'));
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));return dir;
}
test('case versions survive a restart, preserve evidence, recompute and erase',t=>{
 const dir=directory(t);
 const original=vault(dir);
 const first=original.run('save',sample);
 original.close();
 const db=vault(dir);
 try{
  const versions=db.run('list',{}).versions;
  assert.equal(versions.length,1);assert.equal(versions[0].title,sample.title);
  assert.deepEqual(db.run('load',first).doc,doc);
  const next={...sample,...first,doc:{...doc,history:[{sheet:'TR-889',gauge:'MX-204',time:'2026-11-23T09:53:00.000Z',note:'Dummy confirmation'}]}};
  const second=db.run('save',next);assert.equal(second.version,2);assert.equal(second.counts.flag,28);
  assert.equal(db.run('replay',first).counts.flag,25);
  assert.equal(db.run('replay',second).counts.gap,8);
  assert.equal(db.run('export',second).csv.split('\n').length,381);
  assert.equal(db.run('compare',{...first,reference:'id,review\nS-1001,flag'}).reference,1);
  assert.throws(()=>db.run('save',next),{status:409});
  assert.throws(()=>db.run('delete',first),{status:409});
  const bytes=fs.readFileSync(path.join(dir,'cases.sqlite'));
  for(const part of ['Dummy confirmation','A private example','MX-204','S-1001'])assert.equal(bytes.includes(part),false);
  db.run('delete',second);assert.equal(db.run('list',{}).versions.length,0);
 }finally{db.close()}
});
test('extra input fields stay out of the database and bad cases fail',t=>{
 const db=vault(directory(t));
 try {
  const data={...doc,csv:'id,date,lot,gauge,sheet,reading_mm,lower_mm,upper_mm,customer\nA,2026-11-01,B,G,C,4,3,5,HiddenName',settings:{...doc.settings,secret:'ignored'}};
  const id=db.run('save',{...sample,doc:data});
  const got=db.run('load',id);
  assert(!JSON.stringify(got).includes('HiddenName'));assert(!got.doc.settings.secret);
  assert.throws(()=>db.run('save',{...sample,doc:{...doc,csv:'broken'}}),{status:422});
  assert.throws(()=>db.run('replay',{doc:{...doc,settings:{...doc.settings,drift:'no'}}}),{status:422});
 } finally{db.close()}
});
test('local HTTP server binds to loopback and requires launch token and matching origin',async t=>{
 const {server,url}=await start(directory(t));
 try{
  const {origin,hash}=new URL(url);
  assert.equal(server.address().address,'127.0.0.1');
  const html=await (await fetch(origin)).text();
  assert(html.includes('Local cases'));assert(!html.includes(hash.slice(1)));assert(!html.includes('/api/requests'));
  for(const [,js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(js);
  const post=(action,body,key=hash.slice(1),from=origin)=>fetch(origin+'/vault/'+action,{method:'POST',headers:{'Content-Type':'application/json','Origin':from,'Authorization':'Bearer '+key},body:JSON.stringify(body)});
  assert.equal((await post('save',sample,'invalid')).status,403);
  assert.equal((await post('save',sample,hash.slice(1),'https://example.invalid')).status,403);
  const upload=await post('save',sample);
  assert.equal(upload.status,200);
  assert.equal((await upload.json()).counts.flag,25);
  assert.equal((await (await post('list',{})).json()).versions.length,1);
  assert.equal((await fetch(origin+'/workstation.key')).status,404);
 }finally{await new Promise(resolve=>server.close(resolve))}
});

test('workstation refuses a missing key and detects modified snapshots',t=>{
 const folder=directory(t);
 const initial=vault(folder);
 const record=initial.run('save',sample);
 initial.close();
 const key=path.join(folder,'workstation.key');
 const backup=fs.readFileSync(key);
 fs.unlinkSync(key);
 assert.throws(()=>vault(folder),/original workstation key/);
 assert(!fs.existsSync(key));
 fs.writeFileSync(key,backup,{mode:0o600});
 const db=new (require('node:sqlite').DatabaseSync)(path.join(folder,'cases.sqlite'));
 const bytes=Buffer.from(db.prepare('SELECT body FROM snapshots').get().body);
 bytes[bytes.length-1]^=1;
 db.prepare('UPDATE snapshots SET body=?').run(bytes);
 db.close();
 const altered=vault(folder);
 try{assert.throws(()=>altered.run('load',record))}finally{altered.close()}
});

// Run the local controls with a small DOM stand-in against an actual temporary HTTP server.
test('local controls save, replay, revise, export, reopen and delete over HTTP',async t=>{
 const {server,url}=await start(directory(t));
 try{
  const {origin,hash}=new URL(url);
  const html=await (await fetch(origin)).text();
  const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  const controls=new Map();
  const node=()=>({style:{},isConnected:true,children:[],append(...children){this.children.push(...children)}});
  const main={prepend(b){this.button=b}};
  const errors=[],exports=[],requests=[];
  let cleared=false;
  const ctx={
   location:{hash},history:{replaceState(a,b,path){cleared=path==='/'}},
   document:{createElement:node,querySelector:q=>q==='main'?main:null},
   rows:[],source:doc.name,src:doc.csv,c:doc.settings,events:[],queueMode:doc.order,dirty:true,
   modal:{open:false,close(){this.open=false}},
   $(selector){return controls.get(selector)},
   popup(title,body){
    ctx.modal.open=true;controls.clear();
    for(const [,id] of body.matchAll(/id="([^"]+)"/g)) controls.set('#'+id,node());
   },
   fetch(route,options){
    assert.match(route,/^\/vault\/[a-z]+$/);
    requests.push(route);
    return fetch(origin+route,{...options,headers:{...options.headers,Origin:origin}});
   },
   error(e){errors.push(e.message)},toast(){},confirm:()=>true,
   save(name,csv){exports.push(csv)},
   load(csv,name,settings,history,order){
    Object.assign(ctx,{src:csv,source:name,c:settings,events:history,queueMode:order,rows:[],dirty:false});
    ctx.modal.close();
   }
  };
  vm.runInNewContext(js,ctx);
  assert.equal(cleared,true);
  async function click(b){
   assert(b?.onclick);await b.onclick({currentTarget:b});assert.deepEqual(errors,[]);
  }
  const open=()=>click(main.button);
  const button=(i,name)=>ctx.$('#revisions').children[i].children.find(b=>b.textContent===name);
  await open();ctx.$('#vaultName').value='Local example';await click(ctx.$('#newCase'));
  assert.equal(ctx.dirty,false);
  await open();await click(ctx.$('#localCheck'));
  assert.match(ctx.$('#localResult').textContent,/25 flagged/);
  ctx.events=[{sheet:'TR-889',gauge:'MX-204',time:'2026-11-23T09:53:00.000Z',note:'Example link'}];
  await click(ctx.$('#reviseCase'));
  await open();await click(button(0,'Export results'));
  assert.equal(exports[0].split('\n').length,381);
  await click(button(0,'Export counts'));
  const totals=JSON.parse(exports[1]);
  assert.deepEqual(Object.keys(totals).sort(),['counts','format']);
  assert.deepEqual(Object.keys(totals.counts).sort(),['flag','gap','out','stable']);
  assert.equal(totals.counts.flag,28);assert.equal(totals.format,'GB-counts-1');
  await click(ctx.$('#localBackup'));await click(ctx.$('#localAudit'));
  assert.equal(JSON.parse(exports[2]).events.length,2);
  await click(button(1,'Open'));assert.equal(ctx.events.length,0);
  await open();assert(!ctx.$('#reviseCase'));await click(button(0,'Open'));
  assert.equal(ctx.events[0].note,'Example link');
  await open();await click(button(0,'Delete case'));
  assert.equal(ctx.$('#revisions').textContent,'No saved cases yet.');
  assert.equal(requests.filter(route=>route==='/vault/save').length,2);
 }finally{await new Promise(resolve=>server.close(resolve))}
});

test('automatic backups rotate, restore to a new folder and refuse file changes',t=>{
 const root=directory(t),dir=path.join(root,'original');
 const safety=require('../local/safety.cjs');
 const db=vault(dir),file=path.join(dir,'workstation.key');
 let item;
 try{
   for(let n=0;n<9;n++){
     item=db.run('save',{...sample,...item});
     assert.equal(item.backup.ok,true);
   }
   const log=db.run('audit',{});assert.equal(log.events.length,9);
   assert(!JSON.stringify(log).includes('A private example'));
   const backupRoot=path.join(dir,'backups');
   const folder=path.join(backupRoot,fs.readdirSync(backupRoot)[0]);
   const files=fs.readdirSync(folder);
   assert.equal(files.length,7);
   const latest=files.map(f=>path.join(folder,f)).find(f=>safety.validate(f,fs.readFileSync(file))===log.head);
   assert(latest);assert(!fs.readFileSync(latest).includes('A private example'));
   const copy=path.join(root,'copy');
   assert.equal(safety.recover(latest,file,copy),log.head);
   assert.throws(()=>safety.recover(latest,file,copy),{code:'EEXIST'});
   const resumed=vault(copy);
   try{assert.deepEqual(resumed.run('load',item).doc,doc);assert.equal(resumed.run('audit',{}).head,log.head)}finally{resumed.close()}
   const wrong=path.join(root,'different.key');fs.writeFileSync(wrong,Buffer.alloc(32,8));
   assert.throws(()=>safety.recover(latest,wrong,path.join(root,'bad')),/Invalid backup/);
   fs.appendFileSync(latest,'tampered');
   assert.throws(()=>safety.recover(latest,file,path.join(root,'bad')),/Invalid backup/);
   assert.equal(db.run('delete',item).backup.ok,true);
   assert.equal(db.run('audit',{}).events.at(-1).action,'delete');
   const raw=new (require('node:sqlite').DatabaseSync)(path.join(dir,'cases.sqlite'));
   try{assert.throws(()=>raw.exec('DELETE FROM activity'),/Append only/)}finally{raw.close()}
 }finally{db.close()}
});
test('backup failure is reported separately from a successful save',t=>{
 const dir=directory(t),db=vault(dir);
 try{
  fs.writeFileSync(path.join(dir,'backups'),'unavailable');
  const item=db.run('save',sample);
  assert.equal(item.backup.ok,false);assert.deepEqual(db.run('load',item).doc,doc);
  fs.unlinkSync(path.join(dir,'backups'));assert.equal(db.run('backup',{}).ok,true);
 }finally{db.close()}
});
