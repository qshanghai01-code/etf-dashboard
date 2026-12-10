window.DINGYING_CONFIG = {
  apiBase: 'https://api.dingying.ccwu.cc',
  supportUrl: '',
  supportLabel: '联系管理员了解开通方式',
  membershipTerms: '开通 VIP 后即可解锁 DY-Alpha 4.0 个人全自动复利账本、每周调仓底牌与券商跟单精确算股；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
  preview: false,
  modelName: 'DingYing-Alpha',
  modelShort: 'DY-Alpha',
  release: '2026-12-09.79'
};

/* DY_ALPHA_STATE_START */
window.__DY_ALPHA_STATE__ = {
  "modelName": "DingYing-Alpha",
  "displayName": "鼎盈·Alpha",
  "shortName": "DY-Alpha",
  "activeVersion": "DY-Alpha 4.0",
  "activeStrategyKey": "v4a",
  "trainingLevel": "L1-Atomic-7Factor",
  "activeGenome": {
    "momShortDays": 15,
    "momLongDays": 25,
    "momShortWeight": 0.6,
    "breadthMinRatio": 0.375,
    "volTargetAnn": 0.22,
    "ddBrakePct": -0.07,
    "topK": 1
  },
  "epochNo": 1,
  "status": "TRAINING_ACTIVE",
  "scheduleDesc": "每周六 10:00 (UTC+8) 7维原子因子滚动盲测训练",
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
    { "id": "v4a", "name": "DY-Alpha 4.0（现役旗舰 · 7维广度自适应）", "role": "active", "fullRet": 1062.06, "fullMaxDd": -14.8, "fullCalmar": 3.63, "oosRet": 142.23, "oosMaxDd": -13.98, "oosCalmar": 4.83 },
    { "id": "v4v", "name": "Shadow-V4V（波动率风控影子基因）", "role": "shadow", "fullRet": 767.62, "fullMaxDd": -18.89, "fullCalmar": 2.44, "oosRet": 144.59, "oosMaxDd": -10.49, "oosCalmar": 6.53 },
    { "id": "v4", "name": "Shadow-V4（均衡轮动影子基因）", "role": "shadow", "fullRet": 847.8, "fullMaxDd": -18.4, "fullCalmar": 2.63, "oosRet": 146.41, "oosMaxDd": -11.57, "oosCalmar": 5.98 },
    { "id": "hs300", "name": "沪深300（市场基准）", "role": "benchmark", "fullRet": -20.85, "fullMaxDd": -40.86, "fullCalmar": -0.1, "oosRet": 1.61, "oosMaxDd": -22.95, "oosCalmar": 0.04 }
  ],
  "recentRuns": [
    {
      "epochNo": 1,
      "runDate": "2026-12-09",
      "modelVersion": "DY-Alpha 4.0",
      "decisionLabel": "原子基因架构就绪 · 现役领跑",
      "summary": "已升级至 L1 底层 7 维原子因子引擎（短/长动量 15D/25D、广度门槛 3/8、年化波控 22%、急跌刹车 -7%、单周 Top1 轮动），每轮盲测直接搜索 48 组底层因子基因组合并执行 70/30 Walk-Forward 样本外审核。"
    }
  ]
};
/* DY_ALPHA_STATE_END */

