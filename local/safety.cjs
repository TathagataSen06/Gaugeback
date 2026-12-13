'use strict';
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHmac,randomBytes}=require('node:crypto');
const mac=(key,what)=>createHmac('sha256',key).update('local/v1/').update(what).digest('hex');
const zero='0'.repeat(64);
function verify(db,key){
  const rows=db.prepare('SELECT seq, body, signature FROM activity ORDER BY seq').all();
  let prev=zero;
  const events=rows.map(({seq,body,signature},index)=>{
    const item=JSON.parse(body);
    if(seq!==index+1||item.seq!==seq||item.prev!==prev||mac(key,body)!==signature)throw Error('Invalid workstation history.');
    prev=signature;return {...item,signature};
  });
  return {events,head:prev};
}
function history(db,key){
  db.exec(`CREATE TABLE IF NOT EXISTS activity(seq INTEGER PRIMARY KEY, body TEXT NOT NULL, signature TEXT NOT NULL);
   CREATE TRIGGER IF NOT EXISTS no_activity_changes BEFORE UPDATE ON activity BEGIN SELECT RAISE(ABORT,'Append only'); END;
   CREATE TRIGGER IF NOT EXISTS no_activity_deletion BEFORE DELETE ON activity BEGIN SELECT RAISE(ABORT,'Append only'); END;`);
  verify(db,key);
  const head=db.prepare('SELECT seq,signature FROM activity ORDER BY seq DESC LIMIT 1');
  const insert=db.prepare('INSERT INTO activity(seq,body,signature) VALUES(?,?,?)');
  return {
    record(action,id,version){
      const last=head.get(),seq=(last?.seq||0)+1;
      const body=JSON.stringify({seq,at:new Date().toISOString(),action,id,version,prev:last?.signature||zero});
      insert.run(seq,body,mac(key,body));
    },
    read:()=>verify(db,key)
  };
}
// Sign the entire SQLite copy including the file format, before opening it on recovery.
function fingerprint(file,key){
  const signer=createHmac('sha256',key).update('backup/v1/');
  const fd=fs.openSync(file,'r'),buf=Buffer.alloc(65536);
  try{
    let bytes;
    while((bytes=fs.readSync(fd,buf,0,buf.length,null)))signer.update(buf.subarray(0,bytes));
    return signer.digest('hex');
  }finally{fs.closeSync(fd)}
}
function validate(file,key){
  const tag=path.basename(file).match(/^gb-[0-9]{13}-[0-9a-f]{16}-([0-9a-f]{64})\.sqlite$/)?.[1];
  if(!tag||fingerprint(file,key)!==tag)throw Error('Invalid backup or wrong key. Keep the original filename.');
  const db=new DatabaseSync(file,{readOnly:true});
  try{
    if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('SQLite integrity check failed.');
    return verify(db,key).head;
  }finally{db.close()}
}
function backup(db,key,folder){
  // Different vaults sharing a backup root must never prune one another's files.
  const dir=path.join(process.env.GB_BACKUP_DIR||path.join(folder,'backups'),mac(key,'directory').slice(0,20));
  const tmp=path.join(dir,'.copy-'+randomBytes(12).toString('hex'));
  try{
    fs.mkdirSync(dir,{recursive:true,mode:0o700});
    db.prepare('VACUUM INTO ?').run(tmp);
    fs.chmodSync(tmp,0o600);
    const stamp=Date.now(),name='gb-'+stamp+'-'+randomBytes(8).toString('hex')+'-'+fingerprint(tmp,key)+'.sqlite';
    const final=path.join(dir,name);
    fs.renameSync(tmp,final);
    validate(final,key);
    const older=fs.readdirSync(dir).filter(f=>f!==name&&/^gb-[0-9]{13}-[0-9a-f]{16}-[0-9a-f]{64}\.sqlite$/.test(f)).sort().reverse();
    for(const old of older.slice(6))fs.unlinkSync(path.join(dir,old));
    return {ok:true,at:stamp};
  }catch{
    try{fs.unlinkSync(tmp)}catch{}
    return {ok:false};
  }
}
function recover(source,keyFile,target){
  const key=fs.readFileSync(keyFile);
  if(key.length!==32)throw Error('Invalid key.');
  const head=validate(source,key);
  // No in-place rollback. An existing directory, even an empty one, fails closed.
  fs.mkdirSync(target,{mode:0o700});
  const file=path.join(target,'cases.sqlite');
  fs.copyFileSync(source,file,fs.constants.COPYFILE_EXCL);
  fs.chmodSync(file,0o600);
  if(!path.basename(source).endsWith('-'+fingerprint(file,key)+'.sqlite'))throw Error('Incomplete copy.');
  fs.writeFileSync(path.join(target,'workstation.key'),key,{flag:'wx',mode:0o600});
  return head;
}
module.exports={history,backup,recover,validate};
if(require.main===module){
  process.umask(0o077);
  const [, ,source,target]=process.argv;
  if(!source||!target)throw Error('Usage: npm run recover -- BACKUP_FILE NEW_DIRECTORY');
  const home=process.env.GB_HOME||path.join(os.homedir(),'.gaugeback');
  const hash=recover(source,process.env.GB_KEY_FILE||path.join(home,'workstation.key'),target);
  console.log('Verified and copied into a new directory. Original database untouched.');
  console.log('Audit checkpoint',hash);
}
