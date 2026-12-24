window.DINGYING_CONFIG = {
  apiBase: 'https://api.dingying.cc.cd',
  alphaRuntimeApi: 'https://alpha.dingying.cc.cd/api/dy-alpha/live',
  alphaBriefApi: 'https://alpha.dingying.cc.cd/api/dy-alpha/brief',
  supportUrl: '',
  supportLabel: '联系管理员了解开通方式',
  membershipTerms: '开通 VIP 后即可解锁 DY-Alpha 6.4 个人全自动复利账本、每周调仓底牌与券商跟单精确算份；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
  preview: false,
  modelName: 'DingYing-Alpha',
  modelShort: 'DY-Alpha',
  release: '2026-12-23.65'
};

// 2026-12-23.65: Evict any pre-DY-Alpha-6.4 cached SWR snapshots before workspace-r2 hydrates
try {
  var _cutoffTs = 1798032000000;
  var _swrRaw = localStorage.getItem('dy_public_bt_summary_swr_v1');
  if (_swrRaw) {
    var _swrObj = JSON.parse(_swrRaw);
    var _swrSum = _swrObj && _swrObj.summary;
    var __dySeedSummaryR111 = _swrSum && _swrSum.bestKey && _swrSum.variants && _swrSum.variants[_swrSum.bestKey];
    var _swrUpd = Number(_swrSum && _swrSum.updatedAt || 0);
    if (!_swrSum || _swrUpd < _cutoffTs) {
      localStorage.removeItem('dy_public_bt_summary_swr_v1');
    }
  }
  var _sessRaw = localStorage.getItem('dy_session_swr_v1');
  if (_sessRaw) {
    var _sessObj = JSON.parse(_sessRaw);
    var _vpRef = _sessObj && _sessObj.vipPayload && _sessObj.vipPayload.backtest_ref;
    var _vpUpd = Number(_vpRef && _vpRef.updatedAt || 0);
    if (_vpRef && _vpUpd < _cutoffTs) {
      localStorage.removeItem('dy_session_swr_v1');
    }
  }
  var _staleBase = sessionStorage.getItem('dy_active_api_base_v1');
  if (_staleBase && _staleBase !== window.DINGYING_CONFIG.apiBase) {
    sessionStorage.removeItem('dy_active_api_base_v1');
  }
} catch (_) {}

