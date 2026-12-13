window.DINGYING_CONFIG = {
  apiBase: 'https://api.dingying.ccwu.cc',
  alphaRuntimeApi: 'https://alpha.dingying.ccwu.cc/api/dy-alpha/live',
  alphaBriefApi: 'https://alpha.dingying.ccwu.cc/api/dy-alpha/brief',
  supportUrl: '',
  supportLabel: '联系管理员了解开通方式',
  membershipTerms: '开通 VIP 后即可解锁 DY-Alpha 5.0 个人全自动复利账本、每周调仓底牌与券商跟单精确算股；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
  preview: false,
  modelName: 'DingYing-Alpha',
  modelShort: 'DY-Alpha',
  release: '2026-12-13.4'
};
// 2026-12-13.1: Evict any pre-Living-Engine cached SWR snapshots before workspace-r2 hydrates
try {
  var _cutoffTs = 1797142500000;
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
} catch (_) {}
window.__DY_ALPHA_STATE__ = {
  modelName: 'DingYing-Alpha',
  displayName: '鼎盈·Alpha',
  shortName: 'DY-Alpha',
  activeVersion: 'DY-Alpha 5.0',
  activeStrategyKey: 'v4a',
  regimeLabel: '系统性慢熊防御 · 三宝护盾主导',
  totalRet: 1037.56,
  cagr: 53.23,
  maxDd: -10.65,
  effectiveCapPct: 100,
  statusLight: 'green',
  statusLabel: '状态良好 · 护盾守盘',
  plainSummaryZh: '活引擎当前识别为慢熊防御态，已自动切入三宝危机护盾（豆粕 35% + 十年国债 65%），按周五 14:55 信号窗口稳健执行即可。',
  epochNo: 8,
  lastTrainedAt: '2026-12-13',
  corpusDays: 1383,
  radarDays: 105,
  corpusRange: ['2021-03-31', '2026-12-11'],
  oosRange: ['2025-03-31', '2026-12-11'],
  candidatesTested: 215,
  decision: 'PROMOTE_DY5_LIVING_V1',
  fullMetrics: { totalRet: 1037.56, cagr: 53.23, maxDd: -10.65, calmar: 5.00, sharpe: 2.11 },
  oosMetrics: { totalRet: 138.61, cagr: 66.92, maxDd: -10.49, calmar: 6.38, sharpe: 2.17 },
  metrics21Y: { multiple: 576.86, totalRet: 57586.0, cagr: 35.49, maxDd: -20.04, calmar: 1.77, sharpe: 1.64 },
  shadowLeaderboard: [
    { id: 'LE5', name: 'DY-Alpha 5.0 Living Engine (DY5_LIVING_V1)', oosRet: 138.61, oosCagr: 66.92, oosMaxDd: -10.49, oosCalmar: 6.38, oosSharpe: 2.17, fullCalmar: 5.00, status: 'PROMOTED_ACTIVE' },
    { id: 'C148', name: 'DY-Alpha 5.0 Legacy (C148_SM06_20)', oosRet: 126.51, oosCagr: 61.88, oosMaxDd: -10.49, oosCalmar: 5.90, oosSharpe: 2.06, fullCalmar: 4.53, status: 'SUPERSEDED_BY_LE5' },
    { id: 'G06', name: 'DY-Alpha-M06 (70/30/0)', oosRet: 116.38, oosCagr: 57.14, oosMaxDd: -10.87, oosCalmar: 5.26, oosSharpe: 1.90, fullCalmar: 3.62, status: 'REJECTED_FULL_CALMAR' },
    { id: 'G05', name: 'DY-Alpha-M05 (75/25/0)', oosRet: 117.31, oosCagr: 57.54, oosMaxDd: -10.96, oosCalmar: 5.25, oosSharpe: 1.89, fullCalmar: 3.64, status: 'REJECTED_FULL_CALMAR' }
  ],
  evolutionLog: 'Epoch #8 (2026-12-13) · DY-Alpha 5.0 活引擎 (DY5_LIVING_V1 · 五态体制研判 + 三静态专家动态路由) 实盘全栈接管上线：21年全周期 576.86x (35.49% / -20.04% / Cal 1.77 / Sharpe 1.64)，近6年 +1037.56% (53.23% / -10.65% / Cal 5.00 / Sharpe 2.11)，样本外 +138.61% (66.92% / Cal 6.38)，42点前缀截断零未来函数 MaxDiff=0.00000000 全通关。'
};
try {
  if (typeof __dySeedSummaryR111 === 'object' && __dySeedSummaryR111) {
    if (typeof __dySeedSummaryR111.totalReturnPct === 'number') window.__DY_ALPHA_STATE__.totalRet = __dySeedSummaryR111.totalReturnPct;
    if (typeof __dySeedSummaryR111.cagrPct === 'number') window.__DY_ALPHA_STATE__.cagr = __dySeedSummaryR111.cagrPct;
    if (typeof __dySeedSummaryR111.maxDrawdownPct === 'number') window.__DY_ALPHA_STATE__.maxDd = -Math.abs(__dySeedSummaryR111.maxDrawdownPct);
    window.__DY_ALPHA_STATE__._syncedFromSummary = true;
  }
} catch (_) {}
(function () {
  if (typeof window === 'undefined' || window.__dyEnterpriseR89) return;
  window.__dyEnterpriseR89 = true;

  var VER = (window.__DY_ALPHA_STATE__ && window.__DY_ALPHA_STATE__.activeVersion) || 'DY-Alpha 5.0';

  function patchCatalog(cat) {
    if (!cat || typeof cat !== 'object' || cat.__dyPatchedR89) return cat;
    try {
      if (cat.VARIANT_LABELS && typeof cat.VARIANT_LABELS === 'object' && !Object.isFrozen(cat.VARIANT_LABELS)) {
        cat.VARIANT_LABELS.v4a = VER;
      }
      var cloned = Object.assign({}, cat);
      if (cat.VARIANT_LABELS && typeof cat.VARIANT_LABELS === 'object') {
        cloned.VARIANT_LABELS = Object.assign({}, cat.VARIANT_LABELS, { v4a: VER });
      }
      if (cat.MODE_LABELS && typeof cat.MODE_LABELS === 'object') {
        cloned.MODE_LABELS = Object.assign({}, cat.MODE_LABELS, {
          v4_adaptive: VER + '（牛市进攻 · 弱市避险）'
        });
      }
      var rawPresets = cat.STRATEGY_PRESETS || cat.PRESETS;
      if (rawPresets && rawPresets.v4a && typeof rawPresets.v4a === 'object') {
        var nextPresets = Object.assign({}, rawPresets, {
          v4a: Object.assign({}, rawPresets.v4a, {
            label: VER,
            detail: '牛市自动满仓进攻，弱市自动控仓避险 · 鼎盈旗舰模型'
          })
        });
        if (cat.STRATEGY_PRESETS) cloned.STRATEGY_PRESETS = nextPresets;
        if (cat.PRESETS) cloned.PRESETS = nextPresets;
      }
      Object.defineProperty(cloned, '__dyPatchedR89', { value: true, enumerable: false });
      return cloned;
    } catch (_) {
      return cat;
    }
  }

  try {
    var _catalogVal = window.DingyingCatalog ? patchCatalog(window.DingyingCatalog) : undefined;
    Object.defineProperty(window, 'DingyingCatalog', {
      configurable: true,
      enumerable: true,
      get: function () { return _catalogVal; },
      set: function (v) { _catalogVal = patchCatalog(v); }
    });
  } catch (_) {}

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

  function injectStyles() {
    if (document.getElementById('dyEnterpriseStylesR89')) return;
    var st = document.createElement('style');
    st.id = 'dyEnterpriseStylesR89';
    st.textContent =
      'body *:not(.modal):not(.modal-backdrop):not(.dy-modal-backdrop):not(.dy-cmdk-backdrop-r87){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}' +
      '.card,.panel,.section-card,.metric-card,.kpi-card,.vip-card,.rule-box,.dy-mapp-card,.telemetry-card{' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 6px 20px rgba(0,0,0,.28)!important;' +
        'border-color:rgba(255,255,255,.085);contain:layout style;transition:border-color .16s ease,transform .14s ease}' +
      '.telemetry-card:hover,.metric-card:hover,.kpi-card:hover{border-color:rgba(229,193,88,.24)}' +
      '#myPersonalLedger,.backtest-section,.history-section{content-visibility:auto;contain-intrinsic-size:auto 460px}' +
      '[class*="watermark"],[id*="watermark"]{will-change:transform;transform:translateZ(0);pointer-events:none}' +
      'html{scroll-behavior:auto;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}' +
      '.telemetry-v,.dy-mapp-big-val,.metric-val,.kpi-val,[data-mh-ret],table td,table th,.dy-alpha-banner-right-r85{' +
        'font-variant-numeric:tabular-nums lining-nums;font-feature-settings:"tnum" 1,"lnum" 1}' +
      'button:not(:disabled),.btn:not(:disabled){transition:transform .12s ease,background-color .15s ease,border-color .15s ease,opacity .15s ease}' +
      'button:active:not(:disabled),.btn:active:not(:disabled){transform:scale(.985)}' +
      'button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid rgba(229,193,88,.68);outline-offset:2px}' +
      '::-webkit-scrollbar{width:6px;height:6px}' +
      '::-webkit-scrollbar-track{background:#080a0f}' +
      '::-webkit-scrollbar-thumb{background:rgba(148,163,184,.24);border-radius:999px}' +
      '::-webkit-scrollbar-thumb:hover{background:rgba(229,193,88,.45)}' +
      '@keyframes dyFadeInR87{from{opacity:.86;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}' +
      '.tab-pane.active,.tab-panel.active,[role="tabpanel"]:not([hidden]){animation:dyFadeInR87 .16s ease-out}' +
      '@keyframes dySkelPulseR87{0%{background-position:200% 0}100%{background-position:-200% 0}}' +
      '.dy-skel-r87{color:transparent!important;border-radius:8px;min-height:1.1em;' +
        'background:linear-gradient(90deg,rgba(255,255,255,.04) 25%,rgba(229,193,88,.12) 50%,rgba(255,255,255,.04) 75%);' +
        'background-size:200% 100%;animation:dySkelPulseR87 1.35s ease-in-out infinite;user-select:none}' +
      '#dyTopProgressR86{position:fixed;top:0;left:0;height:2px;width:0;z-index:99999;pointer-events:none;' +
        'background:linear-gradient(90deg,rgba(229,193,88,.35),#e5c158,#fef08a);' +
        'box-shadow:0 0 10px rgba(229,193,88,.45);transition:width .32s cubic-bezier(.22,1,.36,1),opacity .28s ease}' +
      '#dyNetToastR86{position:fixed;top:14px;left:50%;transform:translate(-50%,-16px);z-index:99998;opacity:0;pointer-events:none;' +
        'display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:600;' +
        'background:#111622;color:#f8fafc;border:1px solid rgba(229,193,88,.35);box-shadow:0 10px 28px rgba(0,0,0,.45);' +
        'transition:opacity .2s ease,transform .22s ease}' +
      '#dyNetToastR86.is-show{opacity:1;transform:translate(-50%,0)}' +
      '#dyNetToastR86 .dy-net-dot{width:7px;height:7px;border-radius:50%;background:#f59e0b}' +
      '#dyNetToastR86.is-online .dy-net-dot{background:#34d399}' +
      '.dy-alpha-badge-r85{display:inline-flex;align-items:center;gap:5px;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;color:#f3d77d;background:rgba(229,193,88,.14);border:1px solid rgba(229,193,88,.36);vertical-align:middle;white-space:nowrap}' +
      '.dy-alpha-dot-r85{width:6px;height:6px;border-radius:50%;background:#34d399;flex-shrink:0}' +
      '.dy-alpha-dot-r85.is-amber{background:#f59e0b}.dy-alpha-dot-r85.is-red{background:#ef4444}' +
      '.dy-alpha-banner-r85{display:flex;flex-direction:column;gap:8px;margin:0 0 14px 0;padding:13px 16px;border-radius:14px;background:#0e131b;border:1px solid rgba(229,193,88,.26);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 6px 20px rgba(0,0,0,.26)}' +
      '.dy-alpha-banner-top-r87{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}' +
      '.dy-alpha-banner-left-r85{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:14px;font-weight:700;color:#f8fafc}' +
      '.dy-alpha-banner-right-r85{font-size:12px;color:rgba(203,213,225,.88)}' +
      '.dy-alpha-banner-right-r85 strong{color:#e5c158;font-weight:700}' +
      '.dy-alpha-plain-r87{font-size:12.5px;line-height:1.55;color:rgba(226,232,240,.88);padding-top:8px;border-top:1px solid rgba(255,255,255,.06)}' +
      '#dyCalcGuardStripR89{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0 0 12px 0;padding:10px 14px;border-radius:12px;background:#0d131d;border:1px solid rgba(229,193,88,.22);font-size:12.5px;color:#e2e8f0}' +
      '#dyCalcGuardStripR89.is-warn{border-color:rgba(245,158,11,.45);background:rgba(245,158,11,.08)}' +
      '#dyCalcGuardStripR89.is-danger{border-color:rgba(239,68,68,.5);background:rgba(239,68,68,.1)}' +
      '.dy-calc-guard-left-r89{display:flex;align-items:center;gap:8px;font-weight:600;color:#f8fafc}' +
      '.dy-calc-guard-msg-r89{font-size:12px;color:rgba(203,213,225,.86)}' +
      '.dy-cmdk-backdrop-r87{position:fixed;inset:0;z-index:100000;background:rgba(4,6,11,.76);display:flex;align-items:flex-start;justify-content:center;padding:min(13vh,100px) 16px 24px}' +
      '.dy-cmdk-box-r87{width:min(520px,100%);background:#0d121d;border:1px solid rgba(229,193,88,.34);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 24px 70px rgba(0,0,0,.78);overflow:hidden;color:#f1f5f9}' +
      '.dy-cmdk-head-r87{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08)}' +
      '.dy-cmdk-input-r87{flex:1;background:transparent;border:none;outline:none;color:#f8fafc;font-size:14px}' +
      '.dy-cmdk-list-r87{max-height:340px;overflow-y:auto;padding:6px}' +
      '.dy-cmdk-item-r87{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:none;border-radius:10px;background:transparent;color:#e2e8f0;font-size:13px;cursor:pointer;text-align:left}' +
      '.dy-cmdk-item-r87.is-active,.dy-cmdk-item-r87:hover{background:rgba(229,193,88,.14);color:#fde68a}' +
      '.dy-cmdk-sub-r87{font-size:11px;color:#94a3b8;white-space:nowrap}' +
      '.dy-cmdk-foot-r87{display:flex;justify-content:space-between;padding:8px 14px;font-size:11px;color:#64748b;border-top:1px solid rgba(255,255,255,.06)}' +
      '@media(max-width:768px){.dy-alpha-badge-r85.is-topbar-only{display:none!important}.dy-alpha-banner-r85{padding:11px 13px}}';
    document.head.appendChild(st);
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
      }, 110);
    } catch (_) {}
  }

  function getQuickCommands() {
    var isAdmin = typeof window.isAdminUser === 'function' && window.isAdminUser();
    var cmds = [
      { title: '总览 · 今日操作与 6 年表现', sub: '首页看板', kw: '总览 首页 信号 overview', run: function () { safeGoTab('overview'); } },
      { title: '自动量化舱 · 跟单算股', sub: '精确买卖股数', kw: '量化 账本 算股 手数 calc ledger', run: function () { safeGoTab('calc'); } },
      { title: '盘面情报 · 今日消息与持仓体检', sub: '市场资讯', kw: '情报 新闻 资讯 体检 news', run: function () { safeGoTab('news'); } },
      { title: 'DY-Alpha 5.0 策略说明', sub: '牛熊成绩单', kw: '策略 回测 说明 dy-alpha tdx', run: function () { safeGoTab('tdx'); } },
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
    var oldBackdrops = document.querySelectorAll('.dy-cmdk-backdrop-r65');
    for (var j = 0; j < oldBackdrops.length; j++) {
      if (oldBackdrops[j].parentNode) oldBackdrops[j].parentNode.removeChild(oldBackdrops[j]);
    }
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
      '<input type="text" class="dy-cmdk-input-r87" placeholder="输入模块名快速直达（如：算股、情报、策略、账号）…" autocomplete="off" />' +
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
      }, 320);
    }, 180);
  }
  function syncSkeletons() {
    var els = document.querySelectorAll('.telemetry-v, .telemetry-sub, [data-mh-ret]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var t = (el.textContent || '').trim();
      var isLoading = !t || t === '—' || t.indexOf('正在读取') !== -1 || t.indexOf('加载中') !== -1;
      el.classList.toggle('dy-skel-r87', isLoading);
    }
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

  var REPLACERS = [
    ['DY-Alpha 4.0', VER],
    ['DY-Alpha 5.0', VER],
    ['鼎盈 V4+ · r7', '鼎盈 ' + VER + ' · r7'],
    ['近 6 年历史模拟累计收益（AI 广度自适应）', VER + ' 近 6 年历史模拟累计收益'],
    ['AI 广度自适应版（强牛自动满仓 · 弱市自动控仓避险）', VER + '（牛市进攻 · 弱市避险）'],
    ['AI 广度自适应版（强牛满仓 / 弱市控仓避险）', VER + '（牛市进攻 · 弱市避险）'],
    ['AI 广度自适应版（强牛满仓 · 弱市自动控仓）', VER + '（牛市进攻 · 弱市避险）'],
    ['AI 广度自适应版 · 强牛满仓/弱市风控', VER + ' · 牛市进攻/弱市避险'],
    ['AI 广度自适应（收益最高）', VER + '（收益最高）'],
    ['AI 广度自适应引擎', VER + ' 智能引擎'],
    ['鼎盈 AI 广度自适应版', '鼎盈 ' + VER],
    ['AI 广度自适应版', VER],
    ['AI 广度自适应', VER],
    ['云端自动巡航中', 'DY-Alpha 云端自进化巡航中'],
    ['策略逻辑与近 6 年牛熊成绩单', 'DY-Alpha 模型逻辑与近 6 年牛熊成绩单']
  ];

  function unifyTdxLegend() {
    try {
      var nodes = document.querySelectorAll('#tab-tdx [data-ref-legend="v4a"], #tab-tdx .pill, #tab-tdx .chip, #tab-tdx .ref-chip, #tab-tdx span');
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j];
        for (var i = 0; i < el.childNodes.length; i++) {
          var n = el.childNodes[i];
          if (n.nodeType === 3 && /广度自适应/.test(n.nodeValue || '')) {
            n.nodeValue = n.nodeValue.replace(/AI\s*广度自适应版?/g, VER);
          }
        }
      }
    } catch (_) {}
  }

  function unifyCopy() {
    if (document.title && document.title.indexOf('DY-Alpha') === -1) {
      document.title = '鼎盈 · ' + VER + ' 智能决策终端';
    }
    unifyTdxLegend();
    var sel = 'option,.telemetry-s,.telemetry-sub,.telemetry-k,.dy-mapp-big-label,.dy-mapp-hero-label,.sim-seg-btn,.dy-pillar-lbl,.card-title,.card-sub,button,h2,h3,h4,small,span,strong';
    var nodes = document.querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children && el.children.length > 0) continue;
      var t = el.textContent;
      if (!t || t.length > 96) continue;
      if (t.indexOf('广度自适应') === -1 && t.indexOf('云端自动巡航中') === -1 && t.indexOf('策略逻辑与近 6 年') === -1 && t.indexOf('DY-Alpha 4.0') === -1 && t.indexOf('DY-Alpha 5.0') === -1 && t.indexOf('鼎盈 V4+ · r7') === -1) continue;
      var next = t;
      for (var k = 0; k < REPLACERS.length; k++) {
        if (next.indexOf(REPLACERS[k][0]) !== -1) next = next.split(REPLACERS[k][0]).join(REPLACERS[k][1]);
      }
      if (next !== t) el.textContent = next;
    }
  }

  function renderCalcGuardStrip(state) {
    var host = document.getElementById('planSummary');
    if (!host || !host.parentNode) return;
    var strip = document.getElementById('dyCalcGuardStripR89');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'dyCalcGuardStripR89';
      host.parentNode.insertBefore(strip, host);
    }
    var cap = Number(state.effectiveCapPct ?? 100);
    var dotCls = state.statusLight === 'red' ? ' is-red' : (state.statusLight === 'amber' ? ' is-amber' : '');
    strip.className = state.statusLight === 'red' ? 'is-danger' : (state.statusLight === 'amber' ? 'is-warn' : '');
    strip.innerHTML =
      '<div class="dy-calc-guard-left-r89">' +
      '<span class="dy-alpha-dot-r85' + dotCls + '"></span>' +
      '<span>' + esc(VER) + ' 实时护航：' + esc(state.statusLabel || '状态良好') + '（安全仓位上限 ' + cap + '%）</span>' +
      '</div>' +
      '<div class="dy-calc-guard-msg-r89">' + esc(state.plainSummaryZh || '大盘平稳，按周五 14:55 窗口执行即可。') + '</div>';
  }

  function renderBanner(state) {
    var tabTdx = document.getElementById('tab-tdx');
    if (tabTdx) {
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
        '<div class="dy-alpha-banner-right-r85">近 6 年模拟累计 <strong>+' + Number(state.totalRet || 1037.56).toFixed(2) + '%</strong> · 年化 <strong>+' + Number(state.cagr || 53.23).toFixed(2) + '%</strong> · 最大回撤 ' + Number(state.maxDd || -10.65).toFixed(2) + '%</div>' +
        '</div>' +
        '<div class="dy-alpha-plain-r87">' + esc(state.plainSummaryZh || '大盘环境平稳，当前持仓暂无明显利空冲击，按周五 14:55 信号窗口稳健执行即可。') + '</div>';
    }
    renderCalcGuardStrip(state);
  }

  function mountClean() {
    var state = window.__DY_ALPHA_STATE__;
    if (!state) return;
    injectStyles();
    var brandTitle = document.querySelector('.brand-title, .topbar-brand-name, .brand h1, header .brand strong');
    if (brandTitle && !document.getElementById('dyAlphaBrandBadgeR85')) {
      var badge = document.createElement('span');
      badge.id = 'dyAlphaBrandBadgeR85';
      badge.className = 'dy-alpha-badge-r85 is-topbar-only';
      badge.innerHTML = '<span class="dy-alpha-dot-r85"></span>' + esc(VER);
      brandTitle.appendChild(badge);
    }
    var mobileHeroSub = document.querySelector('.dy-mapp-hero-sub');
    if (mobileHeroSub) mobileHeroSub.textContent = VER + ' · AI 智能轮动引擎';
    var oldBox = document.getElementById('dyAlphaCockpitR76');
    if (oldBox && oldBox.parentNode) oldBox.parentNode.removeChild(oldBox);
    renderBanner(state);
  }

  function syncChampionFromSummary() {
    var base = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.ccwu.cc';
    if (typeof fetch !== 'function') return;
    fetch(base + '/api/public-backtest-summary', { mode: 'cors', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var s = d && d.ok && d.summary;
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
        try { window.__DY_NET_BANNER_DISMISSED__ = true; var _nb = document.getElementById('dyNetBannerR61'); if (_nb && _nb.parentNode) _nb.parentNode.removeChild(_nb); } catch (_) {}
          renderBanner(st);
        }
        try {
          if (typeof window.renderOverviewAutoMatrix === 'function') window.renderOverviewAutoMatrix();
          if (typeof window.renderOverviewWealthSimulator === 'function') window.renderOverviewWealthSimulator();
          unifyCopy();
        } catch (_) {}
      })
      .catch(function () {});
  }

  function hydrateBriefIdle() {
    var briefUrl = window.DINGYING_CONFIG && window.DINGYING_CONFIG.alphaBriefApi;
    if (!briefUrl || typeof fetch !== 'function') return;
    var run = function () {
      syncChampionFromSummary();
      fetch(briefUrl, { mode: 'cors', credentials: 'omit' })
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

  var clickTimer = null;
  function scheduleUnify(delay) {
    if (clickTimer) clearTimeout(clickTimer);
    clickTimer = setTimeout(function () {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(unifyCopy, { timeout: 500 });
      else unifyCopy();
    }, delay);
  }

  function boot() {
    injectStyles();
    startTopProgress();
    mountClean();
    syncSkeletons();
    unifyCopy();
    setTimeout(function () { syncSkeletons(); unifyCopy(); finishTopProgress(); }, 650);
    setTimeout(function () { syncSkeletons(); unifyCopy(); }, 2000);
    hydrateBriefIdle();
    document.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('button, [role="tab"], .nav-btn, .tab-btn, select') : null;
      if (target) scheduleUnify(160);
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    injectStyles();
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
    var base = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.ccwu.cc';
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
        release: (window.DINGYING_CONFIG && window.DINGYING_CONFIG.release) || '2026-12-12.2',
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
      var apiBase = String((window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.ccwu.cc').replace(/\/+$/, '');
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
        sendTelemetry('api_error', { endpoint: cleanPath, statusCode: 0, durationMs: dt, message: (err && err.message) || 'Network error' });
        throw err;
      });
    };
  }
  window.__DY_TELEMETRY_SEND__ = sendTelemetry;
})();
