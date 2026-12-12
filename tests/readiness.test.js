const test=require('node:test'),a=require('node:assert/strict');
const GB=require('../src/engine'),R=require('../src/readiness');
const t=GB.table(R.example),map=R.propose(t);
const check=(text,mode='dmy')=>R.check(GB.table(text),map,mode);
test('practice import preserves counts and integer dimensions',()=>{
 a.deepEqual(map,[0,1,2,3,4,5,6,7]);
 const d=check(R.example),rows=GB.parseCSV(d.csv);
 a.equal(d.bad,0);a.equal(d.total,6);a.equal(d.gaugeCount,2);a.equal(d.open,1);a.equal(d.missing,2);a.equal(d.excluded,2);
 a.deepEqual(d.dates,{from:'2026-11-03',to:'2026-11-05'});
 a.equal(rows[0].v,24967000);a.equal(rows[2].gauge,'');
 a.equal(GB.replay(rows,{...d.dates,gauge:'MX-06',err:25000,margin:2000,drift:true}).counts.gap,2)
});
test('unused data cannot appear in saved case or summary',()=>{
 const d=check(R.example.replaceAll('Example','"hidden, project-123"'));
 a.doesNotMatch(d.csv,/hidden|project-123|notes|Shift/);
 a.doesNotMatch(R.summary(d,false),/hidden|MX-|24\.9|2026|J19|project-123|A03/);
 a.match(R.summary(d,true),/Synthetic/)
});
test('slash dates require deliberate selection',()=>{
 a.equal(R.check(t,map).bad,6);
 a.equal(check(R.example,'mdy').dates.from,'2026-03-11');
 a.equal(check(R.example.replace('03/11/2026','31/11/2026')).bad,1);
 a.throws(()=>R.check(t,map,'guessed'),/date format/)
});
test('bad records cannot be silently dropped or exported',()=>{
 const d=check(R.example.replace('A02','A01').replace('24.967','Pass').replace('24.971','24.915').replace(',,J19',',,'));
 a.equal(d.csv,'');a.equal(d.bad,3);a.ok(d.errors.length>=4);a.throws(()=>R.summary(d),/Check/);
 a.ok(d.errors.some(e=>e.msg.includes('Pass/fail')&&e.at[0]===1));
});
test('ambiguous, duplicated or missing source columns must be corrected',()=>{
 const changed={...t,headers:[...t.headers,'lot']};
 a.equal(R.propose(changed)[2],-1);
 a.throws(()=>R.check(t,[1,...map.slice(1)]),/only be used once/);
 a.throws(()=>R.check(t,[-1,...map.slice(1)]),/Match/);
 a.throws(()=>R.check(t,[-2,...map.slice(1)]),/Match/);
 a.throws(()=>R.check(t,[0,1,2,-2,-2,5,6,7]),/gauge ID/);
 a.equal(R.propose({...t,headers:t.headers.map(h=>h==='actual (mm)'?'measurement (inch)':h)})[5],-1)
});
test('absent gauge and sheet columns handled explicitly',()=>{
 a.equal(R.check(t,[0,1,2,-2,4,5,6,7],'dmy').missing,6);
 a.equal(R.check(t,[0,1,2,3,-2,5,6,7],'dmy').bad,2);
 const all=GB.table(R.example.replaceAll(',,J19',',MX-01,J19'));
 a.equal(R.check(all,[0,1,2,3,-2,5,6,7],'dmy').bad,0)
});
test('mixed gauge sheet with missing IDs blocks bulk inference',()=>{
 const d=check(R.example.replace('MX-14,J22','MX-14,J19').replace('MX-06,J25','MX-06,J19'));
 a.equal(d.mixed,1);a.match(d.block,/several gauges/);a.equal(d.csv,'');
});
test('malformed widths and untrusted cell contents rejected',()=>{
 for(const replacement of ['=CALC()','<img src=x>','"A,9"','A01,B01'])a.equal(check(R.example.replace('A01',replacement)).csv,'')
});
test('50,000-row format check preserves every row',()=>{
 const text=GB.columns.join(',')+'\n'+Array.from({length:50000},(_,i)=>'R'+i+',2026-11-01,L,T,S,5,4,6').join('\n');
 const table=GB.table(text),d=R.check(table,R.propose(table));
 a.equal(d.bad,0);a.equal(d.total,50000);a.equal(d.csv.split('\n').length,50001);
});

