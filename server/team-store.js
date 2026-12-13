'use strict';
const crypto=require('node:crypto');
const {gzipSync,gunzipSync}=require('node:zlib');
const {Problem,requireThat,secret,mac}=require('./http');
const ACTIVE='team/v1/companies/';
const ID=/^[a-f0-9]{32}$/;
const uid=()=>crypto.randomBytes(16).toString('hex');
function derive(area){
  return Buffer.from(crypto.hkdfSync('sha256',Buffer.from(secret('GB_TEAM_KEY'),'hex'),'Gaugeback/team/v1',area,32));
}
const digest=(area,value)=>mac(derive(area),value);
const founder=()=>digest('id','fieldwork').slice(0,32);
function path(id){
  requireThat(typeof id==='string'&&ID.test(id));
  return ACTIVE+id+'.enc';
}
function archive(id,ref){
  requireThat(ID.test(id)&&ID.test(ref));
  return 'team/v1/copies/'+id+'/'+ref+'.enc';
}
function seal(name,data){
  const iv=crypto.randomBytes(12);
  const box=crypto.createCipheriv('aes-256-gcm',derive('blob/'+name),iv);
  box.setAAD(Buffer.from(name));
  const body=Buffer.from(JSON.stringify(data));
  requireThat(body.length<=4000000,'Company storage limit reached.',507);
  const content=Buffer.concat([box.update(gzipSync(body)),box.final()]);
  return Buffer.concat([iv,box.getAuthTag(),content]);
}
function open(name,data){
  const box=crypto.createDecipheriv('aes-256-gcm',derive('blob/'+name),data.subarray(0,12));
  box.setAAD(Buffer.from(name));box.setAuthTag(data.subarray(12,28));
  const content=Buffer.concat([box.update(data.subarray(28)),box.final()]);
  return JSON.parse(gunzipSync(content,{maxOutputLength:4000000}));
}
async function read(driver,name){
  const r=await driver.get(name,{access:'private',useCache:false});
  if(!r)return null;
  if(r.statusCode!==200||!r.blob.etag)throw Error('Storage unavailable');
  const data=open(name,Buffer.from(await new Response(r.stream).arrayBuffer()));
  return {data,etag:r.blob.etag};
}
async function write(driver,name,data,etag){
  try{
    const r=await driver.put(name,seal(name,data),{access:'private',addRandomSuffix:false,
      contentType:'application/octet-stream',...(etag?{ifMatch:etag,allowOverwrite:true}:{allowOverwrite:false})});
    if(!r.etag)throw Error('No write receipt');
  }catch(e){
    if(e.status===412||e.name==='BlobPreconditionFailedError'||/already exists/i.test(e.message))
      throw new Problem(409,'Another person updated this company. Refresh and try again.');
    throw e;
  }
}
// RFC 8410 PKCS#8 encoding of a 32-byte Ed25519 seed, separate from encryption keys.
function proof(co){
  const encoded=Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),derive('receipt/'+co.id)]);
  const privateKey=crypto.createPrivateKey({key:encoded,format:'der',type:'pkcs8'});
  const key=crypto.createPublicKey(privateKey).export({format:'der',type:'spki'}).toString('base64');
  const body=JSON.stringify({company:co.id,head:co.log.at(-1).hash,log:co.log});
  return {key,signature:crypto.sign(null,Buffer.from(body),privateKey).toString('base64')};
}
function sign(id,entry){
  return digest('audit/'+id,JSON.stringify(entry));
}
function append(company,actor,action,details,now){
  const log=company.log;
  const entry={seq:log.length+1,at:now,actor,action,details,prev:log.at(-1)?.hash||'0'.repeat(64)};
  log.push({...entry,hash:sign(company.id,entry)});
}
function verify(company){
  if(!company.log?.length)throw Error('Missing ledger');
  let prev='0'.repeat(64);
  for(const [index,{hash,...entry}] of company.log.entries()){
    if(entry.seq!==index+1||entry.prev!==prev||sign(company.id,entry)!==hash)throw Error('Audit mismatch');
    prev=hash;
  }
  for(const ref of company.copies||[]){
    if(company.log[ref.seq-1]?.hash!==ref.head)throw Error('Checkpoint mismatch');
  }
  return prev;
}
async function load(driver,id){
  const record=await read(driver,path(id));
  if(record){
    if(record.data.id!==id||record.data.v!==1)throw Error('Invalid company');
    verify(record.data);
  }
  return record;
}
// Use a fresh path per copy. Replacing a checkpoint never destroys a previous one before commit.
async function checkpoint(driver,co,kind,now){
  const id=uid(),head=verify(co),seq=co.log.length;
  const copy={v:1,company:co.id,kind,at:now,head,seq,sites:co.sites,reviews:co.reviews,log:co.log};
  const name=archive(co.id,id);
  await write(driver,name,copy);
  const match=await read(driver,name);
  if(!match||JSON.stringify(copy)!==JSON.stringify(match.data))throw Error('Checkpoint unverifiable');
  const ref={id,kind,at:now,head,seq,count:copy.reviews.length};
  co.copies.unshift(ref);
  const old=co.copies.filter(r=>r.kind===kind).slice(kind==='daily'?7:kind==='manual'?3:1);
  co.copies=co.copies.filter(r=>!old.includes(r));
  return {ref,old};
}
async function restoreData(driver,co,ref){
  const file=await read(driver,archive(co.id,ref.id));
  const data=file?.data;
  requireThat(data&&data.company===co.id&&data.v===1&&data.at===ref.at&&data.head===ref.head&&
    data.log.length===ref.seq&&verify({id:co.id,log:data.log})===ref.head&&
    co.log[ref.seq-1]?.hash===ref.head,'Cannot verify this backup.',409);
  return data;
}
async function commit(driver,co,etag,expired=[]){
  await write(driver,path(co.id),co,etag);
  // If the outcome of a remote write is uncertain, keep the extra copy.
  for(const item of expired){
    try{await driver.del(archive(co.id,item.id))}
    catch{console.error('Team checkpoint cleanup failed')}
  }
}
const day=ts=>new Date(ts).toISOString().slice(0,10);
async function daily(driver,now=Date.now()){
  let cursor,completed=0,skipped=0,failed=0;
  do{
    const page=await driver.list({prefix:ACTIVE,cursor,limit:100});
    for(const item of page.blobs){
      const id=item.pathname.slice(ACTIVE.length,-4);
      if(!ID.test(id)||item.pathname!==path(id))continue;
      for(let attempt=0;attempt<3;attempt++){
        try{
          const {data:co,etag}=await load(driver,id);
          if(co.copies.some(c=>c.kind==='daily'&&day(c.at)===day(now))){skipped++;break}
          const {ref,old}=await checkpoint(driver,co,'daily',now);
          append(co,'system','backup.daily',{id:ref.id,count:ref.count},now);
          await commit(driver,co,etag,old);completed++;break;
        }catch(e){if(e.status===409&&attempt<2)continue;failed++;break}
      }
    }
    cursor=page.hasMore?page.cursor:undefined;
  }while(cursor);
  return {completed,skipped,failed};
}
module.exports={proof,uid,ID,digest,founder,path,archive,load,verify,commit,append,checkpoint,restoreData,daily};
