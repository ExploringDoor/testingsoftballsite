/* ============================================================
   DVSL · THE LEAGUE HERALD  —  app.js
   Shared helpers loaded on every page.
   All data comes from data.json via loadData().
   ============================================================ */

// ── GLOBAL DATA ───────────────────────────────────────────
let D = null;

async function loadData() {
  const r = await fetch('data.json');
  D = await r.json();
  return D;
}

// ── TINY HELPERS ─────────────────────────────────────────
const $    = id => document.getElementById(id);
const avg  = v  => (+v).toFixed(3).replace(/^0\./, '.');
const ini  = n  => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
const team = id => D.teams.find(t => t.id    === id);
const byShort = s  => D.teams.find(t => t.short === s);

// ── CURSOR ───────────────────────────────────────────────
function initCursor() {
  const c = $('cur'), d = $('cur-dot');
  if (!c || !d) return;
  document.addEventListener('mousemove', e => {
    c.style.left = e.clientX + 'px';
    c.style.top  = e.clientY + 'px';
    d.style.left = e.clientX + 'px';
    d.style.top  = e.clientY + 'px';
  });
  document.addEventListener('mousedown', e => {
    const b = document.createElement('div');
    b.className = 'burst';
    b.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 600);
    c.style.transform = 'scale(0.65)';
    setTimeout(() => c.style.transform = '', 120);
  });
}

// ── MASTHEAD DATE ─────────────────────────────────────────
function initDate() {
  const el = $('mast-date');
  if (el) el.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  }).toUpperCase();
}

// ── NAV ──────────────────────────────────────────────────
const NAV = [
  { label: 'HOME',     href: 'index.html'    },
  { label: 'SCORES',   href: 'scores.html'   },
  { label: 'ROSTER',   href: 'roster.html'   },
  { label: 'RECAPS',   href: 'recaps.html'   },
  { label: 'HISTORY',  href: 'history.html'  },
  { label: 'FIELDS',   href: 'fields.html'   },
  { label: 'PLAYOFFS', href: 'playoffs.html' },
];

function initNav() {
  const cur = location.pathname.split('/').pop() || 'index.html';
  const nav = $('main-nav'), mob = $('mob-menu');
  if (nav) nav.innerHTML = NAV.map(l =>
    `<a href="${l.href}"${l.href === cur ? ' class="active"' : ''}>${l.label}</a>`
  ).join('');
  if (mob) mob.innerHTML = NAV.map(l => `<a href="${l.href}">${l.label}</a>`).join('');
  const hbg = $('hbg');
  if (hbg && mob) hbg.onclick = () => { hbg.classList.toggle('open'); mob.classList.toggle('open'); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); if (hbg) hbg.classList.remove('open'); if (mob) mob.classList.remove('open'); } });
}

// ── LIVE INDICATOR ───────────────────────────────────────
function initLive() {
  const el = $('mast-live');
  if (!el) return;
  const check = () => {
    const d = new Date(), day = d.getDay(), h = d.getHours();
    el.classList.toggle('on', [1,2,3,4].includes(day) && h >= 18 && h < 22);
  };
  check();
  setInterval(check, 60000);
}

// ── WIRE TICKER ──────────────────────────────────────────
function buildWire() {
  const el = $('wire-track');
  if (!el || !D) return;
  const items = [
    `<span class="wi"><b>NEXT GAME</b> <span class="wi-sep">·</span> ${D.nextGame.away} VS ${D.nextGame.home} <b>${D.nextGame.date} · ${D.nextGame.time}</b></span>`,
    ...[...D.players].sort((a,b)=>b.avg-a.avg).slice(0,3).map(p =>
      `<span class="wi"><b>AVG LDR</b> <span class="wi-sep">·</span> ${p.name.split(' ')[1]?.toUpperCase() || p.name} <b>${avg(p.avg)}</b></span>`),
    ...[...D.players].sort((a,b)=>b.hr-a.hr).slice(0,2).map(p =>
      `<span class="wi"><b>HR LDR</b> <span class="wi-sep">·</span> ${p.name.split(' ')[1]?.toUpperCase() || p.name} <b>${p.hr} HR</b></span>`),
    ...D.history.slice(0,3).map(h =>
      `<span class="wi"><b>${h.yr} CHAMP</b> <span class="wi-sep">·</span> ${h.champ.toUpperCase()} <b>${h.rec}</b></span>`),
    ...D.teams.filter(t=>t.streak.startsWith('W')).map(t =>
      `<span class="wi"><b>${t.short}</b> <span class="wi-sep">·</span> ON A <b>${t.streak}</b></span>`),
  ];
  const html = items.join('');
  el.innerHTML = html + html; // doubled for seamless loop
}

