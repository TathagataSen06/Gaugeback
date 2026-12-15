// Publish only browser assets. Never expose the repository root or all of dist/.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const folder = path.join(__dirname, 'public-demo');
const {hosted,offline}=require('./workspace.cjs');
const read=n=>fs.readFileSync(path.join(__dirname,n));
const attach=require('./web/attach.cjs');
const publish=html=>html.replace(/<h3>Batch processing<\/h3>.*?Download source ZIP<\/a>/g,'');
const app=publish(offline);
const assets=[
 ['workspace.html',attach('workspace.html',publish(hosted))],
 ['Gaugeback-offline.html',app],
 ['Gaugeback-NIST.zip',read('dist/Gaugeback-NIST.zip')],
 ['Inter-OFL.txt',read('src/OFL.txt')],
 ['sample.js',['engine','compare','closures'].map(n=>read('src/'+n+'.js')).join(';\n')],
 ...Object.entries(require('./web/pages.cjs')(app,attach('index.html',read('src/index.html').toString())))
];
for(const f of ['400Regular.woff','700Bold.woff','motion.css','home.css','home.js','silk.svg','avatars.svg','mark.svg']){
 assets.push([f,read('src/'+f)]);
}
// Keep the transcript available when the visitor disables JavaScript.
const filmText=require('./web/showcase')({getContext:()=>null},require('./src/closures'));
const transcript=filmText.captions.map((lines,i)=>'<li><b>'+Math.floor(filmText.timepoints[i]/60)+':'+String(filmText.timepoints[i]%60).padStart(2,'0')+' · '+filmText.chapters[i]+'</b> '+lines.join(' ')+'</li>').join('');
assets.push(['demo.html',read('web/demo.html').toString().replace('{{transcript}}',()=>transcript).replace('{{caption}}',()=>filmText.captions[0].join(' '))]);
const film=['src/engine.js','src/compare.js','src/closures.js','web/showcase.js','web/player.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join(';\n');
assets.push(['film.js',film]);
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
  assets.push([name,fs.readFileSync(path.join(__dirname,'node_modules/pdfjs-dist/legacy/build',name))]);
}
assets.push(['pdf-license.txt',fs.readFileSync(path.join(__dirname,'node_modules/pdfjs-dist/LICENSE'))]);
for(const name of ['release.css','verify.js','share.png','demo.css','teams.html','teams.js','teams.css','feedback.html','feedback.js','inbox.html','inbox.js','research.css','check.css','check.js']){
  assets.push([name,fs.readFileSync(path.join(__dirname,'web',name))]);
}
assert.equal(new Set(assets.map(([n])=>n)).size,assets.length);
for(const [name,data] of assets)if(name.endsWith('.html')){
 assert(!/Gaugeback-source\.zip|gaugeback\.cjs|Source and tests|Download batch script|Download source ZIP|\{\{(reading|scope|usage|version)\}\}/i.test(String(data)),name+' contains a private link or unresolved field');
}
fs.rmSync(folder, { force: true, recursive: true });
fs.mkdirSync(folder);
for(const [name, contents] of assets) fs.writeFileSync(path.join(folder, name), contents);
console.log('Prepared ' + assets.length + ' public demo assets.');
