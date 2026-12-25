// Mobile navigation
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');
menuToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navLinks.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

// Small typing effect for the hero role.
const roleElement = document.getElementById('typedRole');
const roles = ['code', 'AI & ML', 'creative ideas', 'technology'];
let roleIndex = 0, charIndex = 0, deleting = false;
function typeRole() {
  const word = roles[roleIndex];
  roleElement.textContent = word.slice(0, charIndex);
  if (!deleting && charIndex < word.length) charIndex++;
  else if (deleting && charIndex > 0) charIndex--;
  else if (!deleting) { deleting = true; setTimeout(typeRole, 1050); return; }
  else { deleting = false; roleIndex = (roleIndex + 1) % roles.length; }
  setTimeout(typeRole, deleting ? 55 : 95);
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) typeRole();

// Reveal sections as they enter the viewport.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

// Scroll progress and footer year.
const progress = document.getElementById('scrollProgress');
window.addEventListener('scroll', () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0}%`;
}, { passive: true });
document.getElementById('year').textContent = new Date().getFullYear();

// Copy contact email after the placeholder is replaced.
const copyButton = document.getElementById('copyEmail');
const toast = document.getElementById('toast');
copyButton.addEventListener('click', async () => {
  const email = copyButton.dataset.email;
  if (email.includes('YOUR_EMAIL')) {
    toast.textContent = 'Add your email in index.html first.';
  } else {
    try {
      await navigator.clipboard.writeText(email);
      toast.textContent = 'Email address copied!';
    } catch {
      toast.textContent = `Email: ${email}`;
    }
  }
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2300);
});


// Public repository feed below the hand-picked projects. No credentials required.
(() => {
  const selected = document.querySelector('#projects .projects-grid');
  if (!selected) return;
  const user = 'abhaykumarmishra0567-jpg';
  const profile = 'https://github.com/' + user;
  const exclude = new Set(['portfolio', user]);
  const feed = document.createElement('section');
  feed.setAttribute('aria-labelledby', 'github-heading');
  feed.style.marginTop = '48px';
  feed.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:18px">
      <h3 id="github-heading">Latest on <span class="gradient-text">GitHub</span></h3>
      <a style="color:var(--cyan)" href="${profile}?tab=repositories" target="_blank" rel="noopener">All repositories ↗</a>
    </div>
    <div class="projects-grid"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:18px">
      <small role="status" style="color:var(--muted)">Loading projects…</small>
      <button type="button" style="background:var(--panel);color:var(--cyan);border:1px solid var(--line);border-radius:8px;padding:10px 16px;cursor:pointer" hidden>Show more</button>
    </div>`;
  selected.after(feed);
  const grid = feed.querySelector('.projects-grid');
  const status = feed.querySelector('small');
  const more = feed.querySelector('button');
  const key = 'portfolio:github:v2:' + user, interval = 300000;
  let limit = 6, busy = false, next = 0, saved;
  function node(tag, text, href) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (href) { el.href = href; el.target = '_blank'; el.rel = 'noopener noreferrer'; }
    return el;
  }
  function render() {
    const list = saved.items.filter(r => !exclude.has(r.name.toLowerCase()));
    const cards = list.slice(0,limit).map(r => {
      const card = node('article',''), links = node('div','');
      card.className = 'project-card project-info';
      card.style.overflowWrap = 'anywhere';
      links.style.cssText = 'display:flex;gap:20px;flex-wrap:wrap;color:var(--cyan);font-size:14px;font-weight:700';
      links.append(node('a','View code ↗',profile + '/' + encodeURIComponent(r.name)));
      try {
        const url = new URL(r.homepage);
        if (url.protocol === 'https:') links.append(node('a','Website ↗',url.href));
      } catch {}
      const date = new Date(r.pushed_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
      const meta = node('div','');
      meta.className = 'project-topline';
      meta.append(node('span',r.language || 'Repository'),node('span',r.pushed_at ? 'Pushed ' + date : 'New'));
      card.append(meta,
        node('h3',r.name.replace(/[-_]+/g,' ')),node('p',r.description || ''),links);
      return card;
    });
    grid.replaceChildren(...cards);
    more.hidden = list.length <= limit;
    status.textContent = list.length ? cards.length + ' of ' + list.length + ' projects' : 'No public projects to show yet.';
  }
  more.onclick = () => { limit += 6; render(); };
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
          const {name,description,language,homepage,pushed_at} = r;
          repos.set(name,{name,description,language,homepage,pushed_at});
        }
        if (rows.length < 100) break;
      }
      saved = {time:Date.now(),items:[...repos.values()].sort((a,b)=>(Date.parse(b.pushed_at)||0)-(Date.parse(a.pushed_at)||0))};
      render();
      try { localStorage.setItem(key,JSON.stringify(saved)); } catch {}
    } catch {
      status.textContent = saved ? 'Showing saved projects. GitHub refresh failed.' : 'Projects unavailable. Visit All repositories above.';
    } finally { clearTimeout(timer); busy = false; }
  }
  update();
  setInterval(update,30000);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('online',update);
})();
