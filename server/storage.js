'use strict';
const {randomBytes,createCipheriv,createDecipheriv,hkdfSync}=require('node:crypto');
const {Problem,secret}=require('./http');
const PATH='feedback/v1.enc';
const key=()=>hkdfSync('sha256',Buffer.from(secret(),'hex'),'gaugeback','feedback-v1',32);
function seal(state){
  const nonce=randomBytes(12);
  const box=createCipheriv('aes-256-gcm',key(),nonce);
  box.setAAD(Buffer.from(PATH));
  const content=Buffer.concat([box.update(JSON.stringify(state),'utf8'),box.final()]);
  return Buffer.concat([nonce,box.getAuthTag(),content]);
}
function open(buffer){
  const box=createDecipheriv('aes-256-gcm',key(),buffer.subarray(0,12));
  box.setAAD(Buffer.from(PATH));box.setAuthTag(buffer.subarray(12,28));
  const state=JSON.parse(Buffer.concat([box.update(buffer.subarray(28)),box.final()]).toString('utf8'));
  if(state.v!==1||!Array.isArray(state.rows)||!state.limits)throw Error('Invalid store');
  return state;
}
const DAY=86400000;
async function read(driver){
  const current=await driver.get(PATH,{access:'private',useCache:false});
  if(!current)return {state:{v:1,rows:[],limits:{}},etag:null};
  if(current.statusCode!==200||!current.blob.etag)throw Error('Missing version');
  return {state:open(Buffer.from(await new Response(current.stream).arrayBuffer())),etag:current.blob.etag};
}
// One small, bounded inbox. Retry conflicting writes against the newest version.
async function transact(change,driver=require('@vercel/blob'),now=Date.now()){
  secret();
  for(let attempt=0;attempt<4;attempt++){
    const {state,etag}=await read(driver);
    const previousCount=state.rows.length;
    state.rows=state.rows.filter(row=>row.created>now-90*DAY);
    const {result,write}=change(state,now);
    if(!write && previousCount===state.rows.length && (etag||change===sweep))return result;
    try{
      const created=await driver.put(PATH,seal(state),{
        access:'private',contentType:'application/octet-stream',addRandomSuffix:false,
        ...(etag ? {ifMatch:etag,allowOverwrite:true} : {allowOverwrite:false})
      });
      if(!created.etag)throw Error('Missing write version');
      if(!etag){
        const verify=await read(driver);
        if(!verify.etag)throw Error('Initialization incomplete');
      }
      return result;
    }catch(e){
      if(!(e.name==='BlobPreconditionFailedError'||e.status===412||(!etag && /already exists/i.test(e.message))))throw e;
    }
  }
  throw new Problem(409,'The inbox changed. Try again.');
}
// Sweep stale contacts even when the owner never opens the inbox. Use the same
// conditional write path as normal operations. Do not return counts or contacts.
async function cleanInbox(driver,now=Date.now()){
  return transact(sweep,driver,now);
}
function sweep(state,time){
    const stale=state.limits.hour!==undefined&&state.limits.hour<Math.floor(time/3600000);
    if(stale)state.limits={};
    return {write:stale,result:true};
}
module.exports={transact,seal,open,cleanInbox};
