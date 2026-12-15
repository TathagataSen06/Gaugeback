'use strict';
const picker=document.querySelector('#copy'),result=document.querySelector('#match');
picker.addEventListener('change',async()=>{
 const file=picker.files[0];
 if(!file){result.textContent='Choose the downloaded app.';return}
 if(file.size>8000000||!/\.html$/i.test(file.name)){result.textContent='Choose the downloaded HTML app only.';return}
 result.textContent='Checking the file on this device…';
 try{
  const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  if(file!==picker.files[0])return;
  const sha=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
  result.textContent=sha===document.querySelector('#hash').textContent?'Match. This copy has the published SHA-256 checksum.':'Mismatch. Do not run this copy. Check the release and download again.';
 }catch{result.textContent='This browser could not verify the file. Use a trusted local SHA-256 utility.'}
});