// ── COUNTDOWN ────────────────────────────────────────────
let _cdPrev = {};
function startCountdown() {
  const target = new Date(`${D.nextGame.date} ${D.nextGame.time}`).getTime();
  const tick = () => {
    const diff = target - Date.now();
    if (diff < 0) return;
    const parts = {
      D: Math.floor(diff / 86400000),
      H: Math.floor(diff % 86400000 / 3600000),
      M: Math.floor(diff % 3600000 / 60000),
      S: Math.floor(diff % 60000 / 1000),
    };
    for (const [u, v] of Object.entries(parts)) {
      const s = String(v).padStart(2, '0');
      const el = $('cd-' + u);
      if (!el) continue;
      if (s !== _cdPrev[u]) {
        el.textContent = s;
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
        _cdPrev[u] = s;
      }
    }
    setTimeout(tick, 1000);
  };
  tick();
}

// ── WEATHER ──────────────────────────────────────────────
function loadWeather() {
  const { lat, lon } = D.nextGame;
  const icons = { 0:'☀️',1:'🌤️',2:'⛅',3:'☁️',45:'🌫️',51:'🌦️',61:'🌧️',71:'🌨️',80:'🌦️',95:'⛈️' };
  const descs = { 0:'CLEAR',1:'MOSTLY CLR',2:'PARTLY CLOUDY',3:'OVERCAST',45:'FOGGY',51:'DRIZZLE',61:'RAIN',71:'SNOW',80:'SHOWERS',95:'STORM' };
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weathercode,windspeed_10m&temperature_unit=fahrenheit&windspeed_unit=mph`)
    .then(r => r.json())
    .then(d => {
      const c = d.current, code = Math.floor(c.weathercode / 10) * 10;
      if ($('wx-icon')) $('wx-icon').textContent = icons[c.weathercode] || icons[code] || '⛅';
      if ($('wx-temp')) $('wx-temp').textContent = Math.round(c.temperature_2m) + '°F';
      if ($('wx-desc')) $('wx-desc').textContent = (descs[c.weathercode] || descs[code] || 'VARIABLE') + ' · ' + Math.round(c.windspeed_10m) + ' MPH';
    })
    .catch(() => {
      if ($('wx-temp')) $('wx-temp').textContent = '—';
      if ($('wx-desc')) $('wx-desc').textContent = 'NO FORECAST AVAILABLE';
    });
}

// ── SCROLL REVEAL ─────────────────────────────────────────
function initReveal() {
  const io = new IntersectionObserver(entries =>
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
    { threshold: 0.06 }
  );
  document.querySelectorAll('.reveal:not(.in)').forEach(el => io.observe(el));
}

// ── MODAL ─────────────────────────────────────────────────
function openModal(title, html) {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal-bg').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(e) {
  if (e && e.target !== $('modal-bg')) return;
  _closeModal();
}
function _closeModal() {
  const bg = $('modal-bg');
  if (bg) bg.classList.remove('open');
  document.body.style.overflow = '';
}

// ── PLAYER MODAL ──────────────────────────────────────────
function showPlayer(pid) {
  const p = D.players.find(x => x.id === pid);
  if (!p) return;
  const t = team(p.team), c = t?.color || '#B22222';
  openModal(`${p.name.toUpperCase()} · ${t?.name || ''} · #${p.num}`, `
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;flex-wrap:wrap">
      <div style="width:58px;height:58px;border-radius:50%;border:2px solid ${c};display:flex;align-items:center;justify-content:center;font-family:'Oswald',sans-serif;font-size:18px;font-weight:700;color:${c};flex-shrink:0">${ini(p.name)}</div>
      <div>
        <div style="font-family:'Playfair Display',serif;font-weight:900;font-size:clamp(18px,3vw,26px);margin-bottom:6px">${p.name}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span style="font-family:'IBM Plex Mono',monospace;font-size:9px;padding:3px 8px;border:1px solid rgba(15,13,10,.15)">#${p.num} · ${p.pos}</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:9px;padding:3px 8px;border:1px solid ${c};color:${c}">${t?.name || ''}</span>
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);border:1px solid rgba(15,13,10,.15);margin-bottom:20px">
      ${[['AVG',avg(p.avg)],['HR',p.hr],['RBI',p.rbi],['H',p.h],['AB',p.ab],['R',p.r],['BB',p.bb],['SLG',avg(p.slg)]]
        .map(([l,v],i) => `<div style="padding:10px;text-align:center;${i%4<3?'border-right:1px solid rgba(15,13,10,.15)':''}${i>=4?';border-top:1px solid rgba(15,13,10,.15)':''}">
          <div style="font-family:'Oswald',sans-serif;font-size:20px;font-weight:700;color:${c}">${v}</div>
          <div style="font-family:'IBM Plex Mono',monospace;font-size:8px;letter-spacing:.1em;color:#6B6560;margin-top:2px">${l}</div>
        </div>`).join('')}
    </div>
    ${radarSVG(p)}
    <div style="font-family:'Oswald',sans-serif;font-size:10px;font-weight:700;letter-spacing:.14em;color:#B22222;margin:16px 0 8px">GAME LOG</div>
    <table style="width:100%;border-collapse:collapse;border:1px solid rgba(15,13,10,.15)">
      <thead><tr style="background:#EDE7CF">
        ${['OPP','AB','H','HR','RBI','R','RESULT'].map(h =>
          `<th style="font-family:'IBM Plex Mono',monospace;font-size:9px;letter-spacing:.1em;color:#6B6560;padding:7px 10px;text-align:left;border-bottom:1px solid rgba(15,13,10,.15);font-weight:700">${h}</th>`
        ).join('')}
      </tr></thead>
      <tbody>${p.log.map((g,j)=>`
        <tr style="background:${j%2?'#F2EDD7':'#EDE7CF'}">
          <td style="padding:7px 10px;font-family:'IBM Plex Mono',monospace;font-size:11px">${g.opp}</td>
          <td style="padding:7px 10px;font-family:'Oswald',sans-serif;font-size:13px;font-weight:600;text-align:center">${g.ab}</td>
          <td style="padding:7px 10px;font-family:'Oswald',sans-serif;font-size:13px;font-weight:600;text-align:center">${g.h}</td>
          <td style="padding:7px 10px;font-family:'Oswald',sans-serif;font-size:13px;font-weight:600;text-align:center">${g.hr||'—'}</td>
          <td style="padding:7px 10px;font-family:'Oswald',sans-serif;font-size:13px;font-weight:600;text-align:center">${g.rbi}</td>
          <td style="padding:7px 10px;font-family:'Oswald',sans-serif;font-size:13px;font-weight:600;text-align:center">${g.r}</td>
          <td style="padding:7px 10px">
            <span style="font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:700;padding:2px 7px;background:${g.res==='W'?'rgba(26,74,26,.12)':'rgba(178,34,34,.12)'};color:${g.res==='W'?'#1A4A1A':'#B22222'};border:1px solid ${g.res==='W'?'rgba(26,74,26,.25)':'rgba(178,34,34,.25)'}">${g.res}</span>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  `);
}

