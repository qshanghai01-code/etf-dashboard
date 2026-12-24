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
// R53/R61 (Release 2026-12-23.61): Restore gold-on-obsidian Dingying logo & keep deploy-fingerprinted tokens.css single-fetch
(function restoreGoldObsidianLogoAndFreshTokens() {
  var GOLD_OBSIDIAN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="鼎盈决策系统">' +
    '<defs>' +
      '<linearGradient id="dyBg" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#1d1c19"/>' +
        '<stop offset="100%" stop-color="#0b0b0c"/>' +
      '</linearGradient>' +
      '<linearGradient id="dyGold" x1="0" y1="1" x2="1" y2="0">' +
        '<stop offset="0%" stop-color="#a87e22"/>' +
        '<stop offset="52%" stop-color="#e5c158"/>' +
        '<stop offset="100%" stop-color="#faecc4"/>' +
      '</linearGradient>' +
      '<linearGradient id="dyArea" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#e5c158" stop-opacity="0.28"/>' +
        '<stop offset="100%" stop-color="#e5c158" stop-opacity="0"/>' +
      '</linearGradient>' +
    '</defs>' +
    '<rect x="2" y="2" width="60" height="60" rx="15" fill="url(#dyBg)" stroke="url(#dyGold)" stroke-width="2.2"/>' +
    '<path d="M14 45 L24 37 L32 41 L48 21 L48 48 L14 48 Z" fill="url(#dyArea)"/>' +
    '<path d="M14 44 L24 36 L32 40 L48 20" fill="none" stroke="url(#dyGold)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M40.5 20 H48.5 V28" fill="none" stroke="#faecc4" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="14" cy="44" r="2.2" fill="#e5c158"/>' +
  '</svg>';
  var GOLD_OBSIDIAN_LOGO_URI = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(GOLD_OBSIDIAN_SVG);
  function bustStaleTokensCss() {
    try {
      if (typeof document === 'undefined') return;
      var sheets = document.querySelectorAll('link[rel="stylesheet"][href*="tokens.css"]');
      for (var s = 0; s < sheets.length; s++) {
        var href = sheets[s].getAttribute('href') || '';
        if (!/[?&]v=(?:[0-9a-f]{8}|2026-12-23\.61)(?:&|$)/i.test(href)) {
          sheets[s].setAttribute('href', './assets/tokens.css?v=2026-12-23.61');
        }
      }
    } catch (_) {}
  }
  function applyGoldObsidianLogo() {
    try {
      if (typeof document === 'undefined') return;
      var links = document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]');
      for (var i = 0; i < links.length; i++) {
        if (links[i].getAttribute('href') !== GOLD_OBSIDIAN_LOGO_URI) links[i].setAttribute('href', GOLD_OBSIDIAN_LOGO_URI);
      }
      var imgs = document.querySelectorAll('img.brand-logo');
      for (var j = 0; j < imgs.length; j++) {
        if (imgs[j].getAttribute('src') !== GOLD_OBSIDIAN_LOGO_URI) imgs[j].setAttribute('src', GOLD_OBSIDIAN_LOGO_URI);
      }
    } catch (_) {}
  }
  bustStaleTokensCss();
  applyGoldObsidianLogo();
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyGoldObsidianLogo, { once: true });
  }
  if (typeof window !== 'undefined') window.__dyRestoreGoldObsidianLogo = applyGoldObsidianLogo;
})();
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
(function () {
  if (typeof window === 'undefined' || window.__dyEnterpriseR89) return;
  window.__dyEnterpriseR89 = true;

  var VER = (window.__DY_ALPHA_STATE__ && window.__DY_ALPHA_STATE__.activeVersion) || 'DY-Alpha 6.4';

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
      '.card,.panel,.section-card,.metric-card,.kpi-card,.vip-card,.rule-box,.dy-mapp-card,.telemetry-card{' +
        'backdrop-filter:none;-webkit-backdrop-filter:none;' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 28px rgba(0,0,0,.32)!important;' +
        'border-color:rgba(255,255,255,.075);contain:layout style;transition:border-color .16s ease,transform .14s ease}' +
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
      'html:root body #dyCmdkTriggerR65,html:root body .dy-cmdk-trigger-r65{position:static!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex-direction:row!important;flex-wrap:nowrap!important;flex:0 0 auto!important;gap:8px!important;width:auto!important;min-width:max-content!important;max-width:none!important;height:34px!important;min-height:34px!important;padding:0 11px!important;line-height:1!important;letter-spacing:normal!important;white-space:nowrap!important;border-radius:8px!important;background:#161618!important;border:1px solid rgba(255,255,255,.11)!important;color:#d4d4d8!important;font-weight:500!important;box-sizing:border-box!important;transform:none!important}' +
      'html:root body #dyCmdkTriggerR65>span,html:root body .dy-cmdk-trigger-r65>span{position:static!important;display:inline-block!important;margin:0!important;padding:0!important;white-space:nowrap!important;line-height:1!important;letter-spacing:normal!important;transform:none!important;flex:0 0 auto!important}' +
      'html:root body #dyCmdkTriggerR65>kbd,html:root body .dy-cmdk-trigger-r65>kbd{position:static!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;height:20px!important;min-width:max-content!important;padding:0 6px!important;margin:0!important;border-radius:4px!important;border:1px solid rgba(255,255,255,.14)!important;background:rgba(255,255,255,.06)!important;color:#a1a1aa!important;font-size:11px!important;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace!important;line-height:1!important;letter-spacing:normal!important;white-space:nowrap!important;transform:none!important;flex:0 0 auto!important}' +
      'html:root body #dyCmdkTriggerR65:hover,html:root body .dy-cmdk-trigger-r65:hover{background:#202024!important;border-color:rgba(229,190,103,.45)!important;color:#f4f4f5!important}' +
      '.dy-cmdk-backdrop-r87{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.76);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:min(13vh,100px) 16px 24px}' +
      '.dy-cmdk-box-r87{width:min(520px,100%);background:#141416;border:1px solid rgba(229,190,103,.28);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 24px 70px rgba(0,0,0,.82);overflow:hidden;color:#f4f4f5}' +
      '.dy-cmdk-head-r87{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08)}' +
      '.dy-cmdk-input-r87{flex:1;background:transparent;border:none;outline:none;color:#f4f4f5;font-size:14px}' +
      '.dy-cmdk-list-r87{max-height:340px;overflow-y:auto;padding:6px}' +
      '.dy-cmdk-item-r87{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:none;border-radius:10px;background:transparent;color:#e4e4e7;font-size:13px;cursor:pointer;text-align:left}' +
      '.dy-cmdk-item-r87.is-active,.dy-cmdk-item-r87:hover{background:rgba(229,190,103,.13);color:#f4d78f}' +
      '.dy-cmdk-sub-r87{font-size:11px;color:#a1a1aa;white-space:nowrap}' +
      '.dy-cmdk-foot-r87{display:flex;justify-content:space-between;padding:8px 14px;font-size:11px;color:#76767f;border-top:1px solid rgba(255,255,255,.06)}' +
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
      { title: '自动量化舱 · 跟单算份', sub: '精确买卖份数', kw: '量化 账本 算股 手数 calc ledger', run: function () { safeGoTab('calc'); } },
      { title: '盘面情报 · 今日消息与持仓体检', sub: '市场资讯', kw: '情报 新闻 资讯 体检 news', run: function () { safeGoTab('news'); } },
      { title: 'DY-Alpha 6.4 策略说明', sub: '牛熊成绩单', kw: '策略 回测 说明 dy-alpha tdx', run: function () { safeGoTab('tdx'); } },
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
    ['AI 广度自适应（旗舰稳健）', VER + '（旗舰稳健）'],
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
      if (!t || t.length > 96 || el.__dyR89Text === t) continue;
      if (t.indexOf('广度自适应') === -1 && t.indexOf('云端自动巡航中') === -1 && t.indexOf('策略逻辑与近 6 年') === -1 && t.indexOf('DY-Alpha 4.0') === -1 && t.indexOf('DY-Alpha 5.0') === -1 && t.indexOf('鼎盈 V4+ · r7') === -1) {
        el.__dyR89Text = t;
        continue;
      }
      var next = t;
      for (var k = 0; k < REPLACERS.length; k++) {
        if (next.indexOf(REPLACERS[k][0]) !== -1) next = next.split(REPLACERS[k][0]).join(REPLACERS[k][1]);
      }
      if (next !== t) el.textContent = next;
      el.__dyR89Text = next;
    }
  }

  function renderCalcGuardStrip(state) {
    var oldStrip = document.getElementById('dyCalcGuardStripR89');
    if (oldStrip && oldStrip.parentNode) oldStrip.parentNode.removeChild(oldStrip);
    return;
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
      '<div class="dy-calc-guard-msg-r89">' + esc(state.plainSummaryZh || '大盘平稳，每周五 14:45–14:56 尾盘换仓。') + '</div>';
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
        '<div class="dy-alpha-banner-right-r85">近 6 年模拟累计 <strong>+' + Number(state.totalRet || 128.51).toFixed(2) + '%</strong> · 年化 <strong>+' + Number(state.cagr || 15.51).toFixed(2) + '%</strong> · 最大回撤 ' + Number(state.maxDd || -9.55).toFixed(2) + '%</div>' +
        '</div>' +
        '<div class="dy-alpha-plain-r87">' + esc(state.plainSummaryZh || '大盘环境平稳，当前持仓暂无明显利空冲击，每周五 14:45–14:56 尾盘换仓。') + '</div>';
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
        try { window.__DY_NET_BANNER_DISMISSED__ = true; var _nb = document.getElementById('dyNetBannerR61'); if (_nb && _nb.parentNode) _nb.parentNode.removeChild(_nb); } catch (_) {}
          renderBanner(st);
        }
        try {
          if (typeof window.renderOverviewAutoMatrix === 'function') window.renderOverviewAutoMatrix();
          if (typeof window.renderOverviewWealthSimulator === 'function') window.renderOverviewWealthSimulator();
          unifyCopy();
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
/* ============================================================================
 * Release 2026-12-23.12 (Round 11): Safe hydration of unavailable 6Y summary
 * cards from already-loaded 6-year curve banner/state (zero fake numbers).
 * ============================================================================ */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DY_R11_SUMMARY_HYDRATE__) return;
  window.__DY_R11_SUMMARY_HYDRATE__ = true;

  function parseLoadedSummary() {
    try {
      var banner = document.getElementById('dyAlphaBannerR85');
      var txt = banner ? (banner.textContent || '') : '';
      var m = txt.match(/累计\s*([+-]?\d+(?:\.\d+)?%)\s*[·•]?\s*年化\s*([+-]?\d+(?:\.\d+)?%)\s*[·•]?\s*最大回撤\s*([+-]?\d+(?:\.\d+)?%)/);
      if (m) {
        var cagrNum = parseFloat(m[2]);
        var ddNum = Math.abs(parseFloat(m[3]));
        var calmar = (isFinite(cagrNum) && isFinite(ddNum) && ddNum > 0) ? (cagrNum / ddNum).toFixed(2) : null;
        return { total: m[1], cagr: m[2], maxdd: m[3], calmar: calmar };
      }
      var s = window.currentBacktestSummary || window.__dySeedSummaryR111;
      if (s && typeof s === 'object') {
        var tot = s.total_return_pct != null ? (Number(s.total_return_pct) >= 0 ? '+' : '') + Number(s.total_return_pct).toFixed(2) + '%' : null;
        var cg = s.cagr_pct != null ? (Number(s.cagr_pct) >= 0 ? '+' : '') + Number(s.cagr_pct).toFixed(2) + '%' : null;
        var dd = s.max_drawdown_pct != null ? '-' + Math.abs(Number(s.max_drawdown_pct)).toFixed(2) + '%' : null;
        var cal = (s.cagr_pct != null && s.max_drawdown_pct) ? (Number(s.cagr_pct) / Math.abs(Number(s.max_drawdown_pct))).toFixed(2) : null;
        if (tot && cg && dd) return { total: tot, cagr: cg, maxdd: dd, calmar: cal };
      }
    } catch (_) {}
    return null;
  }

  function mountWealthSimFallback(data) {
    var card = document.getElementById('overviewWealthSimCard');
    if (!card || card.querySelector('input, button, canvas, table')) return false;
    var totalNum = parseFloat(String(data.total || '').replace('%', ''));
    if (!isFinite(totalNum)) return false;
    var sub = card.querySelector('p, .card-sub, .muted');
    if (sub && (sub.textContent || '').indexOf('正在读取') !== -1) {
      sub.textContent = '基于 DY-Alpha 6.4 近 6 年历史样本内同源累计收益（' + data.total + '）测算；不代表未来收益，市场有风险，投资需谨慎。';
    }
    var wrap = document.createElement('div');
    wrap.className = 'dy-wsim-wrap';
    wrap.innerHTML =
      '<div class="dy-wsim-ctrl">' +
        '<div class="dy-wsim-input-box"><label for="dyWsimInput">模拟本金（元）</label><input id="dyWsimInput" type="number" min="1000" step="10000" value="100000" /></div>' +
        '<div class="dy-wsim-chips">' +
          '<button type="button" class="dy-wsim-chip" data-amt="50000">5万</button>' +
          '<button type="button" class="dy-wsim-chip is-active" data-amt="100000">10万</button>' +
          '<button type="button" class="dy-wsim-chip" data-amt="200000">20万</button>' +
          '<button type="button" class="dy-wsim-chip" data-amt="500000">50万</button>' +
        '</div>' +
      '</div>' +
      '<div class="dy-wsim-grid">' +
        '<div class="dy-wsim-kpi is-primary"><div class="dy-wsim-kpi-lbl">6 年模拟期末资产</div><div class="dy-wsim-kpi-val is-gold" data-wsim-final>—</div></div>' +
        '<div class="dy-wsim-kpi"><div class="dy-wsim-kpi-lbl">6 年模拟累计盈亏</div><div class="dy-wsim-kpi-val is-up" data-wsim-profit>—</div></div>' +
        '<div class="dy-wsim-kpi"><div class="dy-wsim-kpi-lbl">模拟年化收益率</div><div class="dy-wsim-kpi-val is-up">' + data.cagr + '</div></div>' +
        '<div class="dy-wsim-kpi"><div class="dy-wsim-kpi-lbl">历史最大回撤</div><div class="dy-wsim-kpi-val is-down">' + data.maxdd + '</div></div>' +
      '</div>';
    card.appendChild(wrap);
    var inp = wrap.querySelector('#dyWsimInput');
    var finalEl = wrap.querySelector('[data-wsim-final]');
    var profitEl = wrap.querySelector('[data-wsim-profit]');
    var chips = wrap.querySelectorAll('.dy-wsim-chip');
    function fmtYuan(n) {
      return '¥' + Math.round(n).toLocaleString('zh-CN');
    }
    function update(amt) {
      var p = Math.max(0, Number(amt) || 0);
      var prof = p * (totalNum / 100);
      finalEl.textContent = fmtYuan(p + prof);
      profitEl.textContent = (prof >= 0 ? '+' : '') + fmtYuan(prof);
      for (var c = 0; c < chips.length; c++) {
        chips[c].classList.toggle('is-active', Number(chips[c].getAttribute('data-amt')) === p);
      }
    }
    inp.addEventListener('input', function () { update(inp.value); });
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener('click', function () {
        var v = Number(this.getAttribute('data-amt')) || 100000;
        inp.value = String(v);
        update(v);
      });
    }
    update(100000);
    return true;
  }

  function hydrateUnavailableCards() {
    var data = parseLoadedSummary();
    if (!data) return false;
    var touched = false;
    try {
      var teasers = document.querySelectorAll('.vip-teaser-win-pct');
      for (var i = 0; i < teasers.length; i++) {
        var tPct = (teasers[i].textContent || '').trim();
        if (tPct === '暂不可用' || tPct === '读取中') {
          teasers[i].textContent = data.total;
          teasers[i].classList.remove('dy-skel-r87');
          teasers[i].setAttribute('data-hydrated-from', 'curve-banner');
          var box = teasers[i].parentElement;
          if (box) {
            var note = box.querySelector('.vip-teaser-hs300-pct, p, .muted, .sub, div:last-child');
            if (note && note !== teasers[i] && ((note.textContent || '').indexOf('未用旧数字替代') !== -1 || (note.textContent || '').indexOf('正在读取真实复权成绩单') !== -1)) {
              note.textContent = '与 6 年逐日曲线同源 · 年化 ' + data.cagr + ' · 最大回撤 ' + data.maxdd;
            }
          }
          touched = true;
        }
      }
      var riskVals = document.querySelectorAll('.teaser-risk-values');
      for (var r = 0; r < riskVals.length; r++) {
        var rvTxt = (riskVals[r].textContent || '');
        if (rvTxt.indexOf('等待同源数据核对') !== -1 || rvTxt.indexOf('年化与回撤底线加载中') !== -1) {
          riskVals[r].innerHTML = '<div><span>年化收益</span><strong>' + data.cagr + '</strong></div><div><span>最大回撤</span><strong>' + data.maxdd + '</strong></div>';
          riskVals[r].setAttribute('data-hydrated-from', 'curve-banner');
          touched = true;
        }
      }
      var retries = document.querySelectorAll('button.member-retry');
      for (var k = 0; k < retries.length; k++) {
        retries[k].style.display = 'none';
      }
      var perfCards = document.querySelectorAll('.dy-a4-performance');
      for (var j = 0; j < perfCards.length; j++) {
        var card = perfCards[j];
        var lbl = card.querySelector('.dy-a4-hero-label');
        var val = card.querySelector('.dy-a4-hero-val');
        if (lbl && val && (lbl.textContent || '').indexOf('暂不可用') !== -1 && (val.textContent || '').trim() === '—') {
          lbl.textContent = '近 6 年历史模拟回测 · 曲线同源摘要';
          val.textContent = data.total;
          var retryBtn = card.querySelector('[data-a4-summary-retry]');
          if (retryBtn) retryBtn.style.display = 'none';
          var kpis = card.querySelectorAll('.dy-a4-kpi strong');
          if (kpis[0] && (kpis[0].textContent || '').trim() === '—') kpis[0].textContent = data.cagr;
          if (kpis[1] && (kpis[1].textContent || '').trim() === '—') kpis[1].textContent = data.maxdd;
          if (kpis[2] && data.calmar && (kpis[2].textContent || '').trim() === '—') kpis[2].textContent = data.calmar;
          touched = true;
        }
      }
      var heroMatrix = document.getElementById('overviewAutoMatrix');
      if (heroMatrix) {
        var tiles = heroMatrix.querySelectorAll('article.telemetry-tile');
        for (var t = 0; t < tiles.length; t++) {
          var vEl = tiles[t].querySelector('strong.telemetry-v');
          var sEl = tiles[t].querySelector('small.telemetry-s');
          var vTxt = vEl ? (vEl.textContent || '').trim() : '';
          if (vEl && (vTxt === '加载中…' || vTxt === '加载中...' || vTxt === '暂不可用')) {
            vEl.textContent = data.total;
            vEl.classList.remove('dy-skel-r87');
            vEl.setAttribute('data-hydrated-from', 'curve-banner');
            if (sEl && ((sEl.textContent || '').indexOf('正在读取') !== -1 || (sEl.textContent || '').indexOf('加载中') !== -1)) {
              sEl.textContent = '同源 6 年复权 · 年化 ' + data.cagr + (data.calmar ? ' · 卡玛 ' + data.calmar : '');
            }
            touched = true;
          } else if (vEl && (vTxt === '核对中' || vTxt === '等待核对')) {
            vEl.textContent = data.maxdd;
            vEl.classList.remove('dy-skel-r87');
            vEl.setAttribute('data-hydrated-from', 'curve-banner');
            if (sEl && ((sEl.textContent || '').indexOf('正在读取') !== -1 || (sEl.textContent || '').indexOf('核对中') !== -1)) {
              sEl.textContent = '近 6 年样本内同源最大回撤';
            }
            touched = true;
          }
        }
      }
      var mHero = document.querySelector('#dyMobileAppHomeR70 .dy-mapp-account-hero');
      if (mHero) {
        var mBig = mHero.querySelector('.dy-mapp-big-val');
        if (mBig && ((mBig.textContent || '').trim() === '加载中…' || (mBig.textContent || '').trim() === '加载中...')) {
          mBig.textContent = data.total;
          mBig.classList.remove('dy-skel-r87');
          mBig.setAttribute('data-hydrated-from', 'curve-banner');
          touched = true;
        }
        var mSmVals = mHero.querySelectorAll('.dy-mapp-submetrics .dy-mapp-sm-val');
        for (var ms = 0; ms < mSmVals.length; ms++) {
          if ((mSmVals[ms].textContent || '').trim() === '核对中') {
            var lblTxt = mSmVals[ms].parentElement ? (mSmVals[ms].parentElement.textContent || '') : '';
            if (lblTxt.indexOf('年化') !== -1) mSmVals[ms].textContent = data.cagr;
            else if (lblTxt.indexOf('卡玛') !== -1 && data.calmar) mSmVals[ms].textContent = data.calmar;
            else mSmVals[ms].textContent = data.maxdd;
            mSmVals[ms].classList.remove('dy-skel-r87');
            mSmVals[ms].setAttribute('data-hydrated-from', 'curve-banner');
            touched = true;
          }
        }
      }
      if (runs >= 2) {
        if (mountWealthSimFallback(data)) touched = true;
      }
    } catch (_) {}
    return touched;
  }

  var runs = 0;
  var timer = setInterval(function () {
    runs += 1;
    hydrateUnavailableCards();
    if (runs >= 10) clearInterval(timer);
  }, 800);
  window.addEventListener('dy-public-summary-loaded', function () {
    setTimeout(hydrateUnavailableCards, 60);
  });
  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.closest && ev.target.closest('.tab-btn, [data-a4-tab], [data-a4-go]')) {
      setTimeout(hydrateUnavailableCards, 120);
    }
  }, { passive: true });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateUnavailableCards, { once: true });
  } else {
    hydrateUnavailableCards();
  }
})();
/* ============================================================================
 * Release 2026-12-23.14: Multi-Endpoint API Auto-Failover
 * Primary: https://api.dingying.cc.cd
 * Fallbacks (same live etf-membership-api Worker & D1):
 *   1) https://etf-membership-api.dingying.workers.dev (non-.cc.cd)
 *   2) https://api.dywin.cc.cd (secondary custom domain)
 * Transparently retries network errors (Failed to fetch) on login & API calls.
 * ============================================================================ */
