import * as Ledger from '../shared/ledger.mjs';
import * as Catalog from '../shared/catalog.mjs';
import * as Backtest from '../shared/backtest.mjs';
import * as Planning from '../shared/planning.mjs';
import * as Preferences from '../shared/preferences.mjs';
import * as Workbench from '../shared/ledger-workbench.mjs';
import * as Calendar from '../shared/calendar.mjs';
Object.assign(window, {
  DingyingLedger: Ledger,
  DingyingCatalog: Catalog,
  DingyingBacktest: Backtest,
  DingyingPlanning: Planning,
  DingyingPreferences: Preferences,
  DingyingWorkbench: Workbench,
  DingyingCalendar: Calendar
});

// RELEASE 2026-12-09.71: True Full-Screen Locked-Viewport Mobile App (100dvh, zero page scroll on Home) + Underwater Drawdown + Regime Markers
function initRegimeMarkersR68() {
  if (typeof window === 'undefined' || window.__dyRegimeMarkersR68Init) return;
  window.__dyRegimeMarkersR68Init = true;
  window.__dyReleaseVersion = '2026-12-09.71';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const HEDGE_CODES = new Set(['511260', '511010', '518880', '159985']);

  if (!document.querySelector('meta[name="theme-color"]')) {
    const mt = document.createElement('meta');
    mt.name = 'theme-color';
    mt.content = '#080a0f';
    document.head.appendChild(mt);
  }

  if (!document.getElementById('dy-r68-style')) {
    const st = document.createElement('style');
    st.id = 'dy-r68-style';
    st.textContent = `
.dy-markers-off .dy-regime-markers-r68{display:none !important}
.dy-regime-markers-r68 text{font-family:Inter,system-ui,-apple-system,sans-serif}
.dy-dd-off .dy-dd-pane-r69{display:none !important}
.dy-dd-pane-r69{margin-top:6px;padding:7px 8px 4px;border-radius:10px;background:linear-gradient(180deg,rgba(14,17,24,0.92),rgba(9,11,16,0.96));border:1px solid rgba(255,255,255,0.06);border-top:1px dashed rgba(244,63,94,0.28)}
.dy-dd-head-r69{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:11px;color:#94a3b8;margin-bottom:4px;font-variant-numeric:tabular-nums}
.dy-dd-title-r69{display:inline-flex;align-items:center;gap:6px;color:#cbd5e1;font-weight:700}
.dy-dd-dot-r69{width:7px;height:7px;border-radius:50%;background:#fb7185;box-shadow:0 0 8px rgba(251,113,133,0.65)}
.dy-dd-stats-r69{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.dy-dd-pill-r69{padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(244,63,94,0.12);border:1px solid rgba(251,113,133,0.3);color:#fda4af}
.dy-dd-pill-r69.is-ath{background:rgba(16,185,129,0.12);border-color:rgba(52,211,153,0.32);color:#6ee7b7}
.dy-dd-hover-r69{color:#f8fafc;font-weight:700}
.dy-dd-svg-r69{display:block;width:100%;height:84px;overflow:visible;cursor:crosshair}

/* Mobile Full-Screen Native App Viewport (<= 768px ONLY; desktop > 768px 100% untouched) */
.dy-mapp-seg-r69,.dy-mapp-chips-r69,.dy-mapp-title-r69,.dy-mapp-home-r70{display:none}
@media (max-width:768px){
  html,body{height:100dvh !important;max-height:100dvh !important;overflow:hidden !important;overscroll-behavior:none !important;-webkit-tap-highlight-color:transparent;background:#080a0f !important;margin:0 !important;padding:0 !important}
  body{display:flex !important;flex-direction:column !important}

  /* Fixed Native App Top Navigation Bar */
  .topbar{flex:0 0 auto !important;position:relative !important;z-index:90 !important;padding:calc(7px + env(safe-area-inset-top)) 12px 7px !important;background:#090b10 !important;border-bottom:1px solid rgba(229,193,88,0.14) !important;box-shadow:none !important}
  .topbar-flex{gap:8px !important;flex-wrap:nowrap !important;align-items:center !important}
  .brand-lockup{min-height:32px !important;gap:8px !important}
  .brand-logo{width:28px !important;height:28px !important;flex:0 0 28px !important}
  .brand-copy h1{font-size:15.5px !important;letter-spacing:0.4px !important}
  .brand-copy p,.brand-sub,.topbar-subtitle,.brand-tagline,.brand-copy .subtitle{display:none !important}
  .dy-mapp-title-r69{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700;color:#fae5a5;background:rgba(229,193,88,0.14);border:1px solid rgba(229,193,88,0.34);white-space:nowrap}

  /* Hide ALL desktop website chrome & footers */
  .tabs-wrap,.workflow-guide,.page-intro,#tdxSectionNav,.mobile-back-top-btn,#dyEnterpriseFooter,.ent-footer,footer{display:none !important}

  /* Locked Full-Screen Middle App Stage */
  .wrap,.container,main{flex:1 1 auto !important;min-height:0 !important;height:auto !important;max-height:100% !important;overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch;padding:8px 10px calc(74px + env(safe-area-inset-bottom)) !important;margin:0 !important;width:100% !important;box-sizing:border-box !important}
  body.dy-mapp-home-locked .wrap,body.dy-mapp-home-locked .container,body.dy-mapp-home-locked main{overflow:hidden !important;display:flex !important;flex-direction:column !important;padding-bottom:calc(68px + env(safe-area-inset-bottom)) !important}
  body.dy-mapp-home-locked #tab-overview.active{flex:1 1 auto;min-height:0;display:flex !important;flex-direction:column !important;justify-content:space-between;overflow:hidden !important}

  /* Segmented Sub-Page Bar */
  .dy-mapp-seg-r69{display:flex;flex:0 0 auto;gap:4px;padding:3px;margin:0 0 8px;border-radius:11px;background:#10131a;border:1px solid rgba(255,255,255,0.08)}
  .dy-mapp-seg-btn{flex:1;border:0;background:transparent;color:#8b9bb4;font-size:12px;font-weight:600;padding:7px 4px;border-radius:8px;cursor:pointer;white-space:nowrap;transition:all .15s ease}
  .dy-mapp-seg-btn.active{background:linear-gradient(180deg,rgba(229,193,88,0.24),rgba(229,193,88,0.12));color:#fae5a5;box-shadow:inset 0 0 0 1px rgba(229,193,88,0.42)}
  .dy-mapp-hidden-r69{display:none !important}

  /* Calc subview bar */
  #calcSubViewBar [data-calc-view="all"]{display:none !important}
  #calcSubViewBar{display:grid !important;grid-template-columns:1fr 1fr !important;gap:4px !important;padding:3px !important;margin:0 0 8px !important;border-radius:11px !important;background:#10131a !important;border:1px solid rgba(255,255,255,0.08) !important}
  #calcSubViewBar .subview-btn{justify-content:center !important;border-radius:8px !important;padding:7px 6px !important;font-size:12px !important}

  /* Full-Screen 1-Screen Home App Layout (zero vertical scroll!) */
  .dy-mapp-home-r70{display:flex;flex:1 1 auto;min-height:0;flex-direction:column;justify-content:space-between;gap:8px}
  .dy-mapp-pulse-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border-radius:11px;background:#10131a;border:1px solid rgba(52,211,153,0.24);font-size:11.5px;color:#cbd5e1}
  .dy-mapp-pulse-left{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dy-mapp-hero-dot{width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:#34d399;box-shadow:0 0 8px #34d399}
  .dy-mapp-hero-card{padding:14px 14px;border-radius:16px;background:radial-gradient(circle at 92% 8%,rgba(229,193,88,0.16),transparent 54%),linear-gradient(180deg,#131722 0%,#0b0d12 100%);border:1px solid rgba(229,193,88,0.26);box-shadow:0 10px 24px rgba(0,0,0,0.45)}
  .dy-mapp-hero-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
  .dy-mapp-hero-tag{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;color:#fae5a5;background:rgba(229,193,88,0.13);border:1px solid rgba(229,193,88,0.3)}
  .dy-mapp-hero-next{font-size:11px;color:#94a3b8;font-variant-numeric:tabular-nums}
  .dy-mapp-hero-kpis{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:9px 0 10px;border-top:1px solid rgba(255,255,255,0.06);border-bottom:1px solid rgba(255,255,255,0.06);margin-bottom:10px}
  .dy-mapp-kpi-lbl{font-size:11px;color:#8b9bb4;margin-bottom:2px}
  .dy-mapp-kpi-val{font-size:22px;font-weight:800;letter-spacing:-0.4px;font-variant-numeric:tabular-nums;color:#f8fafc}
  .dy-mapp-kpi-val.is-up{color:#fb7185}
  .dy-mapp-kpi-val.is-gold{color:#e5c158}
  .dy-mapp-kpi-sub{font-size:10.5px;color:#64748b;margin-top:2px}
  .dy-mapp-hero-btns{display:grid;grid-template-columns:1.3fr 1fr;gap:8px}
  .dy-mapp-btn-gold{border:0;border-radius:11px;padding:10px 10px;font-size:13px;font-weight:800;color:#0b0d12;background:linear-gradient(135deg,#f5d98a 0%,#e5c158 100%);cursor:pointer;box-shadow:0 5px 14px rgba(229,193,88,0.28)}
  .dy-mapp-btn-ghost{border:1px solid rgba(255,255,255,0.14);border-radius:11px;padding:10px 8px;font-size:12.5px;font-weight:700;color:#e2e8f0;background:rgba(255,255,255,0.04);cursor:pointer}
  .dy-mapp-quickgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .dy-mapp-qtile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:11px 4px;border-radius:13px;background:linear-gradient(180deg,#121620 0%,#0c0f16 100%);border:1px solid rgba(255,255,255,0.07);color:#dbe4f2;font-size:11px;font-weight:600;cursor:pointer}
  .dy-mapp-qtile:active{transform:scale(0.95);border-color:rgba(229,193,88,0.4)}
  .dy-mapp-qico{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;font-size:14px;color:#e5c158;background:rgba(229,193,88,0.12);border:1px solid rgba(229,193,88,0.22)}
  .dy-mapp-intel-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:#10131a;border:1px solid rgba(255,255,255,0.07);color:#cbd5e1;font-size:12px;cursor:pointer}
  .dy-mapp-intel-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dy-mapp-intel-tag{flex:0 0 auto;padding:2px 7px;border-radius:6px;font-size:10.5px;font-weight:700;color:#38bdf8;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.25)}

  /* Permanently docked native bottom App Dock */
  .mobile-nav,#mobileNav{display:grid !important;grid-template-columns:repeat(5,minmax(0,1fr)) !important;position:fixed !important;left:0 !important;right:0 !important;bottom:0 !important;z-index:98 !important;transform:none !important;opacity:1 !important;pointer-events:auto !important;background:rgba(8,10,15,0.97) !important;backdrop-filter:blur(22px) !important;-webkit-backdrop-filter:blur(22px) !important;border-top:1px solid rgba(229,193,88,0.16) !important;padding:5px 6px calc(7px + env(safe-area-inset-bottom)) !important;box-shadow:0 -8px 24px rgba(0,0,0,0.6) !important}
  .mobile-nav .mnav-btn{position:relative;min-height:46px !important;border-radius:11px !important;gap:2px !important;font-size:10.5px !important;color:#8b9bb4 !important;transition:background .16s ease,color .16s ease,transform .1s ease}
  .mobile-nav .mnav-btn:active{transform:scale(0.93)}
  .mobile-nav .mnav-btn.active{color:#e5c158 !important;background:rgba(229,193,88,0.13) !important;font-weight:700 !important}
  .mobile-nav .mnav-btn.active::before{content:"";position:absolute;top:0;left:28%;right:28%;height:2.5px;border-radius:999px;background:#e5c158}

  /* Replace tedious native <select> dropdowns with one-tap horizontal App chips */
  .dy-mapp-select-replaced{display:none !important}
  .dy-mapp-chips-r69{display:flex;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:6px;padding:2px 0 4px;margin-top:4px;width:100%}
  .dy-mapp-chips-r69::-webkit-scrollbar{display:none}
  .dy-mapp-chip-r69{flex:0 0 auto;border:1px solid rgba(148,163,184,0.22);background:rgba(16,19,26,0.92);color:#cbd5e1;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;white-space:nowrap;cursor:pointer}
  .dy-mapp-chip-r69.active{background:rgba(229,193,88,0.18);border-color:#e5c158;color:#fae5a5}

  .card{border-radius:14px !important;padding:12px !important;margin-bottom:8px !important}
  .dy-tv-bar-r65{padding:5px 7px !important;gap:5px !important}
  .dy-tv-hint{display:none !important}
  .dy-dd-svg-r69{height:72px}
}
`;
    document.head.appendChild(st);
  }

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function parseVb(svg) {
    const raw = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (raw.length === 4 && raw.every(Number.isFinite) && raw[2] > 0 && raw[3] > 0) return { x: raw[0], y: raw[1], w: raw[2], h: raw[3] };
    return { x: 0, y: 0, w: 960, h: 270 };
  }

  function getLedgerEvents(svgId) {
    try {
      if (svgId === 'publicLiveSvg') {
        const pub = typeof publicLedgerCache !== 'undefined' ? publicLedgerCache : window.publicLedgerCache;
        return Array.isArray(pub?.events) ? pub.events : [];
      }
      const fn = typeof window.loadMyLedger === 'function' ? window.loadMyLedger : null;
      const my = fn ? fn() : null;
      return Array.isArray(my?.events) ? my.events : [];
    } catch (_) {
      return [];
    }
  }

  function buildEventMap(svgId) {
    const map = new Map();
    for (const ev of getLedgerEvents(svgId)) {
      if (!ev || !ev.date || (ev.type !== 'BUY' && ev.type !== 'SELL')) continue;
      if (!map.has(ev.date)) map.set(ev.date, []);
      map.get(ev.date).push(ev);
    }
    return map;
  }

  function classifyDate(evMap, dateStr) {
    const evs = evMap.get(dateStr) || [];
    const buys = evs.filter((e) => e.type === 'BUY');
    const refEvs = buys.length ? buys : evs;
    if (!refEvs.length) return { kind: 'rebal', color: '#34d399', shortTag: '调仓', tipLine: '' };
    const hCnt = refEvs.filter((e) => HEDGE_CODES.has(String(e.code || ''))).length;
    const kind = hCnt === refEvs.length ? 'defense' : (hCnt === 0 ? 'offense' : 'mixed');
    const color = kind === 'defense' ? '#34d399' : (kind === 'offense' ? '#e5c158' : '#38bdf8');
    const names = [...new Set(refEvs.map((e) => String(e.name || e.code || '').replace(/ETF$/i, '')))].slice(0, 2).join('/');
    const prefix = kind === 'defense' ? '避险' : (kind === 'offense' ? '进攻' : '调仓');
    const tipParts = evs.slice(0, 3).map((e) => `${e.type === 'BUY' ? '买入' : '卖出'} ${esc(e.name || e.code || '')}`);
    return { kind, color, shortTag: names ? `${prefix}·${names}` : prefix, tipLine: tipParts.join(' · ') };
  }

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = text;
    return el;
  }

  // --- PART 1: Underwater Drawdown Sub-Chart ---
  function renderUnderwaterDrawdownR69(svg) {
    if (!svg || !svg.id) return;
    const reg = window.__dyChartSeriesR67 && window.__dyChartSeriesR67[svg.id];
    if (!reg || !Array.isArray(reg.dates) || !Array.isArray(reg.navs) || reg.navs.length < 2) return;
    const wrap = svg.closest('.chart-wrap') || svg.parentElement;
    if (!wrap) return;

    const n = reg.navs.length;
    const sig = `${svg.id}|${n}|${reg.dates[0]}|${reg.dates[n - 1]}|${Number(reg.navs[n - 1]).toFixed(4)}`;
    let pane = wrap.querySelector(`.dy-dd-pane-r69[data-for="${svg.id}"]`);
    if (pane && pane.dataset.ddSig === sig) return;

    let peak = -Infinity, maxDd = 0, maxDdIdx = 0;
    const dds = new Array(n);
    for (let i = 0; i < n; i++) {
      const v = Number(reg.navs[i]);
      if (!Number.isFinite(v) || v <= 0) { dds[i] = 0; continue; }
      if (v > peak) peak = v;
      const dd = peak > 0 ? ((v / peak) - 1) * 100 : 0;
      dds[i] = dd;
      if (dd < maxDd) { maxDd = dd; maxDdIdx = i; }
    }
    const curDd = dds[n - 1] || 0;
    const minY = Math.min(-2, maxDd * 1.18);
    const W = 960, H = 88;
    const padL = reg.padL || 64, padR = reg.padR || 22, padT = 8, padB = 18;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const xAt = (i) => padL + (i / (n - 1)) * plotW;
    const yAt = (v) => padT + ((0 - v) / (0 - minY)) * plotH;

    const coords = dds.map((v, i) => [xAt(i), yAt(v)]);
    const lineD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
    const areaD = `M${padL},${padT} ` + coords.map((c) => `L${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ') + ` L${(padL + plotW).toFixed(1)},${padT} Z`;
    const gradId = `${svg.id}_dd_grad_r69`;
    const maxY = yAt(maxDd);
    const midY = yAt(minY / 2);
    const [mx, my] = coords[maxDdIdx];

    if (!pane) {
      pane = document.createElement('div');
      pane.className = 'dy-dd-pane-r69';
      pane.setAttribute('data-for', svg.id);
      wrap.appendChild(pane);
    }
    pane.dataset.ddSig = sig;
    const isAth = curDd > -0.05;
    pane.innerHTML = `
      <div class="dy-dd-head-r69">
        <span class="dy-dd-title-r69"><span class="dy-dd-dot-r69"></span>动态回撤副图</span>
        <span class="dy-dd-stats-r69">
          <span class="dy-dd-hover-r69" data-dd-hover></span>
          <span class="dy-dd-pill-r69 ${isAth ? 'is-ath' : ''}">${isAth ? '创区间新高 0.00%' : `当前 ${curDd.toFixed(2)}%`}</span>
          <span class="dy-dd-pill-r69">最大 ${maxDd.toFixed(2)}% (${esc(reg.dates[maxDdIdx] || '')})</span>
        </span>
      </div>
      <svg class="dy-dd-svg-r69" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fb7185" stop-opacity="0.06" />
            <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.34" />
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="rgba(148,163,184,0.28)" stroke-width="1" />
        <line x1="${padL}" y1="${midY.toFixed(1)}" x2="${W - padR}" y2="${midY.toFixed(1)}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="${padL}" y1="${maxY.toFixed(1)}" x2="${W - padR}" y2="${maxY.toFixed(1)}" stroke="rgba(251,113,133,0.42)" stroke-dasharray="4 3" stroke-width="1" />
        <text x="${padL - 8}" y="${padT + 4}" text-anchor="end" fill="#8b9bb4" font-size="10.5">0%</text>
        <text x="${padL - 8}" y="${(midY + 3).toFixed(1)}" text-anchor="end" fill="#8b9bb4" font-size="10.5">${(minY / 2).toFixed(1)}%</text>
        <text x="${padL - 8}" y="${(maxY + 3).toFixed(1)}" text-anchor="end" fill="#fda4af" font-size="10.5">${maxDd.toFixed(1)}%</text>
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-linejoin="round" />
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.6" fill="#f43f5e" stroke="#0b0d12" stroke-width="1.4" />
        <line data-dd-vline x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="rgba(229,193,88,0.65)" stroke-dasharray="3 3" stroke-width="1.1" style="display:none" />
        <circle data-dd-dot cx="0" cy="0" r="3.8" fill="#e5c158" stroke="#0b0d12" stroke-width="1.4" style="display:none" />
      </svg>`;

    const ddSvg = pane.querySelector('svg.dy-dd-svg-r69');
    const vline = pane.querySelector('[data-dd-vline]');
    const dot = pane.querySelector('[data-dd-dot]');
    const hoverEl = pane.querySelector('[data-dd-hover]');

    const syncAtClientX = (clientX, refEl) => {
      const r = refEl.getBoundingClientRect();
      if (r.width < 40) return;
      const relX = ((clientX - r.left) / r.width) * W;
      const ratio = Math.min(1, Math.max(0, (relX - padL) / Math.max(plotW, 1)));
      const idx = Math.round(ratio * (n - 1));
      const [cx, cy] = coords[idx];
      if (vline) { vline.setAttribute('x1', cx.toFixed(1)); vline.setAttribute('x2', cx.toFixed(1)); vline.style.display = ''; }
      if (dot) { dot.setAttribute('cx', cx.toFixed(1)); dot.setAttribute('cy', cy.toFixed(1)); dot.style.display = ''; }
      if (hoverEl) hoverEl.textContent = `${reg.dates[idx]} · 回撤 ${dds[idx].toFixed(2)}%`;
    };
    const clearSync = () => {
      if (vline) vline.style.display = 'none';
      if (dot) dot.style.display = 'none';
      if (hoverEl) hoverEl.textContent = '';
    };

    if (ddSvg) {
      ddSvg.addEventListener('pointermove', (e) => syncAtClientX(e.clientX, ddSvg));
      ddSvg.addEventListener('pointerleave', clearSync);
    }
    if (!svg.dataset.r69SyncBound) {
      svg.dataset.r69SyncBound = '1';
      svg.addEventListener('pointermove', (e) => {
        const curPane = wrap.querySelector(`.dy-dd-pane-r69[data-for="${svg.id}"]`);
        if (curPane && typeof curPane._syncR69 === 'function') curPane._syncR69(e.clientX, svg);
      });
      svg.addEventListener('pointerleave', () => {
        const curPane = wrap.querySelector(`.dy-dd-pane-r69[data-for="${svg.id}"]`);
        if (curPane && typeof curPane._clearR69 === 'function') curPane._clearR69();
      });
    }
    pane._syncR69 = syncAtClientX;
    pane._clearR69 = clearSync;
  }

  function decorateLiveSvg(svgId, tipId, navPoints) {
    const svg = document.getElementById(svgId);
    if (!svg || !Array.isArray(navPoints) || navPoints.length < 2) return;
    const sig = `${navPoints.length}|${navPoints[0]?.date}|${navPoints[navPoints.length - 1]?.date}|${svg.dataset?.dyLog || '0'}`;
    if (svg.dataset.r68Sig !== sig || !svg.querySelector('g.dy-regime-markers-r68')) {
      svg.dataset.r68Sig = sig;
      const old = svg.querySelector('g.dy-regime-markers-r68');
      if (old) old.remove();
      const evMap = buildEventMap(svgId);
      const vb = parseVb(svg);
      const reg = window.__dyChartSeriesR67 && window.__dyChartSeriesR67[svgId];
      const padL = reg?.padL || 66, padR = reg?.padR || 22, padT = 18;
      const padB = Math.max(30, vb.h - 240);
      const plotW = Math.max(100, vb.w - padL - padR);
      const plotH = Math.max(80, vb.h - padT - padB);
      const useLog = Boolean(svg.dataset && svg.dataset.dyLog === '1');
      const toVal = (n) => useLog ? Math.log(Math.max(0.05, Number(n) || 1)) : (Number(n) - 1) * 100;
      const allVals = [0];
      for (const p of navPoints) {
        if (Number.isFinite(Number(p.nav))) allVals.push(toVal(p.nav));
        if (Number.isFinite(Number(p.benchNav))) allVals.push(toVal(p.benchNav));
      }
      let minV = Math.min(...allVals), maxV = Math.max(...allVals);
      const span = Math.max(maxV - minV, 1.2);
      minV -= span * 0.14;
      maxV += span * 0.14;
      const xAt = (i) => padL + (i / (navPoints.length - 1)) * plotW;
      const yAt = (v) => padT + ((maxV - v) / (maxV - minV)) * plotH;

      const g = svgEl('g', { class: 'dy-regime-markers-r68', 'pointer-events': 'none' });
      let lastLblX = -999;
      navPoints.forEach((p, i) => {
        if (!p.hasTrade && !evMap.has(p.date)) return;
        const cx = xAt(i), cy = yAt(toVal(p.nav));
        const info = classifyDate(evMap, p.date);
        g.appendChild(svgEl('line', {
          x1: cx.toFixed(1), y1: cy.toFixed(1), x2: cx.toFixed(1), y2: (padT + plotH).toFixed(1),
          stroke: info.color, 'stroke-opacity': '0.26', 'stroke-dasharray': '3 3', 'stroke-width': '1'
        }));
        g.appendChild(svgEl('circle', {
          cx: cx.toFixed(1), cy: cy.toFixed(1), r: '4.4',
          fill: info.color, stroke: '#0b0d12', 'stroke-width': '1.6'
        }));
        if (cx - lastLblX >= 76) {
          lastLblX = cx;
          const txt = info.shortTag.slice(0, 10);
          const bw = Math.min(118, Math.max(48, txt.length * 8.6 + 14));
          const bx = Math.min(vb.w - padR - bw, Math.max(padL, cx - bw / 2));
          const by = Math.max(padT + 2, cy - 26);
          const bg = info.kind === 'defense' ? 'rgba(6,78,59,0.92)' : (info.kind === 'offense' ? 'rgba(66,48,14,0.94)' : 'rgba(12,74,110,0.92)');
          g.appendChild(svgEl('line', {
            x1: cx.toFixed(1), y1: (by + 16).toFixed(1), x2: cx.toFixed(1), y2: cy.toFixed(1),
            stroke: info.color, 'stroke-opacity': '0.55', 'stroke-dasharray': '2 2', 'stroke-width': '1'
          }));
          g.appendChild(svgEl('rect', {
            x: bx.toFixed(1), y: by.toFixed(1), width: bw.toFixed(1), height: '16', rx: '4',
            fill: bg, stroke: info.color, 'stroke-width': '0.9'
          }));
          g.appendChild(svgEl('text', {
            x: (bx + bw / 2).toFixed(1), y: (by + 11.5).toFixed(1),
            'text-anchor': 'middle', fill: '#f8fafc', 'font-size': '9.5', 'font-weight': '700'
          }, txt));
        }
      });
      const hit = document.getElementById(`${svgId}_hit`);
      if (hit && hit.parentNode === svg) svg.insertBefore(g, hit);
      else svg.appendChild(g);
    }

    renderUnderwaterDrawdownR69(svg);

    const tip = document.getElementById(tipId);
    if (tip && !tip.dataset.r68Bound) {
      tip.dataset.r68Bound = '1';
      const mo = new MutationObserver(() => {
        if (tip.dataset.r68Patching === '1') return;
        const m = (tip.textContent || '').match(/\b(20\d\d-\d\d-\d\d)\b/);
        if (!m) return;
        const curEvMap = buildEventMap(svgId);
        if (!curEvMap.has(m[1])) return;
        const info = classifyDate(curEvMap, m[1]);
        if (!info.tipLine || tip.innerHTML.includes('dy-r68-tip-line')) return;
        tip.dataset.r68Patching = '1';
        try {
          const line = document.createElement('div');
          line.className = 'dy-r68-tip-line';
          line.style.cssText = `font-size:11px;color:${info.color};margin:2px 0 4px;font-weight:600;`;
          line.innerHTML = `${info.kind === 'defense' ? '🛡 避险切换：' : (info.kind === 'offense' ? '⚡ 进攻调仓：' : '⚡ 自动调仓：')}${info.tipLine}`;
          if (tip.firstElementChild && tip.firstElementChild.nextSibling) {
            tip.insertBefore(line, tip.firstElementChild.nextSibling);
          } else {
            tip.appendChild(line);
          }
        } finally {
          tip.dataset.r68Patching = '0';
        }
      });
      mo.observe(tip, { childList: true, subtree: true });
    }
  }

  function decorateRefSvg() {
    const svg = document.getElementById('refChartSvg') || document.getElementById('refSvgChart');
    if (!svg) return;
    const reg = window.__dyChartSeriesR67 && window.__dyChartSeriesR67[svg.id];
    const fullRef = window.__refChartFullBacktestRef || (typeof decodedVipPayload !== 'undefined' ? decodedVipPayload?.backtest_ref : null);
    if (!reg || !Array.isArray(reg.dates) || !Array.isArray(reg.navs) || reg.navs.length < 30) return;

    const sig = `${reg.dates.length}|${reg.dates[0]}|${reg.dates[reg.dates.length - 1]}`;
    if (svg.dataset.r68Sig !== sig || !svg.querySelector('g.dy-regime-markers-r68')) {
      svg.dataset.r68Sig = sig;
      const old = svg.querySelector('g.dy-regime-markers-r68');
      if (old) old.remove();

      let hs = Array.isArray(reg.hs300) ? reg.hs300 : null;
      if (!hs && fullRef && Array.isArray(fullRef.dates) && Array.isArray(fullRef.hs300)) {
        const startIdx = fullRef.dates.indexOf(reg.dates[0]);
        if (startIdx >= 0 && startIdx + reg.dates.length <= fullRef.hs300.length) {
          hs = fullRef.hs300.slice(startIdx, startIdx + reg.dates.length);
        }
      }

      const vb = parseVb(svg);
      const padL = reg.padL || 64, padR = reg.padR || 22, padT = 22, padB = 34;
      const plotW = Math.max(100, vb.w - padL - padR);
      const n = reg.navs.length;
      const markers = [];

      if (hs && hs.length === n) {
        let peakIdx = 0, peakVal = Number(hs[0]) || 1, bestDd = 0, ddStart = 0, ddEnd = 0;
        for (let i = 1; i < n; i++) {
          const v = Number(hs[i]);
          if (!Number.isFinite(v) || v <= 0) continue;
          if (v > peakVal) { peakVal = v; peakIdx = i; }
          const dd = (v - peakVal) / peakVal;
          if (dd < bestDd) { bestDd = dd; ddStart = peakIdx; ddEnd = i; }
        }
        if (bestDd <= -0.10 && ddEnd > ddStart + 10) {
          const s0 = Number(reg.navs[ddStart]) || 1, s1 = Number(reg.navs[ddEnd]) || 1;
          const stratPct = ((s1 / s0) - 1) * 100;
          const hsPct = bestDd * 100;
          markers.push({
            idx: ddEnd, kind: 'defense',
            tag: `🛡 避险护盘 ${stratPct >= 0 ? '+' : ''}${stratPct.toFixed(0)}% (沪深${hsPct.toFixed(0)}%)`
          });
        }
      }

      const win = Math.min(60, Math.max(20, Math.floor(n / 6)));
      let bestGain = -999, bestGainEnd = -1;
      for (let i = win; i < n; i++) {
        const a = Number(reg.navs[i - win]), b = Number(reg.navs[i]);
        if (a > 0 && b > 0) {
          const g = (b / a) - 1;
          if (g > bestGain) { bestGain = g; bestGainEnd = i; }
        }
      }
      if (bestGain >= 0.12 && bestGainEnd > 0) {
        const conflict = markers.some((m) => Math.abs(m.idx - bestGainEnd) < Math.max(12, n * 0.14));
        if (!conflict) {
          markers.push({ idx: bestGainEnd, kind: 'offense', tag: `⚡ 主线进攻 +${(bestGain * 100).toFixed(0)}%` });
        }
      }

      const g = svgEl('g', { class: 'dy-regime-markers-r68', 'pointer-events': 'none' });
      markers.forEach((m, mi) => {
        const cx = padL + (m.idx / (n - 1)) * plotW;
        const color = m.kind === 'defense' ? '#34d399' : '#e5c158';
        const bg = m.kind === 'defense' ? 'rgba(6,78,59,0.88)' : 'rgba(66,48,14,0.92)';
        g.appendChild(svgEl('line', {
          x1: cx.toFixed(1), x2: cx.toFixed(1),
          y1: (padT + 20 + mi * 22).toFixed(1), y2: (vb.h - padB).toFixed(1),
          stroke: color, 'stroke-opacity': '0.45', 'stroke-dasharray': '3 3', 'stroke-width': '1.1'
        }));
        const pillW = Math.min(224, Math.max(118, m.tag.length * 7.6 + 18));
        const px = Math.min(vb.w - padR - pillW - 2, Math.max(padL + 2, cx - pillW / 2));
        const py = padT + 4 + mi * 22;
        g.appendChild(svgEl('rect', {
          x: px.toFixed(1), y: py.toFixed(1), width: pillW.toFixed(1), height: '18', rx: '5',
          fill: bg, stroke: color, 'stroke-width': '0.9'
        }));
        g.appendChild(svgEl('text', {
          x: (px + pillW / 2).toFixed(1), y: (py + 12.5).toFixed(1),
          'text-anchor': 'middle', fill: '#f8fafc', 'font-size': '10.2', 'font-weight': '700'
        }, m.tag));
      });
      svg.appendChild(g);
    }
    renderUnderwaterDrawdownR69(svg);
  }

  function mountToolbarButtons() {
    document.querySelectorAll('.dy-tv-bar-r65').forEach((bar) => {
      const btns = bar.querySelector('.dy-tv-btns');
      if (!btns) return;
      if (!bar.querySelector('[data-tv-act="markers"]')) {
        const mkBtn = document.createElement('button');
        mkBtn.type = 'button';
        mkBtn.className = 'dy-tv-btn-r65 active';
        mkBtn.setAttribute('data-tv-act', 'markers');
        mkBtn.title = '显示/隐藏调仓与攻防标注';
        mkBtn.textContent = '标注';
        mkBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wrap = bar.closest('.chart-wrap') || bar.parentElement;
          if (!wrap) return;
          const off = wrap.classList.toggle('dy-markers-off');
          mkBtn.classList.toggle('active', !off);
        });
        const logBtn = btns.querySelector('[data-tv-act="log"]');
        if (logBtn && logBtn.nextSibling) btns.insertBefore(mkBtn, logBtn.nextSibling);
        else btns.prepend(mkBtn);
      }
      if (!bar.querySelector('[data-tv-act="dd"]')) {
        const ddBtn = document.createElement('button');
        ddBtn.type = 'button';
        ddBtn.className = 'dy-tv-btn-r65 active';
        ddBtn.setAttribute('data-tv-act', 'dd');
        ddBtn.title = '显示/隐藏动态回撤副图';
        ddBtn.textContent = '回撤';
        ddBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wrap = bar.closest('.chart-wrap') || bar.parentElement;
          if (!wrap) return;
          const off = wrap.classList.toggle('dy-dd-off');
          ddBtn.classList.toggle('active', !off);
        });
        const mkBtn = btns.querySelector('[data-tv-act="markers"]');
        if (mkBtn && mkBtn.nextSibling) btns.insertBefore(ddBtn, mkBtn.nextSibling);
        else btns.prepend(ddBtn);
      }
    });
  }

  // --- PART 2: Full-Screen Locked-Viewport Mobile App Shell (r71) ---
  function initMobileAppShellR69() {
    const TAB_TITLES = {
      overview: '总览',
      calc: '自动量化舱',
      news: '盘面情报',
      tdx: '策略说明',
      account: '我的账号',
      admin: '管理后台'
    };

    const brandCopy = document.querySelector('.brand-copy');
    let titlePill = document.getElementById('dyMobileAppTitleR69');
    if (brandCopy && !titlePill) {
      titlePill = document.createElement('span');
      titlePill.id = 'dyMobileAppTitleR69';
      titlePill.className = 'dy-mapp-title-r69';
      titlePill.textContent = '总览';
      brandCopy.appendChild(titlePill);
    }

    function syncHeaderTitle() {
      const active = document.querySelector('.tab-panel.active, .tab-content.active');
      const id = active?.id?.replace(/^tab-/, '') || 'overview';
      if (titlePill) titlePill.textContent = TAB_TITLES[id] || '总览';
      const ov = document.getElementById('tab-overview');
      const isHomeLocked = window.innerWidth <= 768 && id === 'overview' && (!ov?.dataset.mappSeg || ov.dataset.mappSeg === 'core');
      document.body.classList.toggle('dy-mapp-home-locked', isHomeLocked);
    }

    function selectOverviewSeg(val) {
      const ov = document.getElementById('tab-overview');
      if (!ov) return;
      const btn = ov.querySelector(`.dy-mapp-seg-r69[data-seg="overview"] [data-seg-val="${val}"]`);
      if (btn) btn.click();
    }

    function mountMobileAppHomeCard(ov) {
      let home = document.getElementById('dyMobileAppHomeR70');
      if (!home) {
        home = document.createElement('section');
        home.id = 'dyMobileAppHomeR70';
        home.className = 'dy-mapp-home-r70';
        home.innerHTML = `
          <div class="dy-mapp-pulse-bar">
            <span class="dy-mapp-pulse-left"><span class="dy-mapp-hero-dot"></span><span data-mh-pulse>全自动巡航中 · 实时守护净值</span></span>
            <span style="color:#e5c158;font-weight:700;flex:0 0 auto" data-mh-cd>周五调仓</span>
          </div>
          <div class="dy-mapp-hero-card">
            <div class="dy-mapp-hero-top">
              <span class="dy-mapp-hero-tag"><span data-mh-status>云端托管运行中</span></span>
              <span class="dy-mapp-hero-next" data-mh-next>每周五收盘自动调仓</span>
            </div>
            <div class="dy-mapp-hero-kpis">
              <div>
                <div class="dy-mapp-kpi-lbl">近 6 年历史模拟收益</div>
                <div class="dy-mapp-kpi-val is-up" data-mh-ret>—</div>
                <div class="dy-mapp-kpi-sub">AI 广度自适应 · 历史回测</div>
              </div>
              <div>
                <div class="dy-mapp-kpi-lbl">历史最大回撤底线</div>
                <div class="dy-mapp-kpi-val is-gold" data-mh-dd>—</div>
                <div class="dy-mapp-kpi-sub">弱市黄金/国债自动护航</div>
              </div>
            </div>
            <div class="dy-mapp-hero-btns">
              <button type="button" class="dy-mapp-btn-gold" data-mh-go="calc">进入我的自动账本 →</button>
              <button type="button" class="dy-mapp-btn-ghost" data-mh-seg="live">查看公开实盘</button>
            </div>
          </div>
          <div class="dy-mapp-quickgrid">
            <button type="button" class="dy-mapp-qtile" data-mh-seg="live"><span class="dy-mapp-qico"><i class="fa-solid fa-chart-line"></i></span><span>公开实盘</span></button>
            <button type="button" class="dy-mapp-qtile" data-mh-seg="radar"><span class="dy-mapp-qico"><i class="fa-solid fa-compass"></i></span><span>AI 雷达</span></button>
            <button type="button" class="dy-mapp-qtile" data-mh-seg="sim"><span class="dy-mapp-qico"><i class="fa-solid fa-calculator"></i></span><span>收益测算</span></button>
            <button type="button" class="dy-mapp-qtile" data-mh-go="tdx"><span class="dy-mapp-qico"><i class="fa-solid fa-shield-halved"></i></span><span>牛熊成绩</span></button>
          </div>
          <div class="dy-mapp-intel-row" data-mh-go="news">
            <span class="dy-mapp-intel-tag">盘面情报</span>
            <span class="dy-mapp-intel-txt" data-mh-intel>点击查看今日宏观与 ETF 实时情报 →</span>
            <span style="color:#64748b;flex:0 0 auto">›</span>
          </div>`;
        home.addEventListener('click', (e) => {
          const go = e.target.closest('[data-mh-go]');
          if (go && typeof window.switchTab === 'function') {
            window.switchTab(go.getAttribute('data-mh-go'));
            return;
          }
          const seg = e.target.closest('[data-mh-seg]');
          if (seg) selectOverviewSeg(seg.getAttribute('data-mh-seg'));
        });
        const segBar = ov.querySelector(':scope > .dy-mapp-seg-r69');
        if (segBar && segBar.nextSibling) ov.insertBefore(home, segBar.nextSibling);
        else ov.prepend(home);
      }

      const tiles = ov.querySelectorAll('#overviewAutoMatrix .telemetry-tile');
      if (tiles.length >= 4) {
        const stTxt = tiles[0]?.querySelector('.telemetry-v')?.textContent?.trim();
        const nxTxt = tiles[1]?.querySelector('.telemetry-v')?.textContent?.trim();
        const retTxt = tiles[2]?.querySelector('.telemetry-v')?.textContent?.trim();
        const ddTxt = tiles[3]?.querySelector('.telemetry-v')?.textContent?.trim();
        const elSt = home.querySelector('[data-mh-status]');
        const elNx = home.querySelector('[data-mh-next]');
        const elRet = home.querySelector('[data-mh-ret]');
        const elDd = home.querySelector('[data-mh-dd]');
        if (elSt && stTxt) elSt.textContent = stTxt;
        if (elNx && nxTxt) elNx.textContent = `下次调仓 ${nxTxt}`;
        if (elRet && retTxt) elRet.textContent = retTxt;
        if (elDd && ddTxt) elDd.textContent = ddTxt;
      }
      const apBar = document.getElementById('aiAutopilotOverviewBar');
      if (apBar) {
        const pTxt = apBar.textContent.replace(/\s+/g, ' ').trim();
        const elP = home.querySelector('[data-mh-pulse]');
        if (elP && pTxt) elP.textContent = pTxt.slice(0, 32);
      }
      const brief = document.getElementById('overviewBriefingStrip');
      if (brief) {
        const bTxt = brief.textContent.replace(/\s+/g, ' ').trim();
        const elI = home.querySelector('[data-mh-intel]');
        if (elI && bTxt) elI.textContent = bTxt.slice(0, 38);
      }
    }

    function classifyOverviewChild(el) {
      if (!el || el.classList?.contains('dy-mapp-seg-r69')) return 'keep';
      const id = el.id || '';
      const cls = el.className || '';
      if (id === 'dyMobileAppHomeR70') return 'core';
      if (id === 'publicLedgerCard') return 'live';
      if (id === 'overviewRegimeBar' || id === 'overviewAutoMatrix' || cls.includes('overview-regime-bar')) return 'radar';
      if (/sim|calculator|duet|cta|bottom/i.test(id) || el.querySelector?.('#overviewSimCard, #overviewSimDuet, #overviewBottomCtaBar')) return 'sim';
      return 'desktopOnly';
    }

    function classifyTdxChild(el) {
      if (!el || el.classList?.contains('dy-mapp-seg-r69')) return 'keep';
      const id = el.id || '';
      if (id === 'tdxSectionNav') return 'desktopOnly';
      if (el.querySelector?.('#refChartSvg, #refSvgChart') || id.includes('refChart')) return 'chart';
      if (/flow|pipeline|method|faq|proof|discipline|rule/i.test(id) || el.querySelector?.('.dy-pipe-card, .methodology-drawer, .investor-faq-item')) return 'rules';
      return 'perf';
    }

    function mountSegmentedControl(container, storageKey, tabs, classifier, onSwitch) {
      if (!container) return;
      let seg = container.querySelector(`:scope > .dy-mapp-seg-r69[data-seg="${storageKey}"]`);
      if (!seg) {
        seg = document.createElement('div');
        seg.className = 'dy-mapp-seg-r69';
        seg.setAttribute('data-seg', storageKey);
        seg.setAttribute('role', 'tablist');
        seg.innerHTML = tabs.map((t, idx) =>
          `<button type="button" class="dy-mapp-seg-btn${idx === 0 ? ' active' : ''}" data-seg-val="${t.id}" role="tab">${t.label}</button>`
        ).join('');
        container.prepend(seg);
        seg.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-seg-val]');
          if (!btn) return;
          const val = btn.getAttribute('data-seg-val');
          container.dataset.mappSeg = val;
          seg.querySelectorAll('.dy-mapp-seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
          applyVisibility();
          syncHeaderTitle();
          if (typeof onSwitch === 'function') onSwitch(val);
          const scroller = document.querySelector('.wrap, .container, main');
          if (scroller) scroller.scrollTop = 0;
        });
      }
      function applyVisibility() {
        const isMobile = window.innerWidth <= 768;
        const activeVal = container.dataset.mappSeg || tabs[0].id;
        for (const child of Array.from(container.children)) {
          if (child === seg) continue;
          if (!isMobile) {
            child.classList.remove('dy-mapp-hidden-r69');
            continue;
          }
          const group = classifier(child);
          if (group === 'keep') continue;
          if (group === 'desktopOnly') {
            child.classList.add('dy-mapp-hidden-r69');
            continue;
          }
          child.classList.toggle('dy-mapp-hidden-r69', group !== activeVal);
        }
      }
      applyVisibility();
      container._applyMappSegR69 = applyVisibility;
    }

    function enhanceSelectsToMobileChips() {
      const targetIds = ['myAutoPresetSelect', 'strategyPreset', 'stratMode', 'poolType'];
      const isMobile = window.innerWidth <= 768;
      for (const id of targetIds) {
        const sel = document.getElementById(id);
        if (!sel || !sel.options || sel.options.length < 2 || sel.options.length > 6) continue;
        let bar = sel.nextElementSibling;
        if (!bar || !bar.classList.contains('dy-mapp-chips-r69')) {
          bar = document.createElement('div');
          bar.className = 'dy-mapp-chips-r69';
          bar.setAttribute('data-for-select', id);
          sel.insertAdjacentElement('afterend', bar);
          sel.addEventListener('change', () => renderChips(sel, bar));
        }
        sel.classList.toggle('dy-mapp-select-replaced', isMobile);
        renderChips(sel, bar);
      }
    }

    function renderChips(sel, bar) {
      const opts = Array.from(sel.options);
      const sig = opts.map((o) => `${o.value}:${o.selected ? '1' : '0'}`).join('|');
      if (bar.dataset.chipSig === sig) return;
      bar.dataset.chipSig = sig;
      bar.innerHTML = '';
      opts.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dy-mapp-chip-r69' + (opt.value === sel.value ? ' active' : '');
        b.textContent = opt.textContent.replace(/（.*?）/g, '').trim().slice(0, 14);
        b.addEventListener('click', () => {
          if (sel.value === opt.value) return;
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          renderChips(sel, bar);
        });
        bar.appendChild(b);
      });
    }

    let calcAutoSwitched = false;
    function syncMobileAppShell() {
      const ov = document.getElementById('tab-overview');
      if (ov) {
        mountSegmentedControl(ov, 'overview', [
          { id: 'core', label: '首页' },
          { id: 'live', label: '公开实盘' },
          { id: 'radar', label: 'AI 雷达' },
          { id: 'sim', label: '收益测算' }
        ], classifyOverviewChild, (val) => {
          if (val === 'live' && typeof window.renderPublicLiveOverview === 'function') {
            setTimeout(() => { try { window.renderPublicLiveOverview(); } catch (_) {} }, 60);
          }
        });
        mountMobileAppHomeCard(ov);
        if (typeof ov._applyMappSegR69 === 'function') ov._applyMappSegR69();
      }
      const tdx = document.getElementById('vipTdxContent');
      if (tdx) {
        mountSegmentedControl(tdx, 'tdx', [
          { id: 'perf', label: '核心业绩' },
          { id: 'chart', label: '牛熊曲线' },
          { id: 'rules', label: '纪律原理' }
        ], classifyTdxChild, (val) => {
          if (val === 'chart' && typeof window.renderBacktestRefChart === 'function') {
            setTimeout(() => { try { window.renderBacktestRefChart(); decorateRefSvg(); } catch (_) {} }, 60);
          }
        });
      }
      if (window.innerWidth <= 768 && !calcAutoSwitched && typeof window.setCalcSubView === 'function') {
        const allBtn = document.querySelector('#calcSubViewBar [data-calc-view="all"].active');
        if (allBtn) {
          calcAutoSwitched = true;
          try { window.setCalcSubView('ledger'); } catch (_) {}
        }
      }
      enhanceSelectsToMobileChips();
      syncHeaderTitle();
    }

    if (typeof window.switchTab === 'function') {
      const prevSwitch = window.switchTab;
      window.switchTab = function r69SwitchTab() {
        const res = prevSwitch.apply(this, arguments);
        setTimeout(() => {
          syncMobileAppShell();
          const scroller = document.querySelector('.wrap, .container, main');
          if (scroller) scroller.scrollTop = 0;
        }, 40);
        return res;
      };
    }
    window.addEventListener('resize', () => setTimeout(syncMobileAppShell, 120), { passive: true });
    window.__syncMobileAppShellR69 = syncMobileAppShell;
    setTimeout(syncMobileAppShell, 350);
  }

  if (typeof window.renderLiveSvgChartV2 === 'function') {
    const prevLive = window.renderLiveSvgChartV2;
    window.renderLiveSvgChartV2 = function r68RenderLiveSvgChartV2(svgId, tipId, navPoints, opts) {
      const res = prevLive.apply(this, arguments);
      try { decorateLiveSvg(svgId, tipId, navPoints); mountToolbarButtons(); } catch (_) {}
      return res;
    };
  }

  if (typeof window.renderBacktestRefChart === 'function') {
    const prevRef = window.renderBacktestRefChart;
    window.renderBacktestRefChart = function r68RenderBacktestRefChart() {
      const res = prevRef.apply(this, arguments);
      try { decorateRefSvg(); mountToolbarButtons(); } catch (_) {}
      return res;
    };
  }

  initMobileAppShellR69();

  let rafPending = 0;
  const domObs = new MutationObserver(() => {
    if (rafPending) return;
    rafPending = requestAnimationFrame(() => {
      rafPending = 0;
      mountToolbarButtons();
      if (typeof window.__syncMobileAppShellR69 === 'function') {
        try { window.__syncMobileAppShellR69(); } catch (_) {}
      }
      const refSvg = document.getElementById('refChartSvg') || document.getElementById('refSvgChart');
      if (refSvg && refSvg.childElementCount > 0) {
        try { decorateRefSvg(); } catch (_) {}
      }
      for (const id of ['publicLiveSvg', 'myLiveSvg']) {
        const reg = window.__dyLiveChartCallR67 && window.__dyLiveChartCallR67[id];
        const el = document.getElementById(id);
        if (reg && el && el.childElementCount > 0) {
          try { decorateLiveSvg(reg.svgId, reg.tipId, reg.navPoints); } catch (_) {}
        }
      }
    });
  });
  domObs.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => { mountToolbarButtons(); try { decorateRefSvg(); } catch (_) {} }, 400);
}

try {
  window.setupAccessibleUi();
  window.initWorkspaceR2();
  window.initMobileNavAutoHide();
  initRegimeMarkersR68();
  const bootEl = document.getElementById('bootStatus');
  if (bootEl) bootEl.hidden = true;
  if (typeof window.__hydrateInstantShellR50 === 'function') {
    try { window.__hydrateInstantShellR50(); } catch (_) {}
  }
  await window.initializeAuthAndApp();
  if (window.hasVipAccess() && typeof window.syncMyCloudLedger === 'function') {
    window.syncMyCloudLedger(true);
  }
  let resizeTimer = 0;
  let lastBootstrapWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastBootstrapWidth) < 24) return;
    lastBootstrapWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (document.getElementById('tab-tdx')?.classList.contains('active')) window.renderBacktestRefChart();
      if (document.getElementById('tab-overview')?.classList.contains('active')) window.renderPublicLiveOverview();
      if (document.getElementById('tab-calc')?.classList.contains('active') && window.hasVipAccess()) window.renderMyLiveDashboard();
    }, 200);
  }, { passive: true });
} catch (error) {
  const box = document.getElementById('bootStatus');
  box.textContent = '页面初始化未完成，请刷新或确认本次前端、shared 模块与 Worker 已完整部署。';
  box.className = 'alert alert-warn';
  console.error('Dingying initialization failed', error);
}
