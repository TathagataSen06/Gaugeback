const {endpoint,shape,requireThat,json}=require('../server/http');
const studies=require('../src/studies');
const engine=require('../src/engine');
const comparison=require('../src/compare');
const crypto=require('node:crypto');
function calculate(input){
  const {study}=input;
  let summary;
  if(study==='pins'){
    shape(input,['study','error']);
    requireThat(Number.isInteger(input.error) && Math.abs(input.error)<=50);
    const data=studies.pins(input.error);
    const count=status=>data.filter(row=>row.status===status).length;
    summary={records:data.length,originalOutside:count('outside'),crossings:count('cross'),inside:count('inside')};
  }else if(study==='optics'){
    shape(input,['study','day']);
    requireThat(Number.isInteger(input.day)&&input.day>=1&&input.day<=6);
    const data=studies.optics().filter(r=>r.day===input.day);
    summary={records:data.length,outside:data.filter(r=>r.hit).length};
  }else if(study==='probes'){
    shape(input,['study','probe','run']);
    const rows=studies.probes();
    requireThat((input.probe==='all'||rows.some(r=>r.probe===input.probe))&&['all','1','2'].includes(input.run));
    const data=rows.filter(r=>(input.probe==='all'||r.probe===input.probe)&&(input.run==='all'||r.run===input.run));
    summary={records:data.length,repeatKeys:data.length-new Set(data.map(r=>r.key)).size};
  }else if(study==='comparison'){
    shape(input,['study']);
    const s=comparison.example().summary;
    summary={records:s.reference,compared:s.compared,agreed:s.agreed,differences:s.disagreements};
  }else if(study==='shafts'){
    shape(input,['study','error','days']);
    requireThat([7,14,20].includes(input.days)&&Number.isInteger(input.error)&&Math.abs(input.error)<=50);
    const sample=require('../src/examples');
    const data=engine.parseCSV(sample.demo);
    const config={gauge:'MX-204',err:input.error*1000,margin:2000,drift:true,
      from:'2026-11-'+String(21-input.days).padStart(2,'0'),to:'2026-11-20'};
    summary={records:data.length,...engine.replay(data,config).counts};
  }else requireThat(false,'Choose a built-in example.');
  const sourceHash=studies.source[study] ? crypto.createHash('sha256').update(studies.raw(study)).digest('hex') : null;
  return {study,summary,sourceHash};
}
module.exports=endpoint(['POST'],async req=>calculate(await json(req)));