// ── TEAM MODAL ────────────────────────────────────────────
function showTeam(tid) {
  const t = team(tid);
  if (!t) return;
  const roster = D.players.filter(p => p.team === tid).sort((a,b)=>b.avg-a.avg);
  openModal(`${t.name.toUpperCase()} — ${t.div} Division`, `
    <div style="display:flex;align-items:center;gap:20px;margin-bottom:20px;flex-wrap:wrap">
      <div style="font-family:'Oswald',sans-serif;font-size:56px;font-weight:900;color:${t.color};line-height:1">${t.short}</div>
      <div>
        <div style="font-family:'Playfair Display',serif;font-weight:700;font-size:22px;margin-bottom:6px">${t.name}</div>
        <div style="display:flex;gap:14px;flex-wrap:wrap">
          <span style="font-family:'IBM Plex Mono',monospace;font-size:11px"><b>${t.w}</b>W–<b>${t.l}</b>L</span>
          <span style="font-family:'Oswald',sans-serif;font-size:15px;font-weight:700;color:${t.color}">${avg(t.pct)} PCT</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:${t.streak[0]==='W'?'#1A4A1A':'#B22222'}">${t.streak}</span>
        </div>
      </div>
    </div>
    <div style="font-family:'Oswald',sans-serif;font-size:10px;font-weight:700;letter-spacing:.14em;color:#B22222;margin-bottom:8px">ROSTER</div>
    ${roster.map(p=>`
      <div onclick="_closeModal();setTimeout(()=>showPlayer('${p.id}'),120)"
           style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(15,13,10,.12);cursor:none;transition:background .12s,padding-left .15s"
           onmouseenter="this.style.background='rgba(178,34,34,.08)';this.style.paddingLeft='8px'"
           onmouseleave="this.style.background='';this.style.paddingLeft='0'">
        <span style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#6B6560;width:24px">#${p.num}</span>
        <span style="font-family:'Playfair Display',serif;font-weight:700;font-size:14px;flex:1">${p.name}</span>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:9px;color:#6B6560;width:24px">${p.pos}</span>
        <span style="font-family:'Oswald',sans-serif;font-size:16px;font-weight:700;color:${t.color}">${avg(p.avg)}</span>
      </div>`).join('')}
  `);
}

