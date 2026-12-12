// Orthographic micrometer illustration. All coordinates are local to the engraving.
function instrumentArt(bore=false){
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const cylinder=(x,w,y,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.4" fill="url(#steel)"/>';
 const reticle=(x,y)=>'<path d="M'+(x-4)+' '+y+'h8m-4 -4v8"/>';
 const knurl=(x,w,y,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#knurl)"/>';
 const dim=(x,w,y)=>'<path d="M'+x+' '+y+'h'+w+'m-'+w+' -4v8m'+w+' -8v8"/>';
 const frame='M17 31H0V9Q0 5 5 5H28V34C28 96 112 96 112 34V5H148V34H144Q140 38 138 48C127 127 21 127 17 31Z';
 const inner='M22 37C29 126 127 112 134 34L118 34C113 101 32 101 27 37Z';
 return `<svg class="art" viewBox="0 0 340 160" fill="none" stroke="#fff" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <defs>
 <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8df" stop-opacity=".35"/><stop offset=".18" stop-color="#493e56"/><stop offset=".42" stop-color="#ffede6"/><stop offset=".54" stop-color="#b590ae"/><stop offset=".9" stop-color="#3c3349"/><stop offset="1" stop-color="#ffcbb8"/></linearGradient>
 <pattern id="knurl" width="5" height="6" patternUnits="userSpaceOnUse"><path d="M0 0L5 6M0 6L5 0" stroke-width=".53" opacity=".86"/></pattern>
 <pattern id="etch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0L3 3" stroke-width=".65" opacity=".85"/></pattern>
 </defs>
 <g stroke="#574558" opacity=".55" stroke-width=".75">${reticle(18,18)}${reticle(322,18)}${reticle(18,130)}${reticle(322,130)}</g>
 <g transform="translate(17 61) rotate(-11 0 0) scale(.975)">
 <g stroke="#2b182a" opacity=".62" stroke-width=".65"><path d="M-9 19H323" stroke-dasharray="12 3 2 3"/>${dim(37,50,-5)}<path d="M37 -8v23M87 -8v23M-5 5H7m-12 26H7"/><path d="M40 -7l-3 2 3 2m44 -4 3 2-3 2"/></g>
 ${bore?`<path d="M-4 3H28Q42 3 42 19T28 35H-4Z" fill="url(#steel)"/>${cylinder(10,13,-9,55)}${cylinder(13,7,-13,63)}${cylinder(35,85,13,12)}${cylinder(45,25,10,18)}${knurl(50,15,10,18)}`:
 `<path d="${frame}" fill="#29252f"/><path d="${inner}" fill="url(#etch)"/><path d="M18 31H3V8H25V32C26 101 116 101 116 34V8H145V31H138Q135 32 133 44C126 112 36 128 21 37" stroke-width=".65"/>
 <path d="M18 36C23 119 129 123 140 44" stroke-width=".7"/>
 <path d="M27 56C33 70 44 82 57 84L55 94Q31 86 27 56ZM94 80Q113 72 117 48L130 48Q125 78 96 92Z" fill="#605671" stroke-width=".8"/>
 <g transform="translate(55 83) rotate(-2)"><rect width="42" height="13" rx="3" fill="#393445"/><circle cx="4.5" cy="6.5" r="1.4"/><circle cx="37.5" cy="6.5" r="1.4"/><path d="M11 5h19m-16 3h13" stroke-width=".65"/></g>
 ${cylinder(26,11,12,14)}${cylinder(35,2,12,14)}${cylinder(87,31,12,14)}${cylinder(87,2,12,14)}
 <rect x="112" y="6" width="34" height="26" rx="3" fill="url(#steel)"/>
 <g transform="translate(122 4) rotate(-21)"><rect x="-5" y="-4" width="23" height="7" rx="3" fill="#4d445a"/><circle r="3" fill="#201a29"/><path d="M-1 -1L1 1"/></g>
 <path d="M4 11h19M4 26h19M5 28H23M94 23h16" stroke-width=".65" opacity=".8"/>`}
 ${cylinder(139,9,4,30)}${cylinder(148,59,7,24)}
 <g stroke-width=".72"><path d="M149 19h54"/>${repeat(21,i=>'<path d="M'+(151+i*2.45)+' 19v'+(i%2?-4:i%10?6:9)+'"/>')}</g>
 <g class="thimble"><path d="M195 6L216 -1H274Q277 -1 277 2V36Q277 39 274 39H216L195 32Z" fill="url(#steel)"/>
 <path d="M216 0v39m4 -39v39m46 -39v39m5 -39v39"/>
 ${knurl(223,41,0,38)}<g stroke-width=".66">${repeat(13,i=>'<path d="M196 '+(7+i*2)+'h'+(i%3?9:16)+'"/>')}</g>
 ${cylinder(277,5,7,24)}${cylinder(282,5,10,18)}${cylinder(287,18,8,22)}${knurl(289,14,8,22)}${cylinder(305,4,11,16)}
 </g><g stroke="#402538" opacity=".7" stroke-width=".6"><path d="M115 29H144M151 10h38M223 2h42M224 35h41M224 37h41"/><path d="M144 37v32m163 -37v37" stroke-dasharray="3 3"/>${dim(144,163,63)}<path d="M151 60l-7 3 7 3m149 -6 7 3-7 3"/></g>
 </g></svg>`;
}
