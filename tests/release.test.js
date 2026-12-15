'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs');
const gb=require('../src/engine'),p=require('../src/profiles'),fixture=require('../src/closures');
const read=name=>fs.readFileSync('public-demo/'+name,'utf8');

test('profile calculations preserve mixed units, separate rows, unknown IDs and bounds',()=>{
 const d=p.review(p.sample);
 assert.deepEqual(d.groups,[{feature:'Diameter',flag:1,stable:1,gap:0},{feature:'Height',flag:1,stable:1,gap:1}]);
 assert.deepEqual(d.records.map(r=>r.status),['flag','stable','flag','stable','gap']);
 assert.equal(d.records[0].min,'27.941');
 assert.equal(d.records[0].max,'27.970');
 assert.equal(d.records[1].min,'27.960');
 assert.equal(d.records[2].min,'12.6984');
 assert.equal(d.records[2].max,'12.7274');
 assert.equal(d.records[3].max,'12.7882');
 assert.equal(d.records[4].min,'');
 assert.equal(d.records[4].max,'');
 assert.deepEqual(gb.table(d.csv).rows.map(r=>r.slice(0,13)),gb.table(p.sample).rows);
});
test('standard inch import does not mutate the input, round, accept mislabeled units or overflow',()=>{
 const t=gb.table('id,date,lot,gauge,sheet,reading_in,lower_in,upper_in\nI,2026-11-02,A,G,S,0.501,0.500,0.505');
 const order=[0,1,2,3,4,5,6,7];
 assert.deepEqual(p.convert(t,order,'in').rows[0].slice(5),['12.7254','12.700','12.827']);
 assert.equal(t.rows[0][5],'0.501');
 assert.throws(()=>p.convert(t,order,'mm'),/unit/);
 assert.throws(()=>p.convert({...t,headers:gb.columns},order,'in'),/unit/);
 assert.equal(p.dimension('1','in'),25400000);
 assert.equal(p.dimension('0.000005','in'),127);
 for(const n of ['NaN','1e2','-2','0.000001','999999','0.00000099999'])assert.throws(()=>p.dimension(n,'in'));
});
test('profile matches the original case when bounds are uniform for the same gauge',()=>{
 const first90=fixture.values.slice(0,90);
 const table=gb.csv([p.fields,...first90.map(r=>[...r.slice(0,5),'Diameter','mm',...r.slice(5),0,25,2])]);
 const d=p.review(table);
 assert.deepEqual(d.records.map(x=>x.status),fixture.before.visible.map(x=>x.status));
 for(let i=0;i<90;i++)if(d.records[i].gauge)assert.equal(d.records[i].min,gb.mm(fixture.before.visible[i].min));
});
test('profile rejects malformed data and preserves inclusive limits',()=>{
 const row=gb.table(p.sample).rows[0];
 const run=change=>p.review(gb.csv([p.fields,Object.assign([...row],change)]));
 assert.equal(run({11:'16'}).records[0].status,'stable');
 assert.equal(run({11:'16.001'}).records[0].status,'flag');
 assert.equal(run({10:'-82',11:'-80',12:'0'}).records[0].status,'stable');
 assert.equal(run({10:'-82.001',11:'-80',12:'0'}).records[0].status,'flag');
 for(const change of [{0:'=a'},{1:'2026-02-29'},{3:'',4:''},{5:'<script>'},{6:'cm'},{7:'20'},{8:'28.1'},{10:'0.0001'},{10:'26'},{11:'1001'},{12:'-1'}])assert.throws(()=>run(change));
 assert.throws(()=>p.review(gb.csv([p.fields,row,row])),/unique/);
 assert.throws(()=>p.review(gb.csv([p.fields,...Array(1001).fill(row)])),/1,000/);
});
const built=fs.existsSync('public-demo/index.html');
test('release hash identifies the exact published offline bytes', {skip:!built},()=>{
 const offline=read('Gaugeback-offline.html');
 const digest=crypto.createHash('sha256').update(offline).digest('hex');
 assert.equal(read('Gaugeback-offline.sha256'),digest+'  Gaugeback-offline.html\n');
 assert(read('release.html').includes(digest));
 assert(offline.includes("connect-src 'none'"));
 assert(!offline.includes('sample=true;'));
 assert(read('workspace.html').includes('sample=true;'));
 assert.match(offline,/Profile review/);
 assert.match(offline,/One authorised closed case/);
 assert.match(read('workspace.html'),/Practice data only/);
});
test('release pages link locally to real assets and reflect computed disagreements',{skip:!built},()=>{
 const names=['index','checks','trial','demo','privacy','terms','method','report','audit','release'];
 const sitemap=read('sitemap.xml');
 for(const name of names){
  const page=read(name+'.html');
  const url='https://gaugeback.vercel.app/'+(name==='index'?'':name+'.html');
  assert(page.includes('rel="canonical" href="'+url+'"'));assert(sitemap.includes('<loc>'+url+'</loc>'));
  for(const link of page.matchAll(/(?:href|src)="([^"]+)"/g)){
   const to=new URL(link[1],url);
   if(to.origin!=='https://gaugeback.vercel.app')continue;
   const file=to.pathname==='/'?'index.html':to.pathname.slice(1);
   assert(fs.existsSync('public-demo/'+file),name+' missing '+file);
   if(to.hash)assert(read(file).includes('id="'+to.hash.slice(1)+'"'));
  }
 }
 const report=read('report.html');
 for(const row of fixture.result.details.filter(x=>!x.reason.startsWith('agree')))assert(report.includes(row.id));
 assert(report.includes('88 of 90'));assert(read('index.html').includes('27.941 mm'));
 const cfg=require('../vercel.json');
 assert(!cfg.headers[0].headers.some(h=>h.key==='X-Robots-Tag'));
 for(const file of ['workspace','inbox','teams','feedback']){
  assert(!sitemap.includes(file+'.html'));
  assert(cfg.headers.find(h=>h.source==='/'+file+'.html').headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex')));
 }
});
