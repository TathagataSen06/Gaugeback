// These additions are only for the hosted UI. Keep the offline file self-contained.
const assert = require('node:assert/strict');
function tools(study) {
  return '<div class="server-tools"><button type="button" data-server-check="'+study+'">Check on server</button>'+
    '<a href="/feedback.html?study='+study+'" target="_blank" rel="noopener noreferrer">Talk about this example ↗</a>'+
    '<span role="status" class="server-result"></span></div>';
}
module.exports=function attach(name,s){
  if(name==='index.html'||name==='workspace.html'){
    s=s.replace('</head>','<link rel="stylesheet" href="/check.css"><script defer src="/check.js"></script></head>');
  }
  if(name==='index.html'){
    s=s.replace('<button class="pill" data-tour><i data-icon="play"></i>Try the demo</button>', '<a class="pill" href="/demo.html"><i data-icon="play"></i>Watch the 90s demo</a>');
    s=s.replace('<a href="#faq">FAQ</a>','<a href="/feedback.html">Give feedback</a>')
      .replace('<a href="./workspace.html?open=method">Review guide</a>','<a href="#faq">FAQ</a><a href="/feedback.html">Request a conversation</a>');
    s=s.replace('Public NIST datasets</a>', 'Public NIST datasets</a><a href="/teams.html"><i data-icon="list"></i>Company workspace</a>');
    assert(s.includes('Give feedback')&&s.includes('Company workspace'));
  }
  if(name==='home.js'){
    s=s.replace('<div class="step-nav"><button class="text-btn" data-close>Close demo', tools('shafts')+'<div class="step-nav"><button class="text-btn" data-close>Close demo');
    assert(s.includes('data-server-check="shafts"'));
  }
  if(name==='workspace.html'){
    const hook='<div id="nResult" role="status"></div>';
    assert(s.includes(hook));
    s=s.replace(hook,()=>hook+tools('$'+'{key}'));
    const practice='<div class="pilot-stats">';
    const specific='<h3>$'+'{msg}</h3>';
    assert(s.includes(specific)&&s.includes(practice));
    s=s.replace(specific,()=>specific+'$'+'{practice?\''+tools('comparison')+'\':\'\'}');
  }
  return s;
};
