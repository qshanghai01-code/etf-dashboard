/* TradingView Lightweight Charts integration for Dingying System (Release 2026-12-10.1)
 * 100% self-hosted, zero external network requests, automatic SVG fallback.
 */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DY_TV_CHARTS_INIT__) return;
  window.__DY_TV_CHARTS_INIT__ = true;

  var TV_BG = '#131722';
  var TV_GRID = 'rgba(42, 46, 57, 0.55)';
  var TV_BORDER = '#2a2e39';
  var TV_TEXT = '#94a3b8';

  function injectTvStyles() {
    if (document.getElementById('dyTvChartStyles')) return;
    var st = document.createElement('style');
    st.id = 'dyTvChartStyles';
    st.textContent = [
      '.dy-tv-wrap{position:relative;width:100%;background:#131722;border:1px solid #2a2e39;border-radius:12px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,0.32);}',
      '.dy-tv-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#181d2a;border-bottom:1px solid #2a2e39;font-size:12px;}',
      '.dy-tv-group{display:flex;flex-wrap:wrap;align-items:center;gap:4px;}',
      '.dy-tv-btn{border:1px solid transparent;background:transparent;color:#94a3b8;padding:4px 9px;border-radius:6px;font-size:11.5px;font-weight:700;cursor:pointer;transition:all .14s;line-height:1.2;}',
      '.dy-tv-btn:hover{color:#e2e8f0;background:rgba(255,255,255,0.06);}',
      '.dy-tv-btn.is-active{color:#fff;background:#2962ff;border-color:rgba(96,165,250,0.45);}',
      '.dy-tv-stage{position:relative;width:100%;height:360px;touch-action:none;}',
      '.dy-tv-stage.is-live{height:300px;}',
      '.dy-tv-hud{position:absolute;top:10px;left:12px;z-index:5;pointer-events:none;background:rgba(19,23,34,0.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,0.09);border-radius:8px;padding:7px 10px;max-width:calc(100% - 96px);font-size:11.5px;line-height:1.5;color:#e2e8f0;font-variant-numeric:tabular-nums;}',
      '.dy-tv-hud-date{font-weight:800;color:#cbd5e1;margin-bottom:2px;font-size:11.5px;}',
      '.dy-tv-hud-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;}',
      '.dy-tv-hud-item{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}',
      '.dy-tv-dot{width:8px;height:8px;border-radius:2px;display:inline-block;flex-shrink:0;}',
      '.dy-tv-badge{font-size:10.5px;font-weight:700;color:#64748b;padding:2px 6px;border-radius:4px;background:rgba(255,255,255,0.04);}',
      '.chart-wrap.dy-tv-active{overflow-x:hidden !important;}',
      '.chart-wrap.dy-tv-active > svg.chart-svg{display:none !important;}',
      '.chart-wrap.dy-tv-active + .chart-scroll-hint{display:none !important;}',
      '@media(max-width:768px){.dy-tv-stage{height:300px;}.dy-tv-stage.is-live{height:255px;}.dy-tv-bar{padding:6px 8px;gap:6px;}.dy-tv-btn{padding:4px 7px;font-size:11px;}.dy-tv-hud{top:6px;left:8px;padding:5px 8px;font-size:10.5px;max-width:calc(100% - 70px);}}'
    ].join('');
    document.head.appendChild(st);
  }

  function fmtPct(v) {
    if (!Number.isFinite(v)) return '—';
    return (v >= 0 ? '+' : '') + v.toFixed(2) + '%';
  }

  function dateSubtractDays(isoDate, days) {
    var ms = Date.parse(isoDate + 'T00:00:00Z');
    if (!Number.isFinite(ms)) return isoDate;
    return new Date(ms - days * 86400000).toISOString().slice(0, 10);
  }

  function applyRange(chart, allDates, rangeKey) {
    if (!chart || !allDates || allDates.length < 2) return;
    if (rangeKey === 'ALL') {
      chart.timeScale().fitContent();
      return;
    }
    var last = allDates[allDates.length - 1];
    var targetStart = allDates[0];
    if (rangeKey === '1M') targetStart = dateSubtractDays(last, 31);
    else if (rangeKey === '3M') targetStart = dateSubtractDays(last, 92);
    else if (rangeKey === '6M') targetStart = dateSubtractDays(last, 183);
    else if (rangeKey === '1Y') targetStart = dateSubtractDays(last, 366);
    else if (rangeKey === '3Y') targetStart = dateSubtractDays(last, 1096);
    else if (rangeKey === 'YTD') targetStart = last.slice(0, 4) + '-01-01';

    var fromIdx = 0;
    for (var i = 0; i < allDates.length; i++) {
      if (allDates[i] >= targetStart) { fromIdx = i; break; }
    }
    if (fromIdx >= allDates.length - 2) fromIdx = Math.max(0, allDates.length - 5);
    try {
      chart.timeScale().setVisibleRange({ from: allDates[fromIdx], to: last });
    } catch (_) {
      chart.timeScale().fitContent();
    }
  }

  function createBaseChart(stageEl, opts) {
    var LWC = window.LightweightCharts;
    var w = Math.max(stageEl.clientWidth || 640, 280);
    var h = Math.max(stageEl.clientHeight || (opts.isLive ? 300 : 360), 220);
    var chart = LWC.createChart(stageEl, {
      width: w,
      height: h,
      layout: {
        background: { type: LWC.ColorType.Solid, color: TV_BG },
        textColor: TV_TEXT,
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif',
        fontSize: 11,
        attributionLogo: false
      },
      grid: {
        vertLines: { color: TV_GRID },
        horzLines: { color: TV_GRID }
      },
      crosshair: {
        mode: LWC.CrosshairMode.Magnet,
        vertLine: { color: 'rgba(148,163,184,0.45)', width: 1, style: LWC.LineStyle.Dashed, labelBackgroundColor: '#2962ff' },
        horzLine: { color: 'rgba(148,163,184,0.45)', width: 1, style: LWC.LineStyle.Dashed, labelBackgroundColor: '#2962ff' }
      },
      rightPriceScale: {
        borderColor: TV_BORDER,
        scaleMargins: { top: 0.14, bottom: 0.08 }
      },
      timeScale: {
        borderColor: TV_BORDER,
        timeVisible: false,
        rightOffset: 4,
        minBarSpacing: 0.5
      },
      localization: {
        locale: 'zh-CN',
        priceFormatter: function (p) {
          return (p >= 0 ? '+' : '') + Number(p).toFixed(1) + '%';
        }
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true }
    });
    return chart;
  }

  var chartRegistry = new Map();

  function destroyChartFor(key) {
    var rec = chartRegistry.get(key);
    if (!rec) return;
    try { if (rec.ro) rec.ro.disconnect(); } catch (_) {}
    try { if (rec.chart) rec.chart.remove(); } catch (_) {}
    chartRegistry.delete(key);
  }

  function renderRefBacktestTv() {
    if (!window.LightweightCharts) return false;
    var svg = document.getElementById('refSvgChart');
    if (!svg) return false;
    var wrap = svg.closest('.chart-wrap');
    if (!wrap) return false;
    if (typeof window.hasVipAccess === 'function' && !window.hasVipAccess()) return false;
    if (typeof window.ensureVipMapsLoaded !== 'function' || !window.DingyingBacktest) return false;

    var p = window.ensureVipMapsLoaded();
    var checked = window.DingyingBacktest.normalizeBacktestRef(p && p.backtest_ref);
    if (!checked || !checked.ok || !checked.ref || !Array.isArray(checked.ref.dates) || checked.ref.dates.length < 5) {
      return false;
    }

    injectTvStyles();
    var refData = checked.ref;
    var dates = refData.dates;
    var n = dates.length;

    var rawMeta = [
      { key: 'v4a', name: 'DY-Alpha 4.0', color: '#f59e0b' },
      { key: 'v4', name: '标准版', color: '#ef4444' },
      { key: 'v4v', name: '风控版', color: '#10b981' },
      { key: 'v4m', name: '医药增强版', color: '#3b82f6' }
    ].filter(function (s) { return Array.isArray(refData[s.key]) && refData[s.key].length === n; });

    rawMeta.sort(function (a, b) {
      var ra = refData[a.key][n - 1] / (refData[a.key][0] || 1);
      var rb = refData[b.key][n - 1] / (refData[b.key][0] || 1);
      return rb - ra;
    });
    var visibleMeta = rawMeta.slice(0, 3);
    visibleMeta.push({ key: 'hs300', name: '沪深300基准', color: '#94a3b8', dashed: true });

    var activeFlags = window.refSeries || {};
    var shownSeries = visibleMeta.filter(function (s) {
      return activeFlags[s.key] !== false && Array.isArray(refData[s.key]) && refData[s.key].length === n;
    });
    if (!shownSeries.length) shownSeries = visibleMeta.slice(0, 1);

    destroyChartFor('refSvgChart');
    var host = wrap.querySelector('.dy-tv-wrap[data-tv-id="refSvgChart"]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'dy-tv-wrap';
      host.setAttribute('data-tv-id', 'refSvgChart');
      wrap.insertBefore(host, svg);
    }
    host.innerHTML =
      '<div class="dy-tv-bar">' +
        '<div class="dy-tv-group" data-tv-ranges>' +
          '<button type="button" class="dy-tv-btn" data-range="3M">3M</button>' +
          '<button type="button" class="dy-tv-btn" data-range="6M">6M</button>' +
          '<button type="button" class="dy-tv-btn" data-range="1Y">1Y</button>' +
          '<button type="button" class="dy-tv-btn" data-range="3Y">3Y</button>' +
          '<button type="button" class="dy-tv-btn" data-range="YTD">YTD</button>' +
          '<button type="button" class="dy-tv-btn is-active" data-range="ALL">全部</button>' +
        '</div>' +
        '<div class="dy-tv-group" data-tv-scales>' +
          '<button type="button" class="dy-tv-btn is-active" data-scale="normal">收益%</button>' +
          '<button type="button" class="dy-tv-btn" data-scale="log">对数</button>' +
          '<button type="button" class="dy-tv-btn" data-reset="1">重置</button>' +
          '<span class="dy-tv-badge">滚轮/双指缩放</span>' +
        '</div>' +
      '</div>' +
      '<div class="dy-tv-stage"><div class="dy-tv-hud"></div></div>';

    wrap.classList.add('dy-tv-active');
    var stageEl = host.querySelector('.dy-tv-stage');
    var hudEl = host.querySelector('.dy-tv-hud');
    var chart = createBaseChart(stageEl, { isLive: false });
    var LWC = window.LightweightCharts;

    var seriesList = [];
    var valueByDate = new Map();
    for (var i = 0; i < n; i++) valueByDate.set(dates[i], {});

    shownSeries.forEach(function (meta, idx) {
      var arr = refData[meta.key];
      var base = Number(arr[0]) || 1;
      var pts = [];
      for (var j = 0; j < n; j++) {
        var pct = (Number(arr[j]) / base - 1) * 100;
        if (!Number.isFinite(pct)) continue;
        pts.push({ time: dates[j], value: Number(pct.toFixed(2)) });
        var row = valueByDate.get(dates[j]);
        if (row) row[meta.key] = pct;
      }
      var s;
      if (idx === 0 && !meta.dashed) {
        s = chart.addAreaSeries({
          lineColor: meta.color,
          topColor: 'rgba(245, 158, 11, 0.28)',
          bottomColor: 'rgba(245, 158, 11, 0.01)',
          lineWidth: 2.5,
          priceLineVisible: true,
          lastValueVisible: true
        });
      } else {
        s = chart.addLineSeries({
          color: meta.color,
          lineWidth: meta.dashed ? 1.5 : 2,
          lineStyle: meta.dashed ? LWC.LineStyle.Dashed : LWC.LineStyle.Solid,
          priceLineVisible: false,
          lastValueVisible: true
        });
      }
      s.setData(pts);
      seriesList.push({ meta: meta, series: s });
    });

    function renderHud(dateStr) {
      var d = dateStr || dates[n - 1];
      var row = valueByDate.get(d) || valueByDate.get(dates[n - 1]) || {};
      var items = shownSeries.map(function (m) {
        var v = row[m.key];
        var cls = Number.isFinite(v) ? (v >= 0 ? '#f87171' : '#34d399') : '#94a3b8';
        return '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:' + m.color + '"></span>' +
          '<span>' + m.name + '</span><strong style="color:' + cls + '">' + fmtPct(v) + '</strong></span>';
      });
      var topKey = shownSeries[0] && shownSeries[0].key;
      if (topKey && topKey !== 'hs300' && Number.isFinite(row[topKey]) && Number.isFinite(row.hs300)) {
        var alpha = row[topKey] - row.hs300;
        items.push('<span class="dy-tv-hud-item" style="color:#fbbf24"><strong>超额 ' + fmtPct(alpha) + '</strong></span>');
      }
      hudEl.innerHTML = '<div class="dy-tv-hud-date">' + d + '</div><div class="dy-tv-hud-row">' + items.join('') + '</div>';
    }
    renderHud(dates[n - 1]);

    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) {
        renderHud(dates[n - 1]);
        return;
      }
      var t = typeof param.time === 'string' ? param.time : null;
      if (t) renderHud(t);
    });

    stageEl.addEventListener('dblclick', function () {
      chart.timeScale().fitContent();
    });

    host.querySelectorAll('[data-range]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        host.querySelectorAll('[data-range]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        applyRange(chart, dates, btn.getAttribute('data-range'));
      });
    });

    host.querySelectorAll('[data-scale]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        host.querySelectorAll('[data-scale]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        var mode = btn.getAttribute('data-scale') === 'log' ? LWC.PriceScaleMode.Logarithmic : LWC.PriceScaleMode.Normal;
        chart.priceScale('right').applyOptions({ mode: mode });
      });
    });

    var resetBtn = host.querySelector('[data-reset]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        host.querySelectorAll('[data-range]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-range') === 'ALL');
        });
        chart.timeScale().fitContent();
      });
    }

    chart.timeScale().fitContent();

    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function (entries) {
      for (var k = 0; k < entries.length; k++) {
        var cw = Math.floor(entries[k].contentRect.width);
        if (cw > 120) chart.applyOptions({ width: cw });
      }
    }) : null;
    if (ro) ro.observe(stageEl);

    chartRegistry.set('refSvgChart', { chart: chart, ro: ro, dates: dates });
    return true;
  }

  function renderLiveTv(svgId, tipId, navPoints, opts) {
    if (!window.LightweightCharts) return false;
    var svg = document.getElementById(svgId);
    if (!svg || !Array.isArray(navPoints) || navPoints.length < 2) return false;
    var wrap = svg.closest('.chart-wrap');
    if (!wrap) return false;

    injectTvStyles();
    var label = (opts && opts.label) || '自动组合净值';
    var benchmarkLabel = (opts && opts.benchmarkLabel) || '同期沪深300';

    destroyChartFor(svgId);
    var host = wrap.querySelector('.dy-tv-wrap[data-tv-id="' + svgId + '"]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'dy-tv-wrap';
      host.setAttribute('data-tv-id', svgId);
      wrap.insertBefore(host, svg);
    }
    host.innerHTML =
      '<div class="dy-tv-bar">' +
        '<div class="dy-tv-group">' +
          '<button type="button" class="dy-tv-btn" data-range="1M">1M</button>' +
          '<button type="button" class="dy-tv-btn" data-range="3M">3M</button>' +
          '<button type="button" class="dy-tv-btn" data-range="6M">6M</button>' +
          '<button type="button" class="dy-tv-btn is-active" data-range="ALL">全部</button>' +
        '</div>' +
        '<div class="dy-tv-group">' +
          '<button type="button" class="dy-tv-btn" data-reset="1">重置</button>' +
          '<span class="dy-tv-badge">TradingView 引擎</span>' +
        '</div>' +
      '</div>' +
      '<div class="dy-tv-stage is-live"><div class="dy-tv-hud"></div></div>';

    wrap.classList.add('dy-tv-active');
    var stageEl = host.querySelector('.dy-tv-stage');
    var hudEl = host.querySelector('.dy-tv-hud');
    var chart = createBaseChart(stageEl, { isLive: true });
    var LWC = window.LightweightCharts;

    var mainPts = [];
    var benchPts = [];
    var byDate = new Map();
    var dates = [];
    for (var i = 0; i < navPoints.length; i++) {
      var pt = navPoints[i];
      if (!pt || !pt.date || !Number.isFinite(Number(pt.nav))) continue;
      var retPct = (Number(pt.nav) - 1) * 100;
      var benchPct = Number.isFinite(Number(pt.benchNav)) ? (Number(pt.benchNav) - 1) * 100 : null;
      if (byDate.has(pt.date)) continue;
      dates.push(pt.date);
      mainPts.push({ time: pt.date, value: Number(retPct.toFixed(2)) });
      if (benchPct !== null) benchPts.push({ time: pt.date, value: Number(benchPct.toFixed(2)) });
      byDate.set(pt.date, {
        date: pt.date,
        retPct: retPct,
        benchPct: benchPct,
        nav: Number(pt.nav),
        equity: Number(pt.equity)
      });
    }
    if (mainPts.length < 2) {
      destroyChartFor(svgId);
      wrap.classList.remove('dy-tv-active');
      return false;
    }

    var mainSeries = chart.addAreaSeries({
      lineColor: '#3b82f6',
      topColor: 'rgba(59, 130, 246, 0.30)',
      bottomColor: 'rgba(59, 130, 246, 0.02)',
      lineWidth: 2.4,
      priceLineVisible: true,
      lastValueVisible: true
    });
    mainSeries.setData(mainPts);

    // Overlay Buy/Sell markers from matching ledger events when present
    try {
      var ledgerSrc = svgId.toLowerCase().indexOf('public') >= 0
        ? (window.publicLedger || window.__publicLedger)
        : (window.myLedger || window.__myLedger);
      var evs = ledgerSrc && Array.isArray(ledgerSrc.events) ? ledgerSrc.events : [];
      var markers = [];
      for (var e = 0; e < evs.length; e++) {
        var ev = evs[e];
        if (!ev || !ev.date || !byDate.has(ev.date)) continue;
        if (ev.type === 'BUY') {
          markers.push({ time: ev.date, position: 'belowBar', color: '#f87171', shape: 'arrowUp', text: '买 ' + (ev.code || '') });
        } else if (ev.type === 'SELL') {
          markers.push({ time: ev.date, position: 'aboveBar', color: '#34d399', shape: 'arrowDown', text: '卖 ' + (ev.code || '') });
        }
      }
      if (markers.length && typeof mainSeries.setMarkers === 'function') {
        markers.sort(function (a, b) { return a.time < b.time ? -1 : (a.time > b.time ? 1 : 0); });
        mainSeries.setMarkers(markers);
      }
    } catch (_) {}

    if (benchPts.length >= 2) {
      var benchSeries = chart.addLineSeries({
        color: '#94a3b8',
        lineWidth: 1.5,
        lineStyle: LWC.LineStyle.Dashed,
        priceLineVisible: false,
        lastValueVisible: true
      });
      benchSeries.setData(benchPts);
    }

    function renderHud(dateStr) {
      var d = dateStr || dates[dates.length - 1];
      var r = byDate.get(d) || byDate.get(dates[dates.length - 1]);
      if (!r) return;
      var cls = r.retPct >= 0 ? '#f87171' : '#34d399';
      var parts = [
        '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:#3b82f6"></span>' +
          label + ' <strong style="color:' + cls + '">' + fmtPct(r.retPct) + '</strong></span>'
      ];
      if (r.benchPct !== null) {
        parts.push('<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:#94a3b8"></span>' +
          benchmarkLabel + ' <strong>' + fmtPct(r.benchPct) + '</strong></span>');
        parts.push('<span class="dy-tv-hud-item" style="color:#fbbf24"><strong>超额 ' + fmtPct(r.retPct - r.benchPct) + '</strong></span>');
      }
      if (Number.isFinite(r.equity) && r.equity > 0) {
        parts.push('<span class="dy-tv-hud-item" style="color:#cbd5e1">资产 ¥' + Math.round(r.equity).toLocaleString('zh-CN') + '</span>');
      }
      hudEl.innerHTML = '<div class="dy-tv-hud-date">' + r.date + '</div><div class="dy-tv-hud-row">' + parts.join('') + '</div>';
    }
    renderHud(dates[dates.length - 1]);

    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) { renderHud(dates[dates.length - 1]); return; }
      if (typeof param.time === 'string') renderHud(param.time);
    });

    stageEl.addEventListener('dblclick', function () { chart.timeScale().fitContent(); });
    host.querySelectorAll('[data-range]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        host.querySelectorAll('[data-range]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        applyRange(chart, dates, btn.getAttribute('data-range'));
      });
    });
    var resetBtn = host.querySelector('[data-reset]');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        host.querySelectorAll('[data-range]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-range') === 'ALL');
        });
        chart.timeScale().fitContent();
      });
    }

    chart.timeScale().fitContent();
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function (entries) {
      for (var k = 0; k < entries.length; k++) {
        var cw = Math.floor(entries[k].contentRect.width);
        if (cw > 120) chart.applyOptions({ width: cw });
      }
    }) : null;
    if (ro) ro.observe(stageEl);

    chartRegistry.set(svgId, { chart: chart, ro: ro, dates: dates });
    return true;
  }

  function installWrappers() {
    if (typeof window.renderBacktestRefChart === 'function' && !window.renderBacktestRefChart.__dyTvWrapped) {
      var origRef = window.renderBacktestRefChart;
      var wrappedRef = function () {
        var res = origRef.apply(this, arguments);
        try { renderRefBacktestTv(); } catch (_) {}
        return res;
      };
      wrappedRef.__dyTvWrapped = true;
      window.renderBacktestRefChart = wrappedRef;
    }

    if (typeof window.renderLiveSvgChartV2 === 'function' && !window.renderLiveSvgChartV2.__dyTvWrapped) {
      var origLive = window.renderLiveSvgChartV2;
      var wrappedLive = function (svgId, tipId, navPoints, opts) {
        var res = origLive.apply(this, arguments);
        try { renderLiveTv(svgId, tipId, navPoints, opts); } catch (_) {}
        return res;
      };
      wrappedLive.__dyTvWrapped = true;
      window.renderLiveSvgChartV2 = wrappedLive;
    }

    // Re-hydrate any live charts already drawn before this script loaded
    try {
      var calls = window.__dyLiveChartCallR67 || {};
      Object.keys(calls).forEach(function (k) {
        var c = calls[k];
        if (c && c.svgId && c.navPoints) renderLiveTv(c.svgId, c.tipId, c.navPoints, c.opts);
      });
    } catch (_) {}

    try { renderRefBacktestTv(); } catch (_) {}
  }

  window.DingyingTradingViewCharts = {
    version: '2026-12-10.1',
    renderRefBacktestTv: renderRefBacktestTv,
    renderLiveTv: renderLiveTv
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      installWrappers();
      setTimeout(installWrappers, 350);
    });
  } else {
    installWrappers();
    setTimeout(installWrappers, 350);
  }
})();
