// This view is read-only. It never replaces the open local case.
function publicPanel(key='optics'){
 const titles={optics:'Photomasks',pins:'Steel pins',probes:'Silicon wafers'};
 const source=studies.source[key],count=source.rows.length;
 const ext=(url,label)=>`<a href="${url}" rel="noreferrer" target="_blank">${label}</a>`;
 const tabs=Object.entries(titles).map(([id,label])=>`<button data-action="${id}" aria-pressed="${key===id}">${label}<small>${studies.source[id].rows.length}</small></button>`).join('');
 const table=(headers,values)=>`<div class="record-box" role="region" tabindex="0" aria-label="Study rows"><table><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${values.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
 const info={
 optics:['Find the unusual day','An optical system measured three known widths over six days. Choose a day to inspect the difference between the calibrated result and its reference.'],
 pins:['What if the gauge read high or low?','Three machines produced steel pins. The specified range is 0.122–0.128 in (3.0988–3.2512 mm). Change the hypothetical error to see which in-range readings would cross a limit.'],
 probes:['Trace a probe across runs','Each row summarizes six resistivity readings on one silicon wafer. Choose a probe to isolate its records and check whether date and tool alone can identify them.']
 }[key];
 const opt=(v,t)=>`<option value="${v}">${t}</option>`;
 const sub={
 optics:`<div id="optPlot"></div><div class="day-pick" role="group" aria-label="Inspect a day">${[1,2,3,4,5,6].map(i=>`<button data-day="${i}">Day ${i}</button>`).join('')}</div>`,
 pins:`<div class="pin-control"><div class="line"><label for="pinError">Simulated reading error</label><output id="pinValue" for="pinError"></output></div>
 <input id="pinError" type="range" min="-50" max="50" step="1" value="0" aria-describedby="pinExplain"><div class="n-choices">${[-50,-25,0,25,50].map(v=>`<button data-offset="${v}">${v>0?'+':''}${v}</button>`).join('')}</div></div>
 <small id="pinExplain">Positive means the tool reads high. Subtract the selected error from each in-range reading. No extra margin.</small>`,
 probes:`<div class="n-select"><label>Probe <select id="probePick">${['2362','1','281','283','2062','all'].map(v=>opt(v,v==='all'?'All probes':v)).join('')}</select></label><label>Run <select id="runPick">${opt('all','Both runs')+opt('1','Run 1')+opt('2','Run 2')}</select></label></div>`
 }[key];
 const extra={
 optics:`<p>The plotted value in µm is (measured − 0.2357) ÷ 0.9870 − reference. The band extends to ±(0.06203 × 2.497575 ÷ 0.9870). The sign follows ${ext('https://www.itl.nist.gov/div898/handbook/mpc/section3/mpc371.r','NIST’s R example')}. The result matches the handbook. It does not identify the cause or any production parts.</p>`,
 pins:`<p>One inch equals 25.4 mm. The same limit check powers the workspace. The machine number identifies production equipment. The source supplies no gauge ID or failure history. Only the 160 original in-range readings enter this simulation. They have no documented release status.</p>`,
 probes:`<p>The source has 300 summaries across two runs, five wafers and five probes. The 300 source positions reduce to 252 distinct run, wafer, probe, month and day combinations. The 48 repeated keys do not establish duplicates. Preserve each source position. No year, part tolerances or failed probe are inferred.</p>`
 }[key];
 popup('Public datasets',`<div class="nst">
 <div class="nst-tabs" role="group" aria-label="NIST dataset">${tabs}</div>
 <div class="n-title"><span>NIST / SEMATECH · ${source.file}</span><h3>${info[0]}</h3><p>${info[1]}</p></div>
 ${sub}
 <div id="nResult" role="status"></div>
 <div class="n-tools"><b id="nCaption"></b><select id="nFilter" aria-label="Filter source rows">${key==='pins'?opt('all','All readings')+opt('outside','Outside at source')+opt('cross','New crossings')+opt('inside','Still inside'):key==='probes'?opt('all','All matches')+opt('shared','Repeated keys'):opt('day','Selected day')+opt('all','All six days')}</select></div>
 <div id="nRows"></div>
 <div class="n-source">${ext(source.data,source.file)} · ${ext(source.ref,'Published study')} · Row numbers start at the first data record.</div>
 <details class="n-notes"><summary>Method and limitations</summary>${extra}</details>
 <div class="n-foot"><button class="btn" id="getRaw">Source CSV · ${count} rows</button><button class="btn primary" id="getStudy">Analysis CSV · ${count} rows</button></div>
 <small>Both downloads include the full study, regardless of filters. The source CSV uses descriptive headers. Public studies stay separate from your case and pilot log.</small></div>`,true);
 modal.classList.add('nst-modal');
 const q=id=>modal.querySelector('#'+id);
 let day=4,offset=0;
 const show=(headline,body)=>q('nResult').innerHTML=`<strong>${headline}</strong><span>${body}</span>`;
 const setRows=(hdr,rows,label)=>{q('nCaption').textContent=label+' · '+rows.length;q('nRows').innerHTML=rows.length?table(hdr,rows):'<p class="none-left">No rows match this filter.</p>'};
 function draw(){
   const all=studies.optics(),y=x=>92-244*x,x=i=>55+i*94;
   const stripes=Array.from({length:6},(_,i)=>`<rect x="${x(i)-39}" y="4" width="78" height="176" rx="9" fill="${day===i+1?'#f4e8f3':'transparent'}"/>`).join('');
   const bounds=[-1,1].map(sign=>`<line x1="8" y1="${y(sign*studies.limit)}" x2="572" y2="${y(sign*studies.limit)}" stroke="#73637d" stroke-dasharray="4 5"/>`).join('');
   const series=['L','M','U'].map((pos,i)=>{
    const data=all.filter(z=>z.pos===pos),color=['#27232d','#9254b4','#b64925'][i];
    return `<polyline fill="none" stroke="${color}" stroke-width="2.6" points="${data.map(r=>x(r.day-1)+','+y(r.value)).join(' ')}"/>`+data.map(r=>`<circle cx="${x(r.day-1)}" cy="${y(r.value)}" r="${r.hit?6:4}" stroke="#fff" stroke-width="1.7" fill="${color}"><title>Day ${r.day} · ${r.pos} · ${r.value.toFixed(4)} µm</title></circle>`).join('');
   }).join('');
   q('optPlot').innerHTML=`<div class="n-legend"><span>● Lower</span><span>● Middle</span><span>● Upper</span><span>Band ±${studies.limit.toFixed(4)} µm</span></div><svg role="img" aria-label="Calibrated result minus reference in micrometres. Only day four crosses the dashed control limits, at all three widths." viewBox="0 0 580 184">${stripes}<rect x="8" width="564" y="${y(studies.limit)}" height="${488*studies.limit}" fill="#e3dff7" opacity=".50"/><path d="M8 92 H572" stroke="#c6c0cf"/>${bounds}${series}</svg>`
 }
 function update(){
   const f=q('nFilter').value;
   if(key==='optics'){
     draw();
     for(const el of modal.querySelectorAll('[data-day]'))el.setAttribute('aria-pressed',+el.dataset.day===day);
     const rows=studies.optics(),hits=rows.filter(x=>x.day===day&&x.hit).length;
     show('Day '+day+' · '+hits+' of 3 outside control limits',hits?'All three readings cross the limits. The source gives no diagnosis.':'All three results are within the published control band.');
     setRows(['Row','Day','Position','Ref µm','Read µm','Difference µm','Check'],rows.filter(x=>f==='all'||x.day===day).map(r=>[r.row,r.day,{L:'Lower',M:'Middle',U:'Upper'}[r.pos],r.x,r.y,r.value.toFixed(4),r.hit?'<b>Outside</b>':'Inside']),'Checks');
   }else if(key==='pins'){
     const input=q('pinError');offset=Number(input.value);input.style.setProperty('--a',Math.min(50,50+offset)+'%');input.style.setProperty('--b',Math.max(50,50+offset)+'%');
     q('pinValue').value=(offset>0?'+':'')+offset+' µm';
     const rows=studies.pins(offset),n=s=>rows.filter(z=>z.status===s).length;
     show(n('cross')+' new crossings · '+n('inside')+' still inside','20 other readings were outside the original limits. The offset is hypothetical and the published study contains no gauge failure labels.');
     setRows(['Row','Machine','Day','Time','Sample','Read in','Read mm','Simulated mm','Result'],rows.filter(z=>f==='all'||z.status===f).map(z=>[z.row,z.machine,z.day,z.period==='1'?'AM':'PM',z.sample,z.inches,GB.mm(z.v),z.adjusted===null?'—':GB.mm(z.adjusted),{outside:'Original outside',cross:'<b>New crossing</b>',inside:'Inside'}[z.status]]),'Readings');
   }else{
     const probe=q('probePick').value,run=q('runPick').value;
     const rows=studies.probes().filter(z=>(probe==='all'||z.probe===probe)&&(run==='all'||z.run===run));
     const n=rows.length-new Set(rows.map(z=>z.key)).size;
     show(rows.length+' summaries · '+n+' repeated keys','A key groups the same run, wafer, probe, month and day. Keeping just one row per key would lose '+n+' summaries. Units are Ω·cm.');
     setRows(['Row','Run','Wafer','Probe','Month/day','Operator','Mean Ω·cm','SD Ω·cm','Key'],rows.filter(z=>f==='all'||z.shared).map(z=>[z.row,z.run,z.wafer,z.probe,z.month+'/'+z.day,z.operator,z.avg,z.sd,z.shared?'<b>Shared</b>':'Unique']),'Summaries');
   }
 }
 q('nFilter').onchange=update;
 if(key==='pins'){
   q('pinError').oninput=update;
   for(const el of modal.querySelectorAll('[data-offset]'))el.onclick=()=>{q('pinError').value=el.dataset.offset;update()};
 }else if(key==='optics'){
   for(const el of modal.querySelectorAll('[data-day]'))el.onclick=()=>{day=Number(el.dataset.day);q('nFilter').value='day';update()};
 }else{q('probePick').onchange=q('runPick').onchange=update}
 q('getRaw').onclick=()=>save(source.file.replace('.DAT','')+'-source.csv',studies.raw(key),'text/csv');
 q('getStudy').onclick=()=>save('Gaugeback-'+key+(key==='pins'?'-simulated-'+offset+'um':'')+'.csv',studies.results(key,offset),'text/csv');
 update();
}

