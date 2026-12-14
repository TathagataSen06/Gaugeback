// A deliberately narrow transcription aid. Reject ambiguous labels, unsupported
// units, unsigned numbers and correction-only reports. No inference from tables.
function certificateCandidate(raw,expected){
 const text=raw.replace(/\u2212/g,'-').replace(/μ/g,'µ').replace(/\r\n?/g,'\n');
 const ids=[...text.matchAll(/^[ \t]*(?:gauge|instrument)[ \t]+id[ \t]*:[ \t]*([A-Za-z0-9][A-Za-z0-9._/-]{0,63})[ \t]*$/gim)];
 const hits=[...text.matchAll(/^[ \t]*as[ -]found[ \t]+error[ \t]*:[ \t]*([+-])(\d{1,4}(?:\.\d{1,6})?)[ \t]*(mm|µm|um)[ \t]*$/gim)];
 if(ids.length!==1||hits.length!==1||(text.match(/as[ -]found\s+error/gi)||[]).length!==1||
   (text.match(/(?:gauge|instrument)\s+id\b/gi)||[]).length!==1)
   throw Error('Use one explicit Gauge ID or Instrument ID line and one signed As-found error line in mm or µm. Review multi-point reports manually.');
 if(ids[0][1]!==expected)throw Error('The instrument does not match the current gauge. Check the report.');
 const [,sign,digits,unit]=hits[0],factor=unit.toLowerCase()==='mm'?1000000:1000;
 const rawNm=Number(digits)*factor;
 if(!Number.isFinite(rawNm)||rawNm>1000000||Math.abs(rawNm-Math.round(rawNm))>1e-7)throw Error('Outside the supported range or precision. Check manually.');
 return {gauge:expected,err:(sign==='-'?-1:1)*Math.round(rawNm),line:hits[0][0].trim()};
}
async function certificateText(file){
 if(!file||file.size>5000000||!file.size)throw Error('Select a text PDF up to 5 MB.');
 const pdfjs=await import('./pdf.min.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
 const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWorkerFetch:false,disableFontFace:true,useWasm:false});
 try{
  const pdf=await task.promise;
  if(pdf.numPages>10)throw Error('Review reports longer than 10 pages manually.');
  const lines=[];
  for(let n=1;n<=pdf.numPages;n++){
   const page=await pdf.getPage(n),content=await page.getTextContent();
   let line='';
   for(const item of content.items){
    if(typeof item.str!=='string')continue;
    line+=item.str;
    if(item.hasEOL){lines.push(line);line=''}
   }
   lines.push(line);page.cleanup();
  }
  const text=lines.join('\n').trim();
  if(!text||text.length>80000)throw Error('No usable text layer. Scanned certificates require manual review.');
  return text;
 }finally{await task.destroy()}
}
function certificateDialog(){
 const fileMode=location.protocol!=='file:';
 popup('Check a certificate','<p>Use synthetic examples here. Keep actual certificates on a shop-approved offline workstation. Readings stay in this browser.</p>'+
  (fileMode?'<label>Text PDF · up to 5 MB and 10 pages<input id="certPDF" type="file" accept=".pdf,application/pdf"></label>':'<p>Paste the two labelled lines from a locally opened report.</p>')+
  '<label>Certificate text<textarea id="certRaw" rows="6" maxlength="80000" placeholder="Gauge ID: MC-07&#10;As-found error: +0.025 mm"></textarea></label>'+
  '<p>Use a signed as-found error only. A correction has the opposite sign. For multiple points, check the applicable range manually. This tool does not check certificate authenticity or select an inspection window.</p>'+
  '<button type="button" class="btn" id="certRead">Check against '+esc(c.gauge)+'</button> <span id="certState" role="status"></span><div id="certCheck"></div>');
 const input=$('#certRaw'),state=$('#certState'),check=$('#certCheck'),pdf=$('#certPDF');
 let revision=0;
 function clear(){revision++;check.replaceChildren();state.textContent='';$('.error').textContent=''}
 input.oninput=clear;
 if(pdf)pdf.onchange=async()=>{
  clear();input.value='';const rev=revision;state.textContent='Reading locally…';
  try{const text=await certificateText(pdf.files[0]);if(rev===revision&&input.isConnected){input.value=text;state.textContent='Check the extracted text.'}}
  catch(e){if(rev===revision&&input.isConnected){state.textContent='';error(Error('Could not read this PDF. Check a selectable text layer and the size, or paste the labelled lines.'))}}
 };
 $('#certRead').onclick=()=>{
  clear();
  try{
   const candidate=certificateCandidate(input.value,c.gauge),rev=revision;
   check.innerHTML='<h3>'+esc(candidate.gauge)+' · '+signed(candidate.err)+' µm</h3><p>'+esc(candidate.line)+'</p>'+
    '<label class="tick"><input type="checkbox" id="certOK"> I checked the ID, sign, units and applicable point against the original report.</label>'+
    '<button class="btn primary" id="certApply" disabled>Apply error to this scenario</button>';
   $('#certOK').onchange=e=>$('#certApply').disabled=!e.target.checked;
   $('#certApply').onclick=()=>{
    if(!$('#certOK').checked||rev!==revision||candidate.gauge!==c.gauge)return;
    c.err=candidate.err;dirty=true;modal.close();render();toast('Error updated. Check the margin and inspection window.');
   };
  }catch(e){error(e)}
 };
}
if(typeof module==='object'&&module.exports)module.exports=certificateCandidate;