(function () {
  if (typeof document === 'undefined' || window.__dyAlphaCockpitR79) return;
  window.__dyAlphaCockpitR79 = true;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function injectStyles() {
    if (document.getElementById('dyAlphaStylesR79')) return;
    var st = document.createElement('style');
    st.id = 'dyAlphaStylesR79';
    st.textContent =
      '.dy-alpha-badge-r76{display:inline-flex;align-items:center;gap:5px;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;color:#f3d77d;background:linear-gradient(135deg,rgba(229,193,88,.18),rgba(229,193,88,.06));border:1px solid rgba(229,193,88,.38);vertical-align:middle;white-space:nowrap}' +
      '.dy-alpha-dot-r76{width:6px;height:6px;border-radius:50%;background:#34d399;box-shadow:0 0 8px rgba(52,211,153,.85);flex-shrink:0}' +
      '.dy-alpha-cockpit-r76{margin:0 0 18px 0;padding:18px 20px;border-radius:16px;background:linear-gradient(145deg,rgba(16,20,28,.96),rgba(10,13,19,.98));border:1px solid rgba(229,193,88,.28);box-shadow:0 12px 32px rgba(0,0,0,.35)}' +
      '.dy-alpha-head-r76{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}' +
      '.dy-alpha-title-r76{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:16px;font-weight:700;color:#f5f7fb}' +
      '.dy-alpha-sub-r76{font-size:12px;color:rgba(203,213,225,.78)}' +
      '.dy-alpha-kpis-r76{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}' +
      '.dy-alpha-kpi-r76{padding:11px 12px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);min-width:0}' +
      '.dy-alpha-kpi-lbl-r76{font-size:11px;color:rgba(148,163,184,.9);margin-bottom:4px}' +
      '.dy-alpha-kpi-val-r76{font-size:18px;font-weight:700;color:#f8fafc;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-kpi-val-r76.is-gold{color:#e5c158}.dy-alpha-kpi-val-r76.is-up{color:#f87171}' +
      '.dy-alpha-kpi-note-r76{font-size:11px;color:rgba(148,163,184,.78);margin-top:2px}' +
      '.dy-alpha-genome-r79{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;padding:9px 11px;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);align-items:center}' +
      '.dy-alpha-genome-lbl-r79{font-size:11px;font-weight:700;color:#e5c158;margin-right:4px;white-space:nowrap}' +
      '.dy-alpha-gene-r79{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;font-size:11px;color:rgba(226,232,240,.92);background:rgba(229,193,88,.08);border:1px solid rgba(229,193,88,.2);white-space:nowrap;font-variant-numeric:tabular-nums}' +
      '.dy-alpha-arena-wrap-r76{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:10px;border:1px solid rgba(255,255,255,.07);margin-bottom:12px}' +
      '.dy-alpha-arena-tbl-r76{width:100%;min-width:520px;border-collapse:collapse;font-size:12px}' +
      '.dy-alpha-arena-tbl-r76 th,.dy-alpha-arena-tbl-r76 td{padding:8px 10px;text-align:left;border-bottom:1px solid rgba(255,255,255,.06);white-space:nowrap}' +
      '.dy-alpha-arena-tbl-r76 th{color:rgba(148,163,184,.9);font-weight:600;background:rgba(255,255,255,.025)}' +
      '.dy-alpha-arena-tbl-r76 tr.is-active td{background:rgba(229,193,88,.06);color:#f8fafc;font-weight:600}' +
      '.dy-alpha-log-r76{padding:10px 12px;border-radius:10px;background:rgba(229,193,88,.05);border:1px solid rgba(229,193,88,.18);font-size:12px;line-height:1.6;color:rgba(226,232,240,.92)}' +
      '.dy-alpha-log-meta-r76{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:4px;font-size:11px;color:#e5c158;font-weight:600}' +
      '@media(max-width:768px){.dy-alpha-badge-r76.is-topbar-only{display:none!important}.dy-alpha-cockpit-r76{padding:14px 13px;border-radius:14px}.dy-alpha-kpis-r76{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.dy-alpha-kpi-val-r76{font-size:15px}}';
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
    document.querySelectorAll('option, label, span, strong, p, div.dy-mapp-hero-label, button.dy-mapp-chip-r69').forEach(function (el) {
      if (el.children && el.children.length > 0) {
        for (var i = 0; i < el.childNodes.length; i++) {
          var node = el.childNodes[i];
          if (node.nodeType === 3 && node.nodeValue) {
            var txt = node.nodeValue;
            for (var r = 0; r < replacers.length; r++) {
              if (txt.indexOf(replacers[r][0]) !== -1) txt = txt.split(replacers[r][0]).join(replacers[r][1]);
            }
            if (txt !== node.nodeValue) node.nodeValue = txt;
          }
        }
        return;
      }
      var t = el.textContent;
      if (!t || t.length > 80) return;
      for (var k = 0; k < replacers.length; k++) {
        if (t.indexOf(replacers[k][0]) !== -1) {
          el.textContent = t.split(replacers[k][0]).join(replacers[k][1]);
          break;
        }
      }
    });
  }

  function mountAll() {
    var state = window.__DY_ALPHA_STATE__;
    if (!state) return;
    injectStyles();
    alignDyAlphaCopy(state);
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
    if (mobileHeroSub && !mobileHeroSub.dataset.dyAlphaTagged) {
      mobileHeroSub.dataset.dyAlphaTagged = '1';
      mobileHeroSub.textContent = ver + ' · Epoch #' + (state.epochNo || 1) + ' 持续训练中';
    }
    var tabTdx = document.getElementById('tab-tdx');
    if (!tabTdx) return;
    var box = document.getElementById('dyAlphaCockpitR76');
    if (!box) {
      box = document.createElement('section');
      box.id = 'dyAlphaCockpitR76';
      box.className = 'dy-alpha-cockpit-r76';
      tabTdx.insertBefore(box, tabTdx.firstChild);
    }
    var full = (state.activeMetrics && state.activeMetrics.full) || {};
    var oos = (state.activeMetrics && state.activeMetrics.oos) || {};
    var corpus = state.corpus || {};
    var g = state.activeGenome || {};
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
    var genomeHtml =
      '<div class="dy-alpha-genome-r79">' +
        '<span class="dy-alpha-genome-lbl-r79">7维原子因子基因</span>' +
        '<span class="dy-alpha-gene-r79">短动量 ' + esc(g.momShortDays || 15) + 'D</span>' +
        '<span class="dy-alpha-gene-r79">长动量 ' + esc(g.momLongDays || 25) + 'D</span>' +
        '<span class="dy-alpha-gene-r79">权重 ' + Math.round((g.momShortWeight || 0.6) * 100) + '/' + Math.round((1 - (g.momShortWeight || 0.6)) * 100) + '</span>' +
        '<span class="dy-alpha-gene-r79">广度门槛 ' + Math.round((g.breadthMinRatio || 0.375) * 8) + '/8</span>' +
        '<span class="dy-alpha-gene-r79">年化波控 ' + Math.round((g.volTargetAnn || 0.22) * 100) + '%</span>' +
        '<span class="dy-alpha-gene-r79">急跌刹车 ' + Math.round((g.ddBrakePct || -0.07) * 100) + '%</span>' +
        '<span class="dy-alpha-gene-r79">持仓 Top' + esc(g.topK || 1) + '</span>' +
      '</div>';

    box.innerHTML =
      '<div class="dy-alpha-head-r76"><div class="dy-alpha-title-r76"><span>' + esc(state.displayName || '鼎盈·Alpha') +
      ' 持续训练进化舱</span><span class="dy-alpha-badge-r76"><span class="dy-alpha-dot-r76"></span>' + esc(ver) +
      ' · Epoch #' + esc(state.epochNo || 1) + '</span></div><div class="dy-alpha-sub-r76">' + esc(state.scheduleDesc || '') + '</div></div>' +
      '<div class="dy-alpha-kpis-r76">' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">已消化行情语料</div><div class="dy-alpha-kpi-val-r76 is-gold">' + Number(corpus.tradingDays || 1381).toLocaleString() + ' 日</div><div class="dy-alpha-kpi-note-r76">' + esc(corpus.dateStart || '') + ' ~ ' + esc(corpus.dateEnd || '') + '</div></div>' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">全周期累计收益</div><div class="dy-alpha-kpi-val-r76 is-up">+' + Number(full.totalRet || 0).toFixed(2) + '%</div><div class="dy-alpha-kpi-note-r76">年化 ' + Number(full.cagr || 0).toFixed(2) + '% · 回撤 ' + Number(full.maxDd || 0).toFixed(2) + '%</div></div>' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">全周期卡玛 / 夏普</div><div class="dy-alpha-kpi-val-r76">' + Number(full.calmar || 0).toFixed(2) + ' / ' + Number(full.sharpe || 0).toFixed(2) + '</div><div class="dy-alpha-kpi-note-r76">宏观雷达已累计 ' + esc(corpus.macroRadarDays || 104) + ' 日</div></div>' +
      '<div class="dy-alpha-kpi-r76"><div class="dy-alpha-kpi-lbl-r76">样本外盲测卡玛</div><div class="dy-alpha-kpi-val-r76 is-gold">' + Number(oos.calmar || 0).toFixed(2) + '</div><div class="dy-alpha-kpi-note-r76">' + esc(corpus.oosSplitRatio || '70/30') + ' (' + esc(corpus.oosSplitDate || '') + '起)</div></div>' +
      '</div>' +
      genomeHtml +
      '<div class="dy-alpha-arena-wrap-r76"><table class="dy-alpha-arena-tbl-r76"><thead><tr><th>模型 / 影子候选</th><th>角色</th><th>全周期收益</th><th>全周期回撤</th><th>全周期卡玛</th><th>样本外收益</th><th>样本外回撤</th><th>样本外卡玛</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="dy-alpha-log-r76"><div class="dy-alpha-log-meta-r76"><span>最新进化日志 · Epoch #' + esc(latestRun.epochNo || 1) + '</span><span>日期 ' + esc(latestRun.runDate || '') + '</span><span>结论：' + esc(latestRun.decisionLabel || '') + '</span></div><div>' + esc(latestRun.summary || '') + '</div></div>';
  }

  function boot() {
    mountAll();
    setTimeout(mountAll, 600);
    setTimeout(mountAll, 1800);
    if (typeof MutationObserver !== 'undefined') {
      var timer = 0;
      var obs = new MutationObserver(function () {
        if (timer) return;
        timer = setTimeout(function () { timer = 0; alignDyAlphaCopy(window.__DY_ALPHA_STATE__); }, 250);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
