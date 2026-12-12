const test=require('node:test'),assert=require('node:assert/strict');
const {lotSeries}=require('../src/dashboard');
const GB=global.GB=require('../src/engine');
const samples=require('../src/examples');
for(const name of ['demo','rings']){
 test('Dashboard sample totals stay aligned with replay for '+name,()=>{
  const rows=GB.parseCSV(samples[name]);
  for(const err of [-50000,0,25000,50000]){
   const result=GB.replay(rows,{...GB.dates(rows),gauge:rows.find(x=>x.gauge).gauge,err,margin:2000,drift:true});
   for(const k of ['visible','flag','stable','gap']){
    const bins=lotSeries(result.lots,k);
    assert.equal(bins.reduce((n,x)=>n+x.n,0),k==='visible'?result.visible.length:result.counts[k]);
    assert.equal(bins.reduce((n,x)=>n+x.lots,0),result.lots.size);
    assert.ok(bins.length<=18)
   }
  }
 })
}
test('Empty and single lot views',()=>{
 assert.deepEqual(lotSeries(new Map(),'flag'),[]);
 assert.deepEqual(lotSeries(new Map([['A',[{status:'stable'}]]]),'flag'),[{first:'A',last:'A',lots:1,n:0}])
});
test('Large chart keeps first and last lots and all 50,000 samples',()=>{
 const lots=new Map(Array.from({length:50000},(_,i)=>[String(i),[{status:i%2?'flag':'stable'}]])),bins=lotSeries(lots,'flag');
 assert.equal(bins.length,18);assert.equal(bins[0].first,'0');assert.equal(bins.at(-1).last,'49999');
 assert.equal(bins.reduce((n,x)=>n+x.n,0),25000);
 assert.equal(bins.reduce((n,x)=>n+x.lots,0),50000)
});
