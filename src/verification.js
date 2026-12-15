// Independent, literal expectations. Changes to the engine must never regenerate these.
const checkPack=(()=>{
 const boundaries=[
  ['L1','27.976999','flag'],['L2','27.977000','stable'],['L3','27.977001','stable'],
  ['H1','28.047999','stable'],['H2','28.048000','stable'],['H3','28.048001','flag']
 ];
 const checks=[
  ['Before linking · counts','4 flagged • 80 unchanged • 6 unlinked • 30 outside'],
  ['Before linking · flags','C003 C012 C025 C042'],
  ['Sheet QC-18 · missing IDs','C049 C050 C051 C052 C053 C054'],
  ['After linking · counts','6 flagged • 84 unchanged • 0 unlinked • 30 outside'],
  ['After linking · flags','C003 C012 C025 C042 C049 C052'],
  ['C003 · interval in mm','27.941 to 27.970'],
  ['Archive agreement','88 of 90'],
  ['Flagged by replay alone','C052'],['Flagged by archive alone','C053'],
  ...boundaries.map(([id,v,status])=>[id+' · '+v+' mm',status]),
  ['Negative error · 28.030 mm at −25 µm','28.055 to 28.055'],
  ['Missing gauge · do not infer','gap'],
  ['Pass/fail with no number','rejected'],
  ['Duplicate reading ID','rejected'],
  ['Certificate ID mismatch','rejected'],
  ['Correction without as-found error','rejected'],
  ['Signed as-found +0.025 mm','25000 nm'],
  ['Inches · 0.501 in','12725400 nm']
 ];
 const edgeCSV=['id,date,lot,gauge,sheet,reading_mm,lower_mm,upper_mm',...boundaries.map(([id,v])=>[id,'2026-11-02','Limits','MC-07','QC-T',v,'27.950','28.050'].join(','))].join('\n')+'\n';
 function run(engine,compare,fixture,certificate,profile){
  const cfg={gauge:'MC-07',from:'2026-11-02',to:'2026-11-05',err:25000,margin:2000,drift:true};
  const input=engine.parseCSV(fixture.csv);
  const a=engine.replay(input,cfg),b=engine.replay(input,cfg,engine.history([fixture.evidence],input));
  const comparison=compare.run(b,compare.read(fixture.archive));
  const counts=({counts:c})=>c.flag+' flagged • '+c.stable+' unchanged • '+c.gap+' unlinked • '+c.out+' outside';
  const ids=(list,fn)=>list.filter(fn).map(x=>x.id).sort().join(' ');
  const flags=r=>ids(r.results,x=>x.status==='flag');
  const range=x=>engine.mm(x.min)+' to '+engine.mm(x.max);
  const reject=(fn,reason)=>{try{fn();return 'accepted'}catch(e){return reason.test(e.message)?'rejected':'unexpected error'}};
  const edge=engine.parseCSV(edgeCSV);
  const negative=engine.replay([{...edge[0],v:28030000}],{...cfg,err:-25000,drift:false,margin:0});
  const actual=[counts(a),flags(a),ids(a.results,x=>x.sheet==='QC-18'&&x.status==='gap'),counts(b),flags(b),
   range(b.results.find(x=>x.id==='C003')),comparison.summary.agreed+' of '+comparison.summary.compared,
   ids(comparison.details,x=>x.reason==='replayFlag'),ids(comparison.details,x=>x.reason==='archivedFlag'),
   ...engine.replay(edge,cfg).results.map(x=>x.status),range(negative.results[0]),
   engine.replay([{...edge[0],gauge:''}],cfg).results[0].status,
   reject(()=>engine.parseCSV(edgeCSV.replace('27.976999','PASS')),/go.no.go gauges are unsupported/),
   reject(()=>engine.parseCSV(edgeCSV.replace('L2,','L1,')),/duplicate ID/),
   reject(()=>certificate('Gauge ID: MC-11\nAs-found error: +25 um','MC-07'),/does not match/),
   reject(()=>certificate('Gauge ID: MC-07\nCorrection: +25 um','MC-07'),/As-found error/),
   certificate('Gauge ID: MC-07\nAs-found error: +0.025 mm','MC-07').err+' nm',
   profile.dimension('0.501','in')+' nm'];
  if(actual.length!==checks.length)throw Error('The check pack is incomplete.');
  return checks.map(([check,expected],i)=>({check,expected,actual:actual[i],ok:expected===actual[i]}));
 }
 return {checks,run,edgeCSV};
})();
if(typeof module==='object'&&module.exports)module.exports=checkPack;

function verifyEngine(){
 const header='<p>Built-in synthetic fixtures only. The checks leave your case unchanged. Expected answers are fixed separately from the calculation engine. These are internal checks, with no independent metrologist sign-off.</p>';
 try{
  const checks=checkPack.run(GB,comparison,closures,certificateCandidate,profiles);
  const passed=checks.filter(x=>x.ok).length;
  const summary=passed+' of '+checks.length+' checks passed';
  popup(summary,header+(passed===checks.length?'':'<p role="alert">Stop this evaluation. Check the version and review each mismatch.</p>')+
   '<div class="verify-lines">'+checks.map(x=>'<section><b>'+esc(x.check)+'</b><span>'+esc(x.expected)+'</span><strong class="'+(x.ok?'verified':'failed')+'">'+(x.ok?'Match':'Mismatch · got '+esc(x.actual))+'</strong></section>').join('')+
   '</div><button class="btn" id="checkDownload">Save test results</button>',true);
  $('#checkDownload').onclick=()=>save('Gaugeback-test-results.txt',['Gaugeback v{{version}} · synthetic internal checks',new Date().toISOString(),summary,
   ...checks.map(x=>[x.check,'Expected '+x.expected,'Observed '+x.actual,x.ok?'Match':'Mismatch'].join(' | '))].join('\n'));
 }catch(e){popup('Verification could not finish',header+'<p>Stop the evaluation and check this build. '+esc(e.message)+'</p>')}
}
