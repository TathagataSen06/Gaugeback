const test=require('node:test'),assert=require('node:assert/strict');
const {zipSync,strToU8}=require('fflate'),xml=require('@xmldom/xmldom');
const GB=require('../src/engine'),d=require('../src/closures'),cert=require('../src/certificate');
const book=require('../src/workbook'),vm=require('node:vm'),fs=require('node:fs');
test('Cap exercise reproduces independent decimal checks and resolves gaps only with evidence',()=>{
 assert.deepEqual(d.before.counts,{flag:4,gap:6,stable:80,out:30});
 assert.deepEqual(d.after.counts,{flag:6,gap:0,stable:84,out:30});
 for(const [i,row] of d.values.entries()){
  const microns=x=>Number(x.replace('.',''));
  const [v,low,high]=row.slice(5).map(microns);
  const outcome=row[3]==='MC-11'?'out':v-27<low||v+2>high?'flag':'stable';
  assert.equal(d.after.results[i].status,outcome);
  assert.equal(d.before.results[i].status,row[3]?outcome:'gap');
 }
 assert.equal(d.after.results[2].min,27941000);
 assert.equal(d.after.results[2].max,27970000);
});
test('Equal totals conceal exactly two different archived IDs',()=>{
 assert.equal(d.result.summary.compared,90);assert.equal(d.result.summary.agreed,88);
 assert.deepEqual(d.result.details.filter(x=>!x.reason.startsWith('agree')).map(x=>[x.id,x.reason]),[['C052','replayFlag'],['C053','archivedFlag']]);
});
test('Practice record cannot claim review before approval, supervision and coverage',()=>{
 const pilot=vm.runInNewContext(fs.readFileSync('src/pilot.js','utf8')+'\npilotRecord');
 const yes={approved:true,supervised:true,checked:true,outcome:'done'};
 assert.throws(()=>pilot({...yes,approved:false},d.result.summary),/authorisation/);
 assert.throws(()=>pilot({...yes,supervised:false},d.result.summary),/supervised/);
 assert.throws(()=>pilot(yes,{unresolved:1,compared:8}),/resolve/);
 assert.match(pilot(yes,d.result.summary),/independent evidence required/);
});
test('Certificate transcription preserves signed units and checks exact ID',()=>{
 const read=val=>cert('Instrument ID: MC-07\nAs-found error: '+val,'MC-07').err;
 assert.equal(read('+0.025 mm'),25000);assert.equal(read('−2.125 μm'),-2125);assert.equal(read('+0 um'),0);
 for(const input of ['25 µm','+5 nm','+2.0001 µm','+2 mm','+0.1 mm\nAs-found error: +0.05 mm'])assert.throws(()=>read(input));
 assert.throws(()=>cert('Gauge ID: MC-07\nAs found error: +25 um','MC-7'),/does not match/);
 assert.throws(()=>cert('Instrument ID: MC-07\nCorrection: -25 um','MC-07'));
});
function fixture(row,options={}){
 const path='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const docs={
  'xl/workbook.xml':'<workbook xmlns:r="'+path+'"><workbookPr date1904="'+(options.modern?1:0)+'"/><sheets><sheet name="QC" r:id="r1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/sharedStrings.xml':'<sst><si><t>id</t></si><si><t>date</t></si></sst>',
  'xl/styles.xml':'<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
  'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>'+row+'</sheetData></worksheet>',
  ...options.extra
 };
 return book(zipSync(Object.fromEntries(Object.entries(docs).map(([k,v])=>[k,strToU8(v)]))),require('fflate'),xml.DOMParser);
}
test('XLSX handles dates, shared and inline strings and sparse cells',()=>{
 const row=n=>'<row r="2"><c r="A2" t="inlineStr"><is><t>0004</t></is></c><c r="B2" s="1"><v>'+n+'</v></c></row>';
 const expected=[['id','date'],['0004','2026-11-02']];
 assert.deepEqual(fixture(row(46328)).read(0),expected);
 assert.deepEqual(fixture(row(46328-1462),{modern:true}).read(0),expected);
 assert.deepEqual(fixture('<row r="2"><c r="B2" t="d"><v>2026-11-02T00:00:00.000Z</v></c></row>').read(0)[1],['','2026-11-02']);
});
test('XLSX refuses formulas, hidden records, macros, partial-day serials and unsafe XML',()=>{
 for(const cell of ['<c r="A2"><f>1+1</f><v>2</v></c>','<c r="A2" t="e"><v>#REF!</v></c>','<c r="B2" s="1"><v>46328.2</v></c>'])
  assert.throws(()=>fixture('<row r="2">'+cell+'</row>').read(0));
 assert.throws(()=>fixture('<row r="2" hidden="1"><c r="A2"><v>1</v></c></row>').read(0),/Unhide/);
 assert.throws(()=>fixture('',{extra:{'xl/vbaProject.bin':''}}),/macros/);
 assert.throws(()=>fixture('',{extra:{'xl/workbook.xml':'<!DOCTYPE doc><doc/>'}}));
});
test('50,000 rows at the limit preserve missing IDs and boundary decisions',()=>{
 const rows=Array.from({length:50000},(_,i)=>['R'+i,'2026-11-02','L'+(i%7),i%5?'MC-07':'','S'+i,i%2?'27.977':'27.976','27.950','28.050']);
 const result=GB.replay(GB.parseCSV(GB.csv([GB.columns,...rows])),d.settings);
 assert.deepEqual(result.counts,{flag:20000,stable:20000,out:0,gap:10000});
});
test('Published walkthrough uses self-contained product logic and offline remains network disabled',()=>{
 const {hosted,offline}=require('../workspace.cjs');
 for(const file of [hosted,offline]){
  for(const [,script] of file.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
  assert(file.includes('Confirm QC-18'));assert(file.includes('inspectionWorkbook'));
 }
 assert.match(offline,/connect-src 'none'/);assert.doesNotMatch(offline,/<script src=/);
});
