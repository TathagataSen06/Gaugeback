const fs=require('node:fs');
const read=n=>fs.readFileSync('src/'+n,'utf8');
fs.mkdirSync('dist',{recursive:true});
const siteFiles=['index.html','home.css','home.js','motion.css','silk.svg','avatars.svg','mark.svg','400Regular.woff','700Bold.woff'];
fs.writeFileSync('dist/gaugeback.cjs',read('engine.js')+'\n'+read('cli.js'));
// Numeric snapshots and source notes travel together, independently of private cases.
const studies=require('./src/studies.js');
fs.mkdirSync('dist/datasets',{recursive:true});
for(const key of Object.keys(studies.source)){
 const name=studies.source[key].file.replace('.DAT','');
 fs.writeFileSync('dist/datasets/'+name+'.csv',studies.raw(key));
 fs.writeFileSync('dist/datasets/'+name+'-analysis.csv',studies.results(key,key==='pins'?25:0));
}
fs.copyFileSync('STUDIES.md','dist/datasets/STUDIES.md');
fs.rmSync('dist/Gaugeback-NIST.zip',{force:true});
require('node:child_process').execFileSync('zip',['-q','Gaugeback-NIST.zip',...fs.readdirSync('dist/datasets').filter(n=>/^(STUDIES\.md|(MACHINE|LINEWID|MPC61)(-analysis)?\.csv)$/.test(n)).sort().map(n=>'datasets/'+n)],{cwd:'dist'});
require('./prepare-demo.cjs');
fs.cpSync('public-demo','dist',{recursive:true});
// Optional source bundle for self-hosted installations. No local configuration or data is included.
try {
 fs.rmSync('dist/Gaugeback-source.zip',{force:true});
 require('node:child_process').execFileSync('zip',['-q','dist/Gaugeback-source.zip','README.md','build.js','prepare-demo.cjs',...fs.readdirSync('web').filter(n=>/^[\w-]+\.(js|cjs|html|css|png)$/.test(n)).map(n=>'web/'+n),'workspace.cjs','package.json','package-lock.json','tests/engine.test.js','tests/compare.test.js','tests/dashboard.test.js','tests/readiness.test.js','tests/probe-control.js','tests/studies.test.js','STUDIES.md',...[...siteFiles,'studies.css','study-ui.js','studies.js','nist.json','compare.js','pilot.js','closures.js','workbook.js','certificate.js','practice.css','profiles.js','verification.js','snapshot.js','entry.js','dashboard.js','readiness.js','import-ui.js','OFL.txt','app.js','cli.js','drawing.js','engine.js','examples.js','layout.html','style.css'].map(f=>'src/'+f)]);
} catch(e){console.warn('Install zip to create the optional source archive.')}
