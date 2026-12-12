const test=require('node:test'),a=require('node:assert/strict');
const GB=require('../src/engine'),C=require('../src/compare'),{experiment,metadata}=require('./probe-control');
const table=GB.csv([[...GB.columns,'operator','private note'],...['A','B','C','D','E','F','G'].map((id,i)=>[id+'-private',i===3?'2026-05-01':'2026-05-02','L-secret',i===1?'Other':i===2||i===6?'':'G-secret','T'+i,i===0?'20.001001':'20.075','20','20.1','name','private, notes\n"with quotes"'])]);
const readings=GB.parseCSV(table),scope={gauge:'G-secret',from:'2026-05-02',to:'2026-05-02',drift:true,err:25000,margin:0};
const replay=GB.replay(readings,scope);
const archived='id,review\nA-private,flag\nB-private,flag\nC-private,unchanged\nD-private,flag\nE-private,unknown\nM-private,unknown';
const result=C.run(replay,C.read(archived));
test('equal flag counts can disagree twice',()=>{
 const s=C.example().summary;
 a.deepEqual([s.reference,s.replayFlags,s.archiveFlags,s.compared,s.agreed,s.unresolved,s.disagreements],[4,2,2,4,2,0,2]);
 a.equal(s.counts.archivedFlag,1);a.equal(s.counts.replayFlag,1)
});
test('separates missing, extra, unlinked, unknown and scope differences without double counting',()=>{
 a.deepEqual(result.summary.counts,{missing:1,extra:1,other:1,outside:1,unknown:1,gap:2,archivedFlag:0,replayFlag:0,agreeFlag:1,agreeStable:0});
 a.equal(result.details.length,8);a.equal(result.summary.unresolved,7);
 a.equal(result.summary.compared,1);a.equal(result.summary.archiveFlags,3)
});
test('exact IDs, quoted values, header order, BOM and case of label',()=>{
 const ref=C.read('\uFEFFREVIEW,ID\r\n"FLAG","A-private"\r\nunknown,a-private');
 a.equal(ref.get('A-private'),'flag');a.equal(ref.size,2);
 a.equal(C.run(replay,ref).summary.counts.missing,1);
});
test('invalid and ambiguous references rejected',()=>{
 for(const text of ['id,review\nA,ok','id,review\nA,','id,review\nA,flag\nA,unknown','id,review\n=1,flag','id,review,lot\na,flag,001','id,review\nA,flag,b','id,review','id,review\n"open,flag','id,id\nA,B'])a.throws(()=>C.read(text));
});
test('explicit evidence link resolves a gap, another gauge stays outside',()=>{
 const newReview=C.run(GB.replay(readings,scope,new Map([['T2','G-secret'],['T6','Other']])),C.read(archived));
 a.equal(newReview.summary.counts.gap,0);a.equal(newReview.summary.counts.agreeStable,1);a.equal(newReview.summary.compared,2);
});
test('time comparisons include setup, allow a loss and preserve missing values',()=>{
 a.deepEqual(C.timing({original:'14',preparation:'12',review:'8'}),{original:14,preparation:12,review:8,net:-6});
 a.equal(C.timing({original:'14',preparation:'0',review:'8'}).net,6);
 a.equal(C.timing({}),null);
 for(const preparation of ['','-1','1e2','2.8','9000000'])a.throws(()=>C.timing({original:1,preparation,review:12}));
 a.throws(()=>C.timing({original:0,preparation:0,review:9}));
});
test('comparison-only summary excludes identifiers, notes, dates and readings',()=>{
 const t=C.aggregate(result,{original:7,preparation:3,review:9,operator:'name'},true);
 for(const token of ['private','2026','20.001','secret','T2','name','20.075'])a.ok(!t.includes(token),token);
 a.match(t,/Practice data/);a.match(t,/\(min\)   -5/);
 a.match(C.detailCSV(result),/A-private/);a.match(C.aggregate(result,{},false),/Timing unreported/);
});
test('normalize to eight columns only, without altering precise measurements',()=>{
 const cleaned=GB.inspectionCSV(table);a.deepEqual(GB.parseCSV(cleaned),readings);
 a.doesNotMatch(cleaned,/operator|name|notes|quotes/);a.match(cleaned,/20.001001/);
});
test('no match leaves all questions unresolved',()=>{
 const s=C.run(replay,C.read('id,review\nX,flag')).summary;
 a.equal(s.compared,0);a.equal(s.agreed,0);a.equal(s.unresolved,replay.visible.length+1);
});
test('balanced-probe retrieval stress test is reproducible',()=>{
 a.equal(metadata().length,300);
 a.deepEqual(experiment(),{shuffles:100,meanFound:28.08,fileOrder:60,random:60,opportunities:300,openedAcrossFiveTargets:300,minFound:20,maxFound:37});
});
test('50,000 archived IDs can be compared exactly',()=>{
 const rows=Array.from({length:50000},(_,i)=>({...readings[0],id:'ID'+i,index:i}));
 const ref=C.read('id,review\n'+rows.map(x=>x.id+',flag').join('\n'));
 const s=C.run(GB.replay(rows,scope),ref).summary;
 a.equal(s.compared,50000);a.equal(s.agreed,50000);a.equal(s.disagreements,0);a.equal(s.unresolved,0);
});
