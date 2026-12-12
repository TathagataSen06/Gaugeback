const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const D=require('../src/studies.js'),core=require('../src/engine.js');
const expected={
 optics:[18,'51ff5af23baf1b45c4f13f793e11a233b0264a73c96ea2680480069d587b0038'],
 pins:[180,'76252ab89c9ad9cbfb16e0d9129ff07f4934caa9c73d52f0867e7f8c1f002bdb'],
 probes:[300,'da6e96b88812482da4cacda7b22b4125f9b3bac73ebe139b695260a6fea9060d']
};
for(let [key,[size,digest]] of Object.entries(expected)){
 test(key+' snapshot preserves record count, fields, order and checksum',()=>{
   const d=D.source[key];
   assert.equal(d.rows.length,size);
   assert.equal(crypto.createHash('sha256').update(D.raw(key)).digest('hex'),digest);
   for(let r of d.rows)assert.equal(r.length,d.fields.length);
   const out=core.table(D.results(key,25));
   assert.equal(out.rows.length,size);
   out.rows.forEach((row,i)=>{assert.equal(row[0],d.file);assert.equal(row[1],String(i+1));assert.deepEqual(row.slice(2,2+d.fields.length),d.rows[i]);assert.equal(row.length,out.headers.length)});
 });
}
test('published optical result with R sign convention',()=>{
 const a=D.optics();assert.deepEqual(a.filter(x=>x.hit).map(x=>x.row),[10,11,12]);
 assert.equal(D.limit.toFixed(7),'0.1569651');
 assert.deepEqual(a.filter(x=>x.hit).map(x=>x.value.toFixed(5)),['-0.22879','0.27059','0.29369']);
});
test('original limits and machine identifiers',()=>{
 const a=D.pins();assert.equal(D.lower,3098800);assert.equal(D.upper,3251200);
 assert.equal(a[0].v,3167380);assert.equal(new Set(a.map(r=>[r.machine,r.day,r.period,r.sample].join('/'))).size,180);
 assert.ok(a.every(x=>!('gauge' in x)&&!('date' in x)));
 assert.equal(Math.min(...a.map(r=>r.v)),3053080);
});
test('all 180 pin rows retained, baseline outside never recategorized',()=>{
 for(let [offset,n] of [[0,0],[25,27],[-25,5],[50,76]]){
  let rows=D.pins(offset);assert.equal(rows.length,180);
  assert.equal(rows.filter(x=>x.status==='cross').length,n);
  assert.equal(rows.filter(x=>x.status==='outside'&&x.adjusted===null).length,20);
  assert.equal(rows.filter(x=>x.status==='inside').length,160-n);
 }
 assert.throws(()=>D.pins(51));assert.throws(()=>D.pins(0.1));assert.throws(()=>D.pins(NaN));
});
test('the full slider agrees with an independent inch-based calculation',()=>{
 for(let e=-50;e<=50;e++)for(let r of D.pins(e)){
   const v=Math.round(Number(r.inches)*10000);
   const adjusted=v*254-e*100;
   assert.equal(r.status,v<1220||v>1280?'outside':adjusted<1220*254||adjusted>1280*254?'cross':'inside');
 }
});
test('probe summary keys are intentionally non-unique',()=>{
 let rows=D.probes();assert.equal(rows.length,300);assert.equal(new Set(rows.map(r=>r.key)).size,252);
 assert.equal(rows.filter(x=>x.shared).length,96);assert.equal(new Set(rows.filter(x=>x.shared).map(r=>r.key)).size,48);
 assert.equal(rows.filter(x=>x.probe==='2362').length,60);
 for(let run of [1,2])for(let w=138;w<=142;w++)for(let p of [1,281,283,2062,2362])assert.equal(rows.filter(x=>+x.run===run&&+x.wafer===w&&+x.probe===p).length,6);
});

test('pin analysis CSV preserves the sign of the hypothetical reading error',()=>{
 for(const e of [-25,0,25]){
   const out=core.table(D.results('pins',e));
   const col=out.headers.indexOf('simulated_signed_reading_error_um');
   assert.ok(col>=0);
   for(const r of out.rows)assert.equal(r[col],String(e));
   assert.equal(out.rows.filter(r=>r.at(-1)==='simulated_crossing').length,({[-25]:5,0:0,25:27})[e]);
 }
});
