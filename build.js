const fs=require('node:fs');
const read=n=>fs.readFileSync('src/'+n,'utf8');
const font=(n,w)=>"@font-face{font-family:Inter;font-weight:"+w+";font-display:swap;src:url(data:font/woff;base64,"+fs.readFileSync('src/'+n+'.woff').toString('base64')+") format('woff')}";
const css=font('400Regular',400)+font('700Bold',700)+read('motion.css').replace('url(silk.svg)','url(asset:silk.svg)')+read('style.css')+read('studies.css');
const records=JSON.stringify(JSON.parse(read('nist.json'))).replaceAll('<','\\u003c');
let scripts='const publicRecords='+records+';\n'+['engine.js','studies.js','study-ui.js','examples.js','drawing.js','compare.js','pilot.js','dashboard.js','readiness.js','import-ui.js','app.js'].map(read).join('\n');
let base=read('layout.html').replace('/*STYLE*/',()=>css)
 .replace(/asset:(mark|silk|avatars)\.svg/g,(_,name)=>'data:image/svg+xml;base64,'+Buffer.from(read(name+'.svg')).toString('base64')).replace('/*SCRIPTS*/',()=>scripts);
fs.mkdirSync('dist',{recursive:true});
// Keep the offline release a single file. Only the hosted app needs a home link.
const hosted=base.replace('<button class="brand" data-action="replay" aria-label="Gaugeback home">','<a href="./" class="brand btn-home" aria-label="Gaugeback home">')
  .replace('Gaugeback</button>','Gaugeback</a>').replace('</style>', '.btn-home{display:inline-flex;align-items:center;color:inherit;text-decoration:none}.btn-home svg{flex:none}</style>')
  .replace('</body>','<script>'+read('entry.js')+'</script></body>');
fs.writeFileSync('dist/workspace.html',hosted);
const siteFiles=['index.html','home.css','home.js','motion.css','silk.svg','avatars.svg','mark.svg','400Regular.woff','700Bold.woff'];
for(const f of siteFiles)fs.copyFileSync('src/'+f,'dist/'+f);
fs.writeFileSync('dist/sample.js',[read('engine.js'),read('examples.js')].join('\n'));
fs.writeFileSync('dist/Gaugeback-offline.html',base.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; font-src data:; img-src data:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">').replace('</body>','<!-- '+read('OFL.txt')+' -->\n</body>'));
fs.writeFileSync('dist/Inter-OFL.txt',read('OFL.txt'));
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
// Optional source bundle for self-hosted installations. No local configuration or data is included.
try {
 fs.rmSync('dist/Gaugeback-source.zip',{force:true});
 require('node:child_process').execFileSync('zip',['-q','dist/Gaugeback-source.zip','README.md','build.js','tests/engine.test.js','tests/compare.test.js','tests/dashboard.test.js','tests/readiness.test.js','tests/probe-control.js','tests/studies.test.js','STUDIES.md',...[...siteFiles,'studies.css','study-ui.js','studies.js','nist.json','compare.js','pilot.js','entry.js','dashboard.js','readiness.js','import-ui.js','OFL.txt','app.js','cli.js','drawing.js','engine.js','examples.js','layout.html','style.css'].map(f=>'src/'+f)]);
} catch(e){console.warn('Install zip to create the optional source archive.')}
