'use strict';
const form=document.querySelector('#ask'), note=document.querySelector('#note'), button=document.querySelector('#send');
const study=new URLSearchParams(location.search).get('study');
if(study==='optics'||study==='probes'){
  form.elements.role.value='lab';form.elements.topic.value='calibration';
}
if(study==='pins'||study==='shafts')form.elements.role.value='shop';
if(study==='comparison')form.elements.topic.value='comparison';
const purpose=new URLSearchParams(location.search).get('purpose');
if(purpose==='review'){
 form.elements.purpose.value='review';form.elements.topic.value='comparison';
}
if(['support','privacy'].includes(purpose)){
 form.elements.purpose.value=purpose;
 form.elements.role.value='other';form.elements.topic.value='other';
}
let ticket;
async function ready(){
  try{
    const r=await fetch('/api/requests',{cache:'no-store'});
    if(!r.ok)throw Error();
    ticket=(await r.json()).ticket;
    if(!ticket)throw Error();
    button.disabled=false;
  }catch{note.textContent='Requests are unavailable. Try reloading this page later.'}
}
ready();
form.onsubmit=async e=>{
  e.preventDefault(); if(button.disabled||!ticket)return;
  button.disabled=true;note.textContent='Sending…';
  try{
    const payload=Object.fromEntries(new FormData(form));
    payload.permission=form.elements.permission.checked;
    payload.ticket=ticket;
    const response=await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json','X-Gaugeback':'1'},body:JSON.stringify(payload)});
    const info=await response.json();
    if(!response.ok||info.received!==true){
      note.textContent=info.error||'Request not confirmed. Try again later.';
      if(response.status===401){await ready();if(ticket)note.textContent='Your form has been refreshed. Send again to confirm.'}
      else button.disabled=false;
      return;
    }
    form.reset();form.hidden=true;
    const box=document.querySelector('#thanks');
    box.hidden=false;box.focus();ticket=null;
  }catch{button.disabled=false;note.textContent='Could not confirm delivery. Please try again.'}
};
