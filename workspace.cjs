const fs=require('node:fs');
const read=n=>fs.readFileSync(__dirname+'/src/'+n,'utf8');
const font=(n,w)=>"@font-face{font-family:Inter;font-weight:"+w+";font-display:swap;src:url(data:font/woff;base64,"+fs.readFileSync(__dirname+'/src/'+n+'.woff').toString('base64')+") format('woff')}";
const css=font('400Regular',400)+font('700Bold',700)+read('motion.css').replace('url(silk.svg)','url(asset:silk.svg)')+read('style.css')+read('studies.css')+read('practice.css');
const records=JSON.stringify(JSON.parse(read('nist.json'))).replaceAll('<','\\u003c');
const zipLib=fs.readFileSync(__dirname+'/node_modules/fflate/umd/index.js','utf8');
const license=fs.readFileSync(__dirname+'/node_modules/fflate/LICENSE','utf8');
let scripts='/*! '+license+' */\n'+zipLib+';\n'+'const publicRecords='+records+';\n'+['engine.js','studies.js','study-ui.js','examples.js','drawing.js','compare.js','closures.js','workbook.js','certificate.js','pilot.js','dashboard.js','readiness.js','profiles.js','verification.js','snapshot.js','import-ui.js','app.js'].map(read).join('\n');
let base=read('layout.html').replace('/*STYLE*/',()=>css)
 .replace(/asset:(mark|silk|avatars)\.svg/g,(_,name)=>'data:image/svg+xml;base64,'+Buffer.from(read(name+'.svg')).toString('base64')).replace('/*SCRIPTS*/',()=>scripts).replaceAll('{{version}}',require('./package.json').version);

// Keep the offline release a single file. Only the hosted app needs a home link.
const hosted=base.replace('/*SAMPLE_MODE*/','true||').replace('/*PRACTICE_ONLY*/','sample=true;').replace('{{scope}}','Practice data only. Keep shop files off this site. <a href="./release.html">Get the offline app ↗</a>').replaceAll('{{usage}}','Practice data only. Do not open shop files here.').replace('<button class="brand" data-action="replay" aria-label="Gaugeback home">','<a href="./" class="brand btn-home" aria-label="Gaugeback home">')
  .replace('Gaugeback</button>','Gaugeback</a>').replace('</style>', '.btn-home{display:inline-flex;align-items:center;color:inherit;text-decoration:none}.btn-home svg{flex:none}</style>')
  .replace('</body>','<script>'+read('entry.js')+'</script></body>');
const offline=base.replace('{{scope}}','Offline evaluation only. One authorised closed case under shop supervision. No production decisions.').replaceAll('{{usage}}','Keep this evaluation on an approved disconnected workstation.').replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; font-src data:; img-src data:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">').replace('</body>','<!-- '+read('OFL.txt')+' -->\n</body>');
module.exports={hosted,offline};
