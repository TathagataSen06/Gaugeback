// Preview and validate an export before replacing the open review. No external data.
const readiness=(GB=>{
 const names=['Reading ID','Inspection date','Lot','Gauge ID','Sheet ID','Reading (mm)','Lower limit (mm)','Upper limit (mm)'];
 const aliases=[
   ['reading id','inspection id','measurement id','record id'],
   ['inspection date','measurement date','date checked'],
   ['lot id','batch id','lot number','batch number','batch','lot no','batch no'],
   ['gage id','gauge id','instrument id','tool id','gage','instrument no','gauge no'],
   ['sheet id','sheet number','sheet no','traveler id','inspection sheet','report id'],
   ['actual mm','measured mm','measurement mm','measured value mm','diameter mm'],
   ['lsl mm','lower limit mm','min mm','lower specification limit mm'],
   ['usl mm','upper limit mm','max mm','upper specification limit mm']
 ];
 const key=h=>h.trim().toLowerCase().replace(/[_.() -]+/g,' ').trim();
 const example=[
 'Reading ID,Inspection Date,Batch No,Gage ID,Sheet No,Actual (mm),LSL (mm),USL (mm),Shift,Notes',
 'A01,03/11/2026,L01,MX-06,J17,24.967,24.950,25.050,A,Example',
 'A02,03/11/2026,L01,MX-06,J17,24.984,24.950,25.050,A,Example',
 'A03,04/11/2026,L01,,J19,24.971,24.950,25.050,B,Example',
 'A04,04/11/2026,L01,,J19,25.014,24.950,25.050,B,Example',
 'A05,04/11/2026,L02,MX-14,J22,25.019,24.950,25.050,B,Example',
 'A06,05/11/2026,L02,MX-06,J25,25.004,24.950,25.050,C,Example'
 ].join('\n');
 function propose(table){
  return GB.columns.map((canonical,i)=>{
   const candidates=[];
   table.headers.forEach((header,j)=>{
    if(key(header)===key(canonical)||aliases[i].includes(key(header)))candidates.push(j);
   });
   return candidates.length===1?candidates[0]:-1;
  })
 }
 function check(table,map,format='iso'){
  const {headers,rows}=table;
  if(!Array.isArray(map)||map.length!==8||!map.every((c,i)=>Number.isInteger(c)&&((c>=0&&c<headers.length)||(c===-2&&(i===3||i===4)))))throw Error('Match each field first. Choose “Absent” only for a missing gauge or sheet column.');
  const used=map.filter(j=>j>=0);
  if(new Set(used).size!==used.length)throw Error('A source column can only be used once.');
  if(map[3]<0&&map[4]<0)throw Error('Include a gauge ID or a sheet reference for each reading.');
  if(!['iso','dmy','mdy'].includes(format))throw Error('Choose a date format.');
  const errors=new Map(),seen=new Set(),gauges=new Set(),sheets=new Map(),data=[];
  let bad=0,missing=0;
  rows.forEach((r,i)=>{
   let flagged=false;
   function issue(msg){
    flagged=true;
    if(!errors.has(msg))errors.set(msg,{msg,count:0,at:[]});
    const e=errors.get(msg);e.count++;if(e.at.length<4)e.at.push(i+1)
   }
   if(r.length!==headers.length){issue('Different column count from the header');bad++;return}
   let [id,date,lot,gauge,sheet,reading,lo,hi]=map.map(j=>j<0?'':r[j]);
   if(format!=='iso'){
    const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date);
    date=m?m[3]+'-'+m[format==='dmy'?2:1].padStart(2,'0')+'-'+m[format==='dmy'?1:2].padStart(2,'0'):''
   }
   if(!GB.validDate(date))issue('Date does not match the selected format or is invalid');
   if(!GB.validId(id)||!GB.validId(lot)||(gauge&&!GB.validId(gauge))||(sheet&&!GB.validId(sheet)))issue('Invalid ID or lot. Start with a letter or digit and use at most 64 characters');
   if(seen.has(id))issue('Duplicate reading ID');seen.add(id);
   if(!gauge){missing++;if(!sheet)issue('Missing both gauge and sheet ID')}
   else gauges.add(gauge);
   if(sheet){
    if(!sheets.has(sheet))sheets.set(sheet,{known:new Set(),open:false});
    const s=sheets.get(sheet);if(gauge)s.known.add(gauge);else s.open=true
   }
   if(/^(pass|fail|yes|no|ok|ng|go|no[- ]?go|accept(ed)?|reject(ed)?)$/i.test(reading))issue('Pass/fail result. Replay needs the original numerical reading');
   else{
    try{
     const v=GB.nm(reading),l=GB.nm(lo),h=GB.nm(hi);
     if(l>=h)issue('Upper limit must exceed lower limit');
     else if(v<l||v>h)issue('Outside the supplied limits. Verify the original disposition and scope')
    }catch{issue('Use nonnegative readings and limits in mm with up to six decimal places')}
   }
   if(flagged)bad++;else data.push([id,date,lot,gauge,sheet,reading,lo,hi].join(','))
  });
  const allSheets=Array.from(sheets.values()),open=allSheets.filter(s=>s.open).length,mixed=allSheets.filter(s=>s.open&&s.known.size>1).length;
  let block=bad?'Resolve the listed issues in the source before importing. No records were removed.':gauges.size>250?'Split the file into groups of at most 250 gauges.':mixed?'A sheet with missing IDs already names several gauges. Split it using verified source references before assigning missing readings.':'';
  let csv='',dates=null;
  if(!block){
   try{
    const raw=[GB.columns.join(','),...data].join('\n');
    csv=GB.inspectionCSV(raw);
    const verified=GB.parseCSV(csv);
    if(verified.length!==rows.length)throw Error('Record count changed. Check the source.');
    dates=GB.dates(verified);
   }catch(e){block=e.message;csv=''}
  }
  return {csv,dates,block,errors:[...errors.values()],total:rows.length,bad,missing,open,mixed,gaugeCount:gauges.size,excluded:headers.length-used.length};
 }
 function summary(d,exercise){
  if(!d.csv||d.block)throw Error('Check all records before exporting counts.');
  return [exercise?'Gaugeback · Synthetic import exercise':'Gaugeback · Local format check','No interview or pilot is established by this check.','Records checked: '+d.total,'Known gauges: '+d.gaugeCount,'Missing gauge IDs: '+d.missing,'Sheets with missing IDs: '+d.open,'Excluded columns: '+d.excluded,'Review counts for sensitivity before sharing.'].join('\n')+'\n'
 }
 return {check,propose,names,example,summary}
})(typeof GB!=='undefined'?GB:require('./engine'));
if(typeof module!=='undefined'&&module.exports)module.exports=readiness;
