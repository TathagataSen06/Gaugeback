// Only allow predefined sample and tool controls from links on the landing page.
(()=>{
 const params = new URLSearchParams(location.search);
 const legacy=params.get('case')!=='caps'&&(params.has('days')||params.get('example')==='linked');
 if(legacy)load(sampleData.demo,'Shaft diameters');
 const error = Number(params.get('offset'));
 if(params.has('offset')&&Number.isInteger(error)&&Math.abs(error)<=50)c.err=error*1000;
 const period=Number(params.get('days'));
 if(legacy&&[7,14].includes(period))c.from='2026-11-'+String(21-period).padStart(2,'0');
 if(!legacy&&params.get('span')==='3')c.from='2026-11-03';
 if(!legacy&&params.get('span')==='2')c.to='2026-11-03';
 if(params.get('example')==='linked'){
   events=legacy?[{sheet:'TR-889',gauge:'MX-204',note:'Synthetic exercise – simulated link',time:new Date().toISOString()}]:[{...closures.evidence}];
   links=GB.history(events,rows);
 }
 render();
 const open=params.get('open');
 if(!legacy&&open==='closureCompare'&&params.get('example')==='linked')runAction('closureCompare',{dataset:{}});
 if(['verify','profiles','optics','pins','probes','tryimport','import','offline','method','export','queue','fleet','records','compare','practice','control'].includes(open))runAction(open,{dataset:{}});
 if(['flag','gap','stable','visible'].includes(open))runAction('filter',{dataset:{key:open}});
 $('.btn-home').addEventListener('click',e=>{
   if(dirty&&!e.metaKey&&!e.ctrlKey&&!confirm('Leave this review? Save the case under Export report first if you need to keep your changes.'))e.preventDefault()
 });
})();
