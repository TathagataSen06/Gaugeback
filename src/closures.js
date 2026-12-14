// Deterministic training fixture. All limits, IDs and records are invented.
const closures = (() => {
  const engine = typeof module === 'object' && module.exports ? require('./engine') : GB;
  const compare = typeof module === 'object' && module.exports ? require('./compare') : comparison;
  const gauge = 'MC-07';
  const sheet = 'QC-18';
  const settings = {gauge, from:'2026-11-02', to:'2026-11-05', err:25000, margin:2000, drift:true};
  const lows = new Map([[3,27968],[12,27970],[25,27963],[42,27974],[49,27966],[52,27972]]);
  const values = Array.from({length:120}, (_,i) => {
    const n = i+1, lot = Math.floor(i/30);
    const missing = n>=49 && n<=54;
    const measured = lows.get(n) ?? (27980 + ((n*17+lot*3)%61));
    return ['C'+String(n).padStart(3,'0'),'2026-11-0'+(lot+2),'Lot '+('ABCD'[lot]),
      missing?'':lot===3?'MC-11':gauge, missing?sheet:'QC-'+(10+Math.floor(i/6)),(measured/1000).toFixed(3),'27.950','28.050'];
  });
  const csv = engine.csv([engine.columns,...values]);
  const rows = engine.parseCSV(csv);
  const evidence = {sheet,gauge,note:'Synthetic register entry for the six checks on QC-18',time:'2026-11-06T09:00:00.000Z'};
  const before = engine.replay(rows,settings);
  const after = engine.replay(rows,settings,engine.history([evidence],rows));
  const archiveFlags = new Set(['C003','C012','C025','C042','C049','C053']);
  const archive = engine.csv([['id','review'],...values.slice(0,90).map(([id])=>[id,archiveFlags.has(id)?'flag':'unchanged'])]);
  const result = compare.run(after,compare.read(archive));
  return {csv,rows,settings,archive,before,after,result,evidence,values};
})();
if(typeof module==='object' && module.exports) module.exports=closures;
