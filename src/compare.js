// Pure functions. A reference is the shop's independent list for ONE scope.
// No inference from an absent row. An observed difference needs human review.
const comparison=(()=>{
 const engine=typeof module!=='undefined'&&module.exports?require('./engine'):GB;
 const reasons={
  missing:'Missing from import',outside:'Outside date window',other:'Different gauge',
  gap:'Unlinked gauge',extra:'Only in replay',unknown:'Reference undecided',
  archivedFlag:'Flag in archive only',replayFlag:'Flag in replay only',
  agreeFlag:'Both flagged',agreeStable:'Both unchanged'
 };
 function read(data){
  const {headers,rows}=engine.table(data);
  if(headers.length!==2||!headers.includes('id')||!headers.includes('review'))throw Error('Use exactly two columns, id and review. Include the entire original scope.');
  const reference=new Map();
  rows.forEach((row,i)=>{
   let id=row[headers.indexOf('id')],v=row[headers.indexOf('review')]?.toLowerCase();
   if(row.length!==2||!engine.validId(id))throw Error('Check the ID and column count on reference record '+(i+1)+'.');
   if(reference.has(id))throw Error('Repeated ID on reference record '+(i+1)+'. Use one row per reading.');
   if(!['flag','unchanged','unknown'].includes(v))throw Error('Record '+(i+1)+' needs flag, unchanged or unknown.');
   reference.set(id,v);
  });
  return reference;
 }
 function run(result,reference){
  const index=new Map(result.results.map(x=>[x.id,x]));
  const counts=Object.fromEntries(Object.keys(reasons).map(k=>[k,0])),details=[];
  let archiveFlags=0;
  const add=(id,review,row,reason)=>{
   counts[reason]++;
   details.push({id,review,replay:row?.status==='stable'?'unchanged':row?.status??'absent',reason});
  };
  for(const [id,label] of reference){
   const x=index.get(id);
   archiveFlags+=Number(label==='flag');
   let reason=!x?'missing':!x.inDate?'outside':x.status==='out'?'other':x.status==='gap'?'gap':
     label==='unknown'?'unknown':label==='flag'?(x.status==='flag'?'agreeFlag':'archivedFlag'):
     x.status==='flag'?'replayFlag':'agreeStable';
   add(id,label,x,reason);
  }
  for(const x of result.visible)if(!reference.has(x.id))add(x.id,'absent',x,x.status==='gap'?'gap':'extra');
  const agreed=counts.agreeFlag+counts.agreeStable;
  const compared=agreed+counts.archivedFlag+counts.replayFlag;
  return {details,summary:{reference:reference.size,imported:result.results.length,
   inWindowForReview:result.visible.length,archiveFlags,replayFlags:result.counts.flag,compared,agreed,
   unresolved:details.length-compared,disagreements:compared-agreed,counts}};
 }
 function timing(input){
  const values=['original','preparation','review'].map(key=>String(input[key]??'').trim());
  if(values.every(v=>!v))return null;
  if(!values.every(v=>/^(0|[1-9]\d{0,5})$/.test(v)))throw Error('Enter all three whole-minute values or leave all three blank.');
  const [original,preparation,review]=values.map(Number);
  if(!original||!review)throw Error('The original and replay review times must each be at least one minute.');
  return {original,preparation,review,net:original-preparation-review};
 }
 function detailCSV(res){
  return engine.csv([['id','archived_review','replay','comparison'],...res.details.map(d=>[d.id,d.review,d.replay,reasons[d.reason]])])
 }
 function aggregate(res,input,exercise){
  const m=timing(input),s=res.summary;
  return ['GAUGEBACK   /   Closed-case comparison',exercise?'Practice data only. No field evidence.':'Local comparison. Data source and scope need independent verification.',
   '', 'Archived readings   '+s.reference,'Rows in input (all gauges and dates)   '+s.imported,
   'In scope including unlinked   '+s.inWindowForReview,
   'Archived flags   '+s.archiveFlags,'Replay flags   '+s.replayFlags,
   'Comparable readings   '+s.compared,'Matching classifications   '+s.agreed,
   'Different classifications   '+s.disagreements,'Coverage or evidence questions   '+s.unresolved,'',
   ...Object.entries(reasons).map(([key,label])=>label+'   '+s.counts[key]),'',
   ...(m?['Original work (min)   '+m.original,'Preparation (min)   '+m.preparation,'Replay and checks (min)   '+m.review,
     'Original minus preparation and replay (min)   '+m.net,
     'Times are operator-entered. Compare equivalent work only after resolving discrepancies.']:['Timing unreported.']),
   '', 'Check every difference against the original records. Equal counts cannot establish completeness.',
   'No disposition or release decision. Share aggregates only with the shop’s approval.'].join('\n');
 }
 function example(){
  const data=engine.csv([engine.columns,...['19.951','19.985','19.960','20.000'].map((v,i)=>['D'+(i+1),'2026-09-08','L1','M1','A',v,'19.950','20.050'])]);
  const rows=engine.parseCSV(data);
  const result=engine.replay(rows,{gauge:'M1',...engine.dates(rows),err:25000,margin:2000,drift:true});
  return run(result,read('id,review\nD1,flag\nD2,flag\nD3,unchanged\nD4,unchanged'));
 }
 return {read,run,timing,reasons,detailCSV,aggregate,example};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=comparison;

