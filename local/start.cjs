'use strict';
const {createServer}=require('node:http');
const {randomBytes,timingSafeEqual}=require('node:crypto');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Problem,requireThat}=require('../server/http');
const {vault}=require('./cases.cjs');
function start(folder){
  const store=vault(folder),ticket=randomBytes(32).toString('hex');
  const installed=fs.existsSync(path.join(__dirname,'../node_modules/fflate/umd/index.js'));
  const raw=(installed?require('../workspace.cjs').offline:fs.readFileSync(path.join(__dirname,'../dist/Gaugeback-offline.html'),'utf8'))
    .replace("script-src 'unsafe-inline'", "script-src 'self' 'unsafe-inline'; worker-src 'self'")
    .replace("connect-src 'none'","connect-src 'self'");
  const end=raw.lastIndexOf('</body>');
  if(end<0 || !raw.includes("connect-src 'self'"))throw Error('Rebuild the offline workspace first.');
  const html=raw.slice(0,end)+'<script>'+fs.readFileSync(path.join(__dirname,'vault-ui.js'),'utf8')+'</script>'+raw.slice(end);
  const server=createServer(async(req,res)=>{
    const host='127.0.0.1:'+server.address().port;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try{
      requireThat(req.headers.host===host,'Invalid host.',403);
      if(req.method==='GET'&&req.url==='/'){
        res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;
      }
      if(installed&&req.method==='GET'&&['/pdf.min.mjs','/pdf.worker.min.mjs'].includes(req.url)){
        res.setHeader('Content-Type','text/javascript; charset=utf-8');
        res.end(fs.readFileSync(path.join(__dirname,'../node_modules/pdfjs-dist/legacy/build',req.url.slice(1))));return;
      }
      const action=/^\/vault\/(list|load|save|delete|compare|export|replay|audit|backup)$/.exec(req.url)?.[1];
      requireThat(action&&req.method==='POST','Route unavailable.',404);
      const auth=req.headers.authorization||'';
      requireThat(req.headers.origin==='http://'+host && /^Bearer [a-f0-9]{64}$/.test(auth) &&
        timingSafeEqual(Buffer.from(auth.slice(7)),Buffer.from(ticket)),'Use the address printed by this workstation.',403);
      requireThat(req.headers['content-type']==='application/json','Expected JSON.',415);
      let size=0;const chunks=[];
      for await(const part of req){size+=part.length;requireThat(size<=32000000,'Case too large.',413);chunks.push(part)}
      let input;
      try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw new Problem(400,'Invalid input.')}
      requireThat(input&&typeof input==='object'&&!Array.isArray(input));
      res.end(JSON.stringify(store.run(action,input)));
    }catch(err){
      res.statusCode=err instanceof Problem?err.status:500;
      res.end(JSON.stringify({error:err instanceof Problem?err.message:'Could not open the case. Check the database and key.'}));
    }
  });
  server.on('close',()=>store.close());
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+'/#'+ticket}));
  });
}
module.exports={start};
if(require.main===module){
  process.umask(0o077);
  start(process.env.GB_HOME||path.join(os.homedir(),'.gaugeback')).then(({url})=>{
    console.log('Open this private link on this workstation. Do not share the link.');
    console.log(url);
    console.log('Use Ctrl+C to end this session. Saved cases stay on this computer.');
  });
}