window.__DY_ALPHA_STATE__ = {
  modelName: 'DingYing-Alpha',
  displayName: '鼎盈·Alpha',
  shortName: 'DY-Alpha',
  activeVersion: 'DY-Alpha 6.4',
  activeStrategyKey: 'v4a',
  regimeLabel: 'DY-Alpha 6.4 纯机构慢档引擎 · 在线巡航',
  totalRet: 128.51,
  cagr: 15.51,
  maxDd: -9.55,
  effectiveCapPct: 100,
  statusLight: 'green',
  statusLabel: '状态良好 · 在线巡航',
  plainSummaryZh: 'DY-Alpha 6.4 纯机构慢档引擎在线巡航中：以月频波动率管理 VAA/Faber 慢档与逆波动风险平价为核心，每周五 14:45–14:56 尾盘换仓，实时标的与权重请登录有效 VIP 账号查看。',
  epochNo: 11,
  lastTrainedAt: '2026-12-23',
  corpusDays: 1391,
  radarDays: 105,
  corpusRange: ['2021-03-31', '2026-12-23'],
  oosRange: ['2025-03-31', '2026-12-23'],
  candidatesTested: 257,
  decision: 'PROMOTE_DY64_INST_V1',
  fullMetrics: { totalRet: 128.51, cagr: 15.51, maxDd: -9.55, calmar: 1.62, sharpe: 1.28 },
  oosMetrics: { totalRet: 41.85, cagr: 22.39, maxDd: -9.55, calmar: 2.34, sharpe: 1.36 },
  metrics21Y: null,
  shadowLeaderboard: [
    { id: 'DY64', name: 'DY-Alpha 6.4 Pure Institutional Slow-Gear Engine · Vol-Managed VAA (DY64_INST_V1)', oosRet: 41.85, oosCagr: 22.39, oosMaxDd: -9.55, oosCalmar: 2.34, oosSharpe: 1.36, fullCalmar: 1.62, status: 'PROMOTED_ACTIVE' },
    { id: 'DY63', name: 'DY-Alpha 6.3 Pure Institutional Slow-Gear Engine (DY63_INST_V1)', oosRet: 22.6, oosCagr: 13.04, oosMaxDd: -9.02, oosCalmar: 1.45, oosSharpe: 0.82, fullCalmar: 1.01, status: 'SUPERSEDED_BY_DY64' },
    { id: 'DY62', name: 'DY-Alpha 6.2 Universal Engine (DY62_UNIVERSAL_V1)', oosRet: 138.61, oosCagr: 66.92, oosMaxDd: -10.49, oosCalmar: 6.38, oosSharpe: 2.17, fullCalmar: 4.29, status: 'SUPERSEDED_BY_DY63' },
    { id: 'LE5', name: 'DY-Alpha 5.0 Living Engine (DY5_LIVING_V1)', oosRet: 138.61, oosCagr: 66.92, oosMaxDd: -10.49, oosCalmar: 6.38, oosSharpe: 2.17, fullCalmar: 5.00, status: 'SUPERSEDED_BY_DY62' },
    { id: 'C148', name: 'DY-Alpha 5.0 Legacy (C148_SM06_20)', oosRet: 126.51, oosCagr: 61.88, oosMaxDd: -10.49, oosCalmar: 5.90, oosSharpe: 2.06, fullCalmar: 4.53, status: 'ARCHIVED' },
    { id: 'G06', name: 'DY-Alpha-M06 (70/30/0)', oosRet: 116.38, oosCagr: 57.14, oosMaxDd: -10.87, oosCalmar: 5.26, oosSharpe: 1.90, fullCalmar: 3.62, status: 'REJECTED_FULL_CALMAR' }
  ],
  evolutionLog: 'Release 2026-12-23.65 · DY-Alpha 6.4 波动率管理 VAA 纯机构慢档引擎 (DY64_INST_V1 · 零新增参数，复用 vol60 与 10% 下限实现风险调整动量排序与逆波动风险平价配仓) 定型上线；A 股近 6 年历史样本内 +128.51% (年化 15.51% / 回撤 -9.55% / Cal 1.62 / Sharpe 1.28)，样本外 +41.85% (Cal 2.34)，全球 8 大真实市场（含 3 大封存盲测箱）7 胜 1 平，前缀截断 MaxDiff=0.00e+0。'
};

try {
  if (typeof __dySeedSummaryR111 === 'object' && __dySeedSummaryR111) {
    if (typeof __dySeedSummaryR111.totalReturnPct === 'number') window.__DY_ALPHA_STATE__.totalRet = __dySeedSummaryR111.totalReturnPct;
    if (typeof __dySeedSummaryR111.cagrPct === 'number') window.__DY_ALPHA_STATE__.cagr = __dySeedSummaryR111.cagrPct;
    if (typeof __dySeedSummaryR111.maxDrawdownPct === 'number') window.__DY_ALPHA_STATE__.maxDd = -Math.abs(__dySeedSummaryR111.maxDrawdownPct);
    window.__DY_ALPHA_STATE__._syncedFromSummary = true;
  }
} catch (_) {}

