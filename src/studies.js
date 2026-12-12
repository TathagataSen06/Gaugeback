// Public studies are isolated from imported cases. No implied date, gauge or lot.
const studies=((core,source)=>{
 const calibration={intercept:0.2357,slope:0.9870,sd:0.06203,t:2.497575};
 const {intercept,slope,sd,t}=calibration,limit=sd*t/slope;
 function optics(){
   return source.optics.rows.map(([day,pos,x,y],i)=>{
     const value=(Number(y)-intercept)/slope-Number(x);
     return {row:i+1,day:+day,pos,x,y,value,hit:Math.abs(value)>limit}
   });
 }
 // Original diameters are recorded to 0.0001 inch, equal to 2,540 nm.
 const inchToNm=s=>{if(!/^0\.\d{1,4}$/.test(s))throw Error('Unexpected pin units');return Number(s.slice(2).padEnd(4,'0'))*2540};
 const lower=inchToNm('0.122'),upper=inchToNm('0.128');
 function pins(error=0){
   if(!Number.isInteger(error)||Math.abs(error)>50)throw Error('Use whole micrometres between −50 and +50.');
   const [a,b]=core.band({err:error*1000,margin:0,drift:false});
   return source.pins.rows.map(([machine,day,period,sample,inches],i)=>{
      const v=inchToNm(inches),outside=v<lower||v>upper;
      const range=outside?null:core.interval({v,l:lower,h:upper},a,b);
      return {row:i+1,machine,day,period,sample,inches,v,adjusted:range?.min??null,status:outside?'outside':range.hit?'cross':'inside'};
   });
 }
 function probes(){
   const keys=source.probes.rows.map(row=>row.slice(0,5).join('/'));
   const counts=new Map();for(const k of keys)counts.set(k,(counts.get(k)||0)+1);
   return source.probes.rows.map(([run,wafer,probe,month,day,operator,temp,avg,sd],i)=>({
     row:i+1,run,wafer,probe,month,day,operator,temp,avg,sd,key:keys[i],shared:counts.get(keys[i])>1
   }));
 }
 function raw(k){const d=source[k];return [d.fields,...d.rows].map(row=>row.join(',')).join('\n')+'\n'}
 function results(k,error=0){
   const {fields,rows}=source[k];let headers,derived;
   if(k==='pins'){
     headers=['diameter_mm','published_lower_mm','published_upper_mm','simulated_signed_reading_error_um','simulated_mm','result'];
     derived=pins(error).map(r=>[core.mm(r.v),core.mm(lower),core.mm(upper),error,r.adjusted===null?'':core.mm(r.adjusted),{outside:'original_outside_limits',cross:'simulated_crossing',inside:'still_inside'}[r.status]])
   }else if(k==='optics'){
     headers=['residual_um','limit_plus_minus_um','control_check'];
     derived=optics().map(r=>[r.value.toFixed(8),limit.toFixed(8),r.hit?'outside_control':'inside_control'])
   }else if(k==='probes'){
     headers=['shared_run_wafer_probe_month_day'];
     derived=probes().map(r=>[r.shared?'yes':'no'])
   }else throw Error('Unknown study');
   return core.csv([['source_file','source_record',...fields,...headers],...rows.map((row,i)=>[source[k].file,i+1,...row,...derived[i]])]);
 }
 return {source,limit,optics,pins,probes,lower,upper,raw,results};
})(typeof module==='object'?require('./engine.js'):GB,typeof module==='object'?require('./nist.json'):publicRecords);
if(typeof module==='object')module.exports=studies;
