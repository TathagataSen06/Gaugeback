// Read only cell values from a selected, visible worksheet. Never evaluate formulae,
// resolve external relationships or run workbook code.
function inspectionWorkbook(bytes,zip,Parser) {
 const check=(ok,msg='Unsupported workbook structure. Export a plain inspection CSV.')=>{if(!ok)throw Error(msg)};
 check(bytes.length>0&&bytes.length<=8000000,'Choose an XLSX under 8 MB.');
 let expanded=0,entries=0;
 const paths=new Set();
 const files=zip.unzipSync(bytes,{filter(f){
  check(++entries<=1500&&!paths.has(f.name));paths.add(f.name);
  check(!/vbaProject|^xl\/externalLinks/i.test(f.name),'Choose a workbook without macros or external links.');
  if(!/^xl\/(?:_rels\/workbook\.xml\.rels|workbook\.xml|sharedStrings\.xml|styles\.xml|worksheets\/sheet\d+\.xml)$/.test(f.name))return false;
  expanded+=f.originalSize;check(expanded<=24000000&&f.size<=8000000,'Expanded workbook too large. Use a CSV.');
  return true;
 }});
 const nodes=(el,tag)=>Array.from(el.getElementsByTagNameNS('*',tag));
 const prop=(el,k)=>el?.getAttribute(k)||'';
 const isTrue=s=>/^(true|1)$/i.test(s);
 function xml(path){
  check(Object.hasOwn(files,path));
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(files[path]);
  check(!/<!DOCTYPE|<!ENTITY/i.test(raw));
  const doc=new Parser().parseFromString(raw,'application/xml');
  check(doc?.documentElement&&!nodes(doc,'parsererror').length);
  return doc;
 }
 const workbook=xml('xl/workbook.xml');
 const modern=isTrue(prop(nodes(workbook,'workbookPr')[0],'date1904'));
 const rels=nodes(xml('xl/_rels/workbook.xml.rels'),'Relationship');
 const visible=nodes(workbook,'sheet').filter(sh=>['visible',''].includes(prop(sh,'state'))).map(sh=>{
  const id=sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const rel=rels.find(x=>prop(x,'Id')===id);
  const path=prop(rel,'Target').replace(/^\/?xl\//,'');
  check(id&&prop(rel,'TargetMode')!=='External'&&/^worksheets\/sheet\d+\.xml$/.test(path));
  return {path:'xl/'+path,name:prop(sh,'name')};
 });
 check(visible.length>0,'No visible worksheets.');
 const text=el=>nodes(el,'t').map(t=>t.textContent).join('');
 function read(index){
  check(visible[index]);
  const sheet=xml(visible[index].path);
  check(!nodes(sheet,'f').length&&!nodes(sheet,'mergeCell').length,'Choose a values-only inspection sheet without formulas or merged cells.');
  check(!nodes(sheet,'col').some(c=>isTrue(prop(c,'hidden'))),'Unhide all inspection columns before importing.');
  const ss=files['xl/sharedStrings.xml']?nodes(xml('xl/sharedStrings.xml'),'si').map(text):[];
  const styles=files['xl/styles.xml']?xml('xl/styles.xml'):null;
  const formats=new Map(styles?nodes(styles,'numFmt').map(x=>[+prop(x,'numFmtId'),prop(x,'formatCode')]):[]);
  const xfs=styles&&nodes(styles,'cellXfs')[0],codes=xfs?nodes(xfs,'xf').map(x=>+prop(x,'numFmtId')):[];
  const matrix=[];
  for(const row of nodes(sheet,'row')){
   check(!isTrue(prop(row,'hidden')),'Unhide all inspection rows before importing.');
   const cells=[];
   for(const cell of nodes(row,'c')){
    const address=prop(cell,'r').match(/^([A-Z]{1,2})(\d+)$/);
    check(address&&address[2]===prop(row,'r'));
    const col=[...address[1]].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0)-1;
    const type=prop(cell,'t'),value=nodes(cell,'v')[0]?.textContent??'';
    if(!value&&type!=='inlineStr')continue;
    check(col<50&&cells[col]===undefined,'Unexpected columns. Keep the first 50 only.');
    let v=value;
    if(type==='inlineStr')v=text(cell);
    else if(type==='s'){check(/^\d+$/.test(value)&&ss[+value]!=null);v=ss[+value]}
    else if(type==='n'||!type){
     const num=Number(value),code=codes[+prop(cell,'s')]||0,format=formats.get(code)||'';
     check(Number.isFinite(num));
     if([14,15,16,17,22].includes(code)||(/y/i.test(format)&&/d/i.test(format))){
      check(Number.isInteger(num)&&num>=(modern?0:61)&&num<=2957003,'Use whole dates without times.');
      v=new Date((num-(modern?24107:25569))*86400000).toISOString().slice(0,10);
     }else{
      check(!/^(?:0{2,})/.test(format)&&!/[%]/.test(format)&&![9,10].includes(code),'Store padded IDs as text and measurements as plain numbers.');
      v=String(num);
     }
    }else if(type==='d'&&/^\d{4}-\d\d-\d\dT00:00:00(?:\.0+)?Z?$/.test(value))v=value.slice(0,10);
    else check(type==='str'||type==='d','Remove error cells and non-text labels.');
    cells[col]=v;
   }
   if(cells.length){
    check(matrix.length<=50000,'Up to 50,000 records per sheet.');
    const width=matrix[0]?.length??cells.length;
    check(cells.length<=width,'A record extends beyond the header.');
    matrix.push(Array.from({length:width},(_,i)=>cells[i]??''));
   }
  }
  check(matrix.length>=2,'Choose a sheet with a header and inspection rows.');
  return matrix;
 }
 return {names:visible.map(sh=>sh.name),read};
}
async function openWorkbook(file,drop){
 if(file.size>8000000)throw Error('Choose an XLSX under 8 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(!modal.open||!drop?.isConnected)return;
 const workbook=inspectionWorkbook(bytes,window.fflate,DOMParser);
 popup('Choose an inspection sheet','<p>Use one visible sheet with a header and plain values. Store IDs as text. Confirm units and dates before opening the case.</p>'+
  workbook.names.map((name,i)=>'<button class="choice" data-worksheet="'+i+'">'+esc(name)+'</button>').join('')+
  '<button class="link more" data-action="import">Choose another file</button>');
 $$('[data-worksheet]').forEach(el=>el.onclick=()=>{
  try{reviewColumns(GB.csv(workbook.read(Number(el.dataset.worksheet))),false,'Excel sheet')}
  catch(e){error(e)}
 });
}
if(typeof module==='object'&&module.exports)module.exports=inspectionWorkbook;
