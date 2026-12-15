'use strict';
const pack=require('../src/verification');
const caps=require('../src/closures');
const gb=require('../src/engine');
const {version}=require('../package.json');
const {zipSync,strToU8}=require('fflate');
const {createHash}=require('node:crypto');
module.exports=(page,table,assets)=>{
 const files={
  'caps.csv':caps.csv,'archive.csv':caps.archive,'limits.csv':pack.edgeCSV,
  'certificate.txt':'Gauge ID: MC-07\nAs-found error: +0.025 mm\n',
  'register.txt':'Synthetic evidence only. Register entry dated 2026-11-06 assigns all six checks on QC-18 to MC-07.\n',
  'expected.csv':gb.csv([['check','expected'],...pack.checks]),
  'README.txt':`Gaugeback v${version} · synthetic check pack
No customer data or independent technical approval is represented.
All dates use YYYY-MM-DD. The archive describes reading classifications, never part disposition.

1. Verify the offline release against the published SHA-256. Open the app disconnected.
2. Run the 23 built-in checks under First review. Save the results separately.
3. For a manual replay, import caps.csv as millimetres. Select MC-07 and 2–5 November 2026 inclusive.
4. Check certificate.txt against the current gauge. Confirm the sign, units and point before applying +25 µm. Include drift from zero and a 2 µm margin.
5. Verify 4 flags, 6 missing IDs and 30 rows outside scope. Compare the individual IDs in expected.csv.
6. Use register.txt to confirm QC-18. Verify 6 flags and 0 missing IDs. Under Compare IDs, compare archive.csv and inspect both disagreements.
7. Separately import limits.csv and set the same bounds. Verify each edge against expected.csv. "stable" means unchanged. The lower cutoff is 27.977 and the upper is 28.048 mm. Equality stays inside.
8. For the negative-error check use 28.030 mm, −25 µm, drift off and zero margin. The missing-ID check uses L1 with a blank gauge. Negative controls use PASS in L1, a repeated L1 ID, MC-11 on the certificate and a correction-only label. Each must be rejected separately.
9. Stop and investigate any mismatch. Record the version, environment and observed result. This pack does not establish fitness for use.
`};
 const data={};
 for(const [name,text] of Object.entries(files))data[name]=[strToU8(text),{mtime:new Date(2026,11,15,0,0,0)}];
 const zip=Buffer.from(zipSync(data));
 assets['Gaugeback-checks.zip']=zip;
 const hash=createHash('sha256').update(zip).digest('hex');
 page('checks','Verification pack','Can you reproduce it?','23 checks with fixed expected answers. Use the synthetic files to verify the calculations by hand or run them inside the app.',`
 <p><a class="pill" href="./workspace.html?open=verify">Run the checks →</a></p>
 <p><a href="./Gaugeback-checks.zip" download>Download the test pack</a> · <a href="./release.html">Verify the offline app</a></p>
 <p>Pack SHA-256</p><code class="digest">${hash}</code>
 <h2>What these tests establish</h2>
 <p>The expected answers are written separately from the code that calculates each result. The pack includes the inspection rows, fictional certificate, register entry, prior review, edge cases and a step-by-step guide. All 23 checks run locally without opening your case.</p>
 <p>Internal tests only. No independent metrologist review or supervised shop result is claimed. A mismatch is a reason to stop and investigate.</p>
 <h2>Expected results</h2>
 <p>“Stable” means the full interval stays inside the limits. “Gap” means the instrument ID is missing. A “flag” means at least one end extends outside a limit. The six boundary checks differ by one nanometre at a time.</p>
 ${table(['Check','Expected answer'],pack.checks)}
 <h2>Independent reviewer’s check</h2><p>Calculate the endpoints on paper, verify both signs and inclusive limits, then trace the six blanks to the register. Check the two disagreements against the supplied archive. Record any counterexample with its assumptions before accepting the exercise. No review is implied by opening this page.</p>
 <p>Work in metrology? <a href="./feedback.html?purpose=review">Offer to check the synthetic pack</a>. No files or shop information are needed. A request does not grant permission to publish a name or endorsement.</p><a href="./trial.html">Read the one-page evaluation plan ↗</a>`);
 page('trial','Offline evaluation plan','Replay one closed case','A no-cost exercise supervised by the shop’s quality owner. Use an already decided case. Normal quality procedures remain in force.',`
 <p class="screen-only"><a href="./checks.html">Start with the synthetic checks</a> · <a href="./release.html">Get the offline app</a> · Print this page on A4</p>
 <h2>1 &nbsp; Record permission</h2><p>Obtain explicit approval for one historical case and the workstation. Record who authorised it, the scope, date and supervisor in the shop’s system. Stop without approval. The shop keeps its original decision, records and all working files.</p>
 <div class="blank">Local case reference ____________ &nbsp; Owner ____________ &nbsp; Approval and date ____________</div>
 <h2>2 &nbsp; Prepare independently</h2><p>Verify the offline file and all known answers while disconnected. Set aside the original review before starting. Select a numerical instrument, a single characteristic, the last good check and the end date. Confirm sign, range, units, margin and specification changes against source evidence. Go/no-go results alone are unsupported.</p>
 <h2>3 &nbsp; Run with the supervisor present</h2><p>Use only authorised, minimised records on the approved offline computer. Log preparation and review separately. Verify every missing ID against an original source or leave it unresolved. Stop if the scope, evidence or assumptions cannot be justified. Freeze the replay results before revealing the archive.</p>
 <div class="blank">Supervised run date ____________ &nbsp; Witness ____________ &nbsp; Version / checksum ____________</div>
 <h2>4 &nbsp; Compare time and individual IDs</h2><p>Use the same scope. Include preparation in the replay total. Leave unknown times blank. Compare all previously reviewed IDs, including unchanged ones. Investigate missing records and disagreements separately. Equal counts alone tell you little.</p>
 ${table(['Original min','Preparation min','Review min','Differences','Unresolved'],[['_____','_____','_____','_____','_____']])}
 <h2>5 &nbsp; Record the owner’s findings</h2><p>Document where each decision differed, why and what remains open. The shop’s normal process controls containment, rechecks, notification and release. Record the owner’s review separately. No automatic case closure, publication or sharing. Never send raw records. Any use of aggregate results or attribution requires separate permission.</p>
 <div class="blank">Review date ____________ &nbsp; Outcome / open actions ____________________________</div>
 <p class="screen-only"><a href="./terms.html">Evaluation terms</a> · <a href="./privacy.html">Privacy</a> · <a href="./audit.html">Quality record guide</a></p>`);
};