// ── RADAR SVG ─────────────────────────────────────────────
function radarSVG(p) {
  const cx=90,cy=90,r=60,n=6;
  const maxes = {
    avg: Math.max(...D.players.map(x=>x.avg)),
    hr:  Math.max(...D.players.map(x=>x.hr)),
    rbi: Math.max(...D.players.map(x=>x.rbi)),
    bb:  Math.max(...D.players.map(x=>x.bb)),
    runs:Math.max(...D.players.map(x=>x.r)),
    slg: Math.max(...D.players.map(x=>x.slg)),
  };
  const vals  = [p.avg/maxes.avg, p.hr/maxes.hr, p.rbi/maxes.rbi, p.bb/maxes.bb, p.r/maxes.runs, p.slg/maxes.slg];
  const lbls  = ['AVG','HR','RBI','BB','R','SLG'];
  const pt = (i,m) => {
    const a = (i/n)*Math.PI*2 - Math.PI/2;
    return { x: cx+Math.cos(a)*r*m, y: cy+Math.sin(a)*r*m };
  };
  const c = team(p.team)?.color || '#B22222';
  let s = `<div style="text-align:center;margin:10px 0"><svg width="180" height="180" viewBox="0 0 180 180">`;
  [.25,.5,.75,1].forEach(m => {
    const pts = Array.from({length:n},(_,i)=>pt(i,m));
    s += `<polygon points="${pts.map(p2=>`${p2.x},${p2.y}`).join(' ')}" fill="none" stroke="rgba(15,13,10,.07)" stroke-width="1"/>`;
  });
  for (let i=0;i<n;i++) {
    const p2=pt(i,1);
    s += `<line x1="${cx}" y1="${cy}" x2="${p2.x}" y2="${p2.y}" stroke="rgba(15,13,10,.09)" stroke-width="1"/>`;
  }
  const dataPts = vals.map((_,i)=>pt(i,vals[i]));
  s += `<polygon points="${dataPts.map(p2=>`${p2.x},${p2.y}`).join(' ')}" fill="${c}" fill-opacity=".15" stroke="${c}" stroke-width="1.5"/>`;
  dataPts.forEach(p2 => { s += `<circle cx="${p2.x}" cy="${p2.y}" r="3" fill="${c}"/>`; });
  lbls.forEach((l,i) => {
    const lp=pt(i,1.28);
    s += `<text x="${lp.x}" y="${lp.y+3}" text-anchor="middle" font-family="IBM Plex Mono" font-size="7" fill="rgba(15,13,10,.45)" letter-spacing=".08em">${l}</text>`;
  });
  s += `</svg></div>`;
  return s;
}

