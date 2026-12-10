window.DINGYING_CONFIG = {
  apiBase: 'https://api.dingying.ccwu.cc',
  alphaRuntimeApi: 'https://alpha.dingying.ccwu.cc/api/dy-alpha/live',
  supportUrl: '',
  supportLabel: '联系管理员了解开通方式',
  membershipTerms: '开通 VIP 后即可解锁 DY-Alpha 4.0 个人全自动复利账本、每周调仓底牌与券商跟单精确算股；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
  preview: false,
  modelName: 'DingYing-Alpha',
  modelShort: 'DY-Alpha',
  release: '2026-12-09.86'
};
window.__DY_ALPHA_STATE__ = {
  modelName: 'DingYing-Alpha',
  displayName: '鼎盈·Alpha',
  shortName: 'DY-Alpha',
  activeVersion: 'DY-Alpha 4.0',
  activeStrategyKey: 'v4a',
  regimeLabel: '正常进攻（满仓许可）',
  totalRet: 1062.06,
  cagr: 53.7,
  maxDd: -14.8
};
(function () {
  if (typeof window === 'undefined' || window.__dyEnterpriseR86) return;
  window.__dyEnterpriseR86 = true;

  var VER = (window.__DY_ALPHA_STATE__ && window.__DY_ALPHA_STATE__.activeVersion) || 'DY-Alpha 4.0';

  /* 1. Intercept window.DingyingCatalog before first render so all dynamic UI uses DY-Alpha 4.0 */
  function patchCatalog(cat) {
    if (!cat || typeof cat !== 'object' || cat.__dyPatchedR86) return cat;
    try {
      if (cat.VARIANT_LABELS && typeof cat.VARIANT_LABELS === 'object') {
        cat.VARIANT_LABELS = Object.assign({}, cat.VARIANT_LABELS, { v4a: VER });
      }
      if (cat.MODE_LABELS && typeof cat.MODE_LABELS === 'object') {
        cat.MODE_LABELS = Object.assign({}, cat.MODE_LABELS, {
          v4_adaptive: VER + '（牛市进攻 · 弱市避险）'
        });
      }
      if (cat.PRESETS && cat.PRESETS.v4a && typeof cat.PRESETS.v4a === 'object') {
        cat.PRESETS = Object.assign({}, cat.PRESETS, {
          v4a: Object.assign({}, cat.PRESETS.v4a, {
            label: VER,
            detail: '牛市自动满仓进攻，弱市自动控仓避险 · 鼎盈旗舰模型'
          })
        });
      }
      Object.defineProperty(cat, '__dyPatchedR86', { value: true, enumerable: false });
    } catch (_) {}
    return cat;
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

  /* 2. Silent frontend reliability sentinel */
  window.__DY_HEALTH_LOG__ = window.__DY_HEALTH_LOG__ || [];
  function recordHealth(kind, msg) {
    try {
      window.__DY_HEALTH_LOG__.push({ t: Date.now(), kind: kind, msg: String(msg || '').slice(0, 160) });
      if (window.__DY_HEALTH_LOG__.length > 10) window.__DY_HEALTH_LOG__.shift();
    } catch (_) {}
  }
  window.addEventListener('error', function (e) { recordHealth('error', e && e.message); });
  window.addEventListener('unhandledrejection', function (e) { recordHealth('rejection', e && e.reason); });

  if (typeof document === 'undefined') return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* 3. Enterprise Obsidian/Gold Design System + 60fps Compositor Polish */
  function injectStyles() {
    if (document.getElementById('dyEnterpriseStylesR86')) return;
    var st = document.createElement('style');
    st.id = 'dyEnterpriseStylesR86';
    st.textContent =
      /* 60fps GPU Smoothness: disable heavy non-modal blur, use cheap specular elevation */
      'body *:not(.modal):not(.modal-backdrop):not(.dy-modal-backdrop){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}' +
      '.card,.panel,.section-card,.metric-card,.kpi-card,.vip-card,.rule-box,.dy-mapp-card,.telemetry-card{' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 6px 20px rgba(0,0,0,.28)!important;' +
        'border-color:rgba(255,255,255,.085);contain:layout style;transition:border-color .16s ease,transform .14s ease}' +
      '.telemetry-card:hover,.metric-card:hover,.kpi-card:hover{border-color:rgba(229,193,88,.24)}' +
      '#myPersonalLedger,.backtest-section,.history-section{content-visibility:auto;contain-intrinsic-size:auto 460px}' +
      '[class*="watermark"],[id*="watermark"]{will-change:transform;transform:translateZ(0);pointer-events:none}' +
      'html{scroll-behavior:auto;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}' +
      /* Financial Tabular Numerals: zero horizontal jitter on live price ticks */
      '.telemetry-v,.dy-mapp-big-val,.metric-val,.kpi-val,[data-mh-ret],table td,table th,.dy-alpha-banner-right-r85{' +
        'font-variant-numeric:tabular-nums lining-nums;font-feature-settings:"tnum" 1,"lnum" 1}' +
      /* Tactile Enterprise Controls & Focus Rings */
      'button:not(:disabled),.btn:not(:disabled){transition:transform .12s ease,background-color .15s ease,border-color .15s ease,opacity .15s ease}' +
      'button:active:not(:disabled),.btn:active:not(:disabled){transform:scale(.985)}' +
      'button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid rgba(229,193,88,.68);outline-offset:2px}' +
      /* Sleek Obsidian Scrollbars */
      '::-webkit-scrollbar{width:6px;height:6px}' +
      '::-webkit-scrollbar-track{background:#080a0f}' +
      '::-webkit-scrollbar-thumb{background:rgba(148,163,184,.24);border-radius:999px}' +
      '::-webkit-scrollbar-thumb:hover{background:rgba(229,193,88,.45)}' +
      /* Smooth Tab Entrance */
      '@keyframes dyFadeInR86{from{opacity:.86;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}' +
      '.tab-pane.active,.tab-panel.active,[role="tabpanel"]:not([hidden]){animation:dyFadeInR86 .16s ease-out}' +
      /* Slim Top Boot Progress Bar */
      '#dyTopProgressR86{position:fixed;top:0;left:0;height:2px;width:0;z-index:99999;pointer-events:none;' +
        'background:linear-gradient(90deg,rgba(229,193,88,.35),#e5c158,#fef08a);' +
        'box-shadow:0 0 10px rgba(229,193,88,.45);transition:width .32s cubic-bezier(.22,1,.36,1),opacity .28s ease}' +
      /* Network Resilience Pill */
      '#dyNetToastR86{position:fixed;top:14px;left:50%;transform:translate(-50%,-16px);z-index:99998;opacity:0;pointer-events:none;' +
        'display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:600;' +
        'background:#111622;color:#f8fafc;border:1px solid rgba(229,193,88,.35);box-shadow:0 10px 28px rgba(0,0,0,.45);' +
        'transition:opacity .2s ease,transform .22s ease}' +
      '#dyNetToastR86.is-show{opacity:1;transform:translate(-50%,0)}' +
      '#dyNetToastR86 .dy-net-dot{width:7px;height:7px;border-radius:50%;background:#f59e0b}' +
      '#dyNetToastR86.is-online .dy-net-dot{background:#34d399}' +
      /* Clean Minimal Brand Pill + Compact User-Friendly Banner */
      '.dy-alpha-badge-r85{display:inline-flex;align-items:center;gap:5px;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;color:#f3d77d;background:rgba(229,193,88,.14);border:1px solid rgba(229,193,88,.36);vertical-align:middle;white-space:nowrap}' +
      '.dy-alpha-dot-r85{width:6px;height:6px;border-radius:50%;background:#34d399;flex-shrink:0}' +
      '.dy-alpha-banner-r85{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 0 14px 0;padding:13px 16px;border-radius:14px;background:#0e131b;border:1px solid rgba(229,193,88,.26);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 6px 20px rgba(0,0,0,.26)}' +
      '.dy-alpha-banner-left-r85{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:14px;font-weight:700;color:#f8fafc}' +
      '.dy-alpha-banner-right-r85{font-size:12px;color:rgba(203,213,225,.88)}' +
      '.dy-alpha-banner-right-r85 strong{color:#e5c158;font-weight:700}' +
      '@media(max-width:768px){.dy-alpha-badge-r85.is-topbar-only{display:none!important}.dy-alpha-banner-r85{padding:11px 13px}}';
    document.head.appendChild(st);
  }

  /* 4. Slim Boot Progress Bar */
  var progressEl = null;
  function startTopProgress() {
    if (progressEl || !document.body) return;
    progressEl = document.createElement('div');
    progressEl.id = 'dyTopProgressR86';
    document.body.appendChild(progressEl);
    requestAnimationFrame(function () {
      if (progressEl) progressEl.style.width = '62%';
    });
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

  /* 5. Network Online/Offline Toast */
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
    if (online) {
      netTimer = setTimeout(function () {
        if (el) el.classList.remove('is-show');
      }, 2600);
    }
  }
  window.addEventListener('offline', function () {
    showNetToast(false, '网络已断开 · 恢复后将自动同步最新行情');
  });
  window.addEventListener('online', function () {
    showNetToast(true, '网络已恢复 · 正在同步最新行情');
  });

  /* 6. Targeted, Zero-Jank Terminology Unification (100% DY-Alpha 4.0) */
  var REPLACERS = [
    ['近 6 年历史模拟累计收益（AI 广度自适应）', VER + ' 近 6 年历史模拟累计收益'],
    ['AI 广度自适应版（强牛自动满仓 · 弱市自动控仓避险）', VER + '（牛市进攻 · 弱市避险）'],
    ['AI 广度自适应版（强牛满仓 / 弱市控仓避险）', VER + '（牛市进攻 · 弱市避险）'],
    ['AI 广度自适应版（强牛满仓 · 弱市自动控仓）', VER + '（牛市进攻 · 弱市避险）'],
    ['AI 广度自适应版 · 强牛满仓/弱市风控', VER + ' · 牛市进攻/弱市避险'],
    ['AI 广度自适应（收益最高）', VER + '（收益最高）'],
    ['鼎盈 AI 广度自适应版', '鼎盈 ' + VER],
    ['AI 广度自适应版', VER],
    ['AI 广度自适应', VER],
    ['云端自动巡航中', 'DY-Alpha 云端自进化巡航中'],
    ['策略逻辑与近 6 年牛熊成绩单', 'DY-Alpha 模型逻辑与近 6 年牛熊成绩单']
  ];

  function unifyCopy() {
    if (document.title && document.title.indexOf('DY-Alpha') === -1) {
      document.title = '鼎盈 · ' + VER + ' 智能决策终端';
    }
    var sel = 'option,.telemetry-sub,.telemetry-k,.dy-mapp-big-label,.dy-mapp-hero-label,.sim-seg-btn,.dy-pillar-lbl,.card-title,.card-sub,button,h2,h3,h4,small,span';
    var nodes = document.querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children && el.children.length > 0) continue;
      var t = el.textContent;
      if (!t || t.length > 96) continue;
      if (t.indexOf('广度自适应') === -1 && t.indexOf('云端自动巡航中') === -1 && t.indexOf('策略逻辑与近 6 年') === -1) continue;
      var next = t;
      for (var k = 0; k < REPLACERS.length; k++) {
        if (next.indexOf(REPLACERS[k][0]) !== -1) {
          next = next.split(REPLACERS[k][0]).join(REPLACERS[k][1]);
        }
      }
      if (next !== t) el.textContent = next;
    }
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
    if (mobileHeroSub) {
      mobileHeroSub.textContent = VER + ' · AI 智能轮动引擎';
    }
    var oldBox = document.getElementById('dyAlphaCockpitR76');
    if (oldBox && oldBox.parentNode) oldBox.parentNode.removeChild(oldBox);

    var tabTdx = document.getElementById('tab-tdx');
    if (!tabTdx) return;
    var banner = document.getElementById('dyAlphaBannerR85');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'dyAlphaBannerR85';
      banner.className = 'dy-alpha-banner-r85';
      tabTdx.insertBefore(banner, tabTdx.firstChild);
    }
    banner.innerHTML =
      '<div class="dy-alpha-banner-left-r85">' +
      '<span>' + esc(state.displayName || '鼎盈·Alpha') + ' 智能引擎</span>' +
      '<span class="dy-alpha-badge-r85"><span class="dy-alpha-dot-r85"></span>' + esc(VER) + ' 运行中</span>' +
      '</div>' +
      '<div class="dy-alpha-banner-right-r85">近 6 年模拟累计 <strong>+' + Number(state.totalRet || 1062.06).toFixed(2) + '%</strong> · 年化 <strong>' + Number(state.cagr || 53.7).toFixed(1) + '%</strong> · 最大回撤 ' + Number(state.maxDd || -14.8).toFixed(1) + '%</div>';
  }

  var clickTimer = null;
  function scheduleUnify(delay) {
    if (clickTimer) clearTimeout(clickTimer);
    clickTimer = setTimeout(function () {
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(unifyCopy, { timeout: 500 });
      } else {
        unifyCopy();
      }
    }, delay);
  }

  function boot() {
    injectStyles();
    startTopProgress();
    mountClean();
    unifyCopy();
    setTimeout(function () {
      unifyCopy();
      finishTopProgress();
    }, 650);
    setTimeout(unifyCopy, 2000);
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
