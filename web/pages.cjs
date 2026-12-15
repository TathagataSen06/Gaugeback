'use strict';
const {createHash}=require('node:crypto');
const {version}=require('../package.json');
const {mm}=require('../src/engine');
const {before,after,settings,result,evidence,rows}=require('../src/closures');
const host='https://gaugeback.vercel.app';
const table=(headers,values)=>`<div class="scroll-table" tabindex="0" role="region" aria-label="${headers[0]} table"><table><thead><tr>${headers.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${values.map(row=>`<tr>${row.map((x,i)=>i?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
module.exports=(app,home)=>{
 const sha=createHash('sha256').update(app).digest('hex');
 const C=after.results.find(r=>r.id==='C003');
 const deficit=(C.l-C.min)/1000;
 const excerpt=`<div class="reading-card"><div class="pair"><b>${C.id} · ${C.sheet}</b><span>Flagged for review</span></div>
 <strong>${mm(C.v)} <small>mm</small></strong>
 <div class="ruler" role="img" aria-label="Detail of the lower limit. Scenario range ${mm(C.min)} to ${mm(C.max)} mm crosses the lower limit of ${mm(C.l)} mm."><span>${mm(C.l)} limit</span><i></i></div>
 <div class="pair"><span>${mm(C.min)} mm</span><span>${mm(C.max)} mm</span></div>
 <a href="./report.html">View the full sample report ↗</a></div>`;
 const assets={'index.html':home.replaceAll('{{version}}',version).replace('{{reading}}',()=>excerpt),
  'Gaugeback-offline.sha256':sha+'  Gaugeback-offline.html\n'};
 const urls=['/','/demo.html'];
 function page(name,label,title,summary,body){
  urls.push('/'+name+'.html');
  assets[name+'.html']=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="description" content="${summary}">
<title>${title} | Gaugeback</title><link rel="canonical" href="${host}/${name}.html">
<link rel="icon" href="./mark.svg"><link rel="stylesheet" href="./motion.css"><link rel="stylesheet" href="./home.css"><link rel="stylesheet" href="./release.css">
${name==='release'?'<script defer src="./verify.js"></script>':''}</head>
<body class="guide guide-${name}"><a class="skip" href="#main">Skip to content</a>
<header class="shell mast"><a class="brand" href="./"><img src="./mark.svg" width="32" height="32" alt="">Gaugeback</a><a class="contact" href="./workspace.html?open=closures">Try the sample case ↗</a></header>
<main id="main"><div class="ribbon guide-title"><p class="phase">${label} · v${version}</p><h1>${title}</h1><p>${summary}</p></div>
<article>${body}</article></main>
<footer class="shell"><a class="brand" href="./">Gaugeback</a><a href="./report.html">Sample report</a><a href="./method.html">Method</a><a href="./checks.html">Tests</a><a href="./trial.html">Trial plan</a><a href="./audit.html">Audit guide</a><a href="./privacy.html">Privacy</a><a href="./terms.html">Terms</a><a href="./release.html">Offline app</a></footer></body></html>`;
 }
 require('./acceptance.cjs')(page,table,assets);
 const {summary:s,details}=result;
 const flags=after.visible.filter(r=>r.status==='flag');
 const lots=[...new Set(rows.map(x=>x.lot))];
 page('report','Synthetic sample report','Cap diameter review','Gauge MC-07 · 2–5 November 2026. Simulated inspections and archived decisions. No real shop, product decision or pilot is represented.',`
 <div class="tallies">${[[rows.length,'Readings'],[after.visible.length,'In scope'],[flags.length,'Flagged'],[s.disagreements,'Disagreements']].map(([n,l])=>`<div><strong>${n}</strong>${l}</div>`).join('')}</div>
 <h2>Scope and evidence</h2><p>One cap diameter per check. Limits are ${mm(C.l)}–${mm(C.h)} mm inclusive. The simulated error spans zero to +${settings.err/1000} µm with a ±${settings.margin/1000} µm margin. Engine GB-1 checks individual readings. A flag calls for investigation.</p>
 <p>Before linking the sheet, ${before.counts.flag} readings were flagged and ${before.counts.gap} lacked a gauge ID. A simulated register entry dated ${evidence.time.slice(0,10)} links those six checks on ${evidence.sheet} to ${evidence.gauge}. This adds ${after.counts.flag-before.counts.flag} readings to the flagged set. The ${after.counts.out} readings on MC-11 remain outside scope.</p>
 ${table(['Lot','Flagged','Unchanged','Unlinked','Outside'],lots.map(lot=>[lot,...['flag','stable','gap','out'].map(k=>after.results.filter(r=>r.lot===lot&&r.status===k).length)]))}
 <h2>Flagged readings</h2><p>All dimensions below are in millimetres. The range includes the extra margin.</p>
 ${table(['Reading','Lot','Sheet','Recorded','Minimum','Maximum'],flags.map(x=>[x.id,x.lot,x.sheet,mm(x.v),mm(x.min),mm(x.max)]))}
 <p class="screen-only"><a href="./method.html">Recalculate C003 by hand →</a></p>
 <h2>Same total, different readings</h2><p>Both reviews flag ${s.replayFlags} readings. They agree on ${s.agreed} of ${s.compared} classifications, including ${s.counts.agreeFlag} shared flags. The fictional archive cannot measure accuracy.</p>
 ${table(['Reading','Archived review','Gaugeback'],details.filter(d=>['replayFlag','archivedFlag'].includes(d.reason)).map(d=>[d.id,d.review,d.replay]))}
 <p><strong>Open for review.</strong> Check both IDs against the source, specification revision and basis for each decision. No disposition, corrective action or approval has been recorded. Time was not measured.</p>
 <div class="sign">Quality reviewer _____________________ &nbsp; Date ______________<br>Decision or controlled record reference _____________________</div>
 <p class="screen-only"><a href="./workspace.html?open=closures">Reproduce in the workspace</a> · <a href="./demo.html">Get the two sample CSVs</a> · <a href="./audit.html">Audit guide</a></p>`);
 page('method','Calculation method','How a reading gets flagged','Check the arithmetic for a simulated cap measured with micrometer MC-07. A positive error means the instrument reads high.',`
 <h2>Start with the recorded diameter</h2><p>Reading C003 was ${mm(C.v)} mm, inside the inclusive specification of ${mm(C.l)} to ${mm(C.h)} mm. Suppose the gauge read anywhere from zero to 25 µm high. Add a symmetric 2 µm margin. One micrometre is 0.001 mm.</p>
 <div class="equation">Lowest = ${mm(C.v)} − 0.025 − 0.002 = <b>${mm(C.min)} mm</b><br>Highest = ${mm(C.v)} − 0.000 + 0.002 = <b>${mm(C.max)} mm</b></div>
 <p>The low end falls ${deficit} µm below the lower limit. Flag C003 for review. The result cannot tell us whether the actual cap was out of specification.</p>
 <h2>Where is the cutoff?</h2><p>With these exact settings for MC-07, check both ends. The lowest recorded value that stays inside is <strong>27.950 + 0.025 + 0.002 = 27.977 mm</strong>. The highest is <strong>28.050 − 0.002 = 28.048 mm</strong>. Flag readings below 27.977 or above 28.048 mm. Equality stays inside. These cutoffs apply only to linked readings in this example.</p>
 <p><a href="./checks.html">Test the cutoffs one nanometre at a time →</a></p>
 <h2>How to choose a margin</h2><p>The ±2 µm value is invented for this exercise. Before a historical review, the quality owner should check the applicable measurement procedure, uncertainty budget and decision rule for that range. Establish what the error bounds already include. Document the basis for any additional allowance and avoid counting the same contribution twice. Do not automatically copy the expanded uncertainty from a certificate.</p>
 <p>Compare the result at zero margin with the justified allowance. For example, a hypothetical 27.976 mm passes this scenario at zero margin but is flagged at 2 µm. If the allowance is unsupported, keep the result exploratory and ask a metrologist. See <a href="https://www.itl.nist.gov/div898/handbook/mpc/section4/mpc46.htm">NIST’s guide to gauge uncertainty</a>.</p>
 <h2>Repeat for each reading</h2><p>For reading <b>R</b>, signed errors from <b>a</b> to <b>b</b> and margin <b>m</b>, use consistent units and evaluate the closed interval below.</p>
 <div class="equation">[ R − b − m, R − a + m ]</div>
 <p>A result exactly on a limit is inside. Flag only if the low end is below the lower limit or the high end exceeds the upper limit. “Unchanged” means inside under these assumptions. Unknown gauge IDs stay unlinked until supported by evidence. The standard review excludes other instruments and dates outside the selected period.</p>
 <p>The standard setting spans zero and the signed error in either direction. Turn off drift to use a fixed offset. The margin is a scenario input. It cannot replace a measurement uncertainty evaluation, a decision rule or a reconstruction of actual historical bias.</p>
 <h2 id="profiles">Several characteristics or error ranges</h2><p>The standard import accepts CSV or plain Excel worksheets in millimetres or inches. Results are in millimetres. One inch equals exactly 25.4 mm. The engine uses whole nanometres and rejects conversions that require finer precision.</p>
 <p>For mixed units or several characteristics, use the separate <a href="./workspace.html?open=profiles">profile review</a>. Start with the cap diameter and height template. Enter a unique ID for each reading, the unit (<code>mm</code> or <code>in</code>), its limits and its own signed error bounds and nonnegative margin in µm. The template changes assumptions by date for illustration.</p>
 <p>Choose the relevant gauges and dates before import. All rows are included, up to 1,000 per file. Assign each row’s bounds using the evidence for that date and measurement range. The app does no interpolation or extrapolation. If the evidence is missing, leave the case unresolved. Profile exports include all IDs and assumptions and stay separate from saved cases and archive comparison.</p>
 <h2>Public study sources</h2><p>These separate examples use the NIST/SEMATECH e-Handbook. The cap case is entirely simulated. No NIST endorsement or customer trial is implied.</p>
 <ul><li><a href="https://www.itl.nist.gov/div898/handbook/mpc/section3/mpc371.htm">LINEWID · optical calibration</a> · 18 control readings. The handbook gives the comparison for day four.</li>
 <li><a href="https://www.itl.nist.gov/div898/handbook/ppc/section5/ppc521.htm">MACHINE · steel pins</a> · 180 observations. The +25 µm error is a hypothetical Gaugeback exercise.</li>
 <li><a href="https://www.itl.nist.gov/div898/handbook/mpc/section6/mpc6311.htm">MPC61 · wafer probes</a> · 300 summaries. This example checks how repeated observations can disappear when records are grouped.</li></ul>
 <p><a href="./Gaugeback-NIST.zip" download>Download the data and source notes</a></p>
 <a href="./report.html">See all six flagged readings ↗</a>`);

 page('audit','Quality records','Where the report fits','A reference for a quality owner reviewing a failed instrument. Check your applicable edition, customer requirements and approved procedures before using any record.',`
 <h2>ISO 9001 · two editions</h2>
 <p><a href="https://www.iso.org/standard/9001">ISO 9001:2026</a> was published on 16 September 2026. <a href="https://committee.iso.org/sites/tc176sc2/home/news/content-left-area/news-and-updates/news-2.html">ISO’s transition notice</a> gives organisations certified to the 2015 edition until 30 September 2029 to complete the transition. Confirm your specific audit schedule with your certification body.</p>
 <p><strong><a href="https://www.iso.org/standard/62085.html">2015 · 7.1.5.2</a> · Measurement traceability.</strong> If an instrument is unfit for its purpose, assess whether earlier measurement results have been compromised and take appropriate action where needed.</p>
 <p><strong>2026 · 7.1.5.2 · Traceability of measurement results.</strong> The heading and wording changed. The need to assess the validity of earlier results and take necessary action remains. Check the applicable controlled copy before an audit.</p>
 <p>For either edition, the <a href="./report.html">sample report</a> illustrates how to list the instrument, period, assumptions and specific reading IDs. Separately establish coverage of every use and record the decision, actions and approval in your quality system.</p>
 <h2>IATF 16949:2016 · 7.1.5.2.1</h2><p>For automotive calibration and verification records, use the gauge, lot and affected reading table to support the assessment of previous results. Keep the original as-found condition, calibration and verification history, product risk assessment and evidence of any required customer notification in your controlled system.</p>
 <p>Confirm applicability with the <a href="https://www.iatfglobaloversight.org/iatf-169492016/iatf-169492016-faqs/">official IATF guidance</a>, current sanctioned interpretations and customer-specific requirements.</p>
 <h2>ISO/IEC 17025:2017 · 6.4.9 and 7.10</h2><p>A laboratory must address suspect equipment and assess the impact of nonconforming work on previous results. The reading comparison may help locate differences to investigate. The laboratory handles equipment isolation, significance and risk assessment, notification, any report changes and authority to resume work under its own procedures.</p>
 <p>See <a href="https://www.iso.org/standard/17025">ISO/IEC 17025</a>. A shop inspection case and a laboratory’s earlier customer reports can have different scopes.</p>
 <h2>Before closing a case</h2><p>Keep the original records, calibration evidence, instrument use history, scope justification and decision rule. Resolve missing IDs and differences with the quality owner. Record the reviewer, dates, actions and disposition separately. A sample report cannot establish conformity, accreditation or certification.</p>`);
 page('privacy','Privacy notice · 15 December 2026','Where your data goes','Gaugeback is an independent research prototype built by Tathagata Sen. Please use only simulated or supplied public examples on the website.',`
 <h2>Analytics and hosting</h2><p>Gaugeback includes no product analytics SDK, advertising pixels or session recording. It does not track how you move through the sample. Standard infrastructure logs and security checks are separate. An invitation-only board uses a session cookie and logs member actions as described below.</p>
 <h2>Practice files and downloads</h2><p>The workspace reads selected files in browser memory. The import and review tools do not upload them. “Check on server” sends a built-in study name and controls for that study. The website makes normal web requests to Vercel, which may process network addresses, request paths and technical logs.</p>
 <p>Closing the tab ends the in-memory review. It does not delete files, printouts, cached browser data or device backups. Keep downloaded reports and exports private. For a supervised closed case, use the <a href="./release.html">offline app</a> disconnected on an approved device. Follow the shop’s access, retention and deletion rules.</p>
 <h2>Contact and support</h2><p>The form asks for a reply address, a broad role or “prefer not to say”, a purpose, a topic and permission to reply. It stores those choices, timestamp, request status and technical identifiers in a private encrypted inbox hosted on Vercel. A keyed identifier derived from your IP address limits requests by hour. Email identifiers help suppress repeats.</p>
 <p>Tathagata Sen reviews requests manually to respond to the selected topic. No customer records, employer name, attachments or newsletter registration are needed. A request does not book a call.</p>
 <h2>Retention and deletion</h2><p>Requests expire 90 days after creation, including stop-contact entries. Inbox operations filter expired rows. A scheduled daily job removes expired rows from the active inbox on its next successful run, even when nobody visits. Failures can delay removal. Company backups exclude that inbox.</p>
 <p><a href="./feedback.html?purpose=privacy">Request deletion or stop contact</a> using the same address. The builder may verify the request by email. Deleting a contact removes its active inbox entries, including any stop marker. Separate email correspondence, hosting logs and files you saved are outside this timer.</p>
 <h2>Company workspace</h2><p>The invitation-only board is a separate online service. It uses a session cookie and stores membership, factory aliases, review counts, topics and audit events. Sharing a handoff sends those details to the service. Use practice totals for this prototype.</p>
 <p>Company data follows separate retention rules. The board keeps references to up to seven daily, three manual and one safety backup per company. Old copies may persist if cleanup fails. Removing an entry from a board does not remove prior history or copies. Ask your board owner about access and retention.</p>`);
 page('terms','Evaluation terms · 15 December 2026','Research use only','Gaugeback is an independent research prototype. It has not been validated for production use.',`
 <h2>Online · practice only</h2><p>Use the public website only with the supplied examples, public studies or synthetic data. This includes certificates, spreadsheets, saved cases, profile imports and comparison files. Keep real inspection data off this site even though the calculator runs in your browser. Use only practice totals in the separate invitation-only company board. Contact forms accept requests, never shop records.</p>
 <h2>Offline · one authorised historical case</h2><p>After explicit shop approval, a quality owner may supervise an evaluation using a minimised local copy of a single closed historical case on an approved disconnected computer. Keep all files, certificates and exports there and follow the shop’s retention rules. Use the <a href="./trial.html">trial plan</a>. No raw records go to the builder. Any sharing of aggregate findings needs separate approval.</p>
 <h2>Cost, limitations and support</h2><p>Practice and a supervised evaluation cost ₹0. There is no paid service, production licence or support guarantee. This research software is supplied as is. Accuracy, completeness, uninterrupted availability, suitability for a particular process and compliance are not guaranteed. Mandatory legal rights remain unaffected.</p>
 <h2>Who decides</h2><p>The shop controls the case, conclusions and next steps. Never base release, recall, containment or compliance decisions on this prototype alone.</p>
 <h2>Software and notices</h2><p>The download is provided for evaluation. The source repository is private. No open-source licence for Gaugeback is offered. Third-party components retain their own terms. See <a href="./Inter-OFL.txt">Inter</a>, the embedded fflate notice in the offline app and the hosted <a href="./pdf-license.txt">PDF.js licence</a>.</p>
 <h2>Questions and support</h2><p>Contact <a href="./feedback.html?purpose=support">Tathagata Sen</a> about a problem or see <a href="./privacy.html">how requests are handled</a>. Please leave all production records at the shop.</p>`);
 page('release','Offline evaluation','Take the review offline','Download one self-contained HTML file. Verify the copy before moving it to an approved disconnected computer.',`
 <h2>Gaugeback v${version}</h2><p>Engine GB-1 · ${(Buffer.byteLength(app)/1024).toFixed(0)} KiB · CSV and Excel inspection import, profile review and sample comparison. No installation or account required.</p>
 <a class="pill" download href="./Gaugeback-offline.html">Download offline app ↓</a>
 <h2>Release history</h2><p><strong>15 December 2026 · v0.3.0</strong> adds 23 built-in checks, a review record, clearer file limits and a supported path for testing the results offline. <a href="./checks.html">Download the synthetic test pack</a>.</p>
 <p><strong>15 December 2026 · v0.2.0</strong> added mixed-unit profiles, manual error bounds per reading and release checksums.</p>
 <h2>Browser support</h2><p>Use a current desktop Chromium browser with JavaScript and local file access enabled. Tested with Chromium 158.0.8127.0 on Linux. Firefox, Safari, mobile devices and locked-down factory configurations have not been qualified. Confirm that files can be opened and saved and that the <a href="./checks.html">known answers</a> match before any evaluation. The single HTML file accepts certificate text. PDF extraction requires the separate installed workstation or a synthetic example on the site.</p>
 <h2>Check your copy</h2><p>SHA-256 for this release</p><code class="digest" id="hash">${sha}</code>
 <p><a href="./Gaugeback-offline.sha256" download>Download checksum</a></p>
 <div class="verify"><label for="copy"><strong>Verify locally</strong> · Select the downloaded Gaugeback HTML file only</label>
 <input type="file" id="copy" accept=".html"><p role="status" id="match">The file stays in your browser.</p></div>
 <p>A match shows that your copy has the same bytes as this release. It cannot independently authenticate the publisher. Stop if the checksum differs. Follow your organisation’s software approval process.</p>
 <h2>Run a supervised evaluation</h2><p><a href="./trial.html">Print the one-page plan ↗</a></p><ol><li>Open the offline HTML file while disconnected. Confirm that the synthetic cap case starts with four flags and six unlinked readings. Confirm QC-18, then compare the archive. Expect two differences.</li>
 <li>Use one closed case only after explicit shop authorisation, with the quality owner present. Keep the original decisions separate until the replay is complete. Never send the files to the builder.</li>
 <li>Record preparation and review time separately from the original time. Leave unknown times blank. Reconcile discrepancies and record the owner’s review separately. The tool cannot verify a pilot.</li></ol>
 <p>Under Export report, create a review record before revealing the archive. After comparing IDs, save another from the comparison results. Preserve each SHA-256 separately in a trusted shop record. The file includes identifying details. The checksum cannot lock the file or verify a reviewer’s identity. Keep downloaded cases and reports on the approved workstation. The standalone app does not provide company accounts, automatic backups or cloud sharing. <a href="./terms.html">Evaluation terms</a></p>`);
 assets['robots.txt']='User-agent: *\nAllow: /\nSitemap: '+host+'/sitemap.xml\n';
 assets['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(x=>'<url><loc>'+host+x+'</loc></url>').join('\n')+'\n</urlset>\n';
 return assets;
};
