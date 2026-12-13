'use strict';
const crypto=require('node:crypto'),fs=require('node:fs');
const {strict:assert}=require('node:assert');
function check(doc,previous){
  const {company,head,log,proof}=doc;
  assert(/^[a-f0-9]{32}$/.test(company)&&Array.isArray(log)&&log.length>0&&proof,'Invalid audit file');
  const key=Buffer.from(proof.key,'base64');
  const publicKey=crypto.createPublicKey({key,type:'spki',format:'der'});
  assert.equal(publicKey.asymmetricKeyType,'ed25519');
  const signed=JSON.stringify({company,head,log});
  assert(crypto.verify(null,Buffer.from(signed),publicKey,Buffer.from(proof.signature,'base64')),'Signature mismatch');
  let last='0'.repeat(64);
  for(const [index,item] of log.entries()){
    assert.equal(item.seq,index+1);assert.equal(item.prev,last);last=item.hash;
  }
  assert.equal(head,last);
  if(previous){
    check(previous);
    assert.equal(previous.company,company,'Different companies');
    assert.equal(previous.proof.key,proof.key,'Signing key changed');
    assert.deepEqual(log.slice(0,previous.log.length),previous.log,'Previously exported history is missing or different');
  }
  return crypto.createHash('sha256').update(key).digest('hex');
}
module.exports={check};
if(require.main===module){
  const [, ,file,prior]=process.argv;
  if(!file)throw Error('Usage: node verify-audit.cjs CURRENT.json [EARLIER.json]');
  const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
  const fingerprint=check(read(file),prior?read(prior):null);
  console.log(prior?'Valid signature. Earlier history preserved.':'Valid signature. Compare this fingerprint with your trusted first copy.');
  console.log(fingerprint);
}
