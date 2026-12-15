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
const film=['src/engine.js','src/compare.js','src/closures.js','web/showcase.js','web/player.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join(';\n');
assets.push(['film.js',film]);
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
  assets.push([name,fs.readFileSync(path.join(__dirname,'node_modules/pdfjs-dist/legacy/build',name))]);
}
assets.push(['pdf-license.txt',fs.readFileSync(path.join(__dirname,'node_modules/pdfjs-dist/LICENSE'))]);
for(const name of ['release.css','verify.js','demo.html','demo.css','teams.html','teams.js','teams.css','feedback.html','feedback.js','inbox.html','inbox.js','research.css','check.css','check.js']){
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