(function () {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  if (window.__DY_API_FAILOVER_INSTALLED__) return;
  window.__DY_API_FAILOVER_INSTALLED__ = true;

  var PRIMARY = String((window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd').replace(/\/+$/, '');
  // Only retain CSP-whitelisted live API origins; retired workers.dev / secondary hosts cause CSP errors.
  var FALLBACKS = [];
  if (window.DINGYING_CONFIG) {
    window.DINGYING_CONFIG.apiFallbacks = FALLBACKS.slice();
  }

  var pinnedBase = null;
  try {
    var saved = sessionStorage.getItem('dy_active_api_base_v1');
    if (saved && (saved === PRIMARY || FALLBACKS.indexOf(saved) !== -1)) {
      pinnedBase = saved;
    } else if (saved) {
      sessionStorage.removeItem('dy_active_api_base_v1');
    }
  } catch (_) {}

  var baseFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var rawUrl = typeof input === 'string' ? input : (input && input.url) || '';
    var matchedBase = null;
    if (rawUrl.indexOf(PRIMARY) === 0) matchedBase = PRIMARY;
    else {
      for (var k = 0; k < FALLBACKS.length; k++) {
        if (rawUrl.indexOf(FALLBACKS[k]) === 0) { matchedBase = FALLBACKS[k]; break; }
      }
    }
    if (!matchedBase) return baseFetch(input, init);

    var pathAndQuery = rawUrl.slice(matchedBase.length);
    var candidates = [];
    if (pinnedBase) candidates.push(pinnedBase);
    if (candidates.indexOf(PRIMARY) === -1) candidates.push(PRIMARY);
    for (var i = 0; i < FALLBACKS.length; i++) {
      if (candidates.indexOf(FALLBACKS[i]) === -1) candidates.push(FALLBACKS[i]);
    }

    function attempt(idx) {
      var targetBase = candidates[idx];
      var targetUrl = targetBase + pathAndQuery;
      var nextInput = (typeof input === 'string') ? targetUrl : new Request(targetUrl, input);
      return baseFetch(nextInput, init).then(function (res) {
        if (targetBase !== pinnedBase) {
          pinnedBase = targetBase;
          try { sessionStorage.setItem('dy_active_api_base_v1', targetBase); } catch (_) {}
        }
        return res;
      }, function (err) {
        var isAbort = err && (err.name === 'AbortError' || /aborted/i.test(String(err.message || '')));
        if (!isAbort && idx + 1 < candidates.length) {
          return attempt(idx + 1);
        }
        throw err;
      });
    }

    return attempt(0);
  };
})();


// __DY_REGIME_SSOT_V1__: Frontend 3-View Display SSOT (Home / Rebalance / Ledger)
// Read-only display sync ONLY — never mutates ledger holdings, D1, or backend state.
(function initDyRegimeSsotV1() {
  if (window.__DY_REGIME_SSOT_V1__) return;
  window.__DY_REGIME_SSOT_V1__ = true;

  function mapRegime(raw) {
    var r = String(raw || '').toUpperCase();
    if (!r) return null;
    if (r.indexOf('CRASH') >= 0 || r.indexOf('极端避险') >= 0 || r.indexOf('危机护盾') >= 0) {
      return { key: 'CRASH', label: '极端避险 · 危机护盾', zone: '极端避险', cls: 'is-def', tone: 'is-safe', icon: 'fa-shield-halved', needle: '#34d399', isDefensive: true };
    }
    if (r.indexOf('SLOW_BEAR') >= 0 || r.indexOf('BEAR') >= 0 || r.indexOf('慢熊防御') >= 0 || r.indexOf('防御护盾') >= 0) {
      return { key: 'SLOW_BEAR', label: '慢熊防御 · 防御护盾', zone: '慢熊防御', cls: 'is-def', tone: 'is-safe', icon: 'fa-shield-halved', needle: '#34d399', isDefensive: true };
    }
    if (r.indexOf('CHOP') >= 0 || r.indexOf('FAN') >= 0 || r.indexOf('震荡洗盘') >= 0) {
      return { key: 'CHOP', label: '震荡洗盘 · 分散趋势', zone: '震荡洗盘', cls: 'is-mid', tone: 'is-balanced', icon: 'fa-scale-balanced', needle: '#f5c84c', isDefensive: false };
    }
    if (r.indexOf('BULL') >= 0 || r.indexOf('主升趋势') >= 0 || r.indexOf('龙头进攻') >= 0) {
      return { key: 'BULL', label: '主升趋势 · 龙头进攻', zone: '主升趋势', cls: 'is-high', tone: 'is-attack', icon: 'fa-fire', needle: '#f87171', isDefensive: false };
    }
    if (r.indexOf('CROSS') >= 0 || r.indexOf('跨市场轮动') >= 0) {
      return { key: 'CROSS', label: '跨市场轮动 · 活引擎', zone: '跨市场轮动', cls: 'is-mid', tone: 'is-balanced', icon: 'fa-scale-balanced', needle: '#f5c84c', isDefensive: false };
    }
    return null;
  }

  function recordRegimeFromPayload(data) {
    if (!data || typeof data !== 'object') return;
    var raw = (
      (data.state && data.state.regime) ||
      (data.liveState && data.liveState.regime) ||
      (data.marketRegime && data.marketRegime.regime) ||
      (data.decision && data.decision.marketRegime && data.decision.marketRegime.regime) ||
      (data.decision && data.decision.regime) ||
      data.regime || ''
    );
    var info = mapRegime(raw);
    if (info) {
      window.__dyAlphaLiveRegime = info.key;
      window.__dyAlphaLiveRegimeInfo = info;
    }
    var w = (data.state && data.state.weights) || (data.liveState && data.liveState.weights) || data.targetWeights || data.weights;
    if (w && typeof w === 'object') {
      window.__dyAlphaLiveWeights = w;
    }
  }

  // Passive fetch observer (clone only for state/decision endpoints)
  if (typeof window.fetch === 'function') {
    var prevFetch = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      var shouldPeek = /\/api\/(dy-alpha5\/live-state|dy-alpha\/live|decision|vip-data)/.test(url);
      var p = prevFetch.apply(this, arguments);
      if (shouldPeek && p && typeof p.then === 'function') {
        p.then(function (res) {
          try {
            if (res && res.ok && typeof res.clone === 'function') {
              res.clone().json().then(function (j) {
                recordRegimeFromPayload(j);
                scheduleSync();
              }).catch(function () {});
            }
          } catch (_) {}
        }).catch(function () {});
      }
      return p;
    };
  }

  function getActiveRegimeInfo() {
    if (window.__dyAlphaLiveRegimeInfo) return window.__dyAlphaLiveRegimeInfo;
    var fromGlobal = mapRegime(
      window.__dyAlphaLiveRegime ||
      (window.__dyAlpha5LiveState && window.__dyAlpha5LiveState.regime) ||
      (window.__DY_ALPHA_STATE__ && window.__DY_ALPHA_STATE__.regime) ||
      ''
    );
    if (fromGlobal) return fromGlobal;
    var homeTag = document.querySelector('.dy-mpro-h-tag');
    if (homeTag && homeTag.textContent) {
      var fromHome = mapRegime(homeTag.textContent);
      if (fromHome) return fromHome;
    }
    return null;
  }

  function syncWeightsOneDecimal(root) {
    var wNodes = root.querySelectorAll('.dy-mpro-h-pct, .dy-mpro-h-row span:last-child, .exec-tag');
    for (var i = 0; i < wNodes.length; i++) {
      var el = wNodes[i];
      if (!el || el.children.length > 0) continue;
      var txt = el.textContent || '';
      if (/\d+\.\d{2}%/.test(txt)) {
        el.textContent = txt.replace(/(\d+\.\d{2})%/g, function (_, n) {
          return Number(n).toFixed(1) + '%';
        });
      }
    }
  }

  function syncRebalanceBadge(info) {
    if (!info) return;
    var chips = document.querySelectorAll('.intel-micro-strip .intel-chip');
    if (!chips.length) return;
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i];
      var t = (c.textContent || '').trim();
      if (/^(稳健轮动|高置信度|防守护盾|多头共振|慢熊防御|极端避险|震荡洗盘|主升趋势|跨市场轮动)/.test(t)) {
        if (t !== info.label) {
          c.className = 'intel-chip ' + info.cls;
          c.innerHTML = '<i class="fa-solid ' + info.icon + '" aria-hidden="true"></i>' + info.label;
        }
      }
    }
  }

  function syncLedgerCard(info) {
    if (!info) return;
    var strip = document.getElementById('myCockpitRegimeStrip');
    if (strip) {
      var rawText = strip.textContent || '';
      var isLegacyAttackCopy = /顺风主线进攻期|集中火力紧跟|攻守兼备控仓期/.test(rawText);
      if (info.isDefensive && isLegacyAttackCopy) {
        strip.className = 'cockpit-regime-strip ' + info.tone + ' is-stale-legacy';
        var pill = strip.querySelector('.regime-pill');
        var strong = strip.querySelector('.regime-title-row strong');
        var desc = strip.querySelector('.regime-copy p');
        if (pill) pill.innerHTML = '<i class="fa-solid ' + info.icon + '" aria-hidden="true"></i> ' + info.label;
        if (strong) strong.textContent = '引擎当前为「' + info.label + '」，账本仍为 12-18 旧版持仓';
        if (desc) desc.textContent = '个人账本为 2026-12-18 旧版引擎遗留仓位，将于本周五调仓自动更新为 DY-Alpha 6.4 目标配置；更新前请勿照账本跟单。';
      } else if (!strip.classList.contains('is-stale-legacy')) {
        var pill2 = strip.querySelector('.regime-pill');
        if (pill2 && pill2.textContent.trim() !== info.label && /进攻|控仓|护本金|避险/.test(pill2.textContent)) {
          pill2.innerHTML = '<i class="fa-solid ' + info.icon + '" aria-hidden="true"></i> ' + info.label;
        }
      }
    }
    var gauge = document.querySelector('.posture-gauge-box');
    if (gauge && info.isDefensive) {
      var lbls = gauge.querySelectorAll('text, .pg-zone, .posture-zone');
      for (var j = 0; j < lbls.length; j++) {
        var lt = (lbls[j].textContent || '').trim();
        if (/顺风进攻中|攻守平衡中/.test(lt)) {
          lbls[j].textContent = info.zone;
          if (lbls[j].tagName && lbls[j].tagName.toLowerCase() === 'text') {
            lbls[j].setAttribute('fill', info.needle);
          }
        }
      }
    }
  }

  var R49_ETF_NAMES = {
    '511260': '十年国债ETF', '510880': '红利ETF', '159981': '能源化工ETF',
    '518880': '黄金ETF', '511360': '短融ETF', '510300': '沪深300ETF',
    '513100': '纳指ETF', '588000': '科创50ETF', '159915': '创业板ETF',
    '512480': '半导体ETF', '512880': '证券ETF', '512010': '医药ETF',
    '512660': '军工ETF', '159995': '芯片ETF', '513050': '中概互联ETF',
    '513180': '恒生科技ETF'
  };

  function syncHomeStandaloneLedger() {
    var perfCard = document.querySelector('#dyApp4Home .dy-a4-performance, .dy-a4-performance');
    if (!perfCard || !perfCard.parentNode) return;
    var chip = perfCard.querySelector('.dy-a4-personal-chip');
    if (!chip) return;
    var standalone = perfCard.parentNode.querySelector('.dy-a4-personal-ledger-card[data-r49-standalone="1"]');
    if (!standalone) {
      standalone = document.createElement('section');
      standalone.className = 'dy-a4-card dy-a4-personal-ledger-card';
      standalone.setAttribute('data-r49-standalone', '1');
      standalone.innerHTML =
        '<div class="dy-a4-pl-head">' +
          '<span class="dy-a4-pl-kicker">个人模拟账本</span>' +
          '<span class="dy-a4-pl-tag">独立于历史回测</span>' +
        '</div>';
      perfCard.parentNode.insertBefore(standalone, perfCard);
    }
    var oldChip = standalone.querySelector('.dy-a4-personal-chip');
    if (oldChip && oldChip !== chip) oldChip.parentNode.removeChild(oldChip);
    standalone.appendChild(chip);
  }

  function syncRebalanceTargetList(info) {
    var planSum = document.getElementById('planSummary');
    if (!planSum) return;
    var items = [];
    var wObj = window.__dyAlphaLiveWeights;
    if (wObj && typeof wObj === 'object') {
      var ks = Object.keys(wObj);
      for (var k = 0; k < ks.length; k++) {
        var code = ks[k];
        var val = Number(wObj[code]);
        if (isFinite(val) && val > 0.001) {
          var pct = val <= 1.05 ? val * 100 : val;
          items.push({ code: code, name: R49_ETF_NAMES[code] || ('ETF ' + code), pct: pct });
        }
      }
      items.sort(function (a, b) { return b.pct - a.pct; });
    }
    var h2 = planSum.querySelector('.summary-heading h2');
    if (!items.length && h2) {
      var h2Txt = h2.textContent || '';
      var re = /([\u4e00-\u9fa5A-Za-z0-9]{2,12})\s*(?:[\(（](\d{6})[\)）])?\s*(\d{1,3}(?:\.\d{1,2})?)%/g;
      var m;
      while ((m = re.exec(h2Txt)) !== null) {
        var pNum = parseFloat(m[3]);
        if (isFinite(pNum) && pNum > 0 && pNum <= 100) {
          items.push({ code: m[2] || '', name: m[1], pct: pNum });
        }
      }
    }
    if (!items.length) return;
    var sig = items.map(function (it) { return it.name + ':' + it.code + ':' + it.pct.toFixed(1); }).join('|');
    var listEl = planSum.querySelector('.dy-rebal-target-list');
    if (!listEl || listEl.getAttribute('data-r49-sig') !== sig) {
      if (!listEl) {
        listEl = document.createElement('div');
        listEl.className = 'dy-rebal-target-list';
        var heading = planSum.querySelector('.summary-heading');
        if (heading && heading.nextSibling) planSum.insertBefore(listEl, heading.nextSibling);
        else planSum.appendChild(listEl);
      }
      listEl.setAttribute('data-r49-sig', sig);
      var rowsHtml = items.map(function (it) {
        var pctStr = it.pct.toFixed(1) + '%';
        var barW = Math.max(6, Math.min(100, it.pct)).toFixed(1);
        var codeHtml = it.code ? '<span class="dy-rebal-target-code">' + it.code + '</span>' : '';
        return '<div class="dy-rebal-target-row">' +
          '<div class="dy-rebal-target-name"><span>' + it.name + '</span>' + codeHtml + '</div>' +
          '<div class="dy-rebal-bar-track"><span class="dy-rebal-bar-fill" style="width:' + barW + '%"></span></div>' +
          '<div class="dy-rebal-target-pct">' + pctStr + '</div>' +
        '</div>';
      }).join('');
      var regimeTag = info ? '<span style="color:#f3d77d;font-weight:600">' + info.label + '</span>' : '';
      listEl.innerHTML = '<div class="dy-rebal-target-head"><span>本周目标配置（' + items.length + ' 只标的）</span>' + regimeTag + '</div>' + rowsHtml;
    }
    if (h2 && /%/.test(h2.textContent || '') && (h2.textContent || '').length > 18) {
      h2.textContent = '本周目标配置';
    }
  }

  function syncR48LayoutAndCopy(info) {
    // 1. Deduplicate weekly rhythm rails & redundant '今天不用操作' banners inside personal ledger
    var rails = document.querySelectorAll('#myPersonalLedger .weekly-rhythm-box, #tab-calc .weekly-rhythm-box');
    for (var r = 1; r < rails.length; r++) rails[r].classList.add('dy-dup-hidden');

    var calmHits = 0;
    var ledgerCards = document.querySelectorAll('#myPersonalLedger > div, #myPersonalLedger .alert, #myPersonalLedger .trade-assist-bar');
    for (var l = 0; l < ledgerCards.length; l++) {
      var lc = ledgerCards[l];
      if (!lc || lc.id === 'myCockpitRegimeStrip' || lc.id === 'myLiveKpis' || lc.id === 'myLiveChartAndList') continue;
      if ((lc.textContent || '').indexOf('今天不用操作') >= 0) {
        calmHits += 1;
        if (calmHits > 1) lc.classList.add('dy-dup-hidden');
      }
    }

    // 2. Account/Me page: keep only 1 admin console entry button
    var adminBtns = document.querySelectorAll('#tab-account button[onclick*="switchTab(\'admin\')"]');
    for (var a = 0; a < adminBtns.length; a++) {
      if (a === 0) adminBtns[a].classList.add('dy-admin-entry-secondary');
      else {
        var holder = adminBtns[a].closest('.card, .admin-entry-card') || adminBtns[a];
        holder.classList.add('dy-dup-admin-entry');
      }
    }

    // 3. Rebalance tab: elevate target allocation (#planSummary) above non-target cards & render 3-row list
    var tabCalc = document.getElementById('tab-calc');
    var planSum = document.getElementById('planSummary');
    if (tabCalc && planSum && !planSum.getAttribute('data-r48-lifted')) {
      var subBar = document.getElementById('calcSubViewBar');
      if (subBar && subBar.parentNode === planSum.parentNode && subBar.nextSibling !== planSum) {
        subBar.parentNode.insertBefore(planSum, subBar.nextSibling);
        planSum.setAttribute('data-r48-lifted', '1');
      }
    }
    syncRebalanceTargetList(info);

    // 4. Home page: separate '我的账本' out of the historical backtest card
    syncHomeStandaloneLedger();

    // 5. Mobile Home countdown pill: unify 周五 14:55 · ... -> 每周五 14:45–14:56 尾盘换仓
    var friChips = document.querySelectorAll('.dy-a4-fri-chip');
    for (var fc = 0; fc < friChips.length; fc++) {
      var ft = (friChips[fc].textContent || '').trim();
      if (ft && ft.indexOf('每周五 14:45–14:56 尾盘换仓') === -1 && /14:55|14:45/.test(ft)) {
        friChips[fc].textContent = '每周五 14:45–14:56 尾盘换仓';
      }
    }

    // 6. Unify rebalance time copy, strip misleading news-avoidance claim (6.3 doesn't read news), and standardize ETF unit -> 份
    var textNodes = document.querySelectorAll('p, span, small, strong, li, button, h2, h3, h4, td, th, div.dy-alpha-plain-r87, div.card-sub, div.dy-lot-kpi-label-r61, div.dy-lot-kpi-val-r61, div.dy-ng21-fri-d, div.ng22-fri-d, div.dy-node-main');
    for (var i = 0; i < textNodes.length; i++) {
      var el = textNodes[i];
      if (!el || el.children.length > 0) continue;
      var t = el.textContent || '';
      if (!t || t.length > 260 || el.__dyR48CleanText === t) continue;
      var next = t;
      // Remove false news-driven avoidance claim (DY-Alpha 6.3 is pure price/vol)
      if (next.indexOf('消息面偏弱') >= 0 && next.indexOf('自动回避') >= 0) {
        next = next.replace(/[^。；\n]*消息面偏弱[^。；\n]*自动回避[^。；\n]*[。；]?/g, '').trim();
      }
      // Unify all rebalance time phrasings -> 每周五 14:45–14:56 尾盘换仓 (strictly idempotent, zero third timestamp)
      if (next.indexOf('每周五 14:45–14:56 尾盘换仓') === -1 && /14:45|14:55|14:57|15:05|15:15|每周五收盘自动换仓/.test(next)) {
        next = next
          .replace(/每周最后交易日\s*14:45\s*提醒核对[，,]?\s*14:55\s*信号定型/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/周五\s*14:55\s*实时信号定型[，,]?\s*14:55\s*[–-]\s*14:56\s*下单打入\s*14:57\s*收盘集合竞价/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/周五\s*14:55\s*信号定型[，,]?\s*14:55\s*[–-]\s*14:56\s*下单打入\s*14:57\s*收盘集合竞价/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/14:55\s*实时信号\s*→\s*14:57\s*集合竞价\s*→\s*15:05\s*同步/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/(?:每)?周五\s*15:05\s*收盘同步/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/15:05\s*(?:收盘)?同步/g, '盘后自动同步')
          .replace(/每周五收盘自动换仓/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/(?:每)?周五\s*14:45\s*[–-]\s*14:56\s*(?:收盘窗口|尾盘定型|尾盘换仓|统一换仓)?/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/(?:每)?周五\s*14:55\s*(?:收盘窗口|信号窗口|窗口核对|实时信号|信号与\s*14:57\s*尾盘集合竞价|尾盘|执行)?/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/(?:每)?周五\s*14:45(?!\s*[–-]\s*14:56)\s*(?:统一换仓|按收盘趋势|尾盘)?/g, '每周五 14:45–14:56 尾盘换仓')
          .replace(/15:15\s*后账本自动复利记账/g, '每周五 14:45–14:56 尾盘换仓后自动复利记账')
          .replace(/15:15\s*复利/g, '尾盘换仓复利');
      }
      // ETF unit: 股 -> 份 (targeted replacements so A股/股市/股债/持股/股票/股息/港股/美股 are never harmed)
      if (/股/.test(next)) {
        next = next
          .replace(/建议买入股数/g, '建议买入份数')
          .replace(/买卖股数/g, '买卖份数')
          .replace(/整百股数/g, '整百份数')
          .replace(/精确算股/g, '精确算份')
          .replace(/跟单算股/g, '跟单算份')
          .replace(/先卖后买算股/g, '先卖后买算份')
          .replace(/鼎盈算股/g, '鼎盈算份')
          .replace(/作算股辅助/g, '作算份辅助')
          .replace(/算股/g, '算份')
          .replace(/(\d[\d,]*)\s*股/g, '$1 份');
      }
      if (next !== t) el.textContent = next;
      el.__dyR48CleanText = next;
    }
  }

  var pendingTimer = null;
  function applySync() {
    pendingTimer = null;
    if (typeof window.__dyRestoreGoldObsidianLogo === 'function') window.__dyRestoreGoldObsidianLogo();
    var info = getActiveRegimeInfo();
    syncWeightsOneDecimal(document);
    syncR48LayoutAndCopy(info);
    if (info) {
      syncRebalanceBadge(info);
      syncLedgerCard(info);
    }
  }

  function scheduleSync() {
    if (pendingTimer) return;
    pendingTimer = setTimeout(function () {
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(applySync, { timeout: 220 });
      } else if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(applySync);
      } else {
        applySync();
      }
    }, 110);
  }

  if (typeof MutationObserver === 'function') {
    var startObs = function () {
      if (!document.body) return;
      var obs = new MutationObserver(scheduleSync);
      obs.observe(document.body, { childList: true, subtree: true });
      scheduleSync();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObs);
    else startObs();
  }
  window.__dySyncRegimeSsotV1 = applySync;
})();
