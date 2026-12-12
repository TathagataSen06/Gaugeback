// No dependencies. Node 18+. Run without arguments for help.
if(require.main===module){
 const fs=require('node:fs');
 try{
  const [file,gauge,err,margin,from,to,mode]=process.argv.slice(2);
  if(!file||!gauge||![err,margin].every(x=>typeof x==='string'&&/^[+-]?\d+(\.\d{1,3})?$/.test(x))||!['constant','drift',undefined].includes(mode))throw Error('Usage: node gaugeback.cjs file.csv GAUGE error_um margin_um [YYYY-MM-DD YYYY-MM-DD [constant|drift]] > results.csv');
  const rows=GB.parseCSV(fs.readFileSync(file,'utf8')),dates=GB.dates(rows);
  const c={gauge,err:Math.round(+err*1000),margin:Math.round(+margin*1000),from:from||dates.from,to:to||dates.to,drift:mode!=='constant'};
  const r=GB.replay(rows,c);
  console.error(JSON.stringify({settings:c,unit:'nm',counts:r.counts,queue:r.tasks.map(t=>({sheet:t.id,unlinked:t.rows.length,possibleFlags:t.hits})),fleet:GB.fleet(rows,c).map(g=>({id:g.gauge,linked:g.n,flags:g.flag}))},null,2));
  process.stdout.write(GB.output(r,c)+'\n')
 }catch(e){console.error(e.message);process.exitCode=1}
}
