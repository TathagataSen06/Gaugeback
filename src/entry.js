// Only allow predefined sample and tool controls from links on the landing page.
(()=>{
 const params = new URLSearchParams(location.search);
 const error = Number(params.get('offset'));
 if(params.has('offset')&&Number.isInteger(error)&&Math.abs(error)<=50)c.err=error*1000;
 const period = Number(params.get('days'));
 if([7,14].includes(period))c.from='2026-11-'+String(21-period).padStart(2,'0');
 if(params.get('example')==='linked'){
   events=[{sheet:'TR-889',gauge:'MX-204',note:'Synthetic exercise – simulated link',time:new Date().toISOString()}];
   links=GB.history(events,rows);
 }
 render();
 const open=params.get('open');
 if(open==='closures')runAction('closures',{dataset:{}});
 if(['optics','pins','probes','tryimport','import','offline','method','export','queue','fleet','records','compare','practice','control'].includes(open))runAction(open,{dataset:{}});
 if(['flag','gap','stable','visible'].includes(open))runAction('filter',{dataset:{key:open}});
 $('.btn-home').addEventListener('click',e=>{
   if(dirty&&!e.metaKey&&!e.ctrlKey&&!confirm('Leave this review? Save the case under Export report first if you need to keep your changes.'))e.preventDefault()
 });
})();
