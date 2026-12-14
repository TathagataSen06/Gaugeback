// Publish only browser assets. Never expose the repository root or all of dist/.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const folder = path.join(__dirname, 'public-demo');
const {hosted,offline}=require('./workspace.cjs');
const files = [
  'index.html', 'workspace.html', 'Gaugeback-offline.html', 'Gaugeback-NIST.zip',
  'Inter-OFL.txt', '400Regular.woff', '700Bold.woff', 'home.css', 'motion.css',
  'sample.js', 'home.js', 'silk.svg', 'avatars.svg', 'mark.svg'
];

function publicPage(name, html) {
  if (name === 'index.html') {
    html = html.replace(/<a href="\.\/Gaugeback-source\.zip" download>.*?<\/a>/g, '');
    html = html.replace('Public NIST datasets</a>', 'Public NIST datasets</a>\n' +
      '        <a href="./workspace.html?open=pins"><i data-icon="gauge"></i>For manufacturers</a>\n' +
      '        <a href="./workspace.html?open=optics"><i data-icon="book"></i>For calibration labs</a>');
    html = html.replace('Review your first case.', 'Try a sample inspection.')
      .replace('href="./workspace.html?open=import"><i data-icon="upload"></i>Import CSV', 'href="./workspace.html?open=tryimport"><i data-icon="play"></i>Try sample CSV');
    html = html.replace('The review runs in your browser.', 'Use the supplied examples for feedback. Keep confidential records on an approved offline workstation. The review runs in your browser.');
    assert(html.includes('For manufacturers') && html.includes('For calibration labs'));
  } else {
    html = html.replace(/<h3>Batch processing<\/h3>.*?Download source ZIP<\/a>/g, '');
    assert(html.includes('Download offline app'));
  }
  assert(!/Gaugeback-source\.zip|gaugeback\.cjs|Source and tests|Download batch script|Download source ZIP/i.test(html), 'Remove private download links before publishing');
  return html;
}

const assets = files.map(name => {
  const input = path.join(__dirname, 'dist', name);
  assert(fs.lstatSync(input).isFile(), 'Expected a regular file');
  const contents = name.endsWith('.html') ? publicPage(name, name==='workspace.html'?hosted:name==='Gaugeback-offline.html'?offline:fs.readFileSync(input, 'utf8')) : fs.readFileSync(input);
  return [name, ['index.html','home.js','workspace.html'].includes(name)
    ? require('./web/attach.cjs')(name,contents.toString()) : contents];
});
const film=['src/engine.js','src/compare.js','src/closures.js','web/showcase.js','web/player.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join(';\n');
assets.push(['film.js',film]);
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
  assets.push([name,fs.readFileSync(path.join(__dirname,'node_modules/pdfjs-dist/legacy/build',name))]);
}
assets.push(['pdf-license.txt',fs.readFileSync(path.join(__dirname,'node_modules/pdfjs-dist/LICENSE'))]);
for(const name of ['demo.html','demo.css','teams.html','teams.js','teams.css','feedback.html','feedback.js','inbox.html','inbox.js','research.css','check.css','check.js']){
  assets.push([name,fs.readFileSync(path.join(__dirname,'web',name))]);
}
fs.rmSync(folder, { force: true, recursive: true });
fs.mkdirSync(folder);
for(const [name, contents] of assets) fs.writeFileSync(path.join(folder, name), contents);
console.log('Prepared ' + assets.length + ' public demo assets.');
