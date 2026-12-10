window.DINGYING_CONFIG = {
  apiBase: 'https://api.dingying.ccwu.cc',
  alphaRuntimeApi: 'https://alpha.dingying.ccwu.cc/api/dy-alpha/live',
  supportUrl: '',
  supportLabel: '联系管理员了解开通方式',
  membershipTerms: '开通 VIP 后即可解锁 DY-Alpha 4.0 个人全自动复利账本、每周调仓底牌与券商跟单精确算股；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
  preview: false,
  modelName: 'DingYing-Alpha',
  modelShort: 'DY-Alpha',
  release: '2026-12-09.85'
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
  if (typeof document === 'undefined' || window.__dyAlphaCleanR85) return;
  window.__dyAlphaCleanR85 = true;
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function injectStyles() {
    if (document.getElementById('dyAlphaStylesR85')) return;
    var st = document.createElement('style');
    st.id = 'dyAlphaStylesR85';
    st.textContent =
      'body *:not(.modal):not(.modal-backdrop):not(.dy-modal-backdrop){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}' +
      '.card,.panel,.section-card,.metric-card,.kpi-card,.vip-card,.rule-box,.dy-mapp-card{box-shadow:0 4px 14px rgba(0,0,0,.2)!important;contain:layout style}' +
      '#myPersonalLedger,.backtest-section,.history-section{content-visibility:auto;contain-intrinsic-size:auto 460px}' +
      '[class*="watermark"],[id*="watermark"]{will-change:transform;transform:translateZ(0);pointer-events:none}' +
      'html{scroll-behavior:auto}' +
      '.dy-alpha-badge-r85{display:inline-flex;align-items:center;gap:5px;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;color:#f3d77d;background:rgba(229,193,88,.14);border:1px solid rgba(229,193,88,.36);vertical-align:middle;white-space:nowrap}' +
      '.dy-alpha-dot-r85{width:6px;height:6px;border-radius:50%;background:#34d399;flex-shrink:0}' +
      '.dy-alpha-banner-r85{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 0 14px 0;padding:13px 16px;border-radius:14px;background:#0e131b;border:1px solid rgba(229,193,88,.26)}' +
      '.dy-alpha-banner-left-r85{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:14px;font-weight:700;color:#f8fafc}' +
      '.dy-alpha-banner-right-r85{font-size:12px;color:rgba(203,213,225,.88);font-variant-numeric:tabular-nums}' +
      '.dy-alpha-banner-right-r85 strong{color:#e5c158;font-weight:700}' +
      '@media(max-width:768px){.dy-alpha-badge-r85.is-topbar-only{display:none!important}.dy-alpha-banner-r85{padding:11px 13px}}';
    document.head.appendChild(st);
  }
  function alignDyAlphaCopy(state) {
    var ver = (state && state.activeVersion) || 'DY-Alpha 4.0';
    if (document.title && document.title.indexOf('DY-Alpha') === -1) {
      document.title = '鼎盈 · ' + ver + ' A股量化大模型终端';
    }
    var replacers = [
      ['近 6 年历史模拟累计收益（AI 广度自适应）', ver + ' 近 6 年历史模拟累计收益'],
      ['AI 广度自适应版（强牛满仓 / 弱市控仓避险）', ver + '（强牛满仓 / 弱市控仓避险）'],
      ['AI 广度自适应版 · 强牛满仓/弱市风控', ver + ' · 强牛满仓/弱市风控'],
      ['AI 广度自适应版', ver + '（广度自适应）'],
      ['云端自动巡航中', 'DY-Alpha 云端自进化巡航中'],
      ['策略逻辑与近 6 年牛熊成绩单', 'DY-Alpha 模型逻辑与近 6 年牛熊成绩单']
    ];
    var nodes = document.querySelectorAll('option, .dy-mapp-hero-label, button.dy-mapp-chip-r69, h2, h3, h4');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children && el.children.length > 0) continue;
      var t = el.textContent;
      if (!t || t.length > 64) continue;
      for (var k = 0; k < replacers.length; k++) {
        if (t.indexOf(replacers[k][0]) !== -1) {
          el.textContent = t.split(replacers[k][0]).join(replacers[k][1]);
          break;
        }
      }
    }
  }
  function mountClean() {
    var state = window.__DY_ALPHA_STATE__;
    if (!state) return;
    injectStyles();
    var ver = state.activeVersion || 'DY-Alpha 4.0';
    var brandTitle = document.querySelector('.brand-title, .topbar-brand-name, .brand h1, header .brand strong');
    if (brandTitle && !document.getElementById('dyAlphaBrandBadgeR85')) {
      var badge = document.createElement('span');
      badge.id = 'dyAlphaBrandBadgeR85';
      badge.className = 'dy-alpha-badge-r85 is-topbar-only';
      badge.innerHTML = '<span class="dy-alpha-dot-r85"></span>' + esc(ver);
      brandTitle.appendChild(badge);
    }
    var mobileHeroSub = document.querySelector('.dy-mapp-hero-sub');
    if (mobileHeroSub) {
      mobileHeroSub.textContent = ver + ' · AI 智能轮动引擎';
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
      '<span>' + esc(state.displayName || '鼎盈·Alpha') + ' AI 量化引擎</span>' +
      '<span class="dy-alpha-badge-r85"><span class="dy-alpha-dot-r85"></span>' + esc(ver) + ' 自动进化中</span>' +
      '</div>' +
      '<div class="dy-alpha-banner-right-r85">近 6 年模拟累计 <strong>+' + Number(state.totalRet || 1062.06).toFixed(2) + '%</strong> · 年化 <strong>' + Number(state.cagr || 53.7).toFixed(1) + '%</strong> · 最大回撤 ' + Number(state.maxDd || -14.8).toFixed(1) + '% · 风控：' + esc(state.regimeLabel || '正常进攻') + '</div>';
  }
  function boot() {
    injectStyles();
    mountClean();
    alignDyAlphaCopy(window.__DY_ALPHA_STATE__);
    setTimeout(function () {
      alignDyAlphaCopy(window.__DY_ALPHA_STATE__);
    }, 800);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
