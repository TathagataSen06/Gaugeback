// Only the active modal holds the comparison. Never put reference files in case exports.
function pilotRecord(d,counts){
 if(d.supervised&&!d.approved)throw Error('Verify explicit authorisation before recording a supervised pilot.');
 if((d.checked||d.outcome!=='pending')&&!d.supervised)throw Error('Record the supervised run before its review.');
 if(d.outcome==='done'&&(!d.checked||counts.unresolved||!counts.compared))throw Error('Check all differences and resolve coverage questions before marking the review complete.');
 return ['','','Operator checklist · independent evidence required',
 'Quality owner authorisation   '+(d.approved?'Recorded':'Unconfirmed'),
 'Supervised historical run   '+(d.supervised?'Recorded':'Unconfirmed'),
 'Discrepancies checked   '+(d.checked?'Recorded':'Unconfirmed'),
 'Quality owner review   '+({pending:'Pending',open:'Reviewed with open questions',done:'Review complete'}[d.outcome]||'Pending')].join('\n');
}
function compareDialog(){
 popup('Compare a closed case',`<p>Check whether your archived review and this replay identify the same readings. <b>{{usage}}</b></p>
 <button class="choice practice" data-action="practice"><span><b>Try a four-reading example</b><small>Two reviews both flag two readings. Can you spot the difference?</small></span>${icon('next',18)}</button>
 <div class="pilot-head"><b>${esc(c.gauge)}</b><span>${c.from} to ${c.to}</span></div>
 <p>${esc(sourceText())} · ${r.counts.flag} flagged · ${r.counts.gap} unlinked<br>Error range ${signed(r.a)} to ${signed(r.b)} µm</p>
 ${isClosures()||demo()||rings()||source==='Practice · CSV'?'<p class="practice-note">This workspace contains a sample. Real replays require the offline app, a closed case, permission and a shop quality owner present.</p><button class="btn" data-action="import">Open file options</button>':''}
 <h3>Use an independent reference</h3>
 <p>Prepare one row for <strong>every</strong> reading in the original review of this gauge and time window, including unchanged results. Match IDs exactly. Keep the original separate until the replay is complete.</p>
 <code>id,review<br>R01,flag<br>R02,unchanged<br>R03,unknown</code>
 <p>Use <b>flag</b> for earlier readings marked for investigation, <b>unchanged</b> for those reviewed without a flag and <b>unknown</b> for undecided records. Never substitute final part disposition or a list of rejects.</p>
 <button class="link" data-action="reference">Download template</button>
 <form id="compareForm">
 <label class="tick"><input type="checkbox" required> <span>I checked the gauge, period, range and meaning of a flag against the archived review.</span></label>
 <label>Reference CSV<input type="file" name="reference" accept=".csv,text/csv" required></label>
 <button class="btn primary" type="submit">Compare reading IDs</button></form>
 <small class="fineprint">Up to 50,000 IDs. Closing the comparison clears the reference from this view. No file is uploaded.</small>`,true);
 const form=$('#compareForm');
 form.onsubmit=async e=>{
  e.preventDefault();e.stopPropagation();
  const file=form.elements.namedItem('reference').files[0];
  try{
   if(!file||file.size>8000000)throw Error('Select a reference CSV up to 8 MB.');
   const raw=await file.text();
   if(!form.isConnected||!modal.open)return;
   compareResults(comparison.run(r,comparison.read(raw)),isClosures()||demo()||rings()||source==='Practice · CSV',false);
  }catch(e){if(form.isConnected&&modal.open)error(e)}
 };
}
function compareResults(res,sample,practice){
 /*PRACTICE_ONLY*/
 const s=res.summary,questions=s.unresolved+s.disagreements;
 const sorted=[...res.details].sort((a,b)=>Number(a.reason.startsWith('agree'))-Number(b.reason.startsWith('agree')));
 const msg=s.compared===0?'No readings could be compared. Check the scope and identifiers.':
  s.archiveFlags===s.replayFlags&&s.disagreements?'Equal totals hide different readings.':
  questions?'Review the differences before comparing time.':'These lists agree. Verify the original population independently.';
 const rowsHtml=sorted.slice(0,40).map(d=>`<tr><th scope="row">${esc(d.id)}</th><td data-col="Archive">${esc(d.review)}</td><td data-col="Replay">${esc(d.replay)}</td><td>${comparison.reasons[d.reason]}</td></tr>`).join('');
 popup(practice?'Same count, different readings':'Comparison results',`
 <div class="pilot-head"><b>${sample?'Practice data':'Local replay'}</b> <span>${practice?'Four simulated readings':esc(c.gauge)+' · '+esc(c.from)+' to '+esc(c.to)}</span></div>
 <div class="pilot-stats">${[['Archive flags',s.archiveFlags],['Replay flags',s.replayFlags],['Differences',s.disagreements],['Unresolved',s.unresolved]].map(([label,n])=>`<div><strong>${num(n)}</strong><span>${label}</span></div>`).join('')}</div>
 <h3>${msg}</h3>
 <p>${practice?'The archive flagged D1 and D2. The replay flags D1 and D3. With a 0 to +25 µm error and ±2 µm margin, D2 could drop to 19.958 mm, still above 19.950 mm. D3 could drop to 19.933 mm. Check both differences with the reviewer.':
    num(s.compared)+' comparable readings out of '+num(s.reference)+' in the archive. '+num(s.agreed)+' agree. Unresolved rows include gaps, scope differences, unknown outcomes and IDs found on just one side.'}</p>
 <div class="tablewrap results" tabindex="0" role="region" aria-label="Reading comparison"><table><thead><tr><th>ID</th><th>Archive</th><th>Replay</th><th>Finding</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
 ${sorted.length>40?'<p>Showing the first 40 of '+num(sorted.length)+' rows, with differences and open questions first. The local CSV includes them all.</p>':''}
 <button class="link more" id="downloadComparison">Save details with IDs · CSV</button>
 <form id="timeForm">
 ${sample?'<p class="practice-note">Synthetic exercise only. This comparison cannot count as an industrial pilot.</p>':`<fieldset class="stage-log">
 <legend>Supervised replay record</legend>
 <p>Record only events that actually happened. This checklist cannot grant permission or verify a pilot.</p>
 <label class="tick"><input type="checkbox" name="approved">The shop quality owner explicitly authorised this closed case.</label>
 <label class="tick"><input type="checkbox" name="supervised">The quality owner supervised the run on the shop’s historical records.</label>
 <label class="tick"><input type="checkbox" name="checked">The reviewer checked the differences and any unresolved readings.</label>
 <label>Owner review<select name="outcome"><option value="pending">Pending</option><option value="open">Reviewed with open questions</option><option value="done">Review complete</option></select></label>
 </fieldset>`}
 <h3>Time spent in minutes</h3>
 <p>Optional. Include file preparation, evidence retrieval and all checks. Use comparable work and enter whole minutes.</p>
 <div class="pilot-time">${[['original','Original total'],['preparation','Preparation'],['review','Replay + checks']].map(([key,label])=>`<label>${label}<input type="number" inputmode="numeric" name="${key}" min="${key==='preparation'?0:1}" max="999999" step="1" placeholder="—"></label>`).join('')}</div>
 <div role="status" id="elapsed"></div>
 <p class="fineprint">The summary contains counts and optional times only. Even totals may be sensitive. Share only with permission. The detailed CSV stays with the shop.</p>
 ${practice?'':snapshotPanel()}<div class="pilot-end"><button type="button" class="btn" data-action="compare">Back</button><button type="submit" class="btn primary">Save summary without IDs</button></div></form>`,true);
 if(!practice)hookSnapshot(res,sample);
 const f=$('#timeForm'),inputs=()=>Object.fromEntries(new FormData(f));
 $('#downloadComparison').onclick=()=>save('Gaugeback-comparison-local.csv',comparison.detailCSV(res),'text/csv');
 f.oninput=()=>{
   $('.error').textContent='';
   let text='';
   try{const t=comparison.timing(inputs());if(t)text='Replay including preparation took '+(t.net===0?'the same time.':Math.abs(t.net)+' min '+(t.net>0?'less.':'more.'))+(questions?' Resolve open questions before drawing conclusions.':'')}
   catch(e){text=e.message}
   $('#elapsed').textContent=text
 };
 f.onsubmit=e=>{
  e.preventDefault();e.stopPropagation();
  try{save('Gaugeback-comparison-summary.txt',comparison.aggregate(res,inputs(),sample)+(sample?'':pilotRecord(inputs(),res.summary)))}
  catch(e){error(e)}
 };
}
function orderTasks(){
 if(queueMode==='file')r.tasks.sort((a,b)=>a.rows[0].index-b.rows[0].index);
 if(queueMode==='hits')r.tasks.sort((a,b)=>b.hits-a.hits||b.rows.length-a.rows.length||(a.id<b.id?-1:a.id>b.id?1:0));
}
function evidenceOrder(){
 return `<div class="order"><label>Sheet order<select aria-label="Sheet order" id="sheetOrder">${[['file','File order'],['hits','Possible flags'],['lot','Lot + flags']].map(([v,label])=>`<option value="${v}" ${queueMode===v?'selected':''}>${label}</option>`).join('')}</select></label><button class="link" data-action="blind">Test the order</button></div>
 <p>${queueMode==='file'?'Sheets follow their first unlinked reading in this window.':queueMode==='hits'?'Sheets with more possible flags come first.':'Gauge use in a lot can mislead when tools rotate. Check the ranking on known sheets.'} Always verify the instrument.</p>`
}
function controlDialog(){
 popup('When lot history misleads',`<p>In a balanced rotation, a tool used less often on the visible rows may actually appear more often on the hidden ones.</p>
 <div class="callout"><b>Probe assignments recovered · mean out of 300</b>${[['Lot + flags',28.08],['File order',60],['Random expectation',60]].map(([label,v])=>`<div class="compare"><span>${label}</span><span class="track"><span style="width:${100*v/60}%"></span></span><b>${v}</b></div>`).join('')}</div>
 <h3>A stress test using NIST’s study design</h3>
 <p>NIST reports five probes measuring five silicon wafers over two runs. We used the 300 published row assignments. Each wafer stood in for a lot and each row for a separate sheet. We ignored all measured values and gave each row equal weight.</p>
 <p>For each of 100 seeded shuffles, we hid each row once across five rounds, opened 20% of each hidden set per probe and pooled the five searches. File order found 60 each time. The lot-based method found 20 to 37. The balanced design explains this result. It does not predict the performance of a particular shop.</p>
 <p>This is an instrument search simulation. It measures neither dimensional errors nor industrial outcomes. Reproduce it with <b>node tests/probe-control.js</b> in the source download.</p>
 <a target="_blank" rel="noreferrer" href="https://itl.nist.gov/div898/handbook/mpc/section6/mpc6311.htm">NIST measurement table</a>
 <div class="end"><button class="btn primary" data-action="close">Done</button></div>`,true)
}
