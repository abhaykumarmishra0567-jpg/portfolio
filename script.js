'use strict';
const byId = id => document.getElementById(id);

byId('copy').onclick = async () => {
  const email = document.querySelector('a[href^="mailto:"]');
  try {
    await navigator.clipboard.writeText(email.textContent);
    byId('notice').textContent = 'Email copied.';
  } catch {
    window.getSelection().selectAllChildren(email);
    byId('notice').textContent = 'Email selected. Use your device’s copy command.';
  }
};

// Read public repository metadata only. Keep the last complete snapshot on failure.
(() => {
  const user = 'abhaykumarmishra0567-jpg';
  const profile = 'https://github.com/' + user;
  const exclude = new Set(['portfolio', user]);
  const key = 'portfolio:github:v3:' + user, interval = 300000;
  const search = byId('search'), language = byId('language'), more = byId('more');
  const status = byId('status'), grid = byId('list');
  let limit = 6, busy = false, next = 0, saved, stale = false;

  function node(tag, text, href) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (href) { el.href = href; el.target = '_blank'; el.rel = 'noopener noreferrer'; }
    return el;
  }
  function website(r) {
    if (r.homepage) {
      try {
        const url = new URL(r.homepage);
        if (url.protocol === 'https:') return url.href;
      } catch {}
    }
    if (r.has_pages) {
      const path = r.name.toLowerCase() === user+'.github.io' ? '' : encodeURIComponent(r.name)+'/';
      return 'https://'+user+'.github.io/'+path;
    }
  }
  function row(r) {
    const item = node('div',''), info = node('div','');
    item.className = 'repo';
    info.append(node('a',r.name,profile+'/'+encodeURIComponent(r.name)));
    if (r.description) info.append(node('p',r.description));
    item.append(info);
    if (r.language) item.append(node('small',r.language));
    if (r.pushed_at) {
      const time = node('time',new Date(r.pushed_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}));
      time.dateTime = r.pushed_at;
      time.title = 'Last push';
      item.append(time);
    }
    const site = website(r);
    if (site) {
      const link = node('a','Website',site);
      link.setAttribute('aria-label',r.name+' website');
      item.append(link);
    }
    return item;
  }
  function render() {
    if (!saved) return;
    const repos = saved.items.filter(r => !exclude.has(r.name.toLowerCase()));
    const languages = [...new Set(repos.map(r=>r.language).filter(Boolean))].sort();
    const stars = repos.reduce((n,r)=>n+(r.stargazers_count||0),0);
    byId('stats').textContent = [repos.length+' public projects',languages.length+' languages',
      repos.filter(website).length+' websites',stars ? stars+' stars' : ''].filter(Boolean).join(' · ');
    const selected = language.value;
    language.textContent = '';
    language.append(new Option('All languages',''),...languages.map(l=>new Option(l,l)));
    if (languages.includes(selected)) language.value = selected;
    const query = search.value.trim().toLowerCase();
    const matches = repos.filter(r => (!language.value || r.language===language.value) &&
      [r.name,r.description,r.language].join(' ').toLowerCase().includes(query));
    grid.textContent = '';
    grid.append(...matches.slice(0,limit).map(row));
    more.hidden = matches.length <= limit;
    status.textContent = (stale ? 'Showing saved data. ' : '') + (matches.length ?
      Math.min(limit,matches.length)+' of '+matches.length+' · Sorted by latest push' : 'No matching repositories.');
  }
  search.oninput = language.onchange = () => {limit=6;render();};
  more.onclick = () => {limit+=6;render();};
  try {
    saved = JSON.parse(localStorage.getItem(key));
    if (saved) { render(); next = Math.min(Date.now()+interval,saved.time+interval) || 0; }
  } catch { saved = null; }
  async function update() {
    if (busy || document.hidden || Date.now() < next) return;
    busy = true;
    next = Date.now()+interval;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),20000);
    try {
      const repos = new Map();
      for (let page=1; ;page++) {
        const response = await fetch('https://api.github.com/users/'+user+'/repos?type=owner&sort=pushed&direction=desc&per_page=100&page='+page,
          {signal:controller.signal,credentials:'omit',cache:'no-cache'});
        if (!response.ok) {
          if (response.status === 403 || response.status === 429)
            next = Math.max(next,Number(response.headers.get('x-ratelimit-reset'))*1000 || 0);
          throw Error('GitHub unavailable');
        }
        const rows = await response.json();
        if (!Array.isArray(rows)) throw Error('Invalid response');
        for (const r of rows) {
          if (r.private || r.fork || r.archived || r.disabled || !r.name) continue;
          const {name,description,language,homepage,pushed_at,has_pages,stargazers_count} = r;
          repos.set(name,{name,description,language,homepage,pushed_at,has_pages,stargazers_count});
        }
        if (rows.length < 100) break;
      }
      saved = {time:Date.now(),items:[...repos.values()].sort((a,b)=>(Date.parse(b.pushed_at)||0)-(Date.parse(a.pushed_at)||0))};
      stale = false;
      render();
      try { localStorage.setItem(key,JSON.stringify(saved)); } catch {}
    } catch {
      stale = true;
      if (saved) render();
      else status.textContent = 'GitHub is unavailable. Use the View GitHub link above.';
    } finally { clearTimeout(timer); busy = false; }
  }
  update();
  setInterval(update,30000);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('online',update);
})();


