'use strict';
// Single-workstation case storage. No external calls. DB path stays outside this repository.
const {DatabaseSync}=require('node:sqlite');
const {randomUUID,randomBytes,createCipheriv,createDecipheriv}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const safety=require('./safety.cjs');
const GB=require('../src/engine.js');
const compare=require('../src/compare.js');
const {demo,rings}=require('../src/examples.js');
const {requireThat,Problem}=require('../server/http.js');
function review(doc){
  try{
    requireThat(doc?.version==='GB-1' && typeof doc.csv==='string' && typeof doc.settings?.drift==='boolean');
    const csv=[demo,rings].includes(doc.csv)?doc.csv:GB.inspectionCSV(doc.csv);
    const rows=GB.parseCSV(csv);
    const {gauge,err,margin,from,to,drift}=doc.settings;
    const settings={gauge,err,margin,from,to,drift};
    GB.validate(settings);
    const map=GB.history(doc.history,rows);
    const history=doc.history.map(({sheet,gauge,note,time})=>({sheet,gauge,note,time}));
    const order=['file','lot','hits'].includes(doc.order)?doc.order:'file';
    const name=csv===demo?'Demo · Shafts':csv===rings?'Benchmark · Rings':doc.name==='Practice · CSV'?doc.name:'Restored case';
    return {rows,map,doc:{version:'GB-1',name,csv,settings,history,order},replay:GB.replay(rows,settings,map)};
  }catch{throw new Problem(422,'Check the CSV, review settings and sheet evidence.')}
}
function vault(folder){
  fs.mkdirSync(folder,{recursive:true,mode:0o700});
  const keyFile=path.join(folder,'workstation.key'),dbFile=path.join(folder,'cases.sqlite');
  if(!fs.existsSync(keyFile)){
    if(fs.existsSync(dbFile))throw Error('Restore the original workstation key before opening this database.');
    fs.writeFileSync(keyFile,randomBytes(32),{flag:'wx',mode:0o600});
  }
  const key=fs.readFileSync(keyFile);
  if(key.length!==32)throw Error('Invalid workstation key.');
  const db=new DatabaseSync(dbFile);
  db.exec('PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS snapshots (id TEXT NOT NULL, version INTEGER NOT NULL, saved TEXT NOT NULL, label BLOB NOT NULL, body BLOB NOT NULL, PRIMARY KEY(id,version))');
  let log;
  try{log=safety.history(db,key)}catch(e){db.close();throw e}
  const last=db.prepare('SELECT MAX(version) AS v FROM snapshots WHERE id=?');
  const find=db.prepare('SELECT * FROM snapshots WHERE id=? AND version=?');
  const insert=db.prepare('INSERT INTO snapshots(id,version,saved,label,body) VALUES(?,?,?,?,?)');
  const all=db.prepare('SELECT id,version,saved,label FROM snapshots ORDER BY rowid DESC');
  const remove=db.prepare('DELETE FROM snapshots WHERE id=?');
  const aad=(id,v,time)=>Buffer.from([id,v,time].join('/'));
  function read(id,v){
    requireThat(typeof id==='string'&&Number.isSafeInteger(v));
    const row=find.get(id,v);
    requireThat(row,'Version unavailable.',404);
    const b=Buffer.from(row.body);
    const box=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
    box.setAuthTag(b.subarray(12,28));box.setAAD(aad(id,v,row.saved));
    return JSON.parse(Buffer.concat([box.update(b.subarray(28)),box.final()]).toString('utf8'));
  }
  function change(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const result=fn();db.exec('COMMIT');return {...result,backup:safety.backup(db,key,folder)}}
    catch(e){db.exec('ROLLBACK');throw e}
  }
  function run(action,input){
    const {id,version}=input;
    if(action==='audit')return log.read();
    if(action==='backup')return safety.backup(db,key,folder);
    if(action==='list')return {versions:all.all().map(({id,version,saved,label})=>{
      const b=Buffer.from(label);
      const box=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
      box.setAAD(aad(id,version,'label'+saved));box.setAuthTag(b.subarray(12,28));
      return {id,version,saved,title:Buffer.concat([box.update(b.subarray(28)),box.final()]).toString('utf8')};
    })};
    if(action==='load')return read(id,version);
    if(action==='delete')return change(()=>{
      requireThat(typeof id==='string'&&Number.isSafeInteger(version)&&last.get(id).v===version,'Refresh before removing a case.',409);
      remove.run(id);log.record('delete',id,version);return {removed:true};
    });
    if(action==='save'){
      requireThat(typeof input.title==='string' && input.title.trim().length>0 && input.title.length<=80,'Give the case a short label.');
      const {doc,replay}=review(input.doc);
      return change(()=>{
        const target=id??randomUUID();
        requireThat(typeof target==='string' && (id==null?version===0:Number.isSafeInteger(version)&&version>0&&last.get(target).v===version),'A newer revision exists. Reopen it or save a separate case.',409);
        const v=version+1,saved=new Date().toISOString(),iv=randomBytes(12);
        const box=createCipheriv('aes-256-gcm',key,iv);box.setAAD(aad(target,v,saved));
        const packed=JSON.stringify({title:input.title.trim(),doc,counts:replay.counts});
        const enc=Buffer.concat([box.update(packed,'utf8'),box.final()]);
        const nonce=randomBytes(12),title=createCipheriv('aes-256-gcm',key,nonce);
        title.setAAD(aad(target,v,'label'+saved));
        const label=Buffer.concat([title.update(input.title.trim(),'utf8'),title.final()]);
        insert.run(target,v,saved,Buffer.concat([nonce,title.getAuthTag(),label]),Buffer.concat([iv,box.getAuthTag(),enc]));
        log.record(v===1?'create':'revision',target,v);
        return {id:target,version:v,saved,counts:replay.counts};
      });
    }
    if(action==='replay'||action==='export'||action==='compare'){
      const {doc,replay,rows,map}=review(input.doc||read(id,version).doc);
      if(action==='export')return {csv:GB.output(replay,doc.settings)};
      if(action==='compare'){
        try{return compare.run(replay,compare.read(input.reference)).summary}
        catch{throw new Problem(422,'Invalid reference. Use a CSV with columns id,review.')}
      }
      return {counts:replay.counts,sheets:replay.tasks.length,fleet:GB.fleet(rows,doc.settings,map).map(g=>({gauge:g.gauge,linked:g.n,flag:g.flag}))};
    }
    throw new Problem(404,'Unknown action.');
  }
  return {run,close:()=>db.close()};
}
module.exports={vault,review};