// Native Runtime Shell Utilities (Cmd+K Quick Jump, Progress Bar, Network Toast & Strategy Banner — ZERO DOM/Copy Patching)
(function initNativeShellUtilities() {
  if (typeof window === 'undefined' || window.__dyNativeShellInit) return;
  window.__dyNativeShellInit = true;

  var VER = (window.__DY_ALPHA_STATE__ && window.__DY_ALPHA_STATE__.activeVersion) || 'DY-Alpha 6.4';

  window.__DY_HEALTH_LOG__ = window.__DY_HEALTH_LOG__ || [];
  function recordHealth(kind, msg) {
    try {
      window.__DY_HEALTH_LOG__.push({ t: Date.now(), kind: kind, msg: String(msg || '').slice(0, 160) });
      if (window.__DY_HEALTH_LOG__.length > 10) window.__DY_HEALTH_LOG__.shift();
    } catch (_) {}
  }
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('error', function (e) { recordHealth('error', e && e.message); });
    window.addEventListener('unhandledrejection', function (e) { recordHealth('rejection', e && e.reason); });
  }

  if (typeof document === 'undefined') return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function safeGoTab(tabId, scrollId) {
    try {
      if (typeof window.switchTab === 'function') {
        window.switchTab(tabId);
      } else {
        var btn = document.querySelector('[data-tab="' + tabId + '"], [onclick*="switchTab(\'' + tabId + '\')"]');
        if (btn) btn.click();
      }
      setTimeout(function () {
        if (scrollId) {
          var target = document.getElementById(scrollId);
          if (target && typeof target.scrollIntoView === 'function') {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 80);
    } catch (_) {}
  }

  function getQuickCommands() {
    var isAdmin = typeof window.isAdminUser === 'function' && window.isAdminUser();
    var cmds = [
      { title: '总览 · 今日操作与 6 年表现', sub: '首页看板', kw: '总览 首页 信号 overview', run: function () { safeGoTab('overview'); } },
      { title: '自动量化舱 · 跟单算份', sub: '精确买卖份数', kw: '量化 账本 算份 手数 calc ledger', run: function () { safeGoTab('calc'); } },
      { title: '盘面情报 · 今日消息与持仓体检', sub: '市场资讯', kw: '情报 新闻 资讯 体检 news', run: function () { safeGoTab('news'); } },
      { title: VER + ' 策略说明', sub: '牛熊成绩单', kw: '策略 回测 说明 dy-alpha tdx', run: function () { safeGoTab('tdx'); } },
      { title: '账号与会员中心', sub: '权益与安全', kw: '账号 会员 密码 vip account', run: function () { safeGoTab('account'); } },
      { title: '返回页面顶部', sub: '一键回顶', kw: '顶部 top scroll', run: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); } }
    ];
    if (isAdmin) {
      cmds.push({ title: '管理后台', sub: '会员与系统管理', kw: '管理 后台 admin', run: function () { safeGoTab('admin'); } });
    }
    return cmds;
  }

  var cmdkEl = null;
  function openQuickJumpR87() {
    if (cmdkEl) return;
    var allCmds = getQuickCommands();
    var filtered = allCmds.slice();
    var activeIdx = 0;
    var backdrop = document.createElement('div');
    backdrop.className = 'dy-cmdk-backdrop-r87';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML =
      '<div class="dy-cmdk-box-r87">' +
      '<div class="dy-cmdk-head-r87"><span style="color:#e5c158;font-size:14px;">⌘</span>' +
      '<input type="text" class="dy-cmdk-input-r87" placeholder="输入模块名快速直达（如：算份、情报、策略、账号）…" autocomplete="off" />' +
      '<span style="font-size:11px;color:#788aa4;">ESC</span></div>' +
      '<div class="dy-cmdk-list-r87"></div>' +
      '<div class="dy-cmdk-foot-r87"><span>↑↓ 选择 · 点击或回车直达</span><span>鼎盈 · ' + esc(VER) + '</span></div>' +
      '</div>';
    document.body.appendChild(backdrop);
    cmdkEl = backdrop;
    var input = backdrop.querySelector('.dy-cmdk-input-r87');
    var listEl = backdrop.querySelector('.dy-cmdk-list-r87');

    function close() {
      if (!cmdkEl) return;
      document.removeEventListener('keydown', onKey, true);
      if (cmdkEl.parentNode) cmdkEl.parentNode.removeChild(cmdkEl);
      cmdkEl = null;
    }
    function syncActiveClass() {
      var btns = listEl.querySelectorAll('.dy-cmdk-item-r87');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('is-active', i === activeIdx);
    }
    function renderList() {
      listEl.innerHTML = '';
      if (!filtered.length) {
        listEl.innerHTML = '<div style="padding:18px;text-align:center;font-size:12px;color:#7f91ac;">未找到匹配的页面</div>';
        return;
      }
      if (activeIdx >= filtered.length) activeIdx = 0;
      filtered.forEach(function (cmd, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dy-cmdk-item-r87' + (idx === activeIdx ? ' is-active' : '');
        btn.innerHTML = '<span>' + esc(cmd.title) + '</span><span class="dy-cmdk-sub-r87">' + esc(cmd.sub) + '</span>';
        btn.addEventListener('mouseenter', function () { activeIdx = idx; syncActiveClass(); });
        btn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); close(); cmd.run(); });
        listEl.appendChild(btn);
      });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (filtered.length) { activeIdx = (activeIdx + 1) % filtered.length; syncActiveClass(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (filtered.length) { activeIdx = (activeIdx - 1 + filtered.length) % filtered.length; syncActiveClass(); } }
      else if (e.key === 'Enter') { e.preventDefault(); if (filtered[activeIdx]) { var fn = filtered[activeIdx].run; close(); fn(); } }
    }
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      filtered = q ? allCmds.filter(function (c) { return (c.title + ' ' + c.sub + ' ' + c.kw).toLowerCase().indexOf(q) !== -1; }) : allCmds.slice();
      activeIdx = 0;
      renderList();
    });
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onKey, true);
    renderList();
    setTimeout(function () { try { input.focus(); } catch (_) {} }, 20);
  }

  document.addEventListener('click', function (e) {
    var trig = e.target && e.target.closest ? e.target.closest('#dyCmdkTriggerR65, .dy-cmdk-trigger-r65') : null;
    if (trig) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); openQuickJumpR87(); }
  }, true);
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'k') {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); openQuickJumpR87();
    }
  }, true);

  var progressEl = null;
  function startTopProgress() {
    if (progressEl || !document.body) return;
    progressEl = document.createElement('div');
    progressEl.id = 'dyTopProgressR86';
    document.body.appendChild(progressEl);
    requestAnimationFrame(function () { if (progressEl) progressEl.style.width = '64%'; });
  }
  function finishTopProgress() {
    if (!progressEl) return;
    progressEl.style.width = '100%';
    setTimeout(function () {
      if (!progressEl) return;
      progressEl.style.opacity = '0';
      setTimeout(function () {
        if (progressEl && progressEl.parentNode) progressEl.parentNode.removeChild(progressEl);
        progressEl = null;
      }, 280);
    }, 160);
  }

  var netTimer = null;
  function showNetToast(online, text) {
    if (!document.body) return;
    var el = document.getElementById('dyNetToastR86');
    if (!el) {
      el = document.createElement('div');
      el.id = 'dyNetToastR86';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.className = online ? 'is-online is-show' : 'is-show';
    el.innerHTML = '<span class="dy-net-dot"></span><span>' + esc(text) + '</span>';
    if (netTimer) clearTimeout(netTimer);
    if (online) netTimer = setTimeout(function () { if (el) el.classList.remove('is-show'); }, 2600);
  }
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('offline', function () { showNetToast(false, '网络已断开 · 恢复后将自动同步最新行情'); });
    window.addEventListener('online', function () { showNetToast(true, '网络已恢复 · 正在同步最新行情'); });
  }

  function renderBanner(state) {
    var tabTdx = document.getElementById('tab-tdx');
    if (!tabTdx || !state) return;
    var banner = document.getElementById('dyAlphaBannerR85');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'dyAlphaBannerR85';
      banner.className = 'dy-alpha-banner-r85';
      tabTdx.insertBefore(banner, tabTdx.firstChild);
    }
    var dotCls = state.statusLight === 'red' ? ' is-red' : (state.statusLight === 'amber' ? ' is-amber' : '');
    banner.innerHTML =
      '<div class="dy-alpha-banner-top-r87">' +
      '<div class="dy-alpha-banner-left-r85">' +
      '<span>' + esc(state.displayName || '鼎盈·Alpha') + ' 智能引擎</span>' +
      '<span class="dy-alpha-badge-r85"><span class="dy-alpha-dot-r85' + dotCls + '"></span>' + esc(state.statusLabel || (VER + ' 运行中')) + '</span>' +
      '</div>' +
      '<div class="dy-alpha-banner-right-r85">近 6 年模拟累计 <strong>+' + Number(state.totalRet || 128.51).toFixed(2) + '%</strong> · 年化 <strong>+' + Number(state.cagr || 15.51).toFixed(2) + '%</strong> · 最大回撤 ' + Number(state.maxDd || -9.55).toFixed(2) + '%</div>' +
      '</div>' +
      '<div class="dy-alpha-plain-r87">' + esc(state.plainSummaryZh || '大盘环境平稳，当前持仓暂无明显利空冲击，每周五 14:45–14:56 尾盘换仓。') + '</div>';
  }

  var lastPublishedSummary = null;
  function applyPublishedSummary(s) {
    if (s === lastPublishedSummary) return;
    lastPublishedSummary = s;
    if (!s || !s.bestKey || !s.variants || !s.variants[s.bestKey]) return;
    try {
      localStorage.setItem('dy_public_bt_summary_swr_v1', JSON.stringify({ at: Date.now(), summary: s }));
    } catch (_) {}
    var v = s.variants[s.bestKey];
    var st = window.__DY_ALPHA_STATE__;
    if (st) {
      st.activeStrategyKey = s.bestKey;
      if (typeof v.totalReturnPct === 'number') st.totalRet = v.totalReturnPct;
      if (typeof v.cagrPct === 'number') st.cagr = v.cagrPct;
      if (typeof v.maxDrawdownPct === 'number') st.maxDd = -Math.abs(v.maxDrawdownPct);
      st._syncedFromSummary = true;
      renderBanner(st);
    }
    try {
      if (typeof window.renderOverviewAutoMatrix === 'function') window.renderOverviewAutoMatrix();
      if (typeof window.renderOverviewWealthSimulator === 'function') window.renderOverviewWealthSimulator();
    } catch (_) {}
  }

  function syncChampionFromSummary() {
    if (typeof window.getPublicSummaryV2 !== 'function') return;
    window.getPublicSummaryV2().then(applyPublishedSummary).catch(function () {});
  }
  window.addEventListener('dy-public-summary-loaded', function (event) {
    applyPublishedSummary(event.detail);
  });

  function hydrateBriefIdle() {
    var briefUrl = window.DINGYING_CONFIG && window.DINGYING_CONFIG.alphaBriefApi;
    if (!briefUrl || typeof fetch !== 'function') return;
    var run = function () {
      syncChampionFromSummary();
      var token = '';
      try { token = String(localStorage.getItem('etf_dashboard_session_token_v1') || '').trim(); } catch (_) {}
      if (!/^[a-f0-9]{64}$/i.test(token)) return;
      fetch(briefUrl, { mode: 'cors', credentials: 'omit', headers: { Authorization: 'Bearer ' + token } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.ok || !d.brief) return;
          var st = window.__DY_ALPHA_STATE__;
          if (!st._syncedFromSummary && d.activeVersion === st.activeVersion) {
            if (typeof d.totalRet === 'number') st.totalRet = d.totalRet;
            if (typeof d.cagr === 'number') st.cagr = d.cagr;
            if (typeof d.maxDd === 'number') st.maxDd = d.maxDd;
          }
          st.effectiveCapPct = Number(d.brief.effectiveCapPct ?? 100);
          st.statusLight = d.brief.statusLight || 'green';
          st.statusLabel = d.brief.statusLabel || '状态良好 · 安心持有';
          st.plainSummaryZh = d.brief.plainSummaryZh || st.plainSummaryZh;
          window.__DY_ALPHA_LIVE_CAP__ = st.effectiveCapPct;
          renderBanner(st);
        })
        .catch(function () {});
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 400);
  }

  function boot() {
    startTopProgress();
    renderBanner(window.__DY_ALPHA_STATE__);
    window.addEventListener('load', finishTopProgress, { once: true });
    setTimeout(finishTopProgress, 700);
    hydrateBriefIdle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();

;(function __DY_CLIENT_TELEMETRY_2026121113__() {
  if (typeof window === 'undefined' || window.__DY_TELEMETRY_INSTALLED__) return;
  window.__DY_TELEMETRY_INSTALLED__ = true;
  var SENT_COUNT = 0;
  var MAX_PER_SESSION = 8;
  var SLOW_THRESHOLD_MS = 1500;
  var RECENT_KEYS = {};

  function getEndpoint() {
    var base = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd';
    return String(base).replace(/\/+$/, '') + '/api/telemetry/client';
  }

  function sendTelemetry(kind, payload) {
    try {
      if (SENT_COUNT >= MAX_PER_SESSION) return;
      var msg = String((payload && payload.message) || '').slice(0, 220);
      var ep = String((payload && payload.endpoint) || '').slice(0, 100);
      var dedupeKey = kind + '|' + ep + '|' + msg.slice(0, 60);
      var now = Date.now();
      if (RECENT_KEYS[dedupeKey] && now - RECENT_KEYS[dedupeKey] < 60000) return;
      RECENT_KEYS[dedupeKey] = now;
      SENT_COUNT += 1;
      var body = JSON.stringify({
        kind: kind,
        release: (window.DINGYING_CONFIG && window.DINGYING_CONFIG.release) || '2026-12-23.65',
        page: String((window.location && window.location.hash) || '#overview').slice(0, 48),
        message: msg,
        endpoint: ep,
        statusCode: payload && payload.statusCode != null ? payload.statusCode : null,
        durationMs: payload && payload.durationMs != null ? Math.round(payload.durationMs) : null,
        viewport: String(window.innerWidth || 0) + 'x' + String(window.innerHeight || 0)
      });
      var url = getEndpoint();
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        var blob = new Blob([body], { type: 'application/json' });
        if (navigator.sendBeacon(url, blob)) return;
      }
      if (typeof window.__dyOrigFetch === 'function') {
        window.__dyOrigFetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true,
          mode: 'cors',
          credentials: 'omit'
        }).catch(function () {});
      }
    } catch (_) {}
  }

  if (typeof window.addEventListener === 'function') {
    window.addEventListener('error', function (ev) {
      sendTelemetry('js_error', { message: (ev && ev.message) || 'Script error' });
    });
    window.addEventListener('unhandledrejection', function (ev) {
      var reason = ev && ev.reason;
      sendTelemetry('unhandled_rejection', { message: (reason && reason.message) || String(reason || 'Unhandled rejection') });
    });
  }

  if (typeof window.fetch === 'function') {
    var origFetch = window.fetch.bind(window);
    window.__dyOrigFetch = origFetch;
    window.fetch = function (input, init) {
      var rawUrl = typeof input === 'string' ? input : (input && input.url) || '';
      var apiBase = String((window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd').replace(/\/+$/, '');
      var isApiCall = rawUrl.indexOf(apiBase) === 0 && rawUrl.indexOf('/api/telemetry/client') === -1;
      if (!isApiCall) return origFetch(input, init);
      var t0 = Date.now();
      var cleanPath = rawUrl.slice(apiBase.length).split('?')[0];
      return origFetch(input, init).then(function (res) {
        var dt = Date.now() - t0;
        if (res && res.status >= 500) {
          sendTelemetry('api_error', { endpoint: cleanPath, statusCode: res.status, durationMs: dt, message: 'HTTP ' + res.status });
        } else if (dt >= SLOW_THRESHOLD_MS) {
          sendTelemetry('api_slow', { endpoint: cleanPath, statusCode: res ? res.status : 0, durationMs: dt, message: 'Slow API ' + dt + 'ms' });
        }
        return res;
      }, function (err) {
        var dt = Date.now() - t0;
        var isAbort = err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')));
        if (!isAbort) {
          sendTelemetry('api_error', { endpoint: cleanPath, statusCode: 0, durationMs: dt, message: (err && err.message) || 'Network error' });
        }
        throw err;
      });
    };
  }
  window.__DY_TELEMETRY_SEND__ = sendTelemetry;
})();