// Draw the response surface from a sum of Gaussian functions, back to front.
function surface(angle) {
  const ctx = byId('mesh').getContext('2d');
  ctx.clearRect(0,0,1100,800);
  const c = Math.cos(angle), s = Math.sin(angle);
  const bell = (x,y) => Math.exp(-x*x-y*y);
  function point(i,j) {
    const a = (i-32)/16, b = (j-32)/16;
    const x = a*c-b*s, y = a*s+b*c;
    const z = 1.7*bell((x-.55)*1.55,(y+.45)*1.35)
      +1.05*bell((x+1.05)*1.85,(y-.15)*1.4)
      -.8*bell((x-.1)*1.6,(y-.85)*1.8);
    return [550+(a-b)*130,475+(a+b)*69-z*218,z];
  }
  ctx.lineWidth = 1.6;
  for(let j=0;j<64;j++) for(let i=0;i<64;i++) {
    const pts=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
    const z=pts[0][2], t=(z+.8)/2.5;
    ctx.beginPath();
    for(const [x,y] of pts) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fillStyle='hsl('+(182-90*t)+',40%,'+(7+18*t*t)+'%)';
    ctx.strokeStyle='hsla('+(183-106*t)+',80%,73%,'+(.28+.69*t)+')';
    ctx.fill();ctx.stroke();
  }
}
let angle=0;
surface(angle);
byId('rotate').onclick=()=>surface(angle+=Math.PI/6);

const chart=byId('plot0').getContext('2d');
for(let i=0;i<100;i++){
  const x=50+i*6.2, y=184+80*Math.sin(x/99);
  chart.fillStyle=i%3?'#79ddd0':'#bcf38e';
  chart.beginPath();chart.arc(x,y+Math.sin(i*32)*Math.cos(i*13)*65,5,0,7);chart.fill();
}
chart.beginPath();
for(let x=38;x<682;x++) chart.lineTo(x,184+80*Math.sin(x/99));
chart.lineWidth=4;chart.strokeStyle='#deffc1';chart.stroke();
const bars=byId('plot2').getContext('2d');
[1,2,3,4,5,6,7,13,9,11,15,8,12,10,14,16].forEach((v,i)=>{
  bars.fillStyle=i<7?'#ffa979':i===7||i===11?'#ffebbf':'#93583e';
  bars.fillRect(50+i*39,308-16*v,28,16*v);
});

// Calendar days use UTC, matching LeetCode submission timestamps.
function showLeetCode(data) {
  if (!data || !['All','Easy','Medium','Hard'].every(k=>Number.isInteger(data[k]) && data[k]>=0)
      || data.All!==data.Easy+data.Medium+data.Hard || !Number.isFinite(data.updated)) return;
  const stamp = new Date(data.updated*1000);
  const day = 86400, last = Math.floor(data.updated/day)*day;
  const calendar = data.calendar || {};
  const totals = byId('lcTotals'), graph = byId('lcGraph');
  function metric(label,value) {
    const box=document.createElement('div'), dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=label;
    dd.textContent=value;
    box.append(dt,dd);
    totals.append(box);
  }
  metric('Solved',data.All);
  for (const key of ['Easy','Medium','Hard']) metric(key,data[key]);
  if (data.rank>0) metric('Global rank','#'+Number(data.rank).toLocaleString('en-US'));
  let streak=0, end=calendar[last]>0 ? last : last-day;
  while(calendar[end-streak*day]>0 && streak<366) streak++;
  const count=streak+(streak>=364 ? '+' : '');
  metric('Submission streak',count+(streak===1?' day':' days'));
  let active=0;
  for(let i=363;i>=0;i--){
    const time=last-i*day, n=Number(calendar[time]||0);
    const cell=document.createElement('span');
    cell.title=new Date(time*1000).toISOString().slice(0,10)+' · '+n+' submissions';
    if(n>0) active++;
    cell.className=n>=10?'high':n>=4?'mid':n>0?'low':'';
    graph.append(cell);
  }
  const summary=active+' active days in 52 weeks';
  graph.setAttribute('aria-label',summary+' by submission date');
  byId('lcNote').textContent=summary+' · Brighter squares indicate more submissions · Updated '+stamp.toISOString().slice(0,10)+' UTC';
  byId('lcData').hidden=false;
}
fetch('assets/leetcode.json',{cache:'no-cache'})
  .then(response=>response.ok ? response.json() : null)
  .then(showLeetCode)
  .catch(()=>{}); // The profile link remains usable without a snapshot.
