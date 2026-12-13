'use strict';
const crypto = require('node:crypto');
const {TextDecoder} = require('node:util');
class Problem extends Error {
  constructor(code,message) { super(message); this.status=code; }
}
function requireThat(ok,message='Invalid request.',code=400) {
  if (!ok) throw new Problem(code,message);
}
function shape(value,keys){
  requireThat(value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k)),
    'Unexpected or missing fields.');
}
function secret(name='GB_DATA_KEY'){
  const value=process.env[name];
  requireThat(typeof value==='string' && /^[0-9a-f]{64}$/.test(value),'Service unavailable.',503);
  return value;
}
function mac(key,text){
  return crypto.createHmac('sha256',key).update(text).digest('hex');
}
function issue(kind,key,now=Date.now()){
  const prefix=kind+'.'+now+'.'+crypto.randomUUID();
  return prefix+'.'+mac(key,prefix);
}
function checkTicket(ticket,kind,key,life,now=Date.now()){
  const denied=kind==='owner'?'Reopen the inbox from private Fieldwork.':'Reload the form and try again.';
  requireThat(typeof ticket==='string' && ticket.length<=140,denied,401);
  const pieces=ticket.split('.');
  const [purpose,issued,id,tag]=pieces;
  requireThat(pieces.length===4 && purpose===kind && /^\d{13}$/.test(issued) &&
    /^[0-9a-f-]{36}$/.test(id) && /^[a-f0-9]{64}$/.test(tag) &&
    now-Number(issued)>=-30000 && now-Number(issued)<life &&
    crypto.timingSafeEqual(Buffer.from(tag),Buffer.from(mac(key,pieces.slice(0,3).join('.')))),denied,401);
  return id;
}
async function json(req){
  const headers=req.headers;
  requireThat(/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers['content-type']||''),'Use JSON.',415);
  requireThat(!headers['content-encoding'] || headers['content-encoding']==='identity','Uncompressed JSON only.',415);
  const limit=2048;
  requireThat(Number(headers['content-length']||0)<=limit,'Body too large.',413);
  // Node's Vercel request helpers may have parsed a JSON object already.
  let data=req.body;
  if(data===undefined){
    let len=0;const chunks=[];
    for await (const part of req){
      const chunk=Buffer.from(part);
      len+=chunk.length;requireThat(len<=limit,'Body too large.',413);chunks.push(chunk);
    }
    data=Buffer.concat(chunks);
  }
  if(Buffer.isBuffer(data))data=new TextDecoder().decode(data);
  if(typeof data==='string'){
    requireThat(Buffer.byteLength(data)<=limit,'Body too large.',413);
    try{data=JSON.parse(data)}catch{throw new Problem(400,'Invalid JSON.')}
  }
  requireThat(data && typeof data==='object' && !Array.isArray(data));
  requireThat(Buffer.byteLength(JSON.stringify(data))<=limit,'Body too large.',413);
  return data;
}
function endpoint(methods,run){
  return async function handle(req,res){
    const send=(code,obj)=>{
      res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Cache-Control','private, no-store');
      res.end(JSON.stringify(obj));
    };
    try{
      if(!methods.includes(req.method))res.setHeader('Allow',methods.join(', '));
      requireThat(methods.includes(req.method),'Method not allowed.',405);
      requireThat(!req.url.includes('?'),'Use the request body.');
      if(req.method==='POST'){
        requireThat(req.headers.origin==='https://gaugeback.vercel.app' &&
          req.headers['x-gaugeback']==='1','Open the form on Gaugeback.',403);
      }
      const output=await run(req,res);
      send(200,output);
    }catch(err){
      if(err instanceof Problem)return send(err.status,{error:err.message});
      // Do not record emails, error bodies, headers or the storage URL.
      console.error('Gaugeback API failure',err instanceof SyntaxError?'syntax':err?.name?.startsWith('Blob')?'storage':'internal');
      send(503,{error:'Unavailable right now. Please try again later.'});
    }
  };
}
module.exports={Problem,requireThat,shape,secret,mac,issue,checkTicket,json,endpoint};
