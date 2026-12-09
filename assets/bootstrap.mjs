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

// RELEASE 2026-12-09.68: Weekly rebalance & offense/defense regime markers on live & backtest curves
function initRegimeMarkersR68() {
  if (typeof window === 'undefined' || window.__dyRegimeMarkersR68Init) return;
  window.__dyRegimeMarkersR68Init = true;
  window.__dyReleaseVersion = '2026-12-09.68';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const HEDGE_CODES = new Set(['511260', '511010', '518880', '159985']);

  if (!document.getElementById('dy-r68-style')) {
    const st = document.createElement('style');
    st.id = 'dy-r68-style';
    st.textContent = '.dy-markers-off .dy-regime-markers-r68{display:none !important}.dy-regime-markers-r68 text{font-family:Inter,system-ui,-apple-system,sans-serif}';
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

  function decorateLiveSvg(svgId, tipId, navPoints) {
    const svg = document.getElementById(svgId);
    if (!svg || !Array.isArray(navPoints) || navPoints.length < 2) return;
    const sig = `${navPoints.length}|${navPoints[0]?.date}|${navPoints[navPoints.length - 1]?.date}|${svg.dataset?.dyLog || '0'}`;
    if (svg.dataset.r68Sig === sig && svg.querySelector('g.dy-regime-markers-r68')) return;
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
    if (svg.dataset.r68Sig === sig && svg.querySelector('g.dy-regime-markers-r68')) return;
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

  function mountMarkerToggleButtons() {
    document.querySelectorAll('.dy-tv-bar-r65').forEach((bar) => {
      if (bar.querySelector('[data-tv-act="markers"]')) return;
      const btns = bar.querySelector('.dy-tv-btns');
      if (!btns) return;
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
    });
  }

  if (typeof window.renderLiveSvgChartV2 === 'function') {
    const prevLive = window.renderLiveSvgChartV2;
    window.renderLiveSvgChartV2 = function r68RenderLiveSvgChartV2(svgId, tipId, navPoints, opts) {
      const res = prevLive.apply(this, arguments);
      try { decorateLiveSvg(svgId, tipId, navPoints); mountMarkerToggleButtons(); } catch (_) {}
      return res;
    };
  }

  if (typeof window.renderBacktestRefChart === 'function') {
    const prevRef = window.renderBacktestRefChart;
    window.renderBacktestRefChart = function r68RenderBacktestRefChart() {
      const res = prevRef.apply(this, arguments);
      try { decorateRefSvg(); mountMarkerToggleButtons(); } catch (_) {}
      return res;
    };
  }

  let rafPending = 0;
  const domObs = new MutationObserver(() => {
    if (rafPending) return;
    rafPending = requestAnimationFrame(() => {
      rafPending = 0;
      mountMarkerToggleButtons();
      const refSvg = document.getElementById('refChartSvg') || document.getElementById('refSvgChart');
      if (refSvg && refSvg.childElementCount > 0 && !refSvg.querySelector('g.dy-regime-markers-r68')) {
        try { decorateRefSvg(); } catch (_) {}
      }
      for (const id of ['publicLiveSvg', 'myLiveSvg']) {
        const reg = window.__dyLiveChartCallR67 && window.__dyLiveChartCallR67[id];
        const el = document.getElementById(id);
        if (reg && el && el.childElementCount > 0 && !el.querySelector('g.dy-regime-markers-r68')) {
          try { decorateLiveSvg(reg.svgId, reg.tipId, reg.navPoints); } catch (_) {}
        }
      }
    });
  });
  domObs.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => { mountMarkerToggleButtons(); try { decorateRefSvg(); } catch (_) {} }, 400);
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
