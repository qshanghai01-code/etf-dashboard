window.DINGYING_CONFIG = {
  apiBase: 'https://api.dingying.ccwu.cc',
  alphaRuntimeApi: 'https://alpha.dingying.ccwu.cc/api/dy-alpha/live',
  supportUrl: '',
  supportLabel: '联系管理员了解开通方式',
  membershipTerms: '开通 VIP 后即可解锁 DY-Alpha 4.0 个人全自动复利账本、每周调仓底牌与券商跟单精确算股；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
  preview: false,
  modelName: 'DingYing-Alpha',
  modelShort: 'DY-Alpha',
  release: '2026-12-09.84'
};
window.__DY_ALPHA_STATE__ = {
  "modelName": "DingYing-Alpha",
  "displayName": "鼎盈·Alpha",
  "shortName": "DY-Alpha",
  "activeVersion": "DY-Alpha 4.0",
  "activeStrategyKey": "v4a",
  "trainingLevel": "L5-Atomic-9Factor-AntiWhip",
  "runtimeLinked": false,
  "activeGenome": {
    "momShortDays": 15,
    "momLongDays": 25,
    "momShortWeight": 0.6,
    "breadthMinRatio": 0.375,
    "volTargetAnn": 0.22,
    "ddBrakePct": -0.07,
    "topK": 1,
    "useMacroGate": true,
    "switchBufferPct": 0.02,
    "overheat5dCap": 0.085
  },
  "macroGate": {
    "tradeDate": "2026-12-09",
    "compositeRisk": 41.3,
    "positionCapPct": 100,
    "regimeLabel": "正常进攻（满仓许可）",
    "erpPct": 6.08,
    "erpPctile": 70.9,
    "cffexNetShort": 104847,
    "citicNetShort": 79933,
    "pcr": 0.7202,
    "sentAvg": 56.4,
    "ntFlow": 6.65,
    "historyDays": 104,
    "distribution": { "full100": 28, "cap85": 27, "cap65": 35, "cap40": 14 }
  },
  "stressTest": {
    "modelVersion": "DY-Alpha 4.0",
    "testedDate": "2026-12-09",
    "tradingDays": 1381,
    "passed": false,
    "scenarios": [
      { "id": "base_5bps", "label": "基准（收盘价 · 万5滑点）", "totalRet": 1062.06, "cagr": 53.7, "maxDd": -14.8, "calmar": 3.63, "sharpe": 1.81 },
      { "id": "slip_20bps", "label": "高滑点抗压（千2滑点）", "totalRet": 668.38, "cagr": 42.95, "maxDd": -18.75, "calmar": 2.29, "sharpe": 1.51 },
      { "id": "t1_delay_20bps", "label": "次日开盘延迟 + 千2滑点", "totalRet": 392.68, "cagr": 32.24, "maxDd": -22.56, "calmar": 1.43, "sharpe": 1.18 },
      { "id": "black_swan_35bps", "label": "极端黑天鹅（千3.5 + 延迟）", "totalRet": 225.35, "cagr": 22.97, "maxDd": -26.22, "calmar": 0.88, "sharpe": 0.88 }
    ],
    "worstCrashes": [
      { "start": "2022-01-24", "end": "2022-04-27", "hs300Ret": -18.62, "dyRet": -5.01, "alphaSpread": 13.61 },
      { "start": "2022-07-26", "end": "2022-10-26", "hs300Ret": -13.87, "dyRet": 8.84, "alphaSpread": 22.72 },
      { "start": "2026-08-11", "end": "2026-11-11", "hs300Ret": -12.61, "dyRet": 3.87, "alphaSpread": 16.48 }
    ]
  },
  "weeklyAttribution": {
    "modelVersion": "DY-Alpha 4.0",
    "asOfDate": "2026-12-09",
    "totalWeeks": 292,
    "winRatePct": 58.6,
    "beatHs300Pct": 59.2,
    "profitLossRatio": 1.6,
    "buckets": {
      "offenseWin": { "weeks": 68, "pct": 23.3, "cumRetPct": 297.8, "cumAlphaPct": 194.9 },
      "defenseShield": { "weeks": 90, "pct": 30.8, "cumAlphaPct": 283.6 },
      "neutralFlat": { "weeks": 78, "pct": 26.7 },
      "misjudgeLoss": { "weeks": 56, "pct": 19.2, "cumLossPct": -142.5, "cumAlphaPct": -140.5 }
    },
    "recentWeeks": [
      { "start": "2026-12-04", "end": "2026-12-09", "dyRet": 0.18, "hsRet": -0.25, "alpha": 0.43, "bucket": "neutral_flat", "label": "稳健防守", "note": "盘面窄幅震荡，持仓波动可控" },
      { "start": "2026-11-27", "end": "2026-12-04", "dyRet": 0.46, "hsRet": -1.41, "alpha": 1.87, "bucket": "defense_shield", "label": "避险护盘", "note": "沪深300跌 -1.4%，模型逆势收涨 +0.5%" },
      { "start": "2026-11-20", "end": "2026-11-27", "dyRet": -0.26, "hsRet": 2.74, "alpha": -3, "bucket": "neutral_flat", "label": "稳健防守", "note": "盘面窄幅震荡，持仓波动可控" },
      { "start": "2026-11-13", "end": "2026-11-20", "dyRet": 0.1, "hsRet": -1.54, "alpha": 1.64, "bucket": "defense_shield", "label": "避险护盘", "note": "沪深300跌 -1.5%，模型逆势收涨 +0.1%" },
      { "start": "2026-11-06", "end": "2026-11-13", "dyRet": -0.18, "hsRet": -0.94, "alpha": 0.76, "bucket": "defense_shield", "label": "避险护盘", "note": "沪深300跌 -0.9%，模型控回撤至 -0.2%" },
      { "start": "2026-10-30", "end": "2026-11-06", "dyRet": -7.16, "hsRet": 1.73, "alpha": -8.89, "bucket": "misjudge_loss", "label": "误判磨损", "note": "风格切换/追高回撤 -7.2%，跑输基准 -8.9%" }
    ]
  },
  "epochNo": 1,
  "status": "TRAINING_ACTIVE",
  "scheduleDesc": "每周六 10:00 (UTC+8) 9维因子防抖 · 宏观门控 · 抗压盲测 · 归因复盘",
  "lastTrainDate": "2026-12-09",
  "corpus": {
    "tradingDays": 1381,
    "dateStart": "2021-03-31",
    "dateEnd": "2026-12-09",
    "oosSplitDate": "2025-03-27",
    "oosSplitRatio": "70/30 Walk-Forward",
    "macroRadarDays": 104,
    "universeSize": 8
  },
  "activeMetrics": {
    "full": { "totalRet": 1062.06, "cagr": 53.7, "maxDd": -14.8, "calmar": 3.63, "sharpe": 1.81 },
    "oos": { "totalRet": 142.23, "cagr": 67.52, "maxDd": -13.98, "calmar": 4.83, "sharpe": 1.98 }
  },
  "shadowArena": [
    { "id": "v4a", "name": "DY-Alpha 4.0（现役旗舰 · 9维防抖+宏观门控）", "role": "active", "fullRet": 1062.06, "fullMaxDd": -14.8, "fullCalmar": 3.63, "oosRet": 142.23, "oosMaxDd": -13.98, "oosCalmar": 4.83 },
    { "id": "v4v", "name": "Shadow-V4V（波动率风控影子基因）", "role": "shadow", "fullRet": 767.62, "fullMaxDd": -18.89, "fullCalmar": 2.44, "oosRet": 144.59, "oosMaxDd": -10.49, "oosCalmar": 6.53 },
    { "id": "v4", "name": "Shadow-V4（均衡轮动影子基因）", "role": "shadow", "fullRet": 847.8, "fullMaxDd": -18.4, "fullCalmar": 2.63, "oosRet": 146.41, "oosMaxDd": -11.57, "oosCalmar": 5.98 },
    { "id": "hs300", "name": "沪深300（市场基准）", "role": "benchmark", "fullRet": -20.85, "fullMaxDd": -40.86, "fullCalmar": -0.1, "oosRet": 1.61, "oosMaxDd": -22.95, "oosCalmar": 0.04 }
  ],
  "recentRuns": [
    {
      "epochNo": 1,
      "runDate": "2026-12-09",
      "modelVersion": "DY-Alpha 4.0",
      "decisionLabel": "9维防抖防追高基因 + 60fps 流畅度引擎上线",
      "summary": "针对压测与归因暴露的两大缺陷，因子基因由 7 维升级至 9 维（新增 2% 换仓防抖缓冲区与 5 日 +8.5% 过热防追高惩罚）；同步开启边缘缓存加速与全站 GPU 渲染降耗，彻底移除全树 DOM 监听卡顿。"
    }
  ]
};
(function () {
  if (typeof document === 'undefined' || window.__dyAlphaCockpitR84) return;
  window.__dyAlphaCockpitR84 = true;
  var lastRenderSig = '';
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function injectStyles() {
    if (document.getElementById('dyAlphaStylesR84')) return;
    var st = document.createElement('style');
    st.id = 'dyAlphaStylesR84';
    st.textContent =
      'body *:not(.modal):not(.modal-backdrop):not(.dy-modal-backdrop){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}' +
      '.card,.panel,.section-card,.metric-card,.kpi-card,.vip-card,.rule-box,.dy-mapp-card,.dy-alpha-cockpit-r76{box-shadow:0 4px 14px rgba(0,0,0,.22)!important;contain:layout style}' +
      '#dyAlphaCockpitR76,#myPersonalLedger,.backtest-section,.history-section{content-visibility:auto;contain-intrinsic-size:auto 460px}' +
      '[class*="watermark"],[id*="watermark"]{will-change:transform;transform:translateZ(0);pointer-events:none}' +
      'html{scroll-behavior:auto}' +
      '.dy-alpha-badge-r76{display:inline-flex;align-items:center;gap:5px;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;color:#f3d77d;background:rgba(229,193,88,.14);border:1px solid rgba(229,193,88,.38);vertical-align:middle;white-space:nowrap}' +
      '.dy-alpha-badge-r76.is-live{color:#6ee7b7;background:rgba(52,211,153,.14);border-color:rgba(52,211,153,.35)}' +
      '.dy-alpha-dot-r76{width:6px;height:6px;border-radius:50%;background:#34d399;flex-shrink:0}' +
      '.dy-alpha-cockpit-r76{margin:0 0 18px 0;padding:18px 20px;border-radius:16px;background:#0d1118;border:1px solid rgba(229,193,88,.28)}' +
      '.dy-alpha-head-r76{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}' +
      '.dy-alpha-title-r76{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:16px;font-weight:700;color:#f5f7fb}' +
      '.dy-alpha-sub-r76{font-size:12px;color:rgba(203,213,225,.78)}' +
      '.dy-alpha-kpis-r76{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}' +
      '.dy-alpha-kpi-r76{padding:11px 12px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);min-width:0}' +
      '.dy-alpha-kpi-lbl-r76{font-size:11px;color:rgba(148,163,184,.9);margin-bottom:4px}' +
      '.dy-alpha-kpi-val-r76{font-size:18px;font-weight:700;color:#f8fafc;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-kpi-val-r76.is-gold{color:#e5c158}.dy-alpha-kpi-val-r76.is-up{color:#f87171}' +
      '.dy-alpha-kpi-note-r76{font-size:11px;color:rgba(148,163,184,.78);margin-top:2px}' +
      '.dy-alpha-genome-r79{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding:9px 11px;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);align-items:center}' +
      '.dy-alpha-genome-lbl-r79{font-size:11px;font-weight:700;color:#e5c158;margin-right:4px;white-space:nowrap}' +
      '.dy-alpha-gene-r79{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;font-size:11px;color:rgba(226,232,240,.92);background:rgba(229,193,88,.08);border:1px solid rgba(229,193,88,.2);white-space:nowrap;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-macro-r80{margin-bottom:12px;padding:11px 12px;border-radius:11px;background:rgba(16,28,24,.75);border:1px solid rgba(52,211,153,.22)}' +
      '.dy-alpha-macro-head-r80{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;font-size:12px;font-weight:700;color:#f1f5f9}' +
      '.dy-alpha-macro-pill-r80{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(52,211,153,.16);color:#6ee7b7;border:1px solid rgba(52,211,153,.35)}' +
      '.dy-alpha-macro-grid-r80{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}' +
      '.dy-alpha-macro-cell-r80{padding:7px 9px;border-radius:8px;background:rgba(10,13,19,.65);border:1px solid rgba(255,255,255,.06);font-size:11px;color:rgba(203,213,225,.88)}' +
      '.dy-alpha-macro-cell-r80 strong{display:block;font-size:13px;color:#f8fafc;margin-top:2px;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-stress-r82{margin-bottom:12px;padding:11px 12px;border-radius:11px;background:rgba(28,20,14,.75);border:1px solid rgba(245,158,11,.26)}' +
      '.dy-alpha-stress-head-r82{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;font-size:12px;font-weight:700;color:#f1f5f9}' +
      '.dy-alpha-stress-pill-r82{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(245,158,11,.16);color:#fcd34d;border:1px solid rgba(245,158,11,.36)}' +
      '.dy-alpha-stress-pill-r82.is-pass{background:rgba(52,211,153,.16);color:#6ee7b7;border-color:rgba(52,211,153,.36)}' +
      '.dy-alpha-stress-grid-r82{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:8px}' +
      '.dy-alpha-stress-cell-r82{padding:8px 9px;border-radius:8px;background:rgba(10,13,19,.68);border:1px solid rgba(255,255,255,.07);font-size:11px;color:rgba(203,213,225,.88);min-width:0}' +
      '.dy-alpha-stress-cell-r82 strong{display:block;font-size:13px;color:#f8fafc;margin:3px 0 2px;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-stress-cell-r82 .is-sub{font-size:10px;color:rgba(148,163,184,.88);font-variant-numeric:tabular-nums}' +
      '.dy-alpha-crash-row-r82{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}' +
      '.dy-alpha-crash-item-r82{padding:6px 8px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);font-size:11px;color:rgba(226,232,240,.9);font-variant-numeric:tabular-nums}' +
      '.dy-alpha-crash-item-r82 .is-alpha{color:#e5c158;font-weight:700}' +
      '.dy-alpha-attr-r83{margin-bottom:12px;padding:11px 12px;border-radius:11px;background:rgba(17,19,32,.78);border:1px solid rgba(129,140,248,.26)}' +
      '.dy-alpha-attr-head-r83{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;font-size:12px;font-weight:700;color:#f1f5f9}' +
      '.dy-alpha-attr-pill-r83{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(129,140,248,.16);color:#c7d2fe;border:1px solid rgba(129,140,248,.35)}' +
      '.dy-alpha-attr-grid-r83{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:8px}' +
      '.dy-alpha-attr-cell-r83{padding:8px 9px;border-radius:8px;background:rgba(10,13,19,.68);border:1px solid rgba(255,255,255,.07);font-size:11px;color:rgba(203,213,225,.88);min-width:0}' +
      '.dy-alpha-attr-cell-r83 strong{display:block;font-size:13px;color:#f8fafc;margin:3px 0 2px;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-attr-cell-r83 .is-sub{font-size:10px;color:rgba(148,163,184,.88);font-variant-numeric:tabular-nums}' +
      '.dy-alpha-weeks-r83{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}' +
      '.dy-alpha-wk-r83{padding:7px 8px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);font-size:11px;color:rgba(226,232,240,.9);font-variant-numeric:tabular-nums}' +
      '.dy-alpha-wk-top-r83{display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:3px;font-weight:600}' +
      '.dy-alpha-wk-tag-r83{padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700}' +
      '.dy-alpha-wk-tag-r83.is-offense{background:rgba(248,113,113,.16);color:#fca5a5}' +
      '.dy-alpha-wk-tag-r83.is-defense{background:rgba(52,211,153,.16);color:#6ee7b7}' +
      '.dy-alpha-wk-tag-r83.is-misjudge{background:rgba(245,158,11,.18);color:#fcd34d}' +
      '.dy-alpha-wk-tag-r83.is-neutral{background:rgba(148,163,184,.16);color:#cbd5e1}' +
      '.dy-alpha-arena-wrap-r76{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:10px;border:1px solid rgba(255,255,255,.07);margin-bottom:12px}' +
      '.dy-alpha-arena-tbl-r76{width:100%;min-width:520px;border-collapse:collapse;font-size:12px}' +
      '.dy-alpha-arena-tbl-r76 th,.dy-alpha-arena-tbl-r76 td{padding:8px 10px;text-align:left;border-bottom:1px solid rgba(255,255,255,.06);white-space:nowrap}' +
      '.dy-alpha-arena-tbl-r76 th{color:rgba(148,163,184,.9);font-weight:600;background:rgba(255,255,255,.025)}' +
      '.dy-alpha-arena-tbl-r76 tr.is-active td{background:rgba(229,193,88,.06);color:#f8fafc;font-weight:600}' +
      '.dy-alpha-log-r76{padding:10px 12px;border-radius:10px;background:rgba(229,193,88,.05);border:1px solid rgba(229,193,88,.18);font-size:12px;line-height:1.6;color:rgba(226,232,240,.92)}' +
      '.dy-alpha-log-meta-r76{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:4px;font-size:11px;color:#e5c158;font-weight:600}' +
      '@media(max-width:768px){.dy-alpha-badge-r76.is-topbar-only{display:none!important}.dy-alpha-cockpit-r76{padding:14px 13px;border-radius:14px}.dy-alpha-kpis-r76,.dy-alpha-macro-grid-r80,.dy-alpha-stress-grid-r82,.dy-alpha-attr-grid-r83{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.dy-alpha-crash-row-r82,.dy-alpha-weeks-r83{grid-template-columns:1fr;gap:6px}.dy-alpha-kpi-val-r76{font-size:15px}}';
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
    for (var idx = 0; idx < nodes.length; idx++) {
      var el = nodes[idx];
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
  function mountAll() {
    var state = window.__DY_ALPHA_STATE__;
    if (!state) return;
    injectStyles();
    var ver = state.activeVersion || 'DY-Alpha 4.0';
    var brandTitle = document.querySelector('.brand-title, .topbar-brand-name, .brand h1, header .brand strong');
    if (brandTitle && !document.getElementById('dyAlphaBrandBadgeR76')) {
      var badge = document.createElement('span');
      badge.id = 'dyAlphaBrandBadgeR76';
      badge.className = 'dy-alpha-badge-r76 is-topbar-only';
      badge.innerHTML = '<span class="dy-alpha-dot-r76"></span>' + esc(ver);
      brandTitle.appendChild(badge);
    }
    var mobileHeroSub = document.querySelector('.dy-mapp-hero-sub');
    if (mobileHeroSub) {
      mobileHeroSub.textContent = ver + ' · Epoch #' + (state.epochNo || 1) + (state.runtimeLinked ? ' · D1 实时直连' : ' 持续训练中');
    }
    var tabTdx = document.getElementById('tab-tdx');
    if (!tabTdx) return;
    var g = state.activeGenome || {};
    var mg = state.macroGate || {};
    var sig = [ver, state.epochNo, state.runtimeLinked ? 1 : 0, mg.tradeDate, g.switchBufferPct, g.overheat5dCap].join('|');
    var box = document.getElementById('dyAlphaCockpitR76');
    if (box && sig === lastRenderSig) return;
    lastRenderSig = sig;
    if (!box) {
      box = document.createElement('section');
      box.id = 'dyAlphaCockpitR76';
      box.className = 'dy-alpha-cockpit-r76';
      tabTdx.insertBefore(box, tabTdx.firstChild);
    }
    var full = (state.activeMetrics && state.activeMetrics.full) || {};
    var oos = (state.activeMetrics && state.activeMetrics.oos) || {};
    var corpus = state.corpus || {};
    var dist = mg.distribution || {};
    var stTest = state.stressTest || null;
    var attr = state.weeklyAttribution || null;
    var latestRun = (state.recentRuns && state.recentRuns[0]) || {};
    var rowsHtml = (state.shadowArena || []).map(function (item) {
      var cls = item.role === 'active' ? ' class="is-active"' : '';
      var roleTag = item.role === 'active' ? '现役' : (item.role === 'shadow' ? '影子' : '基准');
      return '<tr' + cls + '><td>' + esc(item.name) + '</td><td>' + roleTag + '</td><td>' +
        (item.fullRet >= 0 ? '+' : '') + Number(item.fullRet).toFixed(2) + '%</td><td>' +
        Number(item.fullMaxDd).toFixed(2) + '%</td><td>' + Number(item.fullCalmar).toFixed(2) + '</td><td>' +
        (item.oosRet >= 0 ? '+' : '') + Number(item.oosRet).toFixed(2) + '%</td><td>' +
        Number(item.oosMaxDd).toFixed(2) + '%</td><td>' + Number(item.oosCalmar).toFixed(2) + '</td></tr>';
    }).join('');
    var livePill = state.runtimeLinked
      ? '<span class="dy-alpha-badge-r76 is-live"><span class="dy-alpha-dot-r76"></span>D1 实时直连</span>'
      : '';
    var genomeHtml =
      '<div class="dy-alpha-genome-r79">' +
      '<span class="dy-alpha-genome-lbl-r79">9维原子因子基因</span>' +
      '<span class="dy-alpha-gene-r79">短动量 ' + esc(g.momShortDays || 15) + 'D</span>' +
      '<span class="dy-alpha-gene-r79">长动量 ' + esc(g.momLongDays || 25) + 'D</span>' +
      '<span class="dy-alpha-gene-r79">权重 ' + Math.round((g.momShortWeight || 0.6) * 100) + '/' + Math.round((1 - (g.momShortWeight || 0.6)) * 100) + '</span>' +
      '<span class="dy-alpha-gene-r79">广度 ' + Math.round((g.breadthMinRatio || 0.375) * 8) + '/8</span>' +
      '<span class="dy-alpha-gene-r79">波控 ' + Math.round((g.volTargetAnn || 0.22) * 100) + '%</span>' +
      '<span class="dy-alpha-gene-r79">急跌刹车 ' + Math.round((g.ddBrakePct || -0.07) * 100) + '%</span>' +
      '<span class="dy-alpha-gene-r79">防抖缓冲 ' + ((g.switchBufferPct || 0.02) * 100).toFixed(1) + '%</span>' +
      '<span class="dy-alpha-gene-r79">5日防追高 ' + ((g.overheat5dCap || 0.085) * 100).toFixed(1) + '%</span>' +
      '<span class="dy-alpha-gene-r79">宏观门控 ON</span>' +
      '</div>';
    var macroHtml =
      '<div class="dy-alpha-macro-r80">' +
      '<div class="dy-alpha-macro-head-r80">' +
      '<span>宏观雷达仓位风控门控（' + esc(mg.tradeDate || '') + ' · 累计 ' + esc(mg.historyDays || 104) + ' 日）</span>' +
      '<span class="dy-alpha-macro-pill-r80">风险分 ' + esc(mg.compositeRisk) + '/100 · 上限 ' + esc(mg.positionCapPct || 100) + '% · ' + esc(mg.regimeLabel || '') + '</span>' +
      '</div>' +
      '<div class="dy-alpha-macro-grid-r80">' +
      '<div class="dy-alpha-macro-cell-r80">股债性价比 ERP<strong>' + esc(mg.erpPct) + '%（' + esc(mg.erpPctile) + '%分位）</strong></div>' +
      '<div class="dy-alpha-macro-cell-r80">中金所 / 中信净空<strong>' + (Number(mg.cffexNetShort || 0) / 10000).toFixed(2) + '万 / ' + (Number(mg.citicNetShort || 0) / 10000).toFixed(2) + '万</strong></div>' +
      '<div class="dy-alpha-macro-cell-r80">情绪均分 / PCR<strong>' + esc(mg.sentAvg) + ' / ' + esc(mg.pcr) + '</strong></div>' +
      '<div class="dy-alpha-macro-cell-r80">宽基资金 / 104日触发<strong>' + (Number(mg.ntFlow) >= 0 ? '+' : '') + esc(mg.ntFlow) + '亿 · 控仓' + ((dist.cap85 || 0) + (dist.cap65 || 0) + (dist.cap40 || 0)) + '日</strong></div>' +
      '</div>' +
      '</div>';
    var stressHtml = '';
    if (stTest && Array.isArray(stTest.scenarios) && stTest.scenarios.length) {
      var stPillCls = stTest.passed ? 'dy-alpha-stress-pill-r82 is-pass' : 'dy-alpha-stress-pill-r82';
      var stPillTxt = stTest.passed ? '高滑点与延迟抗压认证通过' : '抗压诊断：延迟敏感 · 严守周五尾盘执行';
      var scCells = stTest.scenarios.map(function (sc) {
        return '<div class="dy-alpha-stress-cell-r82">' + esc(sc.label) +
          '<strong>卡玛 ' + Number(sc.calmar || 0).toFixed(2) + ' · 年化 ' + Number(sc.cagr || 0).toFixed(1) + '%</strong>' +
          '<div class="is-sub">累计 +' + Number(sc.totalRet || 0).toFixed(1) + '% · 回撤 ' + Number(sc.maxDd || 0).toFixed(1) + '%</div></div>';
      }).join('');
      var crashCells = (stTest.worstCrashes || []).map(function (c) {
        return '<div class="dy-alpha-crash-item-r82">' + esc(c.start) + ' ~ ' + esc(c.end) +
          ' · 沪深300 ' + Number(c.hs300Ret).toFixed(1) + '% vs DY ' + (c.dyRet >= 0 ? '+' : '') + Number(c.dyRet).toFixed(1) + '%' +
          ' <span class="is-alpha">超额 +' + Number(c.alphaSpread).toFixed(1) + '%</span></div>';
      }).join('');
      stressHtml =
        '<div class="dy-alpha-stress-r82">' +
        '<div class="dy-alpha-stress-head-r82">' +
        '<span>极端行情高滑点与黑天鹅抗压测试（' + esc(stTest.testedDate || '') + ' · ' + esc(stTest.tradingDays || 1381) + '日实测）</span>' +
        '<span class="' + stPillCls + '">' + stPillTxt + '</span>' +
        '</div>' +
        '<div class="dy-alpha-stress-grid-r82">' + scCells + '</div>' +
        (crashCells ? '<div class="dy-alpha-crash-row-r82">' + crashCells + '</div>' : '') +
        '</div>';
    }
    var attrHtml = '';
    if (attr && attr.buckets) {
      var bk = attr.buckets;
      var recentHtml = (attr.recentWeeks || []).slice(0, 6).map(function (w) {
        var tagCls = w.bucket === 'offense_win' ? 'is-offense' : (w.bucket === 'defense_shield' ? 'is-defense' : (w.bucket === 'misjudge_loss' ? 'is-misjudge' : 'is-neutral'));
        return '<div class="dy-alpha-wk-r83">' +
          '<div class="dy-alpha-wk-top-r83"><span>' + esc((w.start || '').slice(5)) + '~' + esc((w.end || '').slice(5)) + '</span><span class="dy-alpha-wk-tag-r83 ' + tagCls + '">' + esc(w.label) + '</span></div>' +
          '<div>DY ' + (w.dyRet >= 0 ? '+' : '') + Number(w.dyRet).toFixed(2) + '% vs 沪深300 ' + (w.hsRet >= 0 ? '+' : '') + Number(w.hsRet).toFixed(2) + '%</div>' +
          '<div class="is-sub">' + esc(w.note) + '</div></div>';
      }).join('');
      attrHtml =
        '<div class="dy-alpha-attr-r83">' +
        '<div class="dy-alpha-attr-head-r83">' +
        '<span>周度 AI 归因复盘（累计 ' + esc(attr.totalWeeks || 292) + ' 周实盘拆解 · 截至 ' + esc(attr.asOfDate || '') + '）</span>' +
        '<span class="dy-alpha-attr-pill-r83">周胜率 ' + esc(attr.winRatePct) + '% · 跑赢基准 ' + esc(attr.beatHs300Pct) + '% · 盈亏比 ' + esc(attr.profitLossRatio) + '</span>' +
        '</div>' +
        '<div class="dy-alpha-attr-grid-r83">' +
        '<div class="dy-alpha-attr-cell-r83">主线进攻盈利<strong>' + esc(bk.offenseWin && bk.offenseWin.weeks) + ' 周（' + esc(bk.offenseWin && bk.offenseWin.pct) + '%）</strong><div class="is-sub">累计贡献 +' + esc(bk.offenseWin && bk.offenseWin.cumRetPct) + '% · 超额 +' + esc(bk.offenseWin && bk.offenseWin.cumAlphaPct) + '%</div></div>' +
        '<div class="dy-alpha-attr-cell-r83">避险护盘成功<strong>' + esc(bk.defenseShield && bk.defenseShield.weeks) + ' 周（' + esc(bk.defenseShield && bk.defenseShield.pct) + '%）</strong><div class="is-sub">熊市/下跌周累计超额 +' + esc(bk.defenseShield && bk.defenseShield.cumAlphaPct) + '%</div></div>' +
        '<div class="dy-alpha-attr-cell-r83">稳健防守 / 低波<strong>' + esc(bk.neutralFlat && bk.neutralFlat.weeks) + ' 周（' + esc(bk.neutralFlat && bk.neutralFlat.pct) + '%）</strong><div class="is-sub">窄幅震荡期低波控仓保本</div></div>' +
        '<div class="dy-alpha-attr-cell-r83">误判磨损拆解<strong>' + esc(bk.misjudgeLoss && bk.misjudgeLoss.weeks) + ' 周（' + esc(bk.misjudgeLoss && bk.misjudgeLoss.pct) + '%）</strong><div class="is-sub">累计磨损 ' + esc(bk.misjudgeLoss && bk.misjudgeLoss.cumLossPct) + '% · 风格切换期</div></div>' +
        '</div>' +
        (recentHtml ? '<div class="dy-alpha-weeks-r83">' + recentHtml + '</div>' : '') +
        '</div>';
    }
    box.innerHTML =
      '<div class="dy-alpha-head-r76"><div class="dy-alpha-title-r76"><span>' + esc(state.displayName || '鼎盈·Alpha') +
      ' 持续训练进化舱</span><span class="dy-alpha-badge-r76"><span class="dy-alpha-dot-r76"></span>' + esc(ver) +
      ' · Epoch #' + esc(state.epochNo || 1) + '</span>' + livePill + '</div><div class="dy-alpha-sub-r76">' + esc(state.scheduleDesc || '') + '</div></div>' +
      '<div class="dy-alpha-kpis-r76">' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">已消化行情语料</div><div class="dy-alpha-kpi-val-r76 is-gold">' + Number(corpus.tradingDays || 1381).toLocaleString() + ' 日</div><div class="dy-alpha-kpi-note-r76">' + esc(corpus.dateStart || '') + ' ~ ' + esc(corpus.dateEnd || '') + '</div></div>' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">全周期累计收益</div><div class="dy-alpha-kpi-val-r76 is-up">+' + Number(full.totalRet || 0).toFixed(2) + '%</div><div class="dy-alpha-kpi-note-r76">年化 ' + Number(full.cagr || 0).toFixed(2) + '% · 回撤 ' + Number(full.maxDd || 0).toFixed(2) + '%</div></div>' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">全周期卡玛 / 夏普</div><div class="dy-alpha-kpi-val-r76">' + Number(full.calmar || 0).toFixed(2) + ' / ' + Number(full.sharpe || 0).toFixed(2) + '</div><div class="dy-alpha-kpi-note-r76">宏观雷达已累计 ' + esc(corpus.macroRadarDays || 104) + ' 日</div></div>' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">样本外盲测卡玛</div><div class="dy-alpha-kpi-val-r76 is-gold">' + Number(oos.calmar || 0).toFixed(2) + '</div><div class="dy-alpha-kpi-note-r76">' + esc(corpus.oosSplitRatio || '70/30') + ' (' + esc(corpus.oosSplitDate || '') + '起)</div></div>' +
      '</div>' +
      genomeHtml + macroHtml + stressHtml + attrHtml +
      '<div class="dy-alpha-arena-wrap-r76"><table class="dy-alpha-arena-tbl-r76"><thead><tr><th>模型 / 影子候选</th><th>角色</th><th>全周期收益</th><th>全周期回撤</th><th>全周期卡玛</th><th>样本外收益</th><th>样本外回撤</th><th>样本外卡玛</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="dy-alpha-log-r76"><div class="dy-alpha-log-meta-r76"><span>最新进化日志 · Epoch #' + esc(latestRun.epochNo || 1) + '</span><span>日期 ' + esc(latestRun.runDate || '') + '</span><span>结论：' + esc(latestRun.decisionLabel || '') + '</span></div><div>' + esc(latestRun.summary || '') + '</div></div>';
  }
  function hydrateLiveD1() {
    var api = window.DINGYING_CONFIG && window.DINGYING_CONFIG.alphaRuntimeApi;
    if (!api || typeof fetch !== 'function') return;
    fetch(api)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (live) {
        if (!live || !live.ok) return;
        var st = window.__DY_ALPHA_STATE__ || {};
        st.runtimeLinked = true;
        if (live.activeVersion) st.activeVersion = live.activeVersion;
        if (live.epochNo) st.epochNo = live.epochNo;
        if (live.activeGenome) st.activeGenome = Object.assign({}, st.activeGenome || {}, live.activeGenome);
        if (live.macroGate) st.macroGate = Object.assign({}, st.macroGate || {}, live.macroGate);
        if (live.stressTest) st.stressTest = live.stressTest;
        if (live.weeklyAttribution) st.weeklyAttribution = live.weeklyAttribution;
        if (live.activeMetrics) st.activeMetrics = live.activeMetrics;
        if (live.recentRuns && live.recentRuns.length) {
          st.recentRuns = live.recentRuns.map(function (r) {
            return { epochNo: r.epochNo, runDate: r.runDate, modelVersion: r.modelVersion, decisionLabel: r.decision || '现役运行中', summary: r.summary };
          });
        }
        window.__DY_ALPHA_STATE__ = st;
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(mountAll);
        } else {
          mountAll();
        }
      })
      .catch(function () {});
  }
  function boot() {
    injectStyles();
    mountAll();
    alignDyAlphaCopy(window.__DY_ALPHA_STATE__);
    var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 180); };
    idle(hydrateLiveD1);
    setTimeout(function () {
      alignDyAlphaCopy(window.__DY_ALPHA_STATE__);
    }, 900);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
