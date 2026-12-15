'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),crypto=require('node:crypto');
const pack=require('../src/verification'),paper=require('../src/snapshot');
const [gb,compare,caps,cert,profile]=['engine','compare','closures','certificate','profiles'].map(n=>require('../src/'+n));
const run=(fixture=caps,engine=gb)=>pack.run(engine,compare,fixture,cert,profile);
const built=fs.existsSync('public-demo/index.html');
const read=name=>fs.readFileSync('public-demo/'+name,'utf8');
test('known answers check both cutoffs in whole nanometres with the actual replay engine',()=>{
 const rows=run();assert.equal(rows.length,23);assert(rows.every(x=>x.ok));
 assert.deepEqual(rows.slice(9,15).map(x=>x.actual),['flag','stable','stable','stable','stable','flag']);
 assert.equal(gb.parseCSV(pack.edgeCSV).length,6);
});
test('an unexpected classification and a changed archive fail the fixed checks',()=>{
 const altered={...gb,replay(...args){const r=gb.replay(...args);if(r.results.length===6)r.results[1].status='flag';return r}};
 assert.equal(run(caps,altered).find(x=>!x.ok).check,'L2 · 27.977000 mm');
 const archive=caps.archive.replace('"C053","flag"','"C053","unchanged"');
 assert(run({...caps,archive}).filter(x=>!x.ok).length>=2);
});
const input={reviewer:'A',revision:'V1',certificate:'synthetic line A',basis:'example',notes:'test',action0:'Open',action1:'Not assessed',action2:'Not applicable',action3:'Open',stage:'checked',checked:true};
const scope={sample:true,compared:90,gaps:0,unresolved:0};
test('reviewer statements cannot erase uncertainty or upgrade a sample to field evidence',()=>{
 const result=paper.prepare(input,scope);assert.match(result.mode,/Practice only/);
 for(const delta of [{unresolved:1},{gaps:1},{compared:0}])assert.throws(()=>paper.prepare(input,{...scope,...delta}));
 for(const delta of [{action0:'Released'},{action1:'Recorded in shop system'},{reviewer:' '},{revision:''},{checked:false},{stage:'approved'}])assert.throws(()=>paper.prepare({...input,...delta},scope));
 assert.equal(paper.prepare({...input,stage:'open',checked:false},{...scope,gaps:7}).stage,'Open questions');
});
test('fingerprint is byte exact and changes with one character',async()=>{
 const x=new TextEncoder().encode('±2 µm');
 assert.equal(await paper.digest(x),crypto.createHash('sha256').update(x).digest('hex'));
 assert.notEqual(await paper.digest(x),await paper.digest(new TextEncoder().encode('±3 µm')));
});
test('downloadable pack includes the manual controls, exact archive and expected answers',{skip:!built},()=>{
 const {unzipSync,strFromU8}=require('fflate'),z=fs.readFileSync('public-demo/Gaugeback-checks.zip'),files=unzipSync(z);
 const get=k=>strFromU8(files[k]);
 assert.equal(get('caps.csv'),caps.csv);assert.equal(get('archive.csv'),caps.archive);
 assert.equal(get('limits.csv'),pack.edgeCSV);assert.equal(cert(get('certificate.txt'),'MC-07').err,25000);
 assert.deepEqual(gb.table(get('expected.csv')).rows,pack.checks);
 assert(read('checks.html').includes(crypto.createHash('sha256').update(z).digest('hex')));
 assert.match(read('workspace.html'),/sample=true;/);
 assert(!read('Gaugeback-offline.html').includes('/api/requests'));
 assert(!read('checks.html').includes('EVALUATION-REVIEW'));
 assert(!fs.existsSync('public-demo/EVALUATION-REVIEW.md'));
});
test('transcript, author, cutoff, alternative route and media survive disabled JavaScript',{skip:!built},()=>{
 const home=read('index.html'),movie=read('demo.html'),method=read('method.html');
 assert.equal((movie.match(/<li>/g)||[]).length,7);assert(movie.includes('1:02 · Reconciliation'));
 assert(method.includes('27.977')&&method.includes('28.048')&&method.includes('mpc6311.htm'));
 const meta=JSON.parse(home.match(/application\/ld\+json">([^<]+)<\/script>/)[1]);
 assert.equal(meta.softwareVersion,require('../package.json').version);
 assert.equal(meta.author.name,'Tathagata Sen');
 const image=fs.readFileSync('public-demo/share.png');
 assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1200,630]);
 assert(read('audit.html').includes('30 September 2029'));
 assert(!read('demo.html').includes('{{'));
});
