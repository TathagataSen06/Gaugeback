// A negative control on instrument attribution. No resistivity is treated as length.
// NIST/SEMATECH e-Handbook 2.6.3.1.1, table of averages and standard deviations
// https://itl.nist.gov/div898/handbook/mpc/section6/mpc6311.htm
// The run, wafer and probe IDs of the 300 published rows are taken directly from the source in its
// original order. Six summaries per run/wafer/probe. Each summary stands
// for one artificial sheet. All have equal priority before lot weighting.
const GB=require('../src/engine.js');
const ids=['1','281','283','2062','2362'];
function metadata(){
 // Take the keys directly from MPC61.DAT. The assignments are published,
 // but the masked-sheet experiment and the numerical bounds are simulated.
 return require('../src/nist.json').probes.rows.map(([run,wafer,probe])=>({run:Number(run),wafer:Number(wafer),probe}));
}
function experiment(shuffles=100){
 const raw=metadata();
 const syntheticDate='2000-01-01';
 let seed=98765;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const values=[];
 for(let round=0;round<shuffles;round++){
  const order=raw.slice();
  for(let n=order.length-1;n>0;n--){const j=Math.floor(next()*(n+1));[order[n],order[j]]=[order[j],order[n]]}
  // Dummy bounds force hit=true for every candidate, so the production
  // drill scores only ID retrieval. Sheet IDs encode shuffled position.
  const rows=order.map(({wafer,probe},index)=>({id:String(index),sheet:'S'+String(index).padStart(3,'0'),index,
    date:syntheticDate,gauge:probe,lot:String(wafer),v:1,l:1,h:2}));
  const sums={found:0,baseline:0,random:0,opened:0,total:0};
  for(const gauge of ids){
   const c={gauge,from:syntheticDate,to:syntheticDate,err:1,margin:0,drift:false};
   const result=GB.drill(rows,c),score=result.scores.find(s=>s.pct===20);
   sums.total+=result.total;
   for(const key of ['found','baseline','random','opened'])sums[key]+=score[key];
  }
  values.push(sums);
 }
 const mean=key=>values.reduce((s,v)=>s+v[key],0)/values.length;
 return {shuffles,meanFound:mean('found'),fileOrder:mean('baseline'),random:mean('random'),opportunities:mean('total'),openedAcrossFiveTargets:mean('opened'),
 minFound:Math.min(...values.map(v=>v.found)),maxFound:Math.max(...values.map(v=>v.found))};
}
if(require.main===module)console.log(JSON.stringify(experiment(),null,2));
module.exports={experiment,metadata};