// ── SCORE CARD HTML ────────────────────────────────────────
function scoreCard(g, isNext) {
  const at = byShort(g.away), ht = byShort(g.home);
  const dp = g.date.split(' ');
  let res = '', back = '';
  if (g.done) {
    const aw = g.as > g.hs;
    res  = `<div class="sc-res"><div class="sc-score">${g.as}–${g.hs}</div><span class="bdg ${aw?'bdg-w':'bdg-l'}" style="margin-top:4px">${aw?'AWAY W':'HOME W'}</span></div>`;
    back = `<div class="sc-back-score">${g.as}–${g.hs}</div><div class="sc-back-detail">Winner: <b>${aw?g.away:g.home}</b><br>${g.date} · ${g.time}<br>${g.field}<br><span style="opacity:.4">${g.addr}</span></div>`;
  } else if (isNext) {
    res  = `<div class="sc-res"><span class="bdg bdg-next" style="margin-top:4px">▶ NEXT</span></div>`;
    back = `<div class="sc-back-score" style="font-size:20px">UPCOMING</div><div class="sc-back-detail">${g.date} · ${g.time}<br>${g.field}<br><span style="opacity:.4">${g.addr}</span></div>`;
  } else {
    res  = `<div class="sc-res"><span class="bdg bdg-up" style="margin-top:4px">TBD</span></div>`;
    back = `<div class="sc-back-score" style="font-size:20px">TBD</div><div class="sc-back-detail">${g.date} · ${g.time}<br>${g.field}</div>`;
  }
  return `<div class="sc-wrap" onclick="this.querySelector('.sc-inner').classList.toggle('flip')">
    <div class="sc-inner">
      <div class="sc-front${isNext?' upcoming':''}">
        <div class="sc-date">
          <div class="sc-day">${g.day}</div>
          <div class="sc-dn">${dp[1]||g.date}</div>
          <div class="sc-mo">${dp[0]||''}</div>
        </div>
        <div class="sc-match">
          <div class="sc-teams">
            <span style="color:${at?.color||'inherit'}">${g.away}</span>
            <span class="sc-vs">vs</span>
            <span style="color:${ht?.color||'inherit'}">${g.home}</span>
          </div>
          <div class="sc-field">📍 ${g.field} · ${g.time}</div>
        </div>
        ${res}
        <div class="flip-hint">CLICK TO FLIP</div>
      </div>
      <div class="sc-back">${back}</div>
    </div>
  </div>`;
}

// ── WIRE FEED TYPER ───────────────────────────────────────
const WF_MSGS = [
  '> LEAGUE DISPATCH — WEEK 7 FINAL',
  '> SHIR AMI LEAD EAST: 9-5 (.643)',
  '> CARLOS RIVERA: 11 HR — LEAGUE LEADER',
  '> NEXT: GOLD vs TBIR — JUN 5 · 7:00 PM',
  '> MONDAUK 4 · 1451 DILLON RD AMBLER PA',
  '> PLAYOFF PICTURE TAKING SHAPE',
];
let _wfL = 0, _wfC = 0;
function runWireFeed() {
  const box = $('wire-feed');
  if (!box) return;
  if (_wfL >= WF_MSGS.length) { _wfL = 0; box.innerHTML = ''; return setTimeout(runWireFeed, 2000); }
  const raw = WF_MSGS[_wfL];
  if (_wfC === 0) {
    const s = document.createElement('span');
    s.className = 'wf-line'; s.id = 'wf-cur';
    box.appendChild(s);
  }
  const cur = $('wf-cur');
  if (cur) cur.textContent = raw.slice(0, _wfC);
  _wfC++;
  if (_wfC > raw.length) { _wfC = 0; _wfL++; return setTimeout(runWireFeed, 400); }
  setTimeout(runWireFeed, _wfC === 1 ? 60 : 24);
}

// ── SIGNUP ────────────────────────────────────────────────
function doSignup() {
  const e = $('su-email');
  if (!e || !e.value.includes('@')) { if (e) e.style.borderColor = '#B22222'; return; }
  e.style.borderColor = '';
  const ok = $('su-ok'); if (ok) ok.style.display = 'block';
  e.value = '';
  const p = $('su-phone'); if (p) p.value = '';
}

// ── FOOTER ────────────────────────────────────────────────
function buildFooter() {
  const el = $('site-footer');
  if (!el || !D) return;
  el.innerHTML = `
    <div class="footer-col">
      <div class="footer-brand">The League Herald</div>
      <div class="footer-sub">${D.league.name}<br>Official Publication<br>Est. ${D.league.founded}</div>
    </div>
    <div class="footer-col">
      <div style="font-family:'Oswald',sans-serif;font-size:11px;font-weight:700;letter-spacing:.16em;color:rgba(242,237,215,.35);margin-bottom:10px">SECTIONS</div>
      <div class="footer-links">${NAV.map(l=>`<a href="${l.href}">${l.label}</a>`).join('')}</div>
    </div>
    <div class="footer-col">
      <div class="footer-copy">${D.league.email}<br><br>© ${D.league.season} ${D.league.name}<br>All rights reserved.</div>
    </div>`;
}

// ── INIT CHROME (call on every page after loadData) ───────
function initChrome() {
  initCursor();
  initDate();
  initNav();
  initLive();
  buildWire();
  buildFooter();
  setTimeout(initReveal, 120);
}
