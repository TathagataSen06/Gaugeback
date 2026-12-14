// The browser player and the presentation film render the same computed case.
function createShowcase(canvas,fixture) {
  const ctx=canvas.getContext('2d');
  const {before,after,result,settings}=fixture;
  const {summary}=result;
  const rows=after.results;
  const timepoints=[0,11,24,36,49,62,77,90];
  const chapters=['The callback','Scope','Impact map','One reading','Evidence','Reconciliation','The pilot'];
  const ink='#19171d', grey='#635f6c', plum='#8064bc', fire='#e95323', coral='#ff7846', violet='#b39ae7';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-Math.pow(1-clamp(x),3);
  const mm=n=>(n/1e6).toFixed(3);
  const captions=[
    ['A micrometer comes back reading high.', 'Which earlier cap measurements deserve a second look?'],
    ['Choose the instrument and the dates that need review.', 'The quality engineer sets the error range and margin.'],
    ['Four readings cross a limit under these assumptions.', 'Six readings are missing their instrument ID.'],
    ['The original reading passed. Under this scenario, its lower end', 'falls below the limit. That gives the reviewer a reason to check it.'],
    ['The quality engineer checks the original sheet. In this example,', 'the sheet confirms MC-07 for all six readings. Two more flag.'],
    ['Both reviews flagged six readings. Comparing the IDs reveals', 'two differences that a simple count would miss.'],
    ['We’re looking for one quality team to replay a closed case offline.', 'The shop keeps its records and reviews every difference.']
  ];
  const text=(s,x,y,size=24,color=ink,weight=400,align='left',max=1600)=>{
    ctx.textAlign=align;ctx.fillStyle=color;ctx.font=weight+' '+size+'px Inter, sans-serif';
    ctx.fillText(s,x,y,max);
  };
  function rect(x,y,w,h,r,fill,border){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle=fill;ctx.fill();
    if(border){ctx.lineWidth=1.5;ctx.strokeStyle=border;ctx.stroke()}
  }
  function line(x,y,u,v,c,width=2){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
    ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke();
  }
  function oval(x,y,w,h,c){
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  }
  function gradient(x,y,u,v,stops){
    const g=ctx.createLinearGradient(x,y,u,v);
    stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g;
  }
  function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=g;ctx.fillRect(0,0,1600,900);
  }
  function panel(x,y,w,h){
    ctx.save();ctx.shadowColor='#3b204512';ctx.shadowBlur=30;ctx.shadowOffsetY=12;
    rect(x,y,w,h,32,'#ffffffed','#ffffff');ctx.restore();
  }
  function label(s,x,y,c=grey){text(s,x,y,19,c,700)}
  function glyph(x,y,scale){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.strokeStyle=ink;ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(0,0,17,-.6,Math.PI*2,true);ctx.lineTo(-2,0);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,10,-.6,-4.3,true);ctx.stroke();ctx.restore();
  }
  function cap(t,x,y,scale){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const steel=gradient(-290,0,280,0,['#716c74','#f5f5f5','#959192','#e4e0dc','#7a777a']);
    oval(0,153,243,44,'#5a211411');oval(0,150,215,34,'#63281812');
    ctx.translate(0,-6*Math.sin(t*.8));
    const side=gradient(-215,0,215,0,['#bb3215','#ff641f','#ffac4c','#ff7d2a','#fa5418','#b82b0a']);
    oval(0,89,214,61,side);rect(-214,67,428,24,2,side);
    oval(0,66,214,66,'#b1320e');oval(0,59,215,65,side);
    rect(-215,-100,430,160,5,side);
    for(let i=0;i<75;i++){
      const a=(i/75-.5)*Math.PI;
      const px=Math.sin(a)*213,py=Math.cos(a)*63;
      line(px,-92+py,px,52+py,'#a5260959',4*Math.cos(a)+.5);
      line(px+2.6,-94+py,px+2.6,51+py,'#ffe6a664',2.5*Math.cos(a)+.2);
    }
    oval(0,-100,215,66,gradient(-165,-145,80,-23,['#ffe0a2','#ff9240','#ef4d0c']));
    oval(0,-100,205,60,gradient(-120,-180,120,-40,['#ff9028','#ff6114','#f34808']));
    oval(0,-102,175,49,'#ff8239');oval(0,-101,173,47,'#ff741f');
    oval(-15,-105,14,4,'#f66a17');
    const dx=(1-ease((t-.8)/2))*42;
    for(const sign of [-1,1]){
      ctx.save();ctx.scale(sign,1);ctx.translate(dx,0);
      rect(215,-42,23,110,3,steel);rect(238,-28,90,81,6,steel);
      rect(241,-18,84,6,2,'#ffffff75');
      ctx.restore();
    }
    line(-215,178,215,178,ink);line(-215,166,-215,190,ink);line(215,166,215,190,ink);
    rect(-94,151,188,52,22,ink);text('Ø 28 mm',0,186,26,'white',700,'center');ctx.restore();
  }
  function title(lines,sub,t) {
    const p=ease(t/.85);
    ctx.save();ctx.globalAlpha*=p;ctx.translate(0,(1-p)*23);
    label(sub,92,250,plum);
    lines.forEach((s,i)=>text(s,88,349+i*88,80,ink,400,'left',658));
    ctx.restore();
  }
  function choices(title,items,t){
    panel(790,162,710,505);
    text(title,836,230,32,ink,700);
    items.forEach(([key,val],i)=>{
      const p=ease((t-.35-i*.48)/.68);ctx.save();ctx.globalAlpha*=p;
      const y=306+i*84+(1-p)*12;
      line(836,y-43,1457,y-43,'#eeebf0');
      text(key,836,y+10,24,grey);text(val,1457,y+10,27,ink,700,'right',348);ctx.restore();
    });
  }
  function map(t){
    panel(72,144,1456,540);text('Impact by lot',115,215,40,ink,700);
    text('One square per reading',1480,213,23,grey,400,'right');
    const colors={flag:coral,gap:violet,stable:'#c7dfda',out:'#ebeaf0'};
    for(let i=0;i<4;i++){
      const group=before.results.slice(i*30,(i+1)*30),y=270+78*i;
      text(group[0].lot,119,y+27,23,ink,700);
      for(const [j,row] of group.entries()){
        const p=ease((t-i*.33-j*.022)/.55);
        const color=colors[row.status];
        rect(241+j*33,y+(1-p)*15,26,37,7,p>.1?color:'#faf9fb');
      }
      const flags=group.filter(z=>z.status==='flag').length;
      const gaps=group.filter(z=>z.status==='gap').length;
      if(t>1+i*.33)text(i===3?'Other gauge':flags+' flagged'+(gaps?'  /  '+gaps+' gaps':''),1483,y+27,22,grey,400,'right');
    }
    line(117,586,1480,586,'#eeebf0');
    ['flag','gap','stable','out'].forEach((key,i)=>{
      const x=117+i*344;rect(x,622,23,23,6,colors[key]);
      text(before.counts[key]+' '+['flagged','unlinked','within limits','outside scope'][i],x+36,644,24,ink,700);
    });
  }
  function detail(t){
    const row=rows[2];
    panel(74,148,1452,532);
    text('Reading '+row.id+'   /   '+row.lot,123,222,36,ink,700);
    text('Measured diameter     '+mm(row.v)+' mm',1470,219,27,grey,400,'right');
    const px=n=>150+(n-27930000)/70000*1292;
    const low=px(row.l),val=px(row.v),a=px(row.min),b=px(row.max);
    const p=ease((t-1.2)/3.6);
    rect(150,324,low-150,151,12,'#ffe0d3');rect(low,324,1442-low,151,12,'#e5f2ef');
    line(low,295,low,499,ink,2);
    text('Lower limit  '+mm(row.l),low,278,23,ink,700,'center');
    for(let i=0;i<=7;i++){
      const x=150+i*1292/7;
      line(x,475,x,488,grey,1);text(mm(27930000+i*10000),x,528,21,grey,400,'center');
    }
    line(val-(val-a)*p,401,val+(b-val)*p,401,ink,9);
    oval(val,401,12,12,ink);
    oval(val-(val-a)*p,401,16,16,fire);oval(val+(b-val)*p,401,10,10,ink);
    if(p>.98){text(mm(row.min),a,365,24,fire,700,'center');text(mm(row.max),b+16,365,24,ink,700,'center')}
    text('Scenario range',122,619,24,grey);
    text(mm(row.min)+' – '+mm(row.max)+' mm',346,620,31,ink,700);
    text('9 µm below the lower limit',1469,618,27,fire,700,'right');
  }
  function evidence(t) {
    const linked=t>=5.1;
    const state=linked?after:before;
    panel(75,149,680,527);panel(783,149,744,527);
    text('Inspection sheet  QC-18',118,220,33,ink,700);
    text('Lot B    /    Six readings',118,266,23,grey);
    for(let k=0;k<6;k++){
      const item=state.results[k+48],y=338+k*54;
      text(item.id,118,y,24);text(mm(item.v)+' mm',298,y,23,grey);
      const active=linked&&item.hit;
      rect(537,y-30,166,41,16,active?'#ffe1d1':linked?'#e4f3eb':'#eee6fe');
      text(active?'Flagged':linked?'Within limits':'Unlinked',620,y-2,20,ink,700,'center');
    }
    text('Check the gauge ID',832,220,33,ink,700);
    text('Practice register     /     3 Nov 2026',832,267,23,grey);
    rect(830,300,642,107,17,'#f6f3fa');
    text('QC-18',862,367,33);text('→',1065,367,37);text('MC-07',1438,367,33,ink,700,'right');
    rect(831,440,640,60,30,linked?'#e2f4ea':ink);
    text(linked?'Sheet linked by reviewer':'Verify the source sheet',1151,480,24,linked?'#275b45':'white',700,'center');
    text(state.counts.flag+' flagged',832,599,39,ink,700);text(state.counts.gap+' unlinked',1464,599,39,ink,700,'right');
  }
  function differences(t) {
    panel(75,146,1452,542);
    text('Same total. Different readings.',119,227,50,ink,400);
    const data=[[summary.archiveFlags,'Archive flags'],[summary.replayFlags,'Replay flags'],[summary.agreed,'IDs in agreement'],[summary.disagreements,'Differences']];
    data.forEach(([val,s],i)=>{
      const x=121+i*350;const p=ease((t-.5-i*.45)/.6);
      ctx.save();ctx.globalAlpha*=p;
      text(val,x,349,70,i===3?fire:ink,700);text(s,x,394,24,grey);ctx.restore();
    });
    if(t>3){
      ctx.save();ctx.globalAlpha*=ease((t-3)/.65);
      ['Reading','Archived review','Gaugeback','Next step'].forEach((s,i)=>label(s,120+i*348,463));
      const disputed=result.details.filter(x=>['archivedFlag','replayFlag'].includes(x.reason));
      disputed.forEach((d,i)=>{
        const y=532+i*72;line(120,y-46,1469,y-46,'#ebe8ef');
        [d.id,d.review==='flag'?'Flagged':'Unchanged',d.replay==='flag'?'Flagged':'Unchanged','Review together'].forEach((s,j)=>text(s,120+j*348,y,26,s==='Flagged'?fire:ink,j===0?700:400));
      });ctx.restore();
    }
  }
  function draw(seconds){
    const global=Math.min(90,Math.max(0,seconds));
    const i=Math.max(0,timepoints.slice(0,-1).filter(p=>p<=global).length-1);
    const t=global-timepoints[i];
    ctx.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);
    ctx.fillStyle='#fffdfa';ctx.fillRect(0,0,1600,900);
    glow(1300+Math.cos(global*.24)*160,430,750,'#d4c2ffac');
    glow(710+Math.sin(global*.28)*245,623,610,'#ffc99da3');
    glow(1000,740,480,'#ffb8c37e');
    glyph(102,73,1.24);text('Gaugeback',146,86,37,ink,700);
    text('Synthetic case   /   Moulded closures',1519,83,23,grey,400,'right');
    ctx.save();ctx.globalAlpha=i?0.28+.72*ease(t/.6):1;ctx.translate(0,15*(1-ease(t/.6)));
    if(i===0){
      title(['Which checks','need another','look?'],'CALIBRATION REVIEW',t);cap(t,1144,390,1.04);
      text('MC-07   /   +25 µm as found',1144,667,25,ink,700,'center');
    }else if(i===1){
      title(['120 readings.','Four lots.','One gauge.'],'SELECT THE SCOPE',t);
      choices('Replay assumptions',[['Instrument',settings.gauge],['Inspection window','2 – 5 Nov 2026'],['Reading error','0 to +25 µm'],['Extra margin','±2 µm']],t);
    }else if(i===2)map(t);
    else if(i===3)detail(t);
    else if(i===4)evidence(t);
    else if(i===5)differences(t);
    else{
      title(['Try it with','one closed','case.'],'SUPERVISED PILOT',t);
      choices('On the shop’s computer',[['Permission','Quality owner'],['Scope','One gauge'],['Comparison','Time and IDs'],['Decisions','Shop reviewer']],t);
    }
    ctx.restore();
    rect(0,731,1600,169,0,'#19181d');
    captions[i].forEach((s,j)=>text(s,800,794+j*45,32,'#ffffff',400,'center',1460));
    rect(0,891,1600*global/90,9,0,gradient(0,0,1600,0,['#ff9b66','#ffafb9','#b9a3ff']));
    return i;
  }
  return {draw,chapters,timepoints,captions};
}
if(typeof module==='object'&&module.exports)module.exports=createShowcase;
