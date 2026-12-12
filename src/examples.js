const sampleData=(()=>{
 const sampleEngine=typeof module==="object"&&module.exports?require("./engine"):GB;
 const headers=sampleEngine.columns;
 let seed=7259;
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const gaps=new Map([[9,'TR-882'],[10,'TR-882'],[11,'TR-882'],[48,'TR-889'],[49,'TR-889'],[50,'TR-889'],[51,'TR-889'],[52,'TR-889'],[53,'TR-889'],[113,'TR-904'],[114,'TR-904'],[115,'TR-904'],[172,'TR-915'],[173,'TR-915']]);
 let rows=[headers];
 for(let [ix,gauge] of ['MX-204','MX-118','MX-076'].entries()){
   for(let i=1;i<=[200,100,80][ix];i++){
     let lot=Math.ceil(i/20)+ix*10;
     let delta=Math.round((random()+random()-1)*49);
     if(!ix&&gaps.has(i))delta=[48,50,52,114,172].includes(i)?-39:11;
     const day=String(1+Math.floor((lot-1)%10*2+i%2)).padStart(2,'0');
     rows.push(['S-'+(1000+ix*200+i),'2026-11-'+day,'LT-'+(420+lot),ix===0&&gaps.has(i)?'':gauge,!ix&&gaps.has(i)?gaps.get(i):'TR-'+(700+ix*150+Math.ceil(i/6)),sampleEngine.mm(25000000+delta*1000),'24.950','25.050'])
   }
 }
 // Phase I piston ring diameters. Montgomery via qcc, first 25 subgroups of five.
 const residuals=[30,2,19,-8,8,-5,-8,1,11,4,-12,24,21,5,2,2,-4,-7,15,9,-8,7,15,-11,14,9,-6,-3,-15,-7,-5,6,-6,0,5,-15,3,-7,15,-12,8,-5,9,5,4,-2,0,-10,7,-5,-6,-2,-6,-5,-10,4,0,7,0,-4,-17,2,-2,-3,12,6,-33,-6,0,-16,12,14,-2,-1,7,0,-16,5,-2,-4,-6,12,-14,5,7,6,10,18,3,0,-16,2,3,5,-3,0,10,13,20,3,-12,1,9,5,-4,4,-1,-10,6,9,10,-11,-10,9,14,15,8,-7,0,10,-18,-16,-5,17,13];
 let rings=[headers,...residuals.map((x,i)=>['R-'+(i+1),'2026-10-'+String(1+Math.floor(i/5)).padStart(2,'0'),'Set '+String(1+Math.floor(i/5)).padStart(2,'0'),'BORE-1','',sampleEngine.mm(74000000+x*1000),'73.950','74.050'])];
 return {demo:sampleEngine.csv(rows),rings:sampleEngine.csv(rings)}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=sampleData;
