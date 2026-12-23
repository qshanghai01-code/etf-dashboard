// UI state and presentation. Accounting, catalogue, calendar, and input checks live in shared/.
let decisionController = null, marketRequestId = 0, publicWritePending = false;
let publicSummaryFetchedAt = 0, lastAuthFocus = null, toastTimer = 0;
const SUMMARY_TTL_MS = 5 * 60 * 1000;
const SUMMARY_RETRY_MS = 30000;
let publicSummaryFailure = null, publicSummaryFailedAt = 0;
const byId = id => document.getElementById(id);
const isNumber = value => typeof value === 'number' && Number.isFinite(value);
function resolveFlagshipKeySafe(summary) {
  const catalog = window.DingyingCatalog;
  if (catalog?.resolveFlagshipKey) return catalog.resolveFlagshipKey(summary);
  return summary?.variants?.v4a ? 'v4a' : ((summary?.bestKey && summary?.variants?.[summary.bestKey]) ? summary.bestKey : 'v4a');
}
function flagshipEngineKey() {
  return window.DingyingCatalog?.FLAGSHIP_ENGINE?.key || 'v4a';
}
function strategyDisplayName(key) {
  const catalog = window.DingyingCatalog;
  if (catalog?.getVariantDisplayName) return catalog.getVariantDisplayName(key);
  return catalog?.VARIANT_LABELS?.[key] || '标准版';
}
const moneyText = value => isNumber(value) ? `¥${value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';
const signedMoneyText = value => isNumber(value) ? `${value < 0 ? '−' : '+'}${moneyText(Math.abs(value))}` : '—';
const directionClass = value => !isNumber(value) || Math.abs(value) < 0.005 ? '' : value > 0 ? 'up' : 'down';
function formatPct(value, signed = true) {
  if (!isNumber(value)) return '—';
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return `${signed && rounded > 0 ? '+' : ''}${rounded.toFixed(2)}%`;
}
function formatBjTime(value) {
  if (!Number.isFinite(Number(value)) || Number(value) <= 0 || !Number.isFinite(new Date(Number(value)).getTime())) return '时间待核对';
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium' }).format(new Date(Number(value)));
}
function showToast(message, error = false) {
  const box = byId('appToast');
  if (!box) return;
  box.textContent = message; box.hidden = false; box.classList.toggle('is-error', error);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { box.hidden = true; }, error ? 7000 : 4000);
}
function metricCard(label, value, sub, { tone = '', small = false, badge = '' } = {}) {
  return `<div class="kpi ${tone}"><div class="kpi-top"><span class="kpi-label">${escapeHtml(label)}</span>${badge ? `<span class="pill pill-top">${escapeHtml(badge)}</span>` : ''}</div><div class="kpi-val ${small ? 'kpi-text' : ''} ${tone}">${escapeHtml(value)}</div><div class="kpi-sub">${escapeHtml(sub)}</div></div>`;
}
function ledgerErrorHtml(issues) {
  return `<div class="alert alert-warn"><strong>账本需要核对，未展示收益。</strong><p>${escapeHtml((issues || []).join(' '))}</p><p>原记录没有被删除。请先导出备份，再依据券商回报更正。</p></div>`;
}
function eventPresentation(ev) {
  const labels = { BUY: '买入', SELL: '卖出', DEPOSIT: '入金', WITHDRAW: '出金' };
  const trade = ev.type === 'BUY' || ev.type === 'SELL';
  return { label: labels[ev.type] || ev.type, detail: trade ? `${ev.code} ${ev.name || ''} · ¥${Number(ev.price).toFixed(3)} × ${Number(ev.shares).toLocaleString()} 股 · 费 ${moneyText(Number(ev.fee) || 0)}` : moneyText(Number(ev.amount)), tone: ev.type === 'BUY' ? 'pill-no' : ev.type === 'SELL' ? 'pill-ok' : 'pill-top' };
}
function eventListHtml(events, deleteHandler) {
  const rows = events.map(ev => {
    const p = eventPresentation(ev);
    const autoBadge = String(ev.id || '').startsWith('AUTO_') ? ' <span class="pill pill-ok">自动跟单</span>' : '';
    return `<tr><td>${escapeHtml(ev.date)}</td><td><span class="pill ${p.tone}">${escapeHtml(p.label)}</span>${autoBadge}</td><td class="trade-detail">${escapeHtml(p.detail)}</td><td>${deleteHandler ? `<button class="chip-btn" onclick="${deleteHandler}('${escapeHtml(ev.id)}')" aria-label="删除 ${escapeHtml(ev.date)} 的${escapeHtml(p.label)}记录">删除</button>` : ''}</td></tr>`;
  }).join('');
  const cards = events.map(ev => {
    const p = eventPresentation(ev);
    const autoBadge = String(ev.id || '').startsWith('AUTO_') ? ' <span class="pill pill-ok">自动跟单</span>' : '';
    return `<article class="etf-mcard"><div class="etf-mcard-top"><strong>${escapeHtml(ev.date)} <span class="pill ${p.tone}">${escapeHtml(p.label)}</span>${autoBadge}</strong>${deleteHandler ? `<button class="chip-btn" onclick="${deleteHandler}('${escapeHtml(ev.id)}')">删除</button>` : ''}</div><p class="trade-detail">${escapeHtml(p.detail)}</p></article>`;
  }).join('');
  return `<div class="desktop-table-wrap"><table class="left-tbl"><thead><tr><th>日期</th><th>类型</th><th>成交 / 资金明细</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="4">暂无记录</td></tr>'}</tbody></table></div><div class="mobile-cards-wrap">${cards || '<div class="empty-live">暂无记录</div>'}</div>`;
}


function computeLiveBreadthSnapshot() {
  const coreCodes = ['510300', '159915', '588000', '510880', '518880', '513100', '513180', '159981'];
  const barsMap = (typeof latestMarketBars === 'object' && latestMarketBars) ? latestMarketBars : {};
  const spotsMap = (typeof liveSpotPrices === 'object' && liveSpotPrices) ? liveSpotPrices : {};
  const namesMap = (typeof ETF_NAMES === 'object' && ETF_NAMES) ? ETF_NAMES : {};
  const legacyRows = Array.isArray(window.DATA?.latest_etfs) ? window.DATA.latest_etfs : [];
  const legacyByCode = Object.fromEntries(legacyRows.map(r => [String(r.code || ''), r]));

  let eligible = 0;
  let total = 0;
  const cells = [];

  for (const code of coreCodes) {
    let px = NaN, ma = NaN, ret20 = 0, ret10 = 0, vol20 = 20, downVol = 20, er20 = 0, dd20 = 0;
    let displayName = String(namesMap[code] || code).replace(/ETF$/i, '');
    const rawBars = Array.isArray(barsMap[code]) ? barsMap[code] : [];

    if (rawBars.length >= 30) {
      const closes = rawBars.map(b => Number(b?.close)).filter(v => Number.isFinite(v) && v > 0);
      if (closes.length >= 30) {
        const spot = Number(spotsMap[code]);
        if (Number.isFinite(spot) && spot > 0) closes[closes.length - 1] = spot;
        const n = closes.length;
        px = closes[n - 1];
        const maSlice = closes.slice(-30);
        ma = maSlice.reduce((a, b) => a + b, 0) / maSlice.length;
        ret20 = ((px / closes[n - 21]) - 1) * 100;
        ret10 = ((px / closes[n - 11]) - 1) * 100;

        const rets = [];
        let pathSum = 0;
        let peak20 = closes[n - 20];
        for (let i = n - 20; i < n; i++) {
          const prev = closes[i - 1];
          const cur = closes[i];
          if (cur > peak20) peak20 = cur;
          pathSum += Math.abs(cur - prev);
          if (prev > 0) rets.push((cur - prev) / prev);
        }
        const meanR = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0;
        const varR = rets.length ? rets.reduce((a, r) => a + (r - meanR) ** 2, 0) / rets.length : 0;
        const downVar = rets.length ? rets.reduce((a, r) => a + (r < 0 ? r * r : 0), 0) / rets.length : 0;
        vol20 = Math.sqrt(varR) * Math.sqrt(252) * 100;
        downVol = Math.sqrt(downVar) * Math.sqrt(252) * 100;
        er20 = pathSum > 0 ? Math.abs(px - closes[n - 21]) / pathSum : 0;
        dd20 = peak20 > 0 ? ((px / peak20) - 1) * 100 : 0;
      }
    } else if (legacyByCode[code]) {
      const row = legacyByCode[code];
      displayName = String(row.name || displayName).replace(/ETF$/i, '');
      px = Number(row.price);
      ma = Number(row.ma30_px);
      ret20 = Number(row.ret20) || 0;
      ret10 = Number(row.ret10) || 0;
      vol20 = Number(row.vol20) || 20;
      downVol = Number.isFinite(Number(row.downVol20)) ? Number(row.downVol20) : vol20;
      er20 = Math.max(Number(row.er20) || 0, 0);
      dd20 = Number.isFinite(Number(row.dd20)) ? Number(row.dd20) : 0;
    }

    if (!Number.isFinite(px) || !Number.isFinite(ma) || ma <= 0) continue;
    total += 1;
    const rawMom = (ret10 + ret20) / 2;
    const ok = px >= ma && ((px / ma - 1) * 100) <= 13 &&
      dd20 >= -6 && downVol <= 28 && rawMom > 0 && ret20 > 0;
    const asymRisk = Math.max(0.6 * downVol + 0.4 * vol20, 8);
    const score = (rawMom / asymRisk) * (0.5 + er20);
    if (ok) eligible += 1;
    const barPx = Math.round(Math.max(5, Math.min(18, 8 + ret20 * 0.85)));
    cells.push({ code, name: displayName, ok, ret20, score, barPx });
  }

  const ranked = cells.filter(c => c.ok).sort((a, b) => b.score - a.score);
  const topLeader = ranked[0] || null;

  if (total < 3) {
    const isVip = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
    return {
      ready: false,
      gear: 'standby',
      badge: isVip ? 'AI 感知同步中' : 'VIP 解锁实时雷达',
      topLeader: null,
      eligible: 0,
      total: 8,
      cells: coreCodes.map(code => ({ code, name: String(namesMap[code] || code).replace(/ETF$/i, ''), ok: false, ret20: 0, score: 0, barPx: 6 }))
    };
  }
  if (eligible >= 4) {
    return { ready: true, gear: 'bull', badge: '强牛共振 · 满仓进攻', topLeader, eligible, total, cells };
  }
  if (eligible > 0) {
    return { ready: true, gear: 'balanced', badge: '结构分化 · 控仓风控', topLeader, eligible, total, cells };
  }
  return { ready: true, gear: 'defense', badge: '弱市防守 · 避险护盾', topLeader: null, eligible: 0, total, cells };
}

function buildHeroSparklineSvg(summary, bestKey) {
  try {
  let leadPts = [];
  let hsPts = [];
  const fullRef = typeof decodedVipPayload === 'object' ? decodedVipPayload?.backtest_ref : null;
  const rawLead = fullRef?.[bestKey] || fullRef?.series?.[bestKey];
  const rawHs = fullRef?.hs300 || fullRef?.series?.hs300;
  if (Array.isArray(rawLead) && rawLead.length >= 10) {
    const step = Math.max(1, Math.floor(rawLead.length / 44));
    for (let i = 0; i < rawLead.length; i += step) {
      leadPts.push(Number(rawLead[i]) || 100000);
      hsPts.push(Array.isArray(rawHs) && rawHs[i] ? Number(rawHs[i]) : 100000);
    }
    if ((rawLead.length - 1) % step !== 0) {
      leadPts.push(Number(rawLead[rawLead.length - 1]) || 100000);
      hsPts.push(Array.isArray(rawHs) ? Number(rawHs[rawHs.length - 1]) : 100000);
    }
  } else if (Array.isArray(summary?.yearly) && summary.yearly.length >= 2) {
    let lv = 100, hv = 100;
    leadPts.push(lv);
    hsPts.push(hv);
    for (const r of summary.yearly) {
      const lr = Number(r[bestKey] ?? r.v4a ?? r.v4) || 0;
      const hr = Number(r.hs300) || 0;
      lv *= (1 + lr / 100);
      hv *= (1 + hr / 100);
      leadPts.push(lv);
      hsPts.push(hv);
    }
  }
  if (leadPts.length < 2) return '';
  const all = [...leadPts, ...hsPts];
  const minV = Math.min(...all) * 0.94;
  const maxV = Math.max(...all) * 1.03;
  const span = Math.max(maxV - minV, 1);
  const W = 210, H = 40, padY = 4;
  const toXY = (arr) => arr.map((v, idx) => {
    const x = (idx / Math.max(arr.length - 1, 1)) * W;
    const y = H - padY - ((v - minV) / span) * (H - padY * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  const lxy = toXY(leadPts);
  const hxy = toXY(hsPts);
  const lLine = lxy.map((p, i) => (i === 0 ? 'M' : 'L') + p[0] + ' ' + p[1]).join(' ');
  const lArea = lLine + ` L ${W} ${H} L 0 ${H} Z`;
  const hLine = hxy.map((p, i) => (i === 0 ? 'M' : 'L') + p[0] + ' ' + p[1]).join(' ');
  const endP = lxy[lxy.length - 1];
  return `<div class="hero-spark-wrap" aria-hidden="true">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="hero-spark-svg">
      <defs>
        <linearGradient id="heroSparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.34"/>
          <stop offset="65%" stop-color="#34d399" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#34d399" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${hLine}" fill="none" stroke="rgba(148,163,184,0.38)" stroke-width="1.2" stroke-dasharray="2.5 2.5"/>
      <path d="${lArea}" fill="url(#heroSparkGrad)"/>
      <path d="${lLine}" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${endP[0]}" cy="${endP[1]}" r="2.8" fill="#fbbf24"/>
      <circle cx="${endP[0]}" cy="${endP[1]}" r="5.5" fill="rgba(251,191,36,0.28)"/>
    </svg>
  </div>`;
  } catch { return ''; }
}

function renderOverviewAdaptiveRegimeBar() {
  const host = byId('overviewAutoMatrix')?.closest('.overview-hero-bento');
  if (!host) return;
  let bar = byId('overviewRegimeBar');
  if (!bar) {
    bar = document.createElement('section');
    bar.id = 'overviewRegimeBar';
    bar.className = 'overview-regime-bar';
    bar.setAttribute('aria-label', 'AI 实时环境自适应状态');
    host.insertAdjacentElement('afterend', bar);
  }
  const snap = computeLiveBreadthSnapshot();
  const isVipNow = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
  const srv = window.__lastServerDecision;
  const srvSummary = srv && srv.summary && typeof srv.summary === 'object' ? srv.summary : null;
  const srvFresh = Boolean(isVipNow && srv && srv.schemaVersion === 2 && srvSummary && Number(srvSummary.expiresAt) > Date.now());
  const srvRegime = srvFresh && srv.marketRegime && typeof srv.marketRegime === 'object' ? srv.marketRegime : null;
  const srvEligibleCount = Number(srvRegime?.eligibleCount);
  const srvTotalCount = Number(srvRegime?.totalCount);
  const useServerBreadth = Number.isFinite(srvEligibleCount) && Number.isFinite(srvTotalCount) && srvTotalCount > 0;
  const gaugeEligible = useServerBreadth ? srvEligibleCount : (snap.ready ? snap.eligible : null);
  const gaugeTotal = useServerBreadth ? srvTotalCount : snap.total;
  const gaugeReady = useServerBreadth || snap.ready;
  let gear = 'standby';
  let badge = isVipNow ? '主策略信号同步中' : 'VIP 解锁实时雷达';
  let leaderPill = isVipNow
    ? `<span class="regime-leader-pill is-standby" title="正在等待服务端主策略决策"><i class="fa-solid fa-satellite-dish" aria-hidden="true"></i>主策略同步中</span>`
    : `<span class="regime-leader-pill is-standby" title="登录有效 VIP 后自动实时更新"><i class="fa-solid fa-lock" aria-hidden="true"></i>登录后可见</span>`;
  let leaderCode = '';
  let gaugeColor = 'rgba(148,163,184,0.35)';

  if (srvFresh) {
    const rawTargets = Array.isArray(srv.buys) && srv.buys.length ? srv.buys : (srv.hold ? [srv.hold] : []);
    const targets = rawTargets.filter(t => t && typeof t === 'object');
    const sortedTargets = targets.slice().sort((a, b) => Number(b.weight || 0) - Number(a.weight || 0));
    const primaryTarget = sortedTargets[0] || null;
    const signalStateTitle = srv?.context?.signalKind === 'weekly-close-confirmed'
      ? '本周收盘已定型'
      : '盘中实时预览（15:05 收盘定型）';
    const safeCodes = new Set(['511260', '511360', '511010', '518880', '159985']);
    const isDefensive = target => Boolean(target && (target.isSafe === true || safeCodes.has(String(target.code || ''))));
    const hasDefensive = targets.some(isDefensive);
    const hasOffensive = targets.some(target => !isDefensive(target));
    if (targets.length || srv.tone === 'safe') {
      if (srv.tone === 'safe' || (targets.length > 0 && !hasOffensive)) {
        gear = 'defense';
        badge = '弱市防守 · 避险护盾';
      } else if (hasDefensive && hasOffensive) {
        gear = 'balanced';
        badge = '结构分化 · 控仓风控';
      } else {
        gear = 'bull';
        badge = '主线进攻 · 顺势跟随';
      }
      leaderCode = String(primaryTarget?.code || '');
      const primaryName = sortedTargets.slice(0, 3).map(target => {
        const cleanName = String(target.name || target.code || (gear === 'defense' ? '避险资产' : '主策略目标'))
          .replace(/\s*ETF\s*/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const rawWeight = Number(target.weight);
        const weightPct = Number.isFinite(rawWeight) && rawWeight > 0
          ? Math.round((rawWeight <= 1 ? rawWeight : rawWeight / 100) * 100)
          : null;
        return weightPct === null ? cleanName : `${cleanName} ${weightPct}%`;
      }).filter(Boolean).join(' + ') || (gear === 'defense' ? '避险资产' : '主策略目标');
      leaderPill = gear === 'defense'
        ? `<span class="regime-leader-pill is-shield" title="${signalStateTitle} · 服务端主策略当前目标为防守资产">🛡️ 避险 · ${escapeHtml(primaryName)}</span>`
        : `<span class="regime-leader-pill" title="${signalStateTitle} · 服务端主策略当前真实目标">⚡ 主策略目标 · ${escapeHtml(primaryName)}</span>`;
      gaugeColor = gear === 'bull' ? '#34d399' : (gear === 'defense' ? '#38bdf8' : '#fbbf24');
    }
  }

  const ovTab = byId('tab-overview');
  if (ovTab && ovTab.getAttribute('data-regime-gear') !== gear) ovTab.setAttribute('data-regime-gear', gear);
  const shortMap = {
    '510300': '300',
    '159915': '创',
    '588000': '科',
    '510880': '红',
    '518880': '金',
    '513100': '纳',
    '513180': '恒',
    '159981': '化'
  };
  const ratio = Math.max(0, Math.min(1, gaugeTotal > 0 && Number.isFinite(gaugeEligible) ? gaugeEligible / gaugeTotal : 0));
  const arcLen = 56.55;
  const dashOffset = (arcLen * (1 - ratio)).toFixed(2);

  const cellHtml = snap.cells.map(c => {
    const tag = shortMap[c.code] || c.code.slice(-2);
    const isTop = Boolean(leaderCode && c.code === leaderCode);
    const retTxt = Number.isFinite(c.ret20) ? `${c.ret20 >= 0 ? '+' : ''}${c.ret20.toFixed(1)}%` : '—';
    return `<div class="regime-sig ${c.ok ? 'is-on' : ''} ${isTop ? 'is-top' : ''}" title="${escapeHtml(c.name)} · 近20日 ${retTxt}（${!snap.ready ? '登录后查看' : (isTop ? '主策略目标' : (c.ok ? '趋势走强' : '观望待机'))}）">
      <div class="regime-bar-wrap"><span class="regime-cell ${c.ok ? 'is-on' : ''} ${isTop ? 'is-top' : ''}" style="height:${c.barPx}px"></span></div>
      <em>${escapeHtml(tag)}</em>
    </div>`;
  }).join('');

  const nextHtml = `
    <div class="regime-left">
      <div class="regime-gauge" aria-hidden="true">
        <svg viewBox="0 0 44 26" width="44" height="26">
          <path d="M 4 22 A 18 18 0 0 1 40 22" fill="none" stroke="rgba(148,163,184,0.2)" stroke-width="4" stroke-linecap="round"/>
          <path d="M 4 22 A 18 18 0 0 1 40 22" fill="none" stroke="${gaugeColor}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${arcLen}" stroke-dashoffset="${dashOffset}"/>
        </svg>
        <span class="regime-gauge-num">${gaugeReady && Number.isFinite(gaugeEligible) ? `${gaugeEligible}/${gaugeTotal}` : `—/${gaugeTotal}`}</span>
      </div>
      <div class="regime-title-stack">
        <span class="regime-kicker"><span class="regime-dot is-${gear}" aria-hidden="true"></span>AI 环境雷达</span>
        <strong class="regime-state">${escapeHtml(badge)}</strong>
        ${leaderPill}
      </div>
    </div>
    <div class="regime-right">
      <div class="regime-meter" aria-label="8大跨市场AI动量频谱">
        <div class="regime-meter-cells">${cellHtml}</div>
      </div>
      <div class="regime-gears" role="status">
        <span class="regime-gear ${gear === 'bull' ? 'is-active' : ''}">强牛满仓</span>
        <span class="regime-gear ${gear === 'balanced' ? 'is-active' : ''}">分化控仓</span>
        <span class="regime-gear ${gear === 'defense' ? 'is-active' : ''}">弱市避险</span>
      </div>
    </div>`;
  if (bar.dataset.lastRegimeHtml !== nextHtml) {
    bar.innerHTML = nextHtml;
    bar.dataset.lastRegimeHtml = nextHtml;
  }
}

function renderOverviewCloudTrustRail() {
  const anchor = byId('overviewRegimeBar') || byId('overviewAutoMatrix')?.closest('.overview-hero-bento');
  if (!anchor) return;
  let rail = byId('overviewTrustRail');
  if (!rail) {
    rail = document.createElement('section');
    rail.id = 'overviewTrustRail';
    rail.className = 'overview-trust-rail is-compact';
    rail.setAttribute('aria-label', '云端安全与智能引擎状态');
    anchor.insertAdjacentElement('afterend', rail);
  }
  const html = `
    <div class="trust-pill" title="只输出量化计划，绝不触碰交易密码与资金">
      <i class="fa-solid fa-lock" aria-hidden="true"></i>
      <strong>资金留在自己券商</strong>
      <span class="trust-tag">0 托管</span>
    </div>
    <div class="trust-pill" title="腾讯 + 东财 + 新浪实时交叉校验，溢价超 5% 自动熔断">
      <i class="fa-solid fa-satellite-dish" aria-hidden="true"></i>
      <strong>三源行情交叉核验</strong>
      <span class="trust-tag">5% 熔断</span>
    </div>
    <div class="trust-pill" title="每周五 15:15 云端复核，强牛满仓、弱市切换防御护盾">
      <i class="fa-solid fa-microchip" aria-hidden="true"></i>
      <strong>云端 AI 自适应</strong>
      <span class="trust-tag">7×24</span>
    </div>
    <div class="trust-pill" title="真实前复权推演，实盘与回测严格分账、随时导出核对">
      <i class="fa-solid fa-file-shield" aria-hidden="true"></i>
      <strong>实盘回测严格分账</strong>
      <span class="trust-tag">可导表</span>
    </div>`;
  if (rail.dataset.rendered !== 'v67') {
    rail.innerHTML = html;
    rail.dataset.rendered = 'v67';
  }
}

function renderOverviewAutoMatrix() {
  const box = byId('overviewAutoMatrix');
  if (!box) return;
  const phase = window.DingyingCalendar?.getMarketPhaseInfo ? window.DingyingCalendar.getMarketPhaseInfo() : null;
  const nextAuto = computeNextAutoRebalanceInfo();
  const navHint = byId('desktopNavLiveHint');
  if (navHint) {
    const badge = phase?.badge || '云端自动托管';
    const nextShort = nextAuto?.date ? nextAuto.date.slice(5) : '';
    navHint.innerHTML = `<span class="pulse-dot" aria-hidden="true"></span><span>${escapeHtml(badge)}${nextShort ? ` · 下次调仓 ${escapeHtml(nextShort)}` : ''}</span>`;
  }
  const s = currentBacktestSummary();
  const catalog = window.DingyingCatalog;
  const bestKey = resolveFlagshipKeySafe(s);
  const bestLabel = catalog?.getVariantDisplayName
    ? catalog.getVariantDisplayName(bestKey)
    : (catalog?.VARIANT_LABELS?.[bestKey] || '标准版');
  const bestVar = s?.variants?.[bestKey];

  const phaseTitle = phase?.isTradingSession
    ? (phase.isRebalanceDay ? '今日调仓盯盘中' : '盘中自动盯盘中')
    : (phase?.badge === '周末复盘' || phase?.badge === '节假日休市'
        ? '休市待命 · 安心休息'
        : (phase?.badge === '观察日'
            ? '平时观察 · 今天不用动'
            : (phase?.badge === '收盘复盘'
                ? '今日已收盘 · 安心休息'
                : (phase?.badge === '尾盘执行窗口'
                    ? '今日调仓窗口（14:45–14:56）'
                    : (phase?.badge || '云端 7×24 自动托管')))));
  const phaseSub = phase?.isTradingSession
    ? '平时不用看盘 · 周五尾盘自动核对'
    : '内置 2025–2027 交易所休市日历 · 节前自动提前';

  const bestReturnText = bestVar && isNumber(bestVar.totalReturnPct)
    ? formatPct(bestVar.totalReturnPct)
    : '加载中…';
  const bestMultipleHtml = bestVar && isNumber(bestVar.totalReturnPct)
    ? `${escapeHtml(bestLabel)} · 10万起始模拟约 <span class="dy-nowrap">¥${((100000 * (1 + bestVar.totalReturnPct / 100)) / 10000).toFixed(1)}万</span>`
    : '正在读取近 6 年真实复权成绩单';

  const ddTarget = bestVar;
  const ddText = ddTarget && isNumber(ddTarget.maxDrawdownPct)
    ? formatPct(-ddTarget.maxDrawdownPct, false)
    : '核对中';
  const ddSub = bestVar && isNumber(bestVar.cagrPct)
    ? `${bestLabel} 年化 ${formatPct(bestVar.cagrPct)} · 弱市防御护盾`
    : '大跌自动刹车 · 黄金与十年国债/短融防御护盾';

  const _nextMatrixHtml = `<article class="telemetry-tile is-live">
      <span class="telemetry-k"><span class="pulse-dot" aria-hidden="true"></span>云端托管状态</span>
      <strong class="telemetry-v">${escapeHtml(phaseTitle)}</strong>
      <small class="telemetry-s">${escapeHtml(phaseSub)}</small>
    </article>
    <article class="telemetry-tile">
      <span class="telemetry-k"><i class="fa-solid fa-clock" aria-hidden="true"></i> 下次自动调仓</span>
      <strong class="telemetry-v">${escapeHtml(nextAuto.date)}</strong>
      <small class="telemetry-s">${escapeHtml(nextAuto.weekdayLabel)} 15:05 收盘同步 · ${escapeHtml(nextAuto.countdownText || '自动执行')}</small>
    </article>
    <article class="telemetry-tile is-hero-spark">
      <span class="telemetry-k"><i class="fa-solid fa-arrow-trend-up" aria-hidden="true"></i> 近 6 年历史表现</span>
      <strong class="telemetry-v ${bestVar ? directionClass(bestVar.totalReturnPct) : ''}">${escapeHtml(bestReturnText)}</strong>
      ${buildHeroSparklineSvg(s, bestKey)}
      <small class="telemetry-s">${bestMultipleHtml}</small>
    </article>
    <article class="telemetry-tile">
      <span class="telemetry-k"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 历史最大回撤底线</span>
      <strong class="telemetry-v">${escapeHtml(ddText)}</strong>
      <small class="telemetry-s">${escapeHtml(ddSub)}</small>
    </article>`;
  if (box.dataset.lastMatrixHtml !== _nextMatrixHtml) {
    box.innerHTML = _nextMatrixHtml;
    box.dataset.lastMatrixHtml = _nextMatrixHtml;
  }
  renderOverviewAdaptiveRegimeBar();
  renderOverviewCloudTrustRail();
}

function updateOnboardingPreview() {
  const box = byId('myOnboardingSimPreview');
  if (!box) return;
  const cap = Number(byId('myInitSetupCap')?.value) || 0;
  const preset = byId('myInitSetupPreset')?.value || 'auto';
  const nextAuto = computeNextAutoRebalanceInfo();
  if (!Number.isFinite(cap) || cap < 1000) {
    box.innerHTML = '<span><i class="fa-solid fa-circle-info" aria-hidden="true"></i> 请输入不低于 ¥1,000 的初始本金，系统将立即为您推演建仓方案。</span>';
    return;
  }
  const splitCapable = cap >= 35000;
  const presetNames = {
    auto: `智能自动（实时同步当前旗舰「${strategyDisplayName(resolveFlagshipKeySafe(currentBacktestSummary()))}」）`,
    v4v: '稳健风控版（攻守兼备 · 回撤更小）',
    v4: '进取标准版（集中火力 · 紧跟龙头）',
    v4m: '医药增强版（7大核心 + 医药）',
    v4a: `${window.DingyingCatalog?.FLAGSHIP_ENGINE?.label || 'AI 广度自适应版'}（强牛自动满仓 · 弱市自动控仓避险）`
  };
  const modeDesc = splitCapable
    ? '支持股债动态控仓，弱市切换黄金与十年国债/短融防御护盾，预计资金利用率 98%+'
    : '自动启用集中持仓模式（避开高价国债整手零头，让每一分本金都充分生息）';
  box.innerHTML = `<div><strong>建账预览 · ${escapeHtml(moneyText(cap))}</strong> · ${escapeHtml(presetNames[preset] || '智能自动')}</div>
    <small>${escapeHtml(modeDesc)}；开启后即刻按最新策略建仓，下次自动换仓：<strong>${escapeHtml(nextAuto.text)}</strong>。</small>`;
}
window.updateOnboardingPreview = updateOnboardingPreview;

function renderPublicOverviewV2() {
  renderOverviewAutoMatrix();
  updateEmptyPublicPresentation(null);
  const kpis = byId('publicLiveKpis'), chart = byId('publicLiveChartSection'), list = byId('publicLiveLedgerView');
  if (!kpis || !chart || !list) return;
  const status = byId('publicSpotStatus'), badge = byId('publicScopeBadge');
  const publicLedgerFlagshipName = strategyDisplayName(resolveFlagshipKeySafe(currentBacktestSummary()));
  const publicLedgerBackfillNote = `2026-11-06 至 2026-12-11 为旧版 4.1 P60 历史回填，不计作当前旗舰 ${publicLedgerFlagshipName} 业绩；旧版 6.2 已于 2026-12-19 升级为 6.3，并于 2026-12-23 升级为 ${publicLedgerFlagshipName}。`;
  const publicLedgerDisclosureEl = byId('publicLedgerDisclosure');
  if (publicLedgerDisclosureEl) publicLedgerDisclosureEl.innerHTML = `<i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>${escapeHtml(publicLedgerBackfillNote + '历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。')}</span>`;
  const retry = '<button class="btn btn-ghost btn-sm" onclick="refreshPublicLiveValuation(false)">重新同步</button>';
  if (!publicLedgerLoaded || publicLedgerError) {
    kpis.innerHTML = metricCard('公开账本状态', publicLedgerError ? '暂未同步' : '正在同步', '不会用空数据代替真实记录', { small: true });
    chart.innerHTML = publicLedgerError ? `<div class="alert alert-warn">${escapeHtml(publicLedgerError)} ${retry}</div>` : '<div class="loading-line" role="status">正在读取已公开的成交记录…</div>';
    list.innerHTML = '<p class="muted-copy">记录读取完成后显示。</p>';
    if (status) { status.textContent = publicLedgerError ? '同步失败，可重试' : '同步中'; status.classList.remove('ok'); }
    return;
  }
  if (!publicLedgerVisibility) {
    kpis.innerHTML = '';
    chart.innerHTML = '<div class="alert alert-warn">服务端未返回公示范围。请部署配套 Worker；在口径核对完成前不展示收益。</div>';
    list.innerHTML = ''; return;
  }
  const delayed = publicLedgerVisibility.mode !== 'full', asOf = publicLedgerVisibility.asOf;
  const asOfWeekday = asOf ? new Date(asOf + 'T00:00:00Z').getUTCDay() : -1;
  const asOfIsWeekend = asOfWeekday === 0 || asOfWeekday === 6;
  const asOfIsNonTradingDay = asOf
    ? (window.DingyingCalendar?.isTradingDay ? !window.DingyingCalendar.isTradingDay(asOf) : asOfIsWeekend)
    : false;
  kpis.dataset.publicDelayed = String(delayed);
  const cutoffQuoted = delayed && publicLedgerVisibility.valuationPolicy === 'cutoff-close' && !!publicLedgerCutoffQuotes;
  const ledger = loadPublicLiveLedger();
  const quoteSource = delayed ? (publicLedgerCutoffQuotes || {}) : liveSpotPrices;
  const pubSeries = typeof window.getPublicLedgerValuationSeries === 'function' ? window.getPublicLedgerValuationSeries(delayed) : null;
  const m = computeLivePortfolioMetrics(ledger, quoteSource, {
    valuationMode: delayed ? 'delayed' : 'current',
    cutoffQuoted,
    asOf,
    ...(pubSeries ? { dailyCloseByCode: pubSeries.dailyCloseByCode, benchmarkByDate: pubSeries.hs300ByDate } : {})
  });
  if (badge) badge.textContent = delayed ? '延迟 7 天公示（VIP 实时可见）' : (isAdminUser() ? '管理员实时视图' : 'VIP 实时视图');
  if (status) { status.textContent = delayed ? `公示截止 ${asOf}${cutoffQuoted ? (asOfIsNonTradingDay ? ' · 按最近交易日收盘估值' : ' · 含截止日收盘估值') : ''}` : liveSpotStamp ? `行情 ${liveSpotStamp}` : '暂按记录价估值'; status.classList.toggle('ok', delayed || !!liveSpotStamp); }
  if (!m.valid) { kpis.innerHTML = ''; chart.innerHTML = ledgerErrorHtml(m.issues); list.innerHTML = '<p class="muted-copy">请管理员先核对账本。</p>'; return; }
  updateEmptyPublicPresentation(m);
  const returnValue = m.hasTrades && m.returnAvailable ? formatPct(m.liveTwrPct) : m.valuationBlocked ? '待截止日估值' : m.hasTrades ? '待估值核对' : '—';
  const pnlShown = delayed ? (m.returnAvailable ? m.totalPnl : m.realizedPnl) : m.totalPnl;
  const publicLedgerAttribution = publicLedgerBackfillNote + '历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。';
  const publicWinSampleReady = Number(m.closedCount || 0) >= 30;
  const winMetricTitle = publicWinSampleReady ? '卖出记录盈利占比' : '样本积累中（实际笔数）';
  const winMetricValue = publicWinSampleReady
    ? formatPct(m.winRatePct, false)
    : `样本积累中（${Number(m.closedCount || 0)} 笔）`;
  const winMetricSub = publicWinSampleReady
    ? `盈利 ${m.winCount} / ${m.closedCount} 笔，含部分卖出；样本量已达 30 笔`
    : '累计达到 30 笔后再展示胜率，避免小样本误读';
  const delayedCutoffTitle = asOfIsNonTradingDay ? '公开延迟 7 天公示截止日（非交易日）' : '公开延迟 7 天公示截止日';
  const delayedCutoffSub = `${cutoffQuoted && asOfIsNonTradingDay ? (asOfIsWeekend ? '该日为周末，按最近交易日收盘估值 · ' : '该日为非交易日，按最近交易日收盘估值 · ') : ''}游客及非 VIP 延迟 7 天公示；VIP 实时可见`;
  kpis.innerHTML = metricCard(delayed ? '截至公示日 · 净值收益率' : '实时跟踪 · 净值收益率', returnValue, delayed ? (cutoffQuoted ? (asOfIsNonTradingDay ? `统计截至 ${asOf} · 按最近交易日收盘估值（VIP 会员可实时查看）` : `统计截至 ${asOf} 当日收盘（VIP 会员可实时查看）`) : `统计截至 ${asOf}（VIP 会员可实时查看）`) : m.estimated ? '部分行情缺失，含最近成交价估值' : `实时跟随当前旗舰「${publicLedgerFlagshipName}」自动调仓`, { tone: m.returnAvailable && m.hasTrades ? directionClass(m.liveTwrPct) : '', small: !m.returnAvailable, badge: delayed ? '延迟 7 天' : 'VIP 实时' })
    + metricCard(delayed && !m.returnAvailable ? '已公开卖出 · 已实现盈亏' : (delayed ? '截至公示日 · 累计盈亏' : '累计盈亏估算'), m.hasTrades ? signedMoneyText(pnlShown) : '—', delayed ? (m.returnAvailable ? (cutoffQuoted ? (asOfIsNonTradingDay ? `按最近交易日收盘估值（公示截至 ${asOf}）` : `按 ${asOf} 收盘价核算`) : `公示截至 ${asOf}`) : '只计截止日前已录入的卖出') : `现金 ${moneyText(m.cash)} · 净投入 ${moneyText(m.netInvested)}`, { tone: directionClass(pnlShown) })
    + metricCard(winMetricTitle, winMetricValue, winMetricSub, { small: !publicWinSampleReady })
    + metricCard(delayed ? delayedCutoffTitle : (m.drawdownMethod === 'daily-mtm' ? '逐日最大回撤' : '记账采样点回撤'), delayed ? asOf : m.hasTrades ? formatPct(isNumber(m.maxDDPct) ? -m.maxDDPct : null, false) : '—', delayed ? delayedCutoffSub : (m.drawdownMethod === 'daily-mtm' ? `区间收益差 ${formatPct(m.excessReturnPct)}` : '非逐日最大回撤，不能代替完整风险指标'), { small: delayed });
  if (!m.hasTrades) {
    const pendingRecent = delayed && publicLedgerVisibility?.hasPendingRecentTrades === true;
    const startD = publicLedgerVisibility?.ledgerStartDate || ledger.startDate || '';
    const unlockD = publicLedgerVisibility?.nextPublicUnlockDate || '';
    const batches = Number(publicLedgerVisibility?.totalAutoBatches) || 0;
    const nextAuto = computeNextAutoRebalanceInfo();
    if (pendingRecent) {
      chart.innerHTML = `<div class="public-running-card">
        <h4><span class="pulse-dot" aria-hidden="true"></span>云端全自动模拟账本已建仓运行中 <span class="pill pill-ok">7 日防跟单保护期</span></h4>
        <p>公开示范模拟账本已于 <strong>${escapeHtml(startD || '近期')}</strong> 启动全自动量化记账并完成建仓（累计自动执行 ${batches || 1} 个调仓批次）。为保护 VIP 会员实时信号权益，近 7 个自然日内的最新持仓与成交明细处于延迟锁定期，到期后自动按最近交易日收盘价公示模拟净值曲线。${publicLedgerAttribution}</p>
        <div class="public-running-meta">
          <span>首期公开解锁日：<strong>${escapeHtml(unlockD || '满 7 天自动解锁')}</strong></span>
          <span>下次自动调仓：<strong>${escapeHtml(nextAuto.date)}（${escapeHtml(nextAuto.weekdayLabel)}）15:15</strong></span>
          <span>VIP 会员权限：<strong>登录后立即可看实时持仓与逐日净值</strong></span>
        </div>
      </div>`;
    } else {
      chart.innerHTML = `<div class="empty-live"><strong>${delayed ? '暂无已满七天公示期的成交记录' : '暂无公开模拟账本成交记录'}</strong><p>${delayed ? '近期成交仍在七天公示延迟保护期内，到期后自动按最近交易日收盘价展示模拟净值与收益；开通 VIP 会员可实时查看最新持仓与交易记录。' : '系统将在每周调仓日收盘后自动按最佳决策完成建仓与调仓。'}${publicLedgerAttribution}</p></div>`;
    }
  }
  else if (!m.returnAvailable) chart.innerHTML = `<div class="valuation-note"><span class="status-dot"></span><div><strong>先保持统计口径一致</strong><p>${escapeHtml(m.returnUnavailableReason)}</p></div></div>`;
  else {
    const pubDaily = m.drawdownMethod === 'daily-mtm';
    const pubHasBench = m.navPoints.some(p => isNumber(p.benchNav));
    const pubAlphaPill = isNumber(m.excessReturnPct)
      ? `<span class="pill ${m.excessReturnPct >= 0 ? 'pill-ok' : 'pill-warn'}">${m.excessReturnPct >= 0 ? '区间收益差' : '暂落后沪深300'} ${formatPct(m.excessReturnPct)}</span>`
      : '';
    chart.innerHTML = `<div class="live-chart-legend">
  <div class="my-chart-cap" style="margin:0;">${pubDaily ? `公开自动账本逐日净值（截至 ${escapeHtml(asOf)}）` : `记账采样点净值（截至 ${escapeHtml(asOf)}）· 非逐日曲线`}</div>
  <div class="legend-row">
    <span class="legend-item"><span class="dot" style="background:#38bdf8;"></span>公开自动账本</span>
    ${pubHasBench ? '<span class="legend-item"><span class="dot" style="background:#f59e0b;opacity:.85;"></span>同期沪深300（QFQ）</span>' : ''}
    <span class="legend-item"><span class="dot" style="background:#34d399;border-radius:50%;"></span>自动调仓日</span>
    ${pubAlphaPill}
  </div>
</div>
<div class="chart-wrap"><svg id="publicLiveSvg" class="chart-svg" viewBox="0 0 960 270"></svg><div id="publicLiveTip" class="tooltip-box"></div></div>`;
    renderLiveSvgChartV2('publicLiveSvg', 'publicLiveTip', m.navPoints, { label: '公开自动账本', benchmarkLabel: '同期沪深300（QFQ）' });
    if (m.openPositions.length && !m.valuationBlocked) {
      const posWrap = document.createElement('div');
      posWrap.id = 'publicOpenPositionsHost';
      posWrap.className = 'public-positions-wrap';
      const scopeHint = delayed ? `截至 ${escapeHtml(asOf)} 公示持仓（满 7 天自动公开）` : '当前实时自动持仓';
      const rowsHtml = m.openPositions.map(p => {
        const weightPct = m.totalEquity > 0 && isNumber(p.marketValue)
          ? ` · 占比 ${(p.marketValue / m.totalEquity * 100).toFixed(1)}%`
          : '';
        const pxTag = delayed ? '最近交易日收盘价' : (p.estimated ? '最近成交价' : (p.pricedByClose ? '收盘盯市价' : '实时盘口'));
        const pnlText = isNumber(p.unrealizedPnl) ? signedMoneyText(p.unrealizedPnl) : '—';
        const pctPill = isNumber(p.unrealizedPct)
          ? `<span class="pos-ret-pill ${directionClass(p.unrealizedPct)}">${escapeHtml(formatPct(p.unrealizedPct))}</span>`
          : '';
        return `<article class="position-row"><div><strong>${escapeHtml(p.code)} ${escapeHtml(p.name)}</strong><small>${p.shares.toLocaleString()} 股 · 成本 ¥${p.avgCost.toFixed(3)}${weightPct}</small></div><div><strong class="${directionClass(p.unrealizedPnl)}">${escapeHtml(pnlText)}</strong><small>${pxTag} ${isNumber(p.curPrice) ? `¥${p.curPrice.toFixed(3)}` : '—'}</small>${pctPill}</div></article>`;
      }).join('');
      posWrap.innerHTML = `<div class="public-positions-head"><strong><i class="fa-solid fa-layer-group" aria-hidden="true"></i> ${scopeHint}</strong><span>现金 ${escapeHtml(moneyText(m.cash))} · 净投入 ${escapeHtml(moneyText(m.netInvested))}</span></div><div class="position-list">${rowsHtml}</div>`;
      chart.appendChild(posWrap);
    }
  }
  const closed = m.closedTrades.slice().reverse().slice(0, 8);
  const closedHtml = closed.map(t => `<article class="closed-record"><div><strong>${escapeHtml(t.code)} ${escapeHtml(t.name)}</strong><small>${escapeHtml(t.date)} · ${t.fullyClosed ? '本次全部卖出' : '部分卖出'} · ${t.shares.toLocaleString()} 股</small></div><div class="${directionClass(t.pnl)}"><strong>${signedMoneyText(t.pnl)}</strong><small>${formatPct(t.retPct)} · 含录入费用</small></div></article>`).join('');
  if (!delayed) {
    const posHtml = m.openPositions.length
      ? `<div class="position-list" style="margin-bottom:12px;">${m.openPositions.map(p => `<article class="position-row"><div><strong>${escapeHtml(p.code)} ${escapeHtml(p.name)}</strong><small>${p.shares.toLocaleString()} 股 · 成本 ¥${p.avgCost.toFixed(3)}</small></div><div><strong class="${directionClass(p.unrealizedPnl)}">${signedMoneyText(p.unrealizedPnl)}</strong><small>${p.estimated ? '最近成交价' : '盘口价'} ¥${p.curPrice.toFixed(3)}</small></div></article>`).join('')}</div>`
      : '';
    const allEvs = (ledger.events || []).slice().reverse().slice(0, 30);
    const tradeLogHtml = allEvs.length ? `<div style="margin-top:10px;">${eventListHtml(allEvs, null)}</div>` : '<p class="muted-copy">暂无交易记录。</p>';
    list.innerHTML = `<div class="scope-note">${isAdminUser() ? '管理员' : 'VIP 会员'}专享：实时查看公开账本当前持仓与全部买卖记录（游客与注册非 VIP 会员延迟 7 天可见）。${publicLedgerAttribution}</div>${posHtml}${tradeLogHtml}`;
  } else {
    list.innerHTML = `<div class="scope-note">仅包含 ${escapeHtml(asOf)} 及以前已公示的记录，不代表近七天内的最新持仓；登录有效 VIP 会员可实时查看最新交易记录。${publicLedgerAttribution}</div>${closedHtml || '<p class="muted-copy">此范围内尚无已平仓卖出记录。</p>'}`;
  }
}

function computeNextAutoRebalanceInfo(nowDate = new Date()) {
  const cal = window.DingyingCalendar;
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const today = window.DingyingLedger?.beijingDate ? window.DingyingLedger.beijingDate(nowDate) : new Date().toISOString().slice(0, 10);
  if (!cal?.weekLastTradingDay || !cal?.nextTradingDayAfter || !cal?.getBeijingMinutes) {
    return { date: '本周最后交易日', weekdayLabel: '周五', daysAway: null, text: '本周最后交易日 15:15' };
  }
  const mins = cal.getBeijingMinutes(nowDate);
  let target = cal.weekLastTradingDay(today);
  if (!target || target < today || (target === today && mins >= 15 * 60 + 15)) {
    const nextTd = cal.nextTradingDayAfter(target && target >= today ? target : today);
    target = cal.weekLastTradingDay(nextTd) || nextTd;
  }
  const daysAway = Math.max(0, Math.round((Date.parse(target + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000));
  const wd = cal.isoWeekday ? cal.isoWeekday(target) : 5;
  const weekdayLabel = names[wd] || '交易日';
  const countdownText = daysAway === 0
    ? (mins < 15 * 60 + 15 ? '今日 15:15 收盘自动执行' : '今日已执行')
    : `距今 ${daysAway} 天`;
  return { date: target, weekdayLabel, daysAway, countdownText, text: `${target}（${weekdayLabel}）15:15` };
}

function computeLatestDayPulse(m) {
  if (!m?.returnAvailable || !Array.isArray(m.navPoints) || m.navPoints.length < 2) return null;
  const last = m.navPoints[m.navPoints.length - 1];
  const prev = m.navPoints[m.navPoints.length - 2];
  if (!isNumber(last?.nav) || !isNumber(prev?.nav) || prev.nav <= 0 || !isNumber(prev?.equity)) return null;
  const dayPct = (last.nav / prev.nav - 1) * 100;
  // Pure investment P&L on the latest day, immune to same-day deposits/withdrawals
  const dayPnl = prev.equity * (last.nav / prev.nav - 1);
  return { date: last.date, prevDate: prev.date, dayPct, dayPnl };
}

function renderWealthCompoundingPulse(ledger, m) {
  const box = byId('myWealthPulse');
  if (!box) return;
  if (!m || !m.valid || !m.hasTrades) {
    box.innerHTML = '';
    return;
  }
  const totalEq = isNumber(m.totalEquity) && m.totalEquity > 0 ? m.totalEquity : 0;
  let attackVal = 0, goldVal = 0, bondVal = 0;
  let hasGoldAsset = false, hasMealAsset = false;
  for (const p of (m.openPositions || [])) {
    const mv = isNumber(p.marketValue) ? p.marketValue : 0;
    if ((p.code === '511010' || p.code === '511260' || p.code === '511360')) bondVal += mv;
    else if (p.code === '518880') { goldVal += mv; hasGoldAsset = true; }
    else if (p.code === '159985') { goldVal += mv; hasMealAsset = true; }
    else attackVal += mv;
  }
  const havenSegLabel = hasMealAsset && !hasGoldAsset ? '豆粕避险仓' : (hasMealAsset && hasGoldAsset ? '黄金/豆粕避险仓' : '黄金避险仓');
  const cashVal = Math.max(0, Number(m.cash) || 0);
  const attackPct = totalEq > 0 ? Math.min(100, (attackVal / totalEq) * 100) : 0;
  const goldPct = totalEq > 0 ? Math.min(100 - attackPct, (goldVal / totalEq) * 100) : 0;
  const bondPct = totalEq > 0 ? Math.min(100 - attackPct - goldPct, (bondVal / totalEq) * 100) : 0;
  const cashPct = Math.max(0, 100 - attackPct - goldPct - bondPct);
  const deployedPct = Math.min(100, attackPct + goldPct + bondPct);

  const dayPulse = computeLatestDayPulse(m);
  const phase = window.DingyingCalendar?.getMarketPhaseInfo ? window.DingyingCalendar.getMarketPhaseInfo() : null;
  const pulseLabel = phase?.isTradingSession
    ? '盘中实时盈亏（较昨日收盘）'
    : (dayPulse ? `最新交易日盈亏（${dayPulse.date} 收盘）` : '累计自动复利收益');
  const heroMoney = dayPulse ? signedMoneyText(dayPulse.dayPnl) : signedMoneyText(m.totalPnl);
  const heroTone = dayPulse ? directionClass(dayPulse.dayPnl) : directionClass(m.totalPnl);
  const heroPct = dayPulse ? formatPct(dayPulse.dayPct) : (m.returnAvailable ? formatPct(m.liveTwrPct) : '—');

  const nextAuto = computeNextAutoRebalanceInfo();
  const lastRebal = (typeof cloudAutoMeta === 'object' && cloudAutoMeta?.lastAutoRebalDate) ? cloudAutoMeta.lastAutoRebalDate : ledger.startDate;
  const multiple = (isNumber(m.netInvested) && m.netInvested > 0 && totalEq > 0) ? (totalEq / m.netInvested) : 1;
  const autoEventsCount = (ledger.events || []).filter(e => String(e.id || '').startsWith('AUTO_')).length;
  const snowballText = isNumber(m.totalPnl) && m.totalPnl > 1
    ? `复利滚雪球生效中：净投入 <strong>${moneyText(m.netInvested)}</strong> → 当前滚存本金 <strong>${moneyText(totalEq)}</strong>，已赚取的 <strong class="up">${signedMoneyText(m.totalPnl)}</strong> 利润正自动并入下期仓位利滚利`
    : `复利引擎已就绪：当前滚存基数 <strong>${moneyText(totalEq)}</strong>（净投入 ${moneyText(m.netInvested)}），每次盈利将自动并入下期本金滚存`;

  const isRebalToday = nextAuto.daysAway === 0;
  box.innerHTML = `<div class="wealth-pulse-card">
    <div class="wealth-pulse-top">
      <div class="wealth-pulse-hero">
        <span class="wealth-pulse-label"><span class="pulse-dot" aria-hidden="true"></span>${escapeHtml(pulseLabel)}</span>
        <div class="wealth-pulse-num ${heroTone}">${escapeHtml(heroMoney)} <small style="font-size:14px;font-weight:700;opacity:.9;">(${escapeHtml(heroPct)})</small></div>
      </div>
      <div class="wealth-pulse-countdown">
        <div>云端全自动托管 · 最近调仓 <strong>${escapeHtml(lastRebal || '已建仓')}</strong></div>
        <div>下次自动调仓：<strong>${escapeHtml(nextAuto.text)}</strong>（${escapeHtml(nextAuto.countdownText || '自动执行')}）</div>
      </div>
    </div>
    <div class="efficiency-pills">
      <span><i class="fa-solid fa-bolt" style="color:#38bdf8;" aria-hidden="true"></i> 资金在岗率 <strong>${deployedPct.toFixed(1)}%</strong></span>
      <span><i class="fa-solid fa-chart-line" style="color:#34d399;" aria-hidden="true"></i> 本金增长倍数 <strong>${multiple.toFixed(3)}×</strong></span>
      <span><i class="fa-solid fa-robot" style="color:#fbbf24;" aria-hidden="true"></i> 已自动换仓 <strong>${autoEventsCount || m.eventsCount} 笔</strong></span>
    </div>
    <div class="autopilot-stepper" aria-label="全自动量化复利巡航周期">
      <div class="stepper-node is-done"><b>1</b><span>本金已托管</span></div>
      <div class="stepper-node ${!isRebalToday ? 'is-active' : 'is-done'}"><b>2</b><span>逐日盯市生钱</span></div>
      <div class="stepper-node ${isRebalToday ? 'is-active' : ''}"><b>3</b><span>${escapeHtml(nextAuto.daysAway === 0 ? '今日 15:15 调仓' : `${nextAuto.daysAway}天后自动调仓`)}</span></div>
      <div class="stepper-node"><b>4</b><span>利润滚存下期</span></div>
    </div>
    <div class="snowball-banner">
      <span><i class="fa-solid fa-seedling" style="color:#34d399;margin-right:6px;" aria-hidden="true"></i>${snowballText}</span>
    </div>
    <div class="capital-work-bar" aria-label="当前资金工作分配">
      ${attackPct > 0 ? `<div class="capital-seg-attack" style="width:${attackPct.toFixed(1)}%" title="主线进攻仓 ${attackPct.toFixed(1)}%"></div>` : ''}
      ${goldPct > 0 ? `<div class="capital-seg-gold" style="width:${goldPct.toFixed(1)}%" title="${havenSegLabel} ${goldPct.toFixed(1)}%"></div>` : ''}
      ${bondPct > 0 ? `<div class="capital-seg-bond" style="width:${bondPct.toFixed(1)}%" title="国债避险生息仓 ${bondPct.toFixed(1)}%"></div>` : ''}
      ${cashPct > 0 ? `<div class="capital-seg-cash" style="width:${cashPct.toFixed(1)}%" title="待复利投入现金 ${cashPct.toFixed(1)}%"></div>` : ''}
    </div>
    <div class="capital-work-legend">
      <span><span class="dot" style="background:#38bdf8;width:8px;height:8px;margin-right:4px;"></span>主线进攻仓 ${attackPct.toFixed(1)}%（${moneyText(attackVal)}）</span>
      ${goldPct > 0.05 ? `<span><span class="dot" style="background:#f59e0b;width:8px;height:8px;margin-right:4px;"></span>${havenSegLabel} ${goldPct.toFixed(1)}%（${moneyText(goldVal)}）</span>` : ''}
      <span><span class="dot" style="background:#34d399;width:8px;height:8px;margin-right:4px;"></span>国债稳健生息 ${bondPct.toFixed(1)}%（${moneyText(bondVal)}）</span>
      <span><span class="dot" style="background:#94a3b8;width:8px;height:8px;margin-right:4px;"></span>待投入现金 ${cashPct.toFixed(1)}%（${moneyText(cashVal)}）</span>
    </div>
  </div>`;
}

function renderPersonalLedgerV2() {
  ensureLedgerViewOwner();
  const kpis = byId('myLiveKpis'), list = byId('myLiveChartAndList');
  if (!kpis || !list) return;
  const onboarding = byId('myLedgerOnboarding');
  const autoBar = byId('myAutoPilotBar');
  const cashBtn = byId('btnToggleMyCashForm');
  const backupAt = Number(safeStorageGet(getMyLedgerKey() + '_last_export'));
  if (byId('myBackupStamp')) byId('myBackupStamp').textContent = backupAt ? `上次导出 ${formatBjTime(backupAt)}` : '尚无本机导出记录';
  if (byId('myCloudSyncStamp') && typeof cloudLedgerLastState === 'string') byId('myCloudSyncStamp').textContent = cloudLedgerLastState;

  if (typeof cloudLedgerInitialized !== 'undefined' && cloudLedgerInitialized === false) {
    if (onboarding) onboarding.style.display = 'block';
    updateOnboardingPreview();
    if (autoBar) autoBar.style.display = 'none';
    if (cashBtn) cashBtn.style.display = 'none';
    if (byId('myWealthPulse')) byId('myWealthPulse').innerHTML = '';
    kpis.innerHTML = '';
    list.innerHTML = '<div class="empty-live"><strong>尚未开启全自动账本</strong><p>在上方填写您的初始资金并点击「确认初始资金并开启全自动交易」，系统即刻按决策百分比自动建仓，之后每周调仓日全自动复利运行。</p></div>';
    return;
  }

  if (onboarding) onboarding.style.display = 'none';
  if (autoBar) autoBar.style.display = 'block';
  if (cashBtn) cashBtn.style.display = 'inline-flex';

  const ledger = loadMyLiveLedger();
  const mySeries = typeof window.getMyLedgerValuationSeries === 'function' ? window.getMyLedgerValuationSeries() : null;
  const m = computeLivePortfolioMetrics(ledger, liveSpotPrices, mySeries ? {
    dailyCloseByCode: mySeries.dailyCloseByCode,
    benchmarkByDate: mySeries.hs300ByDate
  } : {});
  window.__lastMyLedgerMetrics = { ledger, metrics: m };
  renderWealthCompoundingPulse(ledger, m);

  const initCapVal = Number(ledger?.initialCapital) || 100000;
  if (byId('myLedgerInitCapText')) byId('myLedgerInitCapText').textContent = moneyText(initCapVal);
  if (byId('myLastAutoRebalText')) {
    const d = (typeof cloudAutoMeta === 'object' && cloudAutoMeta?.lastAutoRebalDate) ? cloudAutoMeta.lastAutoRebalDate : '';
    byId('myLastAutoRebalText').textContent = d || '已随最新信号就绪';
  }
  const presetSel = byId('myAutoPresetSelect');
  if (presetSel && typeof cloudAutoMeta === 'object' && cloudAutoMeta?.strategyPreset) {
    presetSel.value = cloudAutoMeta.strategyPreset;
  }

  if (!m.valid) { kpis.innerHTML = ''; list.innerHTML = ledgerErrorHtml(m.issues); return; }

  const isDailyMtm = m.drawdownMethod === 'daily-mtm';
  const alphaSub = isNumber(m.excessReturnPct)
    ? `同期沪深300（QFQ） ${formatPct(m.benchmarkReturnPct)} · 区间收益差 ${formatPct(m.excessReturnPct)}`
    : (m.estimated ? '含最近成交价估值，请刷新行情' : '按调仓日决策百分比全自动买卖核算');

  kpis.innerHTML = metricCard(
      '我的自动跟单收益率',
      m.hasTrades ? (m.returnAvailable ? formatPct(m.liveTwrPct) : '待估值核对') : '等待建仓',
      m.hasTrades ? alphaSub : '已开启全自动托管，下个交易节点自动建仓',
      { tone: m.returnAvailable && m.hasTrades ? directionClass(m.liveTwrPct) : '', small: !m.returnAvailable || !m.hasTrades, badge: isDailyMtm ? '逐日盯市' : '全自动' }
    )
    + metricCard('当前总资产 / 累计盈亏', m.hasTrades ? moneyText(m.totalEquity) : moneyText(m.cash), `累计盈亏 ${signedMoneyText(m.totalPnl)} · 可用现金 ${moneyText(m.cash)}`, { tone: directionClass(m.totalPnl) })
    + metricCard('已实现 / 持仓浮盈', m.hasTrades ? `${signedMoneyText(m.realizedPnl)} / ${signedMoneyText(m.unrealizedPnl)}` : '—', `净投入 ${moneyText(m.netInvested)} · 自动流水 ${m.eventsCount} 笔`, { small: true })
    + metricCard(isDailyMtm ? '逐日最大回撤' : '净值采样点回撤', m.hasTrades ? formatPct(isNumber(m.maxDDPct) ? -m.maxDDPct : null, false) : '—', isDailyMtm ? '每日收盘盯市核算，支持中途出入金无缝接续' : '系统全自动执行，持续跟踪复利净值');

  let html = m.returnUnavailableReason ? `<div class="alert alert-warn">${escapeHtml(m.returnUnavailableReason)} 盈亏金额仍按记录与现有行情估算。</div>` : '';
  if (m.estimated) html += `<div class="scope-note">${escapeHtml(m.missingPrices.join('、'))} 缺少盘口，暂按最近成交价估值。</div>`;
  if (m.hasTrades && m.returnAvailable) {
    const hasBench = m.navPoints.some(p => isNumber(p.benchNav));
    const alphaPill = isNumber(m.excessReturnPct)
      ? `<span class="pill ${m.excessReturnPct >= 0 ? 'pill-ok' : 'pill-warn'}">${m.excessReturnPct >= 0 ? '区间收益差' : '暂落后沪深300'} ${formatPct(m.excessReturnPct)}</span>`
      : '';
    html += `<div class="live-chart-legend">
      <div class="my-chart-cap" style="margin:0;">${isDailyMtm ? '我的全自动逐日净值曲线' : '我的全自动净值曲线'}</div>
      <div class="legend-row">
        <span class="legend-item"><span class="dot" style="background:#38bdf8;"></span>我的自动净值</span>
        ${hasBench ? '<span class="legend-item"><span class="dot" style="background:#f59e0b;opacity:.85;"></span>同期沪深300（QFQ）</span>' : ''}
        <span class="legend-item"><span class="dot" style="background:#34d399;border-radius:50%;"></span>自动调仓日</span>
        ${alphaPill}
      </div>
    </div>
    <div class="chart-wrap"><svg id="myLiveSvg" class="chart-svg" viewBox="0 0 960 270"></svg><div id="myLiveTip" class="tooltip-box"></div></div>`;
  }
  if (m.openPositions.length) {
    html += `<div class="position-list">${m.openPositions.map(p => {
      const weightPct = m.totalEquity > 0 && isNumber(p.marketValue) ? ` · 占比 ${(p.marketValue / m.totalEquity * 100).toFixed(1)}%` : '';
      const pxTag = p.estimated ? '最近成交价' : (p.pricedByClose ? '收盘盯市价' : '实时盘口');
      return `<article class="position-row"><div><strong>${escapeHtml(p.code)} ${escapeHtml(p.name)}</strong><small>${p.shares.toLocaleString()} 股 · 成本 ¥${p.avgCost.toFixed(3)}${weightPct}</small></div><div><strong class="${directionClass(p.unrealizedPnl)}">${signedMoneyText(p.unrealizedPnl)}</strong><small>${pxTag} ¥${p.curPrice.toFixed(3)}</small></div></article>`;
    }).join('')}</div>`;
  }
  const checked = window.DingyingLedger.validateLedger(ledger);
  html += '<div id="ledgerWorkbench"></div>';
  list.innerHTML = html;
  renderLedgerWorkbench(checked.ledger);
  refreshAccountConsistency();
  if (m.hasTrades && m.returnAvailable) {
    renderLiveSvgChartV2('myLiveSvg', 'myLiveTip', m.navPoints, { label: '我的自动净值', benchmarkLabel: '同期沪深300（QFQ）' });
  }
}

function setLedgerFeedback(message, ok = false) {
  const box = byId('myLedgerFeedback');
  if (box) box.innerHTML = `<div class="alert ${ok ? 'alert-ok' : 'alert-warn'}">${escapeHtml(message)}</div>`;
}
function savePersonalEventV2() {
  if (!hasVipAccess()) return;
  try {
    const ledger = loadMyLiveLedger(), type = byId('myEvType').value;
    if (!ledger || !Array.isArray(ledger.events)) throw new Error('原账本格式异常，请先导出备份并恢复。');
    const date = byId('myEvDate').value || todayIsoBj(), shares = Number(byId('myEvShares').value);
    if (type === 'INIT') {
      if (ledger.events.length && !confirm('重新设置初始本金和起算日将重新计算历史指标。确认已核对券商记录？')) return;
      ledger.initialCapital = shares; ledger.startDate = date;
    } else {
      if (!ledger.events.length && date < ledger.startDate) ledger.startDate = date;
      const ev = { id: randHex(16), ts: Date.now(), date, type, fee: 0 };
      if (type === 'DEPOSIT' || type === 'WITHDRAW') ev.amount = shares;
      else Object.assign(ev, { code: byId('myEvCode').value, name: ETF_NAMES[byId('myEvCode').value] || byId('myEvCode').value, price: Number(byId('myEvPrice').value), shares, fee: Number(byId('myEvFee').value) });
      const note = byId('myEvNote').value.trim(); if (note) ev.note = note;
      ledger.events.push(ev);
    }
    saveMyLiveLedger(ledger); renderMyLiveDashboard();
    if (ledgerPositionModeActive) recalc();
    byId('myEvShares').value = ''; byId('myEvPrice').value = ''; byId('myEvNote').value = '';
    setLedgerFeedback('已保存并自动同步至云端；计划和真实成交仍分别统计。', true);
  } catch (e) { setLedgerFeedback(e.message); }
}
function deletePersonalEventV2(id) {
  if (!hasVipAccess() || !confirm('确认删除这条成交记录？删除后将重新核对现金与持仓，可撤销上次保存。')) return;
  try {
    const ledger = loadMyLiveLedger();
    ledger.events = ledger.events.filter(e => e.id !== id);
    saveMyLiveLedger(ledger);
    renderMyLiveDashboard();
    if (ledgerPositionModeActive) recalc();
    setLedgerFeedback('已删除并同步云端，其他流水已重新校验。', true);
  } catch (e) { setLedgerFeedback(e.message); }
}
function clearPersonalLedgerV2() {
  if (!hasVipAccess() || !confirm('清空当前账号的个人账本（含云端同步）？建议先导出备份，可撤销上次保存。')) return;
  try {
    const ledger = loadMyLiveLedger();
    saveMyLiveLedger(createEmptyLiveLedger(Number(ledger.initialCapital) || 100000));
    renderMyLiveDashboard();
    if (ledgerPositionModeActive) exitLedgerPositionMode();
    setLedgerFeedback('账本已清空。上一个版本仍可通过“撤销上次保存”恢复。', true);
  } catch (e) { setLedgerFeedback(e.message); }
}
function downloadFile(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type })), link = document.createElement('a');
  link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function exportMyLedger() {
  if (!hasVipAccess()) return;
  const ledger = loadMyLiveLedger();
  if (ledger?.unreadable) { downloadFile(`鼎盈账本-原始数据-${todayIsoBj()}.txt`, safeStorageGet(getMyLedgerKey()) || '', 'text/plain'); setLedgerFeedback('已导出原始内容，请保留文件并核对格式。'); return; }
  downloadFile(`鼎盈个人账本-${todayIsoBj()}.json`, JSON.stringify({ format: 'dingying-ledger', version: 1, owner: getCurrentUser().username, exportedAt: new Date().toISOString(), ledger }, null, 2));
  safeStorageSet(getMyLedgerKey() + '_last_export', String(Date.now()));
  renderMyLiveDashboard(); setLedgerFeedback('已发起备份下载，请确认文件已保存到设备。', true);
}
async function importMyLedger(input) {
  const file = input.files?.[0]; input.value = '';
  if (!file || !hasVipAccess()) return;
  const importOwner = getMyLedgerKey();
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('备份文件不能超过 2MB。');
    const parsed = JSON.parse(await file.text());
    if (!hasVipAccess() || getMyLedgerKey() !== importOwner) throw new Error('账号已变化，本次导入已取消。');
    if (!parsed || typeof parsed !== 'object') throw new Error('备份文件不是有效账本对象。');
    if (parsed.format && (parsed.format !== 'dingying-ledger' || parsed.version !== 1)) throw new Error('备份版本不受支持。');
    const ledger = parsed.ledger || parsed, checked = window.DingyingLedger.validateLedger(ledger);
    if (!checked.ok) throw new Error(checked.issues[0]);
    const ownerNote = parsed.owner && parsed.owner.toLowerCase() !== getCurrentUser().username.toLowerCase() ? `文件来自账号 ${parsed.owner}。` : '';
    if (!confirm(`${ownerNote}将导入 ${checked.ledger.events.length} 条记录并同步到云端。原账本保留为上次保存版本，确认继续？`)) return;
    saveMyLiveLedger(checked.ledger); cancelLedgerEdit(); renderMyLiveDashboard(); setLedgerFeedback('导入成功并正在同步云端，已核对流水编号、日期、现金和持仓。', true);
  } catch (e) { setLedgerFeedback(`未导入：${e.message}`); }
}
function undoMyLedger() {
  if (!hasVipAccess()) return;
  const previous = safeStorageGet(getMyLedgerKey() + '_undo');
  if (!previous) { setLedgerFeedback('没有可撤销的上次保存记录。'); return; }
  try {
    const ledger = JSON.parse(previous), checked = window.DingyingLedger.validateLedger(ledger);
    if (!checked.ok) throw new Error('上一个版本未通过校验，请先导出原始备份后人工核对。');
    if (!confirm('恢复到上次保存前的账本并同步云端？')) return;
    saveMyLiveLedger(ledger); cancelLedgerEdit(); renderMyLiveDashboard(); setLedgerFeedback('已恢复上次保存前的账本。', true);
  } catch (e) { setLedgerFeedback(e.message); }
}

function getMarketCodes() {
  const pool = POOL_PRESETS[byId('poolType').value] || POOL_PRESETS.G7M;
  const posDetails = typeof getActiveLedgerPositionDetails === 'function' ? getActiveLedgerPositionDetails() : null;
  const heldCodes = posDetails ? posDetails.positions.map(p => p.code) : (byId('curHold').value === 'NONE' ? [] : [byId('curHold').value]);
  const extraChamp = (byId('poolType')?.value === 'AUTO' || byId('poolType')?.value === 'G8A') ? ['159981'] : [];
  return [...new Set([...pool.filter(c => !(byId('skipQdii').checked && c === '513100')), ...extraChamp, '511260', '511360', '159985', '511010', ...heldCodes])];
}
function planInputs() {
  const posDetails = typeof getActiveLedgerPositionDetails === 'function' ? getActiveLedgerPositionDetails() : null;
  return {
    capital: byId('capital').value,
    mode: byId('stratMode').value,
    currentHold: byId('curHold').value,
    poolType: byId('poolType').value,
    commRate: byId('commRate').value,
    minComm: byId('minComm').value,
    skipQdii: byId('skipQdii').checked,
    ...(posDetails ? { positionDetails: posDetails } : {})
  };
}
function setPlanCopyEnabled(enabled) {
  document.querySelectorAll('[data-copy-plan]').forEach(button => { button.disabled = !enabled; button.title = enabled ? '复制当前有效的观察参考，不会下单' : '需先生成有效结果；参数变化或过期后不可复制'; });
}
function invalidateDecision(message = '参考已失效，请重新生成。', type = 'info') {
  clearTimeout(decisionRefreshTimer); decisionRequestId++;
  if (decisionController) decisionController.abort();
  decisionController = null; latestDecisionSummary = null; setPlanCopyEnabled(false);
  if (!hasVipAccess()) window.__lastServerDecision = null;
  const action = byId('stripAction');
  if (action) { action.textContent = message; action.className = 'strip-val'; }
  const box = byId('decisionBox');
  if (box) { box.className = 'decision-wrap'; box.innerHTML = `<div class="alert alert-${type === 'warn' ? 'warn' : 'info'}" role="status">${escapeHtml(message)}</div>`; }
  if (byId('memoMsg')) byId('memoMsg').style.display = 'none';
  renderPlanSummary(null, message);
  return decisionRequestId;
}
function queueDecisionV2(opts = {}) {
  const silent = !!(opts && typeof opts === 'object' && opts.silent);
  if (!hasVipAccess()) { invalidateDecision('正在核对参数，旧参考已失效。'); return; }
  if (preferencesNeedReview) { updateActiveEngineNotice(); invalidateDecision('计划设置已恢复，请核对后点击“已核对当前参数”。', 'warn'); return; }
  saveUserTradingState(); updateActiveEngineNotice();
  const values = planInputs(), signature = JSON.stringify(values), identity = getUserStateKey();
  // 静默刷新：已有未过期且参数签名一致的决策时，保留现有卡片不闪白清空；
  // 仅作废旧的请求序号（让已在途的旧请求自行丢弃），不碰旧参考本身。
  const preserveExisting = silent && !!latestDecisionSummary
    && Number.isFinite(latestDecisionSummary.expiresAt) && latestDecisionSummary.expiresAt > Date.now()
    && latestDecisionSummary.inputSignature === signature;
  const id = preserveExisting ? ++decisionRequestId : invalidateDecision('正在核对参数，旧参考已失效。');
  if (preserveExisting) {
    clearTimeout(decisionRefreshTimer);
    if (decisionController) decisionController.abort();
    decisionController = null;
  }
  const selected = byId('curHold');
  byId('stripHold').textContent = values.positionDetails
    ? (values.positionDetails.positions.map(p => p.code).join('+') || '账本空仓')
    : (selected.options[selected.selectedIndex]?.text || '待核对');
  if (!Object.keys(latestMarketBars).length) { invalidateDecision('请先刷新行情，核对时间后再生成参考。', 'warn'); return; }
  if (values.capital === '' || !Number.isFinite(Number(values.capital)) || Number(values.capital) < 1000 || Number(values.capital) > 1e8 || values.commRate === '' || !Number.isFinite(Number(values.commRate)) || Number(values.commRate) < 0 || Number(values.commRate) > 0.01 || values.minComm === '' || !Number.isFinite(Number(values.minComm)) || Number(values.minComm) < 0 || Number(values.minComm) > 1000) { invalidateDecision('请填写有效的资金与佣金参数。', 'warn'); return; }
  try { window.DingyingPlanning.inspectMarketSnapshot(latestMarketBars, getMarketCodes(), latestMarketMeta); }
  catch (e) { invalidateDecision(e.message, 'warn'); return; }
  decisionRefreshTimer = setTimeout(async () => {
    if (id !== decisionRequestId) return;
    const ctrl = new AbortController();
    decisionController = ctrl;
    let timedOut = false;
    const timeoutId = setTimeout(() => { timedOut = true; ctrl.abort(); }, 15000);
    try {
      const result = await apiRequest('/api/decision', { method: 'POST', signal: ctrl.signal, body: JSON.stringify({ ...values, schemaVersion: 2, date: todayIsoBj(), marketBars: latestMarketBars, marketMeta: latestMarketMeta }) });
      if (id !== decisionRequestId || identity !== getUserStateKey() || !hasVipAccess()) return;
      renderServerDecision(result.decision);
      if (latestDecisionSummary) latestDecisionSummary.inputSignature = signature;
    } catch (e) {
      if (id !== decisionRequestId) return;
      const authFailed = e.status === 401 || e.status === 403;
      // 静默刷新失败且旧参考仍有效时不清空，继续展示旧参考
      if (!authFailed && preserveExisting && latestDecisionSummary && latestDecisionSummary.expiresAt > Date.now()) return;
      invalidateDecision((timedOut || e.name === 'TimeoutError') ? '服务器响应超时，请重试。' : `暂不能生成参考：${e.message}`, 'warn');
      if (authFailed) { setCurrentUser(null); decodedVipPayload = null; if (e.status === 401) setSessionToken(null); refreshEntireApp(); switchTab('account'); }
    } finally {
      clearTimeout(timeoutId);
      if (decisionController === ctrl) decisionController = null;
    }
  }, silent ? 30 : 120);
}
function renderDecisionStatus(decision) {
  renderPlanSummary(decision);
  byId('stripData').textContent = formatBjTime(decision.context.marketAsOf);
  const label = byId('planModeNote');
  if (label) {
    label.textContent = decision.context.signalKind === 'weekly-close-confirmed'
      ? '本周最后交易日收盘定格参考 · 页面不会自动下单'
      : '实时观察参考 · 如需当日场内换仓建议 14:45–14:56 终审';
  }
}
async function copyPlanV2() {
  const summary = latestDecisionSummary;
  if (!hasVipAccess() || !summary || !summary.copyable) return;
  if (summary.expiresAt <= Date.now() || summary.inputSignature !== JSON.stringify(planInputs())) { invalidateDecision('参数已变化或参考已过期，请重新生成。', 'warn'); return; }
  try {
    await writeClipboard(summary.memoTxt);
    const msg = byId('memoMsg'); msg.textContent = '参考摘要已复制，请核对有效时间；这不是成交记录。'; msg.style.display = 'block';
    setTimeout(() => { msg.style.display = 'none'; }, 4000);
  } catch { showToast('复制未成功，请允许剪贴板权限后重试。', true); }
}
async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(text); return; } catch {} }
  const input = document.createElement('textarea'); input.value = text; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select();
  let ok = false; try { ok = document.execCommand('copy'); } finally { input.remove(); }
  if (!ok) throw new Error('复制失败');
}
function quoteTimestamp(quote) {
  return typeof quote?.timeStr === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(quote.timeStr) ? Date.parse(quote.timeStr.replace(' ', 'T') + '+08:00') : NaN;
}
async function fetchMarketDataV2(silent = false) {
  if (!hasVipAccess() || marketFetchInFlight) return;
  const keepExisting = silent && Object.keys(latestMarketBars || {}).length > 0;
  setMarketBusy(true);
  const requestId = ++marketRequestId, identity = getUserStateKey();
  // Always fetch all 10 catalog ETFs so switching pool or holding is instant!
  const allCatalogCodes = [...new Set([...Object.keys(ETF_META), ...getMarketCodes()])];
  const codes = getMarketCodes(), selection = codes.join(',');
  const button = byId('btnLiveFetch');
  const finishBusyUi = () => {
    if (requestId !== marketRequestId) return;
    setMarketBusy(false);
    if (button) { button.disabled = false; button.textContent = '刷新行情'; }
  };
  if (!keepExisting) {
    if (button) { button.disabled = true; button.textContent = '正在刷新行情…'; }
    latestMarketBars = {}; latestMarketMeta = {}; liveSpotPrices = {}; liveSpotStamp = '';
    invalidateDecision('行情正在更新，暂不生成或复制旧参考。');
    if (byId('stripData')) byId('stripData').textContent = '同步中';
  }
  try {
    let nextBars = {}, nextMeta = {}, spots = {}, sources = new Set();
    let usedServerFeed = false;
    if (!window.DINGYING_CONFIG?.preview) {
      const snapCtrl = new AbortController();
      const snapTimer = setTimeout(() => snapCtrl.abort(), 7500);
      try {
        const snapshotOptions = {
          method: 'GET',
          signal: snapCtrl.signal,
          forceRefresh: !silent,
          swr: true
        };
        if (silent) {
          snapshotOptions.onUpdate = () => {
            const refreshFromCache = () => {
              if (requestId !== marketRequestId || identity !== getUserStateKey() || !hasVipAccess()) return;
              if (marketFetchInFlight) {
                setTimeout(refreshFromCache, 50);
                return;
              }
              fetchMarketDataV2(true);
            };
            setTimeout(refreshFromCache, 0);
          };
        }
        const snapshotQuery = `codes=${encodeURIComponent(allCatalogCodes.join(','))}${silent ? '' : '&refresh=1'}`;
        const srv = await apiRequest(`/api/market-snapshot?${snapshotQuery}`, snapshotOptions);
        if (srv?.ok && srv.snapshot?.marketBars && srv.snapshot?.marketMeta) {
          nextBars = srv.snapshot.marketBars;
          nextMeta = srv.snapshot.marketMeta;
          spots = srv.snapshot.spots || {};
          (srv.snapshot.sources || ['服务端高速聚合']).forEach(s => sources.add(s));
          usedServerFeed = true;
        }
      } catch {
        // Fallback seamlessly to browser-direct Tencent/Eastmoney feed
      } finally {
        clearTimeout(snapTimer);
      }
    }

    if (!usedServerFeed) {
      const [results, directSpots] = await Promise.all([
        Promise.all(codes.map(async code => ({ code, ...(await fetchSingleEtfBars(code)) }))),
        fetchLiveSpotMap()
      ]);
      spots = directSpots;
      for (const result of results) {
        const quote = spots[result.code];
        if (!quote || !Number.isFinite(quote.price) || quote.price <= 0) throw new Error(`${result.code} 盘口缺失，暂不生成参考。`);
        const bars = result.bars.map(b => ({ date: b.date, close: Number(b.close) }));
        if (quote.date > bars.at(-1).date) bars.push({ date: quote.date, close: quote.price });
        else if (quote.date === bars.at(-1).date) bars[bars.length - 1].close = quote.price;
        nextBars[result.code] = bars.slice(-90);
        nextMeta[result.code] = { date: quote.date, asOfMs: quoteTimestamp(quote), source: result.src };
        sources.add(result.src);
      }
    }

    if (requestId !== marketRequestId || identity !== getUserStateKey() || !hasVipAccess()) return;
    const activeCodes = getMarketCodes();
    const missingActive = activeCodes.filter(c => !Array.isArray(nextBars[c]) || nextBars[c].length < 30);
    if (missingActive.length) throw new Error('候选范围已变化，请按当前方案重新刷新行情。');
    const context = window.DingyingPlanning.inspectMarketSnapshot(nextBars, activeCodes, nextMeta);
    latestMarketBars = nextBars; latestMarketMeta = nextMeta;
    for (const [code, quote] of Object.entries(spots)) {
      if (quote.date === context.dataDate && Number.isFinite(quoteTimestamp(quote)) && quote.price > 0) liveSpotPrices[code] = quote.price;
    }
    lastMarketAutoFetchedAt = Date.now();
    liveSpotStamp = formatBjTime(context.marketAsOf);
    if (byId('stripData')) byId('stripData').textContent = liveSpotStamp;
    if (byId('step1Num')) byId('step1Num').className = 'step-num done';
    const phase = window.DingyingCalendar?.getMarketPhaseInfo ? window.DingyingCalendar.getMarketPhaseInfo() : null;
    const autoNote = phase?.isTradingSession ? '盘中每60秒自动刷新（尾盘30秒）' : '休市自动暂停轮询（已加载最新收盘价）';
    const modeHint = context.signalKind === 'weekly-close-confirmed'
      ? '本周最后交易日收盘数据已定格，可结合实际账户核对计划。'
      : '盘中数据仅作实时观察，如需周五换仓建议 14:45–14:56 终审。';
    const statusHead = silent ? '行情已自动同步' : '所需行情已核对';
    setStatus(`<strong>${statusHead}</strong> · ${escapeHtml(liveSpotStamp)}（北京时间）<br>${escapeHtml([...sources].join(' / '))}${usedServerFeed ? '（云端聚合加速）' : ''} · ${autoNote} · 所需 ${activeCodes.length}/${activeCodes.length} 只齐全。${modeHint}`, 'ok');
    renderMyLiveDashboard();
    renderPublicLiveOverview();
    if (typeof renderOverviewAdaptiveRegimeBar === 'function') renderOverviewAdaptiveRegimeBar();
    if (typeof renderLedgerTradeAssist === 'function') {
      renderLedgerTradeAssist('my', false);
      renderLedgerTradeAssist('pub', false);
    }
    // 先结束同步态再重算：recalc 可能被 preferencesNeedReview 立即拦截并重绘摘要卡，
    // 若此时 marketFetchInFlight 仍为 true，摘要卡会停在“自动同步中/尚未同步”的假象。
    finishBusyUi();
    recalc({ silent: keepExisting });
  } catch (e) {
    if (requestId !== marketRequestId || identity !== getUserStateKey()) return;
    finishBusyUi();
    if (!keepExisting) {
      latestMarketBars = {}; latestMarketMeta = {}; liveSpotPrices = {}; liveSpotStamp = '';
      invalidateDecision(`本轮行情未就绪：${e.message}`, 'warn');
      if (byId('step1Num')) byId('step1Num').className = 'step-num warn';
      if (byId('stripData')) byId('stripData').textContent = '未通过核对';
      setStatus(`<strong>本轮未生成参考</strong><br>${escapeHtml(e.message)} 旧参考已失效，可稍后重试。`, 'warn');
      renderMyLiveDashboard(); renderPublicLiveOverview();
      if (!silent) showToast('行情未通过核对，未生成新参考。', true);
    } else {
      // 静默续刷失败：保留上一轮已核对行情与参考，仅提示本次同步未成功
      setStatus(`<strong>自动同步未成功，仍显示上一轮已核对行情</strong><br>${escapeHtml(e.message)} 可稍后手动刷新重试。`, 'warn');
    }
  } finally {
    finishBusyUi();
  }
}
async function refreshPublicValuationV2(silent = false) {
  const button = byId('btnPublicLiveSpot'); if (button) { button.disabled = true; button.textContent = '正在同步…'; }
  try {
    await fetchPublicLiveLedger(true, true);
    if (hasVipAccess() && publicLedgerLoaded) {
      liveSpotPrices = {}; liveSpotStamp = '';
      const spots = await fetchLiveSpotMap(), dates = [];
      for (const [code, quote] of Object.entries(spots)) {
        const stamp = quoteTimestamp(quote);
        if (Number.isFinite(stamp) && stamp <= Date.now() + 120000 && Date.now() - stamp < 15 * 86400000 && quote.price > 0) { liveSpotPrices[code] = quote.price; dates.push(stamp); }
      }
      if (dates.length) liveSpotStamp = formatBjTime(Math.min(...dates));
      if (hasVipAccess()) renderMyLiveDashboard();
    }
    renderPublicLiveOverview();
  } catch (e) { if (!silent) showToast(`同步失败：${e.message}`, true); }
  finally { if (button) { button.disabled = false; button.textContent = hasVipAccess() ? '同步记录与行情' : '同步公开记录'; } }
}

function restoreTradingStateV2() {
  restoreTradingPreferencesR2();
}
function applyStrategyPreset(id) {
  const preset = window.DingyingCatalog.STRATEGY_PRESETS[id];
  if (!preset) return;
  byId('stratMode').value = preset.mode; byId('poolType').value = preset.pool;
  recalc();
}
function currentBacktestSummary() {
  return decodedVipPayload?.backtest_ref ? window.DingyingBacktest.summarizeBacktest(decodedVipPayload.backtest_ref) : publicBacktestSummaryCache;
}
function updateStrategyNoticeV2() {
  const catalog = window.DingyingCatalog;
  if (!catalog || !byId('stratMode')) return;
  const preset = catalog.resolvePreset(byId('stratMode').value, byId('poolType').value);
  if (byId('strategyPreset')) byId('strategyPreset').value = preset.id;
  const summary = currentBacktestSummary();
  const bestKey = resolveFlagshipKeySafe(summary);
  const bestLabel = strategyDisplayName(bestKey);
  if (byId('presetDescription')) {
    byId('presetDescription').textContent = preset.id === 'auto'
      ? `智能自动模式：按您的资金体量自动使用当前旗舰「${bestLabel}」，并兼顾整手执行与交易成本。`
      : preset.detail + '。切换方案不会影响您已记录的历史成交。';
  }
  const history = summary ? `历史统计区间：${summary.startDate} — ${summary.endDate}；当前旗舰：${bestLabel}。` : '正在读取历史数据…';
  byId('activeEngineNotice').innerHTML = `<strong>当前跟单方案：${escapeHtml(preset.label)}</strong><span class="engine-detail">${escapeHtml(preset.detail)}</span><small>${escapeHtml(history)}</small>`;
  const notice = byId('strategyVersionNotice');
  if (notice) {
    const bestVar = summary?.variants?.[bestKey];
    const hsVar = summary?.variants?.hs300;
    const core10Var = summary?.variants?.core10Equal;
    if (summary && bestVar) {
      const endWan = ((100000 * (1 + (bestVar.totalReturnPct || 0) / 100)) / 10000).toFixed(1);
      const hsRetText = hsVar && isNumber(hsVar.totalReturnPct) ? formatPct(hsVar.totalReturnPct) : '—';
      const hsDdText = hsVar && isNumber(hsVar.maxDrawdownPct) ? formatPct(-hsVar.maxDrawdownPct, false) : '—';
      const annualizedLeadPp = isNumber(bestVar.cagrPct) && isNumber(hsVar?.cagrPct)
        ? (Math.round((bestVar.cagrPct - hsVar.cagrPct) * 100) / 100 || 0)
        : null;
      const drawdownSavedPp = isNumber(bestVar.maxDrawdownPct) && isNumber(hsVar?.maxDrawdownPct)
        ? Number((hsVar.maxDrawdownPct - bestVar.maxDrawdownPct).toFixed(1))
        : null;
      const annualizedLeadText = annualizedLeadPp === null
        ? ''
        : (annualizedLeadPp >= 0 ? `年化领先沪深300 +${annualizedLeadPp.toFixed(1)}pp` : `年化较沪深300低 ${Math.abs(annualizedLeadPp).toFixed(1)}pp`);
      const drawdownSavedText = drawdownSavedPp === null
        ? ''
        : (drawdownSavedPp >= 0 ? `最大回撤少扛 ${drawdownSavedPp.toFixed(1)}pp` : `最大回撤多 ${Math.abs(drawdownSavedPp).toFixed(1)}pp`);
      const benchmarkItem = (label, item) => {
        const total = item && isNumber(item.totalReturnPct) ? formatPct(item.totalReturnPct) : '—';
        const cagr = item && isNumber(item.cagrPct) ? formatPct(item.cagrPct) : '—';
        const dd = item && isNumber(item.maxDrawdownPct) ? formatPct(-item.maxDrawdownPct, false) : '—';
        return `<div class="strategy-benchmark-item"><span>${escapeHtml(label)}</span><strong class="${item ? directionClass(item.totalReturnPct) : ''}">${escapeHtml(total)}</strong><small>年化 ${escapeHtml(cagr)} · 最大回撤 ${escapeHtml(dd)}</small></div>`;
      };
      const methText = summary.methodology || '完整计入历年现金分红再投资并扣除双边交易佣金与滑点，起始模拟本金 100,000 元。';
      const benchmarkNote = '基准口径：沪深300采用 510300 含分红前复权（QFQ）序列；同池 10 核心 ETF 等权（月末再平衡）采用同池 10 只核心 ETF 等权配置、含分红前复权（QFQ）序列；两项基准均按收盘价直接计算，未计入 5bp 交易摩擦（旗舰回测买卖双边各按 5bp 计费）。';
      const methWithBenchmark = methText.includes('基准口径：') ? methText : `${methText} ${benchmarkNote}`;
      notice.innerHTML = `<div class="strategy-proof-grid" aria-label="近6年跨越牛熊核心成绩单">
          <article class="proof-tile is-accent">
            <span class="proof-tile-k"><i class="fa-solid fa-fire" aria-hidden="true"></i> 近 6 年历史模拟收益</span>
            <strong class="proof-tile-v ${directionClass(bestVar.totalReturnPct)}">${escapeHtml(formatPct(bestVar.totalReturnPct))}</strong>
            <small class="proof-tile-s">10 万起始滚存约 <span class="dy-nowrap">¥${escapeHtml(endWan)}万</span> · <span class="dy-nowrap">同期沪深300（QFQ）&nbsp;${escapeHtml(hsRetText)}</span></small>
          </article>
          <article class="proof-tile">
            <span class="proof-tile-k"><i class="fa-solid fa-chart-line" aria-hidden="true"></i> 复合年化增速</span>
            <strong class="proof-tile-v ${directionClass(bestVar.cagrPct)}">${escapeHtml(formatPct(bestVar.cagrPct))}</strong>
            <small class="proof-tile-s">当前旗舰「${escapeHtml(bestLabel)}」· 与沪深300同口径对照${annualizedLeadText ? ` · ${escapeHtml(annualizedLeadText)}` : ''}</small>
          </article>
          <article class="proof-tile is-safe">
            <span class="proof-tile-k"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> ${escapeHtml(bestLabel)} 最大回撤</span>
            <strong class="proof-tile-v down">${escapeHtml(isNumber(bestVar?.maxDrawdownPct) ? formatPct(-bestVar.maxDrawdownPct, false) : '—')}</strong>
            <small class="proof-tile-s">沪深300 ${escapeHtml(hsDdText)} · ${escapeHtml(drawdownSavedText || '回撤已纳入统一口径')} · 弱市防御护盾</small>
          </article>
          <article class="proof-tile">
            <span class="proof-tile-k"><i class="fa-solid fa-clock" aria-hidden="true"></i> 省心操作节奏</span>
            <strong class="proof-tile-v">每周仅 1 次</strong>
            <small class="proof-tile-s">周五收盘自动换仓，平时安心工作告别盯盘焦虑</small>
          </article>
        </div>
        <div class="strategy-benchmark-strip" aria-label="同池10核心ETF等权（月末再平衡）与沪深300客观基准对照">
          ${benchmarkItem('同池 10 核心 ETF 等权（月末再平衡·QFQ）', core10Var)}
          ${benchmarkItem('沪深300（510300含分红QFQ）', hsVar)}
          <p>${escapeHtml(benchmarkNote)}15bp 较高摩擦口径下旗舰年化约 14.7%（样本内模拟）。</p>
        </div>
        <details class="methodology-drawer">
          <summary><span><i class="fa-solid fa-circle-info" aria-hidden="true"></i> 真实核算口径与风险提示（截至 ${escapeHtml(summary.endDate)} · 旗舰分红与费用全计入；两项基准未计入 5bp 交易摩擦）</span></summary>
          <p>${escapeHtml(methWithBenchmark)} 15bp 较高摩擦口径下旗舰年化约 14.7%（样本内模拟）。系统每个交易日 15:05 收盘后自动更新曲线；模拟回测与模拟账本严格分账。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。</p>
        </details>`;
    } else {
      notice.innerHTML = '<div class="alert alert-info">正在加载近 6 年跨越牛熊的历史成绩单…</div>';
    }
  }
  renderOverviewAutoMatrix();
}

let backtestSyncInFlight = false;
async function syncLatestBacktestFromServer(manual = false) {
  if (window.DINGYING_CONFIG?.preview || backtestSyncInFlight) return;
  const btn = byId('btnSyncBacktest');
  backtestSyncInFlight = true;
  if (btn && manual) { btn.disabled = true; btn.textContent = '同步中…'; }
  try {
    if (hasVipAccess()) {
      const res = await apiRequest(`/api/vip-data${manual ? '?sync=1' : ''}`, { method: 'GET' });
      if (res?.ok && res.payload) {
        decodedVipPayload = res.payload;
        if (typeof renderBacktestRefChart === 'function') renderBacktestRefChart();
        updateStrategyNoticeV2();
        if (manual) {
          const endD = res.payload?.backtest_ref?.dates?.at(-1) || '';
          showToast(endD ? `已同步最新回测数据（截至 ${endD}）。` : '已同步最新回测数据。');
        }
      }
    } else {
      await loadSummaryV2(true);
      if (manual && publicBacktestSummaryCache?.endDate) {
        showToast(`已同步最新回测摘要（截至 ${publicBacktestSummaryCache.endDate}）。`);
      }
    }
  } catch (e) {
    if (manual) showToast(`同步失败：${e.message}`, true);
  } finally {
    backtestSyncInFlight = false;
    if (btn && manual) { btn.disabled = false; btn.textContent = '同步最新回测'; }
  }
}

function buildMemberGate(title) {
  const user = getCurrentUser();
  return `<section class="vip-gate-card"><div class="vip-gate-bento"><div class="vip-gate-main"><div class="member-eyebrow"><span class="vip-tag active">VIP 专享权益</span><span>${user ? `${escapeHtml(user.username)} · 尚未开通 VIP` : '先看清全部功能，再决定开通'}</span></div><h2>${escapeHtml(title)}</h2><p class="member-lead">告别天天盯盘、看新闻一头雾水和追涨杀跌：AI 盘面情报 + 盘中安全灯 + 全自动复利账本 + 先卖后买算股，一站式替你守住纪律。</p><div class="member-benefits is-4col"><div><b>01</b><strong>盘面情报 · AI 持仓体检与因果图</strong><span>AI 过滤 95% 杂音，每日三栏定调 + 3 格因果地铁图，30 秒看懂涨跌</span></div><div><b>02</b><strong>全自动复利账本 &amp; 攻守仪表盘</strong><span>填一次本金即托管，周五自动换仓、5 天节奏轨，支持 Excel 账单与战报</span></div><div><b>03</b><strong>盘中安全灯 &amp; 先卖后买算股</strong><span>绿/黄/红突发大跌预警，周五 14:45 一键复制 6 位代码整百股跟单</span></div><div><b>04</b><strong>零延迟底牌 &amp; 6 年牛熊曲线</strong><span>告别 7 天公开延迟，实时同步示范账户持仓与多区间回撤对照</span></div></div><div class="member-actions"><button class="btn btn-gold" onclick="switchTab('account'); document.getElementById('membershipInfo')?.scrollIntoView({behavior:'smooth'})">${user ? '查看开通方式 · 秒开 VIP' : '了解全部 VIP 权益'} →</button>${user ? '<button class="btn btn-ghost" onclick="copyMyUsername()">复制我的用户名</button>' : '<button class="btn btn-ghost" onclick="openAuthModal(\'register\')">10 秒免费注册账号</button><button class="member-login" onclick="openAuthModal(\'login\')">已有账号？登录</button>'}<button class="member-retry" onclick="loadPublicBacktestSummaryTeaser(true)">重试加载</button></div><div class="gate-trust-pills"><span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 不绑银行卡</span><span><i class="fa-solid fa-lock" aria-hidden="true"></i> 不要券商密码</span><span><i class="fa-solid fa-bolt" aria-hidden="true"></i> 不收手机号</span></div></div><div class="vip-gate-side"><div class="vip-gate-grid vip-teaser-dynamic"><div class="vip-blur-box"><div class="vip-teaser-win-label">近 6 年历史模拟总收益</div><div class="vip-teaser-win-pct">读取中</div><div class="vip-teaser-hs300-pct">正在读取真实复权成绩单…</div></div><div class="vip-blur-box"><div class="teaser-risk-title">跨越牛熊 · 攻守兼备</div><div class="teaser-risk-values">年化与回撤底线加载中</div><div class="teaser-risk-note">历史模拟不代表实盘收益，不保证未来表现。</div></div></div><p class="member-disclaimer">开通 VIP 后即刻解锁全站自动化工具与盘面情报 AI 解读；页面绝不索要券商密码，不承诺保本收益。</p></div></div></section>`;
}
// Single public summary source for both mobile and desktop (never a trading decision).
async function getPublicSummaryV2(force = false) {
  if (publicBacktestSummaryPromise) return publicBacktestSummaryPromise;
  if (!force && publicBacktestSummaryCache && Date.now() - publicSummaryFetchedAt <= SUMMARY_TTL_MS) return publicBacktestSummaryCache;
  if (navigator.onLine === false) {
    publicSummaryFailure = new Error('网络暂不可用');
    publicSummaryFailedAt = Date.now();
    throw publicSummaryFailure;
  }
  if (!force && publicSummaryFailure && Date.now() - publicSummaryFailedAt < SUMMARY_RETRY_MS) throw publicSummaryFailure;
  if (!publicBacktestSummaryPromise) {
    publicBacktestSummaryPromise = apiRequest('/api/public-backtest-summary', { method: 'GET' }).then(result => {
      const s = result?.summary, best = s?.variants?.[resolveFlagshipKeySafe(s)];
      if (!result?.ok || !s?.endDate || !best || !Number.isFinite(best.totalReturnPct) || !Number.isFinite(best.maxDrawdownPct)) throw new Error('历史摘要暂不可用');
      publicBacktestSummaryCache = s;
      publicSummaryFetchedAt = Date.now();
      publicSummaryFailure = null;
      publicSummaryFailedAt = 0;
      window.dispatchEvent(new CustomEvent('dy-public-summary-loaded', { detail:s }));
      return s;
    }).catch(error => {
      publicSummaryFailure = error;
      publicSummaryFailedAt = Date.now();
      throw error;
    }).finally(() => { publicBacktestSummaryPromise = null; });
  }
  return publicBacktestSummaryPromise;
}

async function loadSummaryV2(force = false) {
  if (hasVipAccess()) { updateActiveEngineNotice(); return; }
  if (!document.querySelector('.vip-teaser-dynamic')) return;
  try {
    const s = await getPublicSummaryV2(force);
    const key = resolveFlagshipKeySafe(s);
    const label = strategyDisplayName(key);
    const chosen = s.variants[key], benchmark = s.variants.hs300;
    document.querySelectorAll('.vip-teaser-dynamic').forEach(box => {
      box.querySelector('.vip-teaser-win-label').textContent = `${label} · 历史模拟总收益（${s.startDate} — ${s.endDate} · 自动展示最优策略）`;
      const pct = box.querySelector('.vip-teaser-win-pct'); pct.textContent = formatPct(chosen.totalReturnPct); pct.className = 'vip-teaser-win-pct ' + directionClass(chosen.totalReturnPct);
      box.querySelector('.vip-teaser-hs300-pct').innerHTML = `同期沪深300&nbsp;${escapeHtml(formatPct(benchmark?.totalReturnPct))} · 510300 含分红前复权（QFQ），未计入 5bp 交易摩擦`;
      const risk = box.querySelector('.teaser-risk-values');
      if (risk) risk.innerHTML = `<div><span>年化收益</span><strong>${formatPct(chosen.cagrPct)}</strong></div><div><span>最大回撤</span><strong>${isNumber(chosen.maxDrawdownPct) ? formatPct(-chosen.maxDrawdownPct, false) : '—'}</strong></div>`;
      const note = box.querySelector('.teaser-risk-note');
      if (note) note.innerHTML = `${isNumber(chosen.cagrPct) ? '' : '不足一年不展示年化。'}每个交易日收盘后自动更新；历史样本内模拟参考，不代表未来收益；<span class="dy-nowrap">市场有风险，投资需谨慎。</span>`;
      const retryBtn = box.closest('.vip-gate-card')?.querySelector('.member-retry');
      if (retryBtn) retryBtn.hidden = true;
    });
    updateActiveEngineNotice();
    renderOverviewAutoMatrix();
  } catch {
    document.querySelectorAll('.vip-teaser-dynamic').forEach(box => {
      box.querySelector('.vip-teaser-win-pct').textContent = '暂不可用';
      box.querySelector('.vip-teaser-hs300-pct').textContent = '未用旧数字替代，可点击“重试摘要”。';
      const risk = box.querySelector('.teaser-risk-values'); if (risk) risk.textContent = '等待同源数据核对';
      const retryBtn = box.closest('.vip-gate-card')?.querySelector('.member-retry');
      if (retryBtn) retryBtn.hidden = false;
    });
  }
}
function renderAccountPanel() {
  const previousBenefitsOpen = document.getElementById("membershipInfo")?.dataset.benefitsOpen === "true";
  renderAccountPanelBase();
  const box = byId('accountPanelBody'), user = getCurrentUser(), active = hasVipAccess();
  if (user) {
    const pwdCard = document.createElement('section');
    pwdCard.className = 'card';
    pwdCard.style.marginTop = '14px';
    pwdCard.innerHTML = `<details><summary style="cursor:pointer;font-weight:800;font-size:15px;"><i class="fa-solid fa-key" aria-hidden="true"></i> 修改登录密码</summary><div style="margin-top:12px;"><div id="chgPassFb"></div><div class="controls-3"><div class="field"><label for="chgOldPass">当前密码</label><input type="password" id="chgOldPass" maxlength="128" autocomplete="current-password" /></div><div class="field"><label for="chgNewPass">新密码（至少 6 位）</label><input type="password" id="chgNewPass" maxlength="128" autocomplete="new-password" /></div><div class="field"><label for="chgNewPass2">确认新密码</label><input type="password" id="chgNewPass2" maxlength="128" autocomplete="new-password" onkeydown="if(event.key==='Enter') submitPasswordChange()" /></div></div><div style="margin-top:10px;"><button class="btn btn-primary btn-sm" id="btnSubmitChgPass" onclick="submitPasswordChange()">确认修改密码</button></div></div></details>`;
    box.appendChild(pwdCard);
  }
  const config = window.DINGYING_CONFIG || {};
  let supportUrl = '';
  try { const url = new URL(config.supportUrl); if (url.protocol === 'https:' && !url.username && !url.password) supportUrl = url.href; } catch {}
  const section = document.createElement('section'); section.id = 'membershipInfo'; section.className = 'card membership-info';
  section.innerHTML = `<div class="card-head"><div><div class="card-title">${active ? 'VIP 尊享权益一览' : '先看清会员权益，再决定开通'}</div><div class="card-sub">把盯盘、择时与算股交给系统，不绑定券商密码，不承诺保本收益。</div></div><span class="pill ${active ? 'pill-gold' : 'pill-top'}">${active ? 'VIP 生效中' : user ? '已注册 · 待开通' : '游客可先了解'}</span></div><div class="benefits-table is-pro-compare"><div><strong>核心权益</strong><strong>免费访客</strong><strong>尊享 VIP</strong></div><div><span>公开示范账户持仓与净值</span><span class="bt-muted">延迟 7 天</span><span class="bt-vip">✓ 实时同步零延迟</span></div><div><span>盘面情报 · AI 三栏持仓体检与 3 格因果图</span><span class="bt-muted">仅看标题与热度</span><span class="bt-vip">✓ AI 定调 + 因果全解锁</span></div><div><span>个人全自动复利账本 + 攻守仪表盘与节奏轨</span><span class="bt-muted">暂未开放</span><span class="bt-vip">✓ 7×24 云端托管复利</span></div><div><span>盘中极端风险安全灯 &amp; 10 只 ETF 实时涨跌</span><span class="bt-muted">暂未开放</span><span class="bt-vip">✓ 绿/黄/红大跌护盘预警</span></div><div><span>每周调仓底牌、先卖后买算股与复制代码</span><span class="bt-muted">暂未开放</span><span class="bt-vip">✓ 整百股 + 逆回购试算</span></div><div><span>近 6 年完整交互曲线 + Excel 账单与高清战报</span><span class="bt-muted">仅看摘要</span><span class="bt-vip">✓ 完整切片 + 一键导出</span></div></div><div class="membership-next"><div><strong>${active ? '您的全自动复利引擎运行中，随时检阅收益' : '3 步开通：免费注册账号 → 复制用户名 → 联系管理员开通'}</strong><p>${active ? '您的 VIP 权益已全量激活：实时调仓信号、K线分时终端与个人全自动复利账本均已解锁。' : (config.membershipTerms ? escapeHtml(config.membershipTerms) : '请先通过已确认的管理员渠道联系开通，切勿向陌生收款信息付款。')}</p></div><div class="membership-buttons">${active ? '<button class="btn btn-primary" onclick="switchTab(\'calc\')">进入我的自动账本 →</button>' : !user ? '<button class="btn btn-primary" onclick="openAuthModal(\'register\')">10 秒免费注册账号</button>' : '<button class="btn btn-primary" onclick="copyMyUsername()">复制我的用户名</button>'}${supportUrl ? `<a class="btn btn-ghost" href="${escapeHtml(supportUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(config.supportLabel || '了解开通方式')}</a>` : (active ? '' : '<span class="support-unconfigured">请通过已确认的管理员渠道联系开通</span>')}</div></div><p class="muted-copy">历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。您的个人全自动账本支持手机与电脑多端云同步，亦可随时下载本地备份。</p>`;
  const benefits = section.querySelector('.benefits-table');
  if (benefits) {
    benefits.id = 'dyA4MembershipBenefits';
    section.dataset.benefitsOpen = previousBenefitsOpen ? 'true' : 'false';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'dy-a4-benefits-toggle';
    toggle.setAttribute('aria-controls', benefits.id);
    function syncBenefitsToggle() {
      const expanded = section.dataset.benefitsOpen === 'true';
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.textContent = expanded ? '收起免费与 VIP 权益对照 ▴' : '查看免费与 VIP 权益对照 ▾';
    }
    toggle.addEventListener('click', () => {
      section.dataset.benefitsOpen = String(section.dataset.benefitsOpen !== 'true');
      syncBenefitsToggle();
    });
    syncBenefitsToggle();
    benefits.before(toggle);
  }
  box.appendChild(section);
}
async function copyMyUsername() {
  if (!getCurrentUser()) { openAuthModal('register'); return; }
  try { await writeClipboard(getCurrentUser().username); showToast('账号已复制。请仅通过已确认的管理员渠道申请开通。'); }
  catch { showToast('复制失败，请手动记录账号。', true); }
}
function renderAdminPanel() {
  renderAdminPanelBase();
  if (!isAdminUser()) return;
  renderPendingVipNotice();
  const host = byId('adminPanelBody');
  const card = document.querySelector('.admin-danger-zone');
  ensureLedgerSpotPrices(false);
  renderLedgerTradeAssist('pub', true);
  if (host) {
    const opsCard = document.createElement('div');
    opsCard.className = 'card';
    opsCard.style.marginBottom = '14px';
    opsCard.innerHTML = `<div class="card-head"><div><div class="card-title"><i class="fa-solid fa-database" aria-hidden="true"></i> 历史曲线更新与会员操作记录</div><div class="card-sub">更新历史对照曲线，或查看最近给会员开通、续期、撤销的记录。</div></div><div><button class="btn btn-primary btn-sm" onclick="document.getElementById('adminBacktestFile').click()">更新历史曲线文件</button><input type="file" id="adminBacktestFile" accept=".json,application/json" hidden onchange="adminUploadBacktestRef(this)" /></div></div><div id="adminBacktestUploadFb"></div><details id="adminVipOpsDetails" ontoggle="if(this.open) loadAdminVipOperations()" style="margin-top:8px;"><summary style="cursor:pointer;font-weight:700;font-size:13px;color:var(--ink-2);">查看最近 30 条会员开通、续期、撤销记录</summary><div id="adminVipOpsList" style="margin-top:10px;"></div></details>`;
    if (card) host.insertBefore(opsCard, card);
    else host.appendChild(opsCard);
  }
  if (!card) return;
  const ledger = loadPublicLiveLedger(), m = computeLivePortfolioMetrics(ledger, liveSpotPrices);
  const table = card.querySelector('.desktop-table-wrap');
  if (table) table.remove();
  const list = document.createElement('div'); list.className = 'admin-ledger-list'; list.innerHTML = eventListHtml((m.valid ? ledger.events : []).slice().reverse(), 'adminDeletePublicLiveEvent'); card.appendChild(list);
  const notice = document.createElement('div'); notice.className = 'admin-ledger-note';
  notice.innerHTML = !m.valid ? ledgerErrorHtml(m.issues) : `<div class="scope-note">${publicLedgerError ? escapeHtml(publicLedgerError) : `全自动跟单已开启：每周调仓日 15:05 收盘后按最佳决策自动执行差额买卖，无需管理员手动录入 · 版本时间 ${escapeHtml(formatBjTime(publicLedgerUpdatedAt))}。`} ${escapeHtml(publicLedgerMigrationNote || '')}</div>`;
  card.insertBefore(notice, card.querySelector('.kpi-row'));
}
async function adminTriggerPublicAutoTrade() {
  if (!isAdminUser()) return;
  try {
    showToast('正在核对最近调仓日最佳决策信号…');
    const result = await apiRequest('/api/public-ledger?sync=1', { method: 'GET' });
    publicLedgerCache = result.ledger && typeof result.ledger === 'object' ? result.ledger : createEmptyLiveLedger(100000);
    publicLedgerUpdatedAt = result.updatedAt ?? null;
    publicLedgerVisibility = result.visibility && typeof result.visibility === 'object' ? result.visibility : null;
    publicLedgerCutoffQuotes = result.cutoffQuotes && typeof result.cutoffQuotes === 'object' ? result.cutoffQuotes : null;
    publicLedgerLoaded = true;
    publicLedgerError = '';
    renderPublicLiveOverview();
    renderAdminPanel();
    const st = result.autoSyncStatus;
    if (st && st.updated) {
      showToast(`已自动完成 ${(st.executedDates || []).join('、')} 调仓，新增 ${st.addedCount || 0} 条成交流水。`);
    } else if (st && st.error) {
      showToast(`自动调仓检查失败：${st.error}`, true);
    } else {
      showToast('当前公开账本已匹配最新调仓日最佳决策，无需新增交易。');
    }
  } catch (e) {
    showToast(`自动调仓检查失败：${e.message || '请求超时'}`, true);
  }
}
window.adminTriggerPublicAutoTrade = adminTriggerPublicAutoTrade;
async function savePublicEventV2() {
  if (!isAdminUser() || publicWritePending) return;
  if (!publicLedgerLoaded || publicLedgerError) { showToast('请先成功同步公开账本。', true); return; }
  const ledger = JSON.parse(JSON.stringify(loadPublicLiveLedger())), type = byId('pubEvType').value, date = byId('pubEvDate').value || todayIsoBj(), quantity = Number(byId('pubEvShares').value);
  if (type === 'INIT') {
    if (ledger.events.length && !confirm('修改初始本金与起算日会重算历史记录，确认继续？')) return;
    ledger.initialCapital = quantity; ledger.startDate = date;
  } else {
    if (!ledger.events.length && date < ledger.startDate) ledger.startDate = date;
    const ev = { id: randHex(16), ts: Date.now(), date, type, fee: 0 };
    if (type === 'DEPOSIT' || type === 'WITHDRAW') ev.amount = quantity;
    else Object.assign(ev, { code: byId('pubEvCode').value, name: ETF_NAMES[byId('pubEvCode').value], price: Number(byId('pubEvPrice').value), shares: quantity, fee: Number(byId('pubEvFee').value) });
    ledger.events.push(ev);
  }
  const checked = window.DingyingLedger.validateLedger(ledger);
  if (!checked.ok) { showToast(checked.issues[0], true); return; }
  publicWritePending = true;
  try { await savePublicLiveLedger(checked.ledger); renderPublicLiveOverview(); renderAdminPanel(); showToast('公开账本已保存到服务器。'); }
  catch (e) { showToast(`未保存：${e.message}`, true); }
  finally { publicWritePending = false; }
}

function setupAccessibleUi() {
  document.querySelectorAll('.field').forEach(field => {
    const label = field.querySelector('label'), input = field.querySelector('input:not([type=checkbox]), select');
    if (label && input?.id && !label.htmlFor) label.htmlFor = input.id;
  });
  byId('authModal').addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); closeAuthModal(); return; }
    if (event.key !== 'Tab') return;
    const modal = byId('authModal');
    if (!modal.classList.contains('open')) return;
    const focusable = [...modal.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const first = focusable[0], last = focusable.at(-1);
    if (!first) { event.preventDefault(); return; }
    const active = document.activeElement;
    if (!focusable.includes(active)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
    else if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { lastHiddenAt = Date.now(); return; }
    expirePlanIfNeeded();
    if (!hasVipAccess()) loadPublicBacktestSummaryTeaser();
    else {
      if (typeof window.syncMyCloudLedger === 'function') window.syncMyCloudLedger(true);
      maybeAutoRefreshPrices(true);
    }
  });
  window.addEventListener('online', () => {
    if (!document.hidden && !hasVipAccess() && publicSummaryFailure) loadPublicBacktestSummaryTeaser(true);
  });
  setInterval(expirePlanIfNeeded, 10000);
  startSmartAutoRefreshLoop();
  window.addEventListener('storage', event => {
    if (event.key === getMyLedgerKey() && hasVipAccess()) { renderMyLiveDashboard(); setLedgerFeedback('此账本已在另一标签页更新，请核对最新记录。', true); }
    if (event.key === AUTH_TOKEN_KEY || event.key === null) {
      // A different tab changed the session. Revoke this tab's old identity immediately.
      setCurrentUser(null); decodedVipPayload = null;
      marketRequestId++; setMarketBusy(false);
      latestMarketBars = {}; latestMarketMeta = {}; liveSpotPrices = {}; liveSpotStamp = '';
      invalidateDecision('登录状态已变化，重新核验账号。', 'warn');
      renderVipProtectedAreas();
      window.DingyingTradingViewCharts?.closeEtfKlineTerminal?.(true);
      // A fresh document eliminates all account-bound in-flight UI state.
      window.location.reload();
    }
  });
}
function expirePlanIfNeeded() {
  if (hasVipAccess() && latestDecisionSummary && !document.hidden && !marketFetchInFlight) {
    const msLeft = latestDecisionSummary.expiresAt - Date.now();
    if (msLeft > 0 && msLeft <= 45000) {
      // 到期前 45 秒静默续刷，旧参考在续刷完成前继续展示
      fetchMarketDataV2(true);
    } else if (msLeft <= 0 && !preferencesNeedReview) {
      // 已到期且无需确认参数：立即尝试自动恢复
      maybeAutoRefreshPrices(true);
    }
  }
  // 静默续刷进行中时不清空旧参考，等续刷结果决定
  if (marketFetchInFlight) return;
  if (latestDecisionSummary && (!hasVipAccess() || latestDecisionSummary.expiresAt <= Date.now())) invalidateDecision('参考已过期，请刷新行情后重新生成。', 'warn');
  const user = getCurrentUser();
  if (user && user.role !== 'admin' && user.isVip === true && !hasVipAccess(user)) {
    setCurrentUser({ ...user, isVip: false }); decodedVipPayload = null;
    marketRequestId++; setMarketBusy(false); latestMarketBars = {}; latestMarketMeta = {};
    refreshEntireApp();
  }
}


// =========================================================================
// BROKER-STYLE TRADE ASSIST (Personal & Public Ledgers)
// Live spot quote auto-fill + position ratio chips + real-time order amount
// =========================================================================
let ledgerSpotFetchInFlight = null;

function getLedgerForPrefix(prefix) {
  return prefix === 'pub' ? loadPublicLiveLedger() : loadMyLiveLedger();
}
function getLedgerCommissionParams() {
  const rate = Number(byId('commRate')?.value);
  const minC = Number(byId('minComm')?.value);
  return {
    commRate: Number.isFinite(rate) && rate >= 0 && rate <= 0.01 ? rate : 0.00015,
    minComm: Number.isFinite(minC) && minC >= 0 && minC <= 1000 ? minC : 5
  };
}
function estimateTradeFee(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const { commRate, minComm } = getLedgerCommissionParams();
  return Number(Math.max(minComm, amount * commRate).toFixed(2));
}
async function ensureLedgerSpotPrices(force = false) {
  if (!force && Object.keys(liveSpotPrices || {}).length >= 8) return liveSpotPrices;
  if (ledgerSpotFetchInFlight) return await ledgerSpotFetchInFlight;
  ledgerSpotFetchInFlight = (async () => {
    try {
      const spots = await fetchLiveSpotMap();
      for (const [code, q] of Object.entries(spots || {})) {
        if (Number.isFinite(q?.price) && q.price > 0) liveSpotPrices[code] = q.price;
      }
      if (Object.keys(liveSpotPrices).length) {
        if (byId('myTradeAssist')) renderLedgerTradeAssist('my', false);
        if (byId('pubTradeAssist')) renderLedgerTradeAssist('pub', false);
      }
    } catch {
      // Non-fatal: manual price entry still works
    } finally {
      ledgerSpotFetchInFlight = null;
    }
    return liveSpotPrices;
  })();
  return await ledgerSpotFetchInFlight;
}
function onLedgerCodeChange(prefix) {
  const code = byId(`${prefix}EvCode`)?.value;
  const pxEl = byId(`${prefix}EvPrice`);
  const spot = liveSpotPrices?.[code];
  if (pxEl && Number.isFinite(spot) && spot > 0) {
    pxEl.value = spot.toFixed(3);
  }
  renderLedgerTradeAssist(prefix, false);
  if (!Number.isFinite(spot) || spot <= 0) {
    ensureLedgerSpotPrices(true).then(() => {
      const fresh = liveSpotPrices?.[code];
      if (pxEl && (!pxEl.value || Number(pxEl.value) <= 0) && Number.isFinite(fresh) && fresh > 0) {
        pxEl.value = fresh.toFixed(3);
      }
      renderLedgerTradeAssist(prefix, false);
    });
  }
}
async function applyLedgerSpotPrice(prefix, refreshFirst = false) {
  if (refreshFirst) await ensureLedgerSpotPrices(true);
  const code = byId(`${prefix}EvCode`)?.value;
  const spot = liveSpotPrices?.[code];
  if (!Number.isFinite(spot) || spot <= 0) {
    showToast('暂未获取到该 ETF 现价，请稍后重试或手动输入。', true);
    return;
  }
  const pxEl = byId(`${prefix}EvPrice`);
  if (pxEl) pxEl.value = spot.toFixed(3);
  updateLedgerTradePreview(prefix, true);
}
async function applyLedgerPositionRatio(prefix, ratio) {
  const type = byId(`${prefix}EvType`)?.value;
  const code = byId(`${prefix}EvCode`)?.value;
  const pxEl = byId(`${prefix}EvPrice`);
  const shEl = byId(`${prefix}EvShares`);
  const feeEl = byId(`${prefix}EvFee`);
  if (!pxEl || !shEl || (type !== 'BUY' && type !== 'SELL')) return;

  let price = Number(pxEl.value);
  if (!Number.isFinite(price) || price <= 0) {
    await ensureLedgerSpotPrices(false);
    const spot = liveSpotPrices?.[code];
    if (Number.isFinite(spot) && spot > 0) {
      price = spot;
      pxEl.value = spot.toFixed(3);
    } else {
      showToast('请先输入成交价或点击「刷新现价」。', true);
      return;
    }
  }

  const ledger = getLedgerForPrefix(prefix);
  const m = computeLivePortfolioMetrics(ledger, liveSpotPrices);
  if (!m.valid) { showToast('当前账本有待核对记录，暂无法自动核算仓位。', true); return; }

  let shares = 0;
  if (type === 'BUY') {
    const availCash = Math.max(0, Number(m.cash) || 0);
    const availCashCents = Math.round(availCash * 100);
    const budget = availCash * ratio;
    const { minComm } = getLedgerCommissionParams();
    shares = Math.floor(Math.max(0, budget - minComm) / (price * 100)) * 100;
    while (shares > 0) {
      const amt = shares * price;
      const fee = estimateTradeFee(amt);
      if (Math.round(amt * 100) + Math.round(fee * 100) <= availCashCents) break;
      shares -= 100;
    }
    if (shares <= 0) {
      showToast(`当前可用现金 ${moneyText(availCash)}，不足买入 1 手（100 股约 ${moneyText(price * 100)}）。`, true);
      return;
    }
  } else {
    const pos = (m.openPositions || []).find(p => p.code === code);
    const held = pos ? Number(pos.shares) || 0 : 0;
    if (held <= 0) {
      showToast(`当前账本未持有 ${code}，无可卖股数。`, true);
      return;
    }
    shares = ratio >= 0.999 ? held : Math.floor((held * ratio) / 100) * 100;
    if (shares <= 0) shares = Math.min(held, 100);
  }

  shEl.value = String(shares);
  if (feeEl) feeEl.value = String(estimateTradeFee(shares * price));
  updateLedgerTradePreview(prefix, false);
}
function updateLedgerTradePreview(prefix, autoFee = false) {
  const type = byId(`${prefix}EvType`)?.value;
  if (autoFee && (type === 'BUY' || type === 'SELL')) {
    const px = Number(byId(`${prefix}EvPrice`)?.value);
    const sh = Number(byId(`${prefix}EvShares`)?.value);
    const feeEl = byId(`${prefix}EvFee`);
    if (feeEl && Number.isFinite(px) && px > 0 && Number.isFinite(sh) && sh > 0) {
      feeEl.value = String(estimateTradeFee(px * sh));
    }
  }
  renderLedgerTradeAssist(prefix, false);
}
function renderLedgerTradeAssist(prefix, autoFillIfEmpty = false) {
  const box = byId(`${prefix}TradeAssist`);
  if (!box) return;
  const type = byId(`${prefix}EvType`)?.value;
  if (type !== 'BUY' && type !== 'SELL') {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const code = byId(`${prefix}EvCode`)?.value;
  const pxEl = byId(`${prefix}EvPrice`);
  const shEl = byId(`${prefix}EvShares`);
  const feeEl = byId(`${prefix}EvFee`);
  const spot = liveSpotPrices?.[code];

  if (autoFillIfEmpty && pxEl && !pxEl.value && Number.isFinite(spot) && spot > 0) {
    pxEl.value = spot.toFixed(3);
  }

  const ledger = getLedgerForPrefix(prefix);
  const m = computeLivePortfolioMetrics(ledger, liveSpotPrices);
  const availCash = m.valid ? Math.max(0, Number(m.cash) || 0) : 0;
  const pos = m.valid ? (m.openPositions || []).find(p => p.code === code) : null;
  const heldShares = pos ? Number(pos.shares) || 0 : 0;

  const px = Number(pxEl?.value);
  const sh = Number(shEl?.value);
  const fee = Number(feeEl?.value) || 0;
  const hasOrder = Number.isFinite(px) && px > 0 && Number.isFinite(sh) && sh > 0;
  const orderAmt = hasOrder ? px * sh : 0;
  const pctNote = hasOrder
    ? (type === 'BUY' && availCash > 0
      ? `（占可用现金 ${((orderAmt / availCash) * 100).toFixed(1)}%）`
      : (type === 'SELL' && heldShares > 0 ? `（占该持仓 ${((sh / heldShares) * 100).toFixed(1)}%）` : ''))
    : '';

  const spotText = Number.isFinite(spot) && spot > 0 ? `¥${spot.toFixed(3)}` : '未获取';
  const capText = type === 'BUY'
    ? `可用现金 <strong>${moneyText(availCash)}</strong>`
    : `可卖持仓 <strong>${heldShares.toLocaleString()} 股</strong>${Number.isFinite(spot) && heldShares > 0 ? `（约 ${moneyText(heldShares * spot)}）` : ''}`;

  const ratios = [
    [0.25, '1/4'],
    [1 / 3, '1/3'],
    [0.5, '1/2'],
    [2 / 3, '2/3'],
    [1, '全仓']
  ];
  const ratioButtons = ratios.map(([r, label]) =>
    `<button type="button" class="chip-btn" onclick="applyLedgerPositionRatio('${prefix}', ${r})">${label}</button>`
  ).join('');

  box.innerHTML = `
    <div class="trade-assist-row">
      <div class="trade-assist-meta">
        <span>${capText}</span>
        <span>${escapeHtml(code)} 现价 <strong>${spotText}</strong></span>
      </div>
      <div class="trade-assist-chips">
        <button type="button" class="chip-btn" onclick="applyLedgerSpotPrice('${prefix}', false)">填入现价</button>
        <button type="button" class="chip-btn" onclick="applyLedgerSpotPrice('${prefix}', true)">刷新现价</button>
      </div>
    </div>
    <div class="trade-assist-row">
      <div class="trade-assist-chips">
        <span style="color:var(--muted);">快捷仓位：</span>${ratioButtons}
      </div>
      <div class="trade-assist-amount">
        ${hasOrder ? `${type === 'BUY' ? '买入金额' : '卖出金额'} ${moneyText(orderAmt)}${pctNote} · 费 ${moneyText(fee)}` : '选择仓位比例或填入价/股，自动核算金额与整手股数'}
      </div>
    </div>`;
}


// =========================================================================
// SMART AUTO-REFRESH LOOP (Cloudflare Free-Tier Safe)
// - Auto-fetches once on page load / VIP login (zero clicks required)
// - Polls silently every 60s during A-share trading hours (30s in 14:45-15:00)
// - Pauses automatically when tab is hidden or market is closed (0 idle requests)
// =========================================================================
let lastMarketAutoFetchedAt = 0;
let autoRefreshLoopStarted = false;
let lastHiddenAt = 0;
let lastSessionNode = null;

// 北京时间当天分钟数（用于检测是否跨过 09:30 开盘 / 15:00 收盘）
function beijingMinutesOfDay(nowMs) {
  if (window.DingyingCalendar?.getBeijingMinutes) {
    return window.DingyingCalendar.getBeijingMinutes(new Date(nowMs));
  }
  const bj = new Date(Number(nowMs) + 8 * 3600 * 1000);
  return bj.getUTCHours() * 60 + bj.getUTCMinutes();
}

function maybeAutoRefreshPrices(onResume = false) {
  if (document.hidden || window.DINGYING_CONFIG?.preview || marketFetchInFlight) return;
  const now = Date.now();
  const phase = window.DingyingCalendar?.getMarketPhaseInfo ? window.DingyingCalendar.getMarketPhaseInfo() : null;
  const isTrading = Boolean(phase && phase.isTradingSession);
  const inExecWindow = Boolean(phase && phase.badge === '尾盘执行窗口');
  const intervalMs = inExecWindow ? 30 * 1000 : 60 * 1000;

  if (hasVipAccess()) {
    const missingBars = !Object.keys(latestMarketBars || {}).length;
    if (missingBars) {
      // Initial auto-load on open / login (works even after close or on weekends!)
      if (now - lastMarketAutoFetchedAt > 15 * 1000) {
        lastMarketAutoFetchedAt = now;
        fetchMarketDataV2(true);
      }
      return;
    }
    // 决策缺失或距到期 ≤ 45 秒：自动补刷（20 秒冷却）
    const msToExpiry = latestDecisionSummary ? latestDecisionSummary.expiresAt - now : 0;
    if ((!latestDecisionSummary || msToExpiry <= 45 * 1000) && now - lastMarketAutoFetchedAt >= 20 * 1000) {
      lastMarketAutoFetchedAt = now;
      fetchMarketDataV2(true);
      return;
    }
    // 跨交易节点（09:30 开盘 / 15:00 收盘）：数据口径变化，自动补刷一次
    const bjMin = beijingMinutesOfDay(now);
    const nodeKey = bjMin < 570 ? 'pre-open' : bjMin < 900 ? 'session' : 'post-close';
    if (lastSessionNode === null) lastSessionNode = nodeKey;
    else if (nodeKey !== lastSessionNode) {
      lastSessionNode = nodeKey;
      if (now - lastMarketAutoFetchedAt >= 20 * 1000) {
        lastMarketAutoFetchedAt = now;
        fetchMarketDataV2(true);
        return;
      }
    }
    // 休市期间切回页面：离开超过 15 分钟，自动复核一次
    if (onResume && !isTrading && lastHiddenAt && now - lastHiddenAt > 15 * 60 * 1000 && now - lastMarketAutoFetchedAt >= 20 * 1000) {
      lastHiddenAt = 0;
      lastMarketAutoFetchedAt = now;
      fetchMarketDataV2(true);
      return;
    }
    if (isTrading && (now - lastMarketAutoFetchedAt >= intervalMs || (onResume && now - lastMarketAutoFetchedAt >= 30 * 1000))) {
      lastMarketAutoFetchedAt = now;
      fetchMarketDataV2(true);
    }
  } else if (isAdminUser() && isTrading && now - lastMarketAutoFetchedAt >= intervalMs) {
    // Browser-direct spot refresh (0 Cloudflare Worker requests!)
    lastMarketAutoFetchedAt = now;
    ensureLedgerSpotPrices(true);
  }
}

function startSmartAutoRefreshLoop() {
  if (autoRefreshLoopStarted) return;
  autoRefreshLoopStarted = true;
  // 启动后 2.5 秒做一次兜底检查，之后每 15 秒循环一次
  setTimeout(() => maybeAutoRefreshPrices(false), 2500);
  setInterval(() => maybeAutoRefreshPrices(false), 15 * 1000);
}

function saveMyInitialCapitalQuick(overrideAmount = null) {
  if (!hasVipAccess()) { showToast('请先登录有效会员账号。', true); return; }
  const inputEl = byId('myLedgerInitCapInput');
  const amount = overrideAmount !== null ? Number(overrideAmount) : Number(inputEl?.value);
  if (!Number.isFinite(amount) || amount < 100 || amount > 1e9) {
    showToast('请输入有效的初始资金（100 元至 10 亿元）。', true);
    return;
  }
  const ledger = JSON.parse(JSON.stringify(loadMyLiveLedger()));
  if (Number(ledger.initialCapital) === amount) {
    showToast(`当前初始资金已经是 ${moneyText(amount)}。`);
    return;
  }
  if (ledger.events.length > 0 && !confirm(`当前账本已有 ${ledger.events.length} 条流水，确认将初始本金由 ${moneyText(ledger.initialCapital)} 调整为 ${moneyText(amount)} 吗？`)) {
    if (inputEl) inputEl.value = String(ledger.initialCapital);
    return;
  }
  ledger.initialCapital = Math.round(amount * 100) / 100;
  try {
    saveMyLiveLedger(ledger);
    renderMyLiveDashboard();
    if (typeof renderLedgerTradeAssist === 'function') renderLedgerTradeAssist('my', false);
    if (typeof refreshAccountConsistency === 'function') refreshAccountConsistency();
    setLedgerFeedback(`初始资金已修改为 ${moneyText(ledger.initialCapital)}，并已自动同步云端。`, true);
    showToast(`实盘账本初始资金已更新为 ${moneyText(ledger.initialCapital)}。`);
  } catch (e) {
    setLedgerFeedback(`修改失败：${e.message}`);
    showToast(`修改失败：${e.message}`, true);
  }
}
function quickSetMyInitialCapital(amount) {
  const inputEl = byId('myLedgerInitCapInput');
  if (inputEl) inputEl.value = String(amount);
  saveMyInitialCapitalQuick(amount);
}
function syncMyInitialCapitalFromStep2() {
  const cap = Number(byId('capital')?.value);
  if (!Number.isFinite(cap) || cap < 100) {
    showToast('上方账户总资产无效，请先填写有效金额。', true);
    return;
  }
  quickSetMyInitialCapital(cap);
}
window.saveMyInitialCapitalQuick = saveMyInitialCapitalQuick;
window.quickSetMyInitialCapital = quickSetMyInitialCapital;
window.syncMyInitialCapitalFromStep2 = syncMyInitialCapitalFromStep2;


function renderLiveSvgChartV2(svgId, tipId, navPoints, { label = '我的自动净值', benchmarkLabel = '同期沪深300（QFQ）'} = {}) {
const svg = document.getElementById(svgId);
if (!svg) return;
const wrap = svg.closest('.chart-wrap');
if (!navPoints || navPoints.length < 2) {
if (wrap) wrap.style.display = 'none';
return;
}
if (wrap) wrap.style.display = '';

const mobilePlot = document.documentElement.classList.contains('dy-app4-root') && window.DingyingIsPhoneViewport?.();
const cssW = Math.max(svg.clientWidth || (wrap && wrap.clientWidth) || (mobilePlot ? window.innerWidth - 66 : 960), mobilePlot ? 220 : 300);
const k = mobilePlot ? 1 : Math.min(Math.max(960 / cssW, 1), 2.5);
const W = mobilePlot ? Math.round(cssW) : 960, H = mobilePlot ? 220 : Math.round(270 + (k - 1) * 68);
const F = (11 * k).toFixed(1);
const padL = mobilePlot ? 52 : Math.round(66 * Math.min(k, 1.85)), padR = mobilePlot ? 14 : 22, padT = 18, padB = Math.round(30 + (k - 1) * 20);
const plotW = W - padL - padR, plotH = H - padT - padB;
svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

const allVals = [];
for (const p of navPoints) {
if (isNumber(p.nav)) allVals.push((p.nav - 1) * 100);
if (isNumber(p.benchNav)) allVals.push((p.benchNav - 1) * 100);
}
allVals.push(0);
let minV = Math.min(...allVals), maxV = Math.max(...allVals);
const span = Math.max(maxV - minV, 1.2);
minV -= span * 0.14;
maxV += span * 0.14;

const xAt = idx => padL + (navPoints.length <= 1? 0: (idx / (navPoints.length - 1)) * plotW);
const yAt = pct => padT + ((maxV - pct) / (maxV - minV)) * plotH;
const zeroY = yAt(0);
const gradId = `${svgId}_area_grad`;

let gridHtml = '';
for (let i = 0; i <= 4; i++) {
const v = minV + ((maxV - minV) * i) / 4;
const y = yAt(v);
gridHtml += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.14)" stroke-width="1" />`;
gridHtml += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8b9bb4" font-size="${F}">${v > 0? '+': ''}${v.toFixed(1)}%</text>`;
}
gridHtml += `<line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" stroke="rgba(226,232,240,0.3)" stroke-dasharray="4 4" stroke-width="1.2" />`;

const navCoords = navPoints.map((p, i) => [xAt(i), yAt((p.nav - 1) * 100)]);
const navPath = navCoords.map((c, i) => `${i === 0? 'M': 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
const areaPath = `${navPath} L${navCoords[navCoords.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)} L${navCoords[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

let benchPath = '';
const benchSegs = [];
navPoints.forEach((p, i) => {
if (isNumber(p.benchNav)) benchSegs.push([xAt(i), yAt((p.benchNav - 1) * 100)]);
});
if (benchSegs.length >= 2) {
benchPath = benchSegs.map((c, i) => `${i === 0? 'M': 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
}

const tradeDots = navPoints.map((p, i) => {
if (!p.hasTrade) return '';
const [cx, cy] = navCoords[i];
return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(3.4 * Math.min(k, 1.35)).toFixed(1)}" fill="#34d399" stroke="#0f172a" stroke-width="1.4" />`;
}).join('');

const rawTicks = [...new Set([0, Math.floor((navPoints.length - 1) / 3), Math.floor((navPoints.length - 1) * 2 / 3), navPoints.length - 1])];
const estLblW = Math.max(84, Number(F) * 5.6);
const minGap = 16;
const lastIdxTick = navPoints.length - 1;
const endLeftEdge = xAt(lastIdxTick) - estLblW;
const xTickIndices = [];
let prevRightEdge = -Infinity;
for (const idx of rawTicks) {
  const x = xAt(idx);
  if (idx === 0) {
    xTickIndices.push(idx);
    prevRightEdge = x + estLblW;
  } else if (idx === lastIdxTick) {
    if (x - estLblW >= prevRightEdge + 6 || xTickIndices.length <= 1) {
      xTickIndices.push(idx);
    }
  } else {
    const leftEdge = x - estLblW / 2;
    const rightEdge = x + estLblW / 2;
    if (leftEdge >= prevRightEdge + minGap && rightEdge <= endLeftEdge - minGap) {
      xTickIndices.push(idx);
      prevRightEdge = rightEdge;
    }
  }
}
const xLabels = xTickIndices.map(idx => {
const x = xAt(idx);
const anchor = idx === 0? 'start': idx === navPoints.length - 1? 'end': 'middle';
return `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" fill="#8b9bb4" font-size="${F}">${escapeHtml(navPoints[idx].date.slice(2))}</text>`;
}).join('');

svg.innerHTML = `<defs>
<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stop-color="#38bdf8" stop-opacity="0.28" />
<stop offset="100%" stop-color="#38bdf8" stop-opacity="0.01" />
</linearGradient>
</defs>
${gridHtml}
<path d="${areaPath}" fill="url(#${gradId})" />
${benchPath? `<path d="${benchPath}" fill="none" stroke="#f59e0b" stroke-width="${(2 * Math.min(k, 1.3)).toFixed(1)}" stroke-dasharray="6 4" opacity="0.88" />`: ''}
<path d="${navPath}" fill="none" stroke="#38bdf8" stroke-width="${(2.6 * Math.min(k, 1.3)).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round" />
${tradeDots}
${xLabels}
<line id="${svgId}_vline" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="rgba(226,232,240,0.45)" stroke-dasharray="3 3" stroke-width="1" style="display:none;" />
<circle id="${svgId}_dot" cx="0" cy="0" r="${(4.6 * Math.min(k, 1.3)).toFixed(1)}" fill="#38bdf8" stroke="#fff" stroke-width="2" style="display:none;" />
<rect id="${svgId}_hit" x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair;" />`;

const tip = document.getElementById(tipId);
const hit = document.getElementById(`${svgId}_hit`);
const vline = document.getElementById(`${svgId}_vline`);
const dot = document.getElementById(`${svgId}_dot`);
if (!tip ||!hit) return;

let cachedRect = null, lastIdx = -1, rafId = 0, pendingClientX = 0;
const flushTip = () => {
rafId = 0;
const rect = cachedRect || svg.getBoundingClientRect();
cachedRect = rect;
const relX = ((pendingClientX - rect.left) / Math.max(rect.width, 1)) * W;
const ratio = Math.min(1, Math.max(0, (relX - padL) / Math.max(plotW, 1)));
const idx = Math.round(ratio * (navPoints.length - 1));
if (idx === lastIdx) return;
lastIdx = idx;
const p = navPoints[idx];
const [cx, cy] = navCoords[idx];
if (vline) { vline.setAttribute('x1', cx.toFixed(1)); vline.setAttribute('x2', cx.toFixed(1)); vline.style.display = '';}
if (dot) { dot.setAttribute('cx', cx.toFixed(1)); dot.setAttribute('cy', cy.toFixed(1)); dot.style.display = '';}

const retPct = (p.nav - 1) * 100;
const benchPct = isNumber(p.benchNav)? (p.benchNav - 1) * 100: null;
const alphaPct = benchPct!== null? retPct - benchPct: null;
tip.innerHTML = `<div style="font-weight:800;margin-bottom:4px;">${escapeHtml(p.date)}${p.hasTrade? ' <span style="color:#34d399;">⚡自动调仓日</span>': ''}</div>
<div>${escapeHtml(label)}：<strong>${p.nav.toFixed(4)}</strong>（<span class="${directionClass(retPct)}">${formatPct(retPct)}</span>）</div>
<div>当日总资产：<strong>${moneyText(p.equity)}</strong></div>
${benchPct!== null? `<div>${escapeHtml(benchmarkLabel)}：<span style="color:#fbbf24;">${formatPct(benchPct)}</span> · 跑赢大盘 <strong class="${directionClass(alphaPct)}">${formatPct(alphaPct)}</strong></div>`: ''}`;
tip.style.display = 'block';
const pxLeft = (cx / W) * rect.width;
const tipW = 216;
const tx = Math.round(Math.max(8, Math.min(rect.width - tipW - 8, pxLeft > rect.width * 0.62? pxLeft - tipW - 14: pxLeft + 14)));
tip.style.transform = `translate3d(${tx}px, 10px, 0)`;
};

const showAtClientX = clientX => {
pendingClientX = clientX;
if (!rafId) rafId = requestAnimationFrame(flushTip);
};

const hideTip = () => {
if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
cachedRect = null;
lastIdx = -1;
tip.style.display = 'none';
if (vline) vline.style.display = 'none';
if (dot) dot.style.display = 'none';
};
hit.onmouseenter = () => { cachedRect = svg.getBoundingClientRect(); };
hit.onmousemove = e => showAtClientX(e.clientX);
hit.onmouseleave = hideTip;
hit.ontouchstart = e => { cachedRect = svg.getBoundingClientRect(); if (e.touches?.[0]) showAtClientX(e.touches[0].clientX);};
hit.ontouchmove = e => { if (e.touches?.[0]) showAtClientX(e.touches[0].clientX);};
hit.ontouchend = hideTip;
}

let chartResizeTimer = 0;
let chartResizeRaf = 0;
let lastChartResizeWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastChartResizeWidth) < 24) return;
    lastChartResizeWidth = window.innerWidth;
    clearTimeout(chartResizeTimer);
    if (chartResizeRaf) cancelAnimationFrame(chartResizeRaf);
    chartResizeTimer = setTimeout(() => {
      chartResizeRaf = requestAnimationFrame(() => {
        chartResizeRaf = 0;
        if (document.hidden) return;
        if (currentTab === 'overview' && publicLedgerLoaded) renderPublicOverviewV2();
        else if (currentTab === 'calc' && hasVipAccess() && window.__lastMyLedgerMetrics?.metrics?.navPoints?.length >= 2) {
          renderLiveSvgChartV2('myLiveSvg', 'myLiveTip', window.__lastMyLedgerMetrics.metrics.navPoints, { label: '我的自动净值', benchmarkLabel: '同期沪深300（QFQ）' });
        } else if (currentTab === 'tdx' && typeof renderBacktestRefChart === 'function' && hasVipAccess()) {
          renderBacktestRefChart();
        }
      });
    }, 120);
  }, { passive: true });
}

function buildAutoReportData() {
const snapshot = window.__lastMyLedgerMetrics;
if (!snapshot?.metrics?.valid ||!snapshot?.ledger) return null;
const { ledger, metrics: m} = snapshot;
const presetNames = { auto: '智能自动', v4v: '风控版', v4: '标准版', v4m: '医药增强版', v4a: window.DingyingCatalog?.FLAGSHIP_ENGINE?.label || 'AI 广度自适应版'};
const presetLabel = presetNames[cloudAutoMeta?.strategyPreset] || '智能自动';
const autoTradeDays = new Set(ledger.events.filter(e => String(e.id || '').startsWith('AUTO_')).map(e => e.date));
const lastAutoDate = [...autoTradeDays].sort().at(-1) || ledger.startDate;
const lastAutoEvents = ledger.events.filter(e => e.date === lastAutoDate && (e.type === 'BUY' || e.type === 'SELL'));
const daysSpan = Math.max(1, Math.round((Date.parse((m.asOf || beijingDate()) + 'T00:00:00Z') - Date.parse(ledger.startDate + 'T00:00:00Z')) / 86400000) + 1);
return {
startDate: ledger.startDate,
asOf: m.asOf || beijingDate(),
daysSpan,
presetLabel,
autoRebalCount: autoTradeDays.size,
lastAutoDate,
lastAutoEvents,
metrics: m
};
}

function computeAutoReportHighlights(data) {
  const m = data?.metrics || {};
  const pts = Array.isArray(m.navPoints) ? m.navPoints : [];
  let benchDays = 0;
  let beatDays = 0;
  pts.forEach((p, idx) => {
    if (!isNumber(p?.nav) || !isNumber(p?.benchNav)) return;
    if (idx === 0 && pts.length > 1 && Math.abs(p.nav - 1) < 1e-6 && Math.abs(p.benchNav - 1) < 1e-6) return;
    benchDays += 1;
    if (p.nav >= p.benchNav - 1e-6) beatDays += 1;
  });

  const positions = Array.isArray(m.openPositions) ? m.openPositions : [];
  const defenseSet = new Set(['511260', '511360', '511010', '518880', '159985']);
  const defPos = positions.filter(p => defenseSet.has(p.code));
  const atkPos = positions.filter(p => !defenseSet.has(p.code));
  let defenseStatus = '现金待命';
  if (!positions.length) {
    defenseStatus = '现金待命';
  } else if (!atkPos.length && defPos.length) {
    defenseStatus = '防御护盾生效（' + defPos.map(p => (p.name || p.code).replace(/ETF$/i, '')).join('+') + '）';
  } else if (atkPos.length && defPos.length) {
    defenseStatus = '攻守兼备（主线+防御护盾）';
  } else {
    defenseStatus = '主线进攻（' + atkPos.map(p => (p.name || p.code).replace(/ETF$/i, '')).join('+') + '）';
  }

  const deployedPct = (isNumber(m.totalEquity) && m.totalEquity > 0 && isNumber(m.marketValue))
    ? ((m.marketValue / m.totalEquity) * 100).toFixed(1) + '%'
    : '—';
  const beatText = benchDays > 0
    ? ('收益高于沪深300（QFQ） ' + beatDays + '/' + benchDays + ' 个交易日')
    : ('云端自动运行 ' + (data?.daysSpan || 1) + ' 天');
  const summaryLine = beatText + ' · ' + defenseStatus + ' · 仓位 ' + deployedPct;
  return { beatDays, benchDays, beatText, defenseStatus, deployedPct, summaryLine };
}

function openAutoReportCard() {
const data = buildAutoReportData();
if (!data ||!data.metrics.hasTrades) {
showToast('当前尚未产生自动交易记录，完成首次自动建仓后即可生成战报。', true);
return;
}
const modal = byId('autoReportModal');
const body = byId('autoReportCardBody');
if (!modal ||!body) return;
const m = data.metrics;
const holdingsHtml = m.openPositions.length
? m.openPositions.map(p => {
const w = m.totalEquity > 0 && isNumber(p.marketValue)? `${(p.marketValue / m.totalEquity * 100).toFixed(1)}%`: '—';
return `<div class="report-pos-item"><span><strong>${escapeHtml(p.code)}</strong> ${escapeHtml(p.name)}</span><span>占比 ${w} · <strong class="${directionClass(p.unrealizedPnl)}">${signedMoneyText(p.unrealizedPnl)}</strong></span></div>`;
}).join('')
: '<div class="report-pos-item"><span>当前全额现金防守</span><span>100%</span></div>';
const lastOps = data.lastAutoEvents.map(e => `${e.type === 'BUY'? '买入': '卖出'} ${e.code} ${e.shares.toLocaleString()}股`).join('；') || '持续持仓';
const dayPulse = computeLatestDayPulse(m);
const dayLine = dayPulse ? `最新单日 ${signedMoneyText(dayPulse.dayPnl)} (${formatPct(dayPulse.dayPct)}) · ` : '';
const compoundLine = isNumber(m.totalPnl) && m.totalPnl > 1 ? '已赚利润自动并入本金复利滚存' : '云端 7×24 全自动量化巡航中';

body.innerHTML = `<div class="report-card-preview">
<div class="report-card-top">
<div>
<div class="report-brand">鼎盈 · 全天候复利决策</div>
<div class="report-sub">我的全自动复利成绩单 · ${escapeHtml(data.presetLabel)}</div>
</div>
<span class="pill pill-ok">运行 ${data.daysSpan} 天</span>
</div>
<div class="report-hero-num ${directionClass(m.liveTwrPct)}">${m.returnAvailable? formatPct(m.liveTwrPct): '—'}</div>
<div class="report-hero-cap">${escapeHtml(dayLine)}累计复利收益率（${escapeHtml(data.startDate)} 至 ${escapeHtml(data.asOf)}）</div>
<div class="report-kpi-grid">
<div><span>累计盈亏</span><strong class="${directionClass(m.totalPnl)}">${signedMoneyText(m.totalPnl)}</strong></div>
<div><span>同期沪深300（QFQ）</span><strong>${isNumber(m.benchmarkReturnPct)? formatPct(m.benchmarkReturnPct): '—'}</strong></div>
<div><span>区间收益差</span><strong class="${directionClass(m.excessReturnPct)}">${isNumber(m.excessReturnPct)? formatPct(m.excessReturnPct): '—'}</strong></div>
<div><span>${m.drawdownMethod === 'daily-mtm'? '逐日最大回撤': '最大回撤'}</span><strong>${formatPct(isNumber(m.maxDDPct)? -m.maxDDPct: null, false)}</strong></div>
</div>
<div class="report-section-title">当前自动持仓 · ${escapeHtml(compoundLine)}</div>
<div class="report-pos-list">${holdingsHtml}</div>
<div class="report-footer">最近自动调仓（${escapeHtml(data.lastAutoDate)} · 累计 ${data.autoRebalCount} 次）：${escapeHtml(lastOps)}</div>
</div>`;
const hl = computeAutoReportHighlights(data);
const previewEl = body.querySelector('.report-card-preview');
const footerEl = body.querySelector('.report-footer');
if (previewEl && !body.querySelector('.report-highlights-strip')) {
  const hlEl = document.createElement('div');
  hlEl.className = 'report-highlights-strip';
  hlEl.innerHTML =
    '<span><i class="fa-solid fa-trophy" aria-hidden="true"></i> ' + escapeHtml(hl.beatText) + '</span>' +
    '<span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> ' + escapeHtml(hl.defenseStatus) + ' · 仓位 ' + escapeHtml(hl.deployedPct) + '</span>';
  if (footerEl) previewEl.insertBefore(hlEl, footerEl);
  else previewEl.appendChild(hlEl);
}
modal.hidden = false;
}

function closeAutoReportCard() {
const modal = byId('autoReportModal');
if (modal) modal.hidden = true;
}

async function copyAutoReportText() {
const data = buildAutoReportData();
if (!data) return;
const m = data.metrics;
const lines = [
`【鼎盈 · 我的全自动复利成绩单】`,
`统计区间：${data.startDate} ~ ${data.asOf}（运行 ${data.daysSpan} 天 / 自动调仓 ${data.autoRebalCount} 次）`,
`跟单策略：${data.presetLabel}`,
`累计复利收益：${m.returnAvailable? formatPct(m.liveTwrPct): '—'}`,
isNumber(m.benchmarkReturnPct)? `同期沪深300（QFQ）：${formatPct(m.benchmarkReturnPct)}（区间收益差 ${formatPct(m.excessReturnPct)}）`: null,
`当前总资产：${moneyText(m.totalEquity)}（累计盈亏 ${signedMoneyText(m.totalPnl)}）`,
`最大回撤：${formatPct(isNumber(m.maxDDPct)? -m.maxDDPct: null, false)}`,
`对账亮点：${computeAutoReportHighlights(data).summaryLine}`,
`当前持仓：${m.openPositions.map(p => `${p.code} ${p.name}(${(p.marketValue / m.totalEquity * 100).toFixed(0)}%)`).join(' + ') || '空仓现金'}`
].filter(Boolean).join('\n');
try {
await writeClipboard(lines);
showToast('战报文字已复制到剪贴板！');
} catch {
showToast('浏览器未授予剪贴板权限，请手动复制。', true);
}
}

function downloadAutoReportPng() {
  const data = buildAutoReportData();
  if (!data) return;
  const m = data.metrics;
  const W = 900, H = 1150;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b1220');
  bg.addColorStop(1, '#132038');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer border frame
  ctx.strokeStyle = 'rgba(56,189,248,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('鼎盈 · 全天候复利决策', 64, 96);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(`我的全自动复利成绩单 · ${data.presetLabel} · 运行 ${data.daysSpan} 天`, 64, 132);

  // Hero return
  const retText = m.returnAvailable ? formatPct(m.liveTwrPct) : '—';
  ctx.fillStyle = (m.liveTwrPct || 0) >= 0 ? '#f87171' : '#34d399';
  ctx.font = 'bold 88px -apple-system,"PingFang SC",sans-serif';
  ctx.fillText(retText, 64, 248);
  const dayPulsePng = computeLatestDayPulse(m);
  const pngSubLine = dayPulsePng
    ? `最新单日 ${signedMoneyText(dayPulsePng.dayPnl)} (${formatPct(dayPulsePng.dayPct)}) · 累计自动收益率（${data.startDate} 至 ${data.asOf}）`
    : `累计复利收益率（${data.startDate} 至 ${data.asOf}）`;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '21px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(pngSubLine, 64, 288);

  // 4 KPI boxes
  const boxes = [
    ['累计盈亏', signedMoneyText(m.totalPnl), (m.totalPnl || 0) >= 0 ? '#f87171' : '#34d399'],
    ['同期沪深300（QFQ）', isNumber(m.benchmarkReturnPct) ? formatPct(m.benchmarkReturnPct) : '—', '#fbbf24'],
    ['区间收益差', isNumber(m.excessReturnPct) ? formatPct(m.excessReturnPct) : '—', (m.excessReturnPct || 0) >= 0 ? '#34d399' : '#f87171'],
    [m.drawdownMethod === 'daily-mtm' ? '逐日最大回撤' : '最大回撤', formatPct(isNumber(m.maxDDPct) ? -m.maxDDPct : null, false), '#e2e8f0']
  ];
  boxes.forEach(([kLabel, kVal, kColor], idx) => {
    const col = idx % 2, row = Math.floor(idx / 2);
    const bx = 64 + col * 396, by = 326 + row * 110;
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fillRect(bx, by, 376, 92);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, 376, 92);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '19px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(kLabel, bx + 20, by + 34);
    ctx.fillStyle = kColor;
    ctx.font = 'bold 30px -apple-system,"PingFang SC",sans-serif';
    ctx.fillText(kVal, bx + 20, by + 74);
  });

  // Embedded mini NAV + HS300 chart
  const cx = 64, cy = 576, cw = 772, ch = 220;
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeRect(cx, cy, cw, ch);
  const pts = m.navPoints || [];
  if (pts.length >= 2) {
    const vals = [0];
    pts.forEach(p => {
      if (isNumber(p.nav)) vals.push((p.nav - 1) * 100);
      if (isNumber(p.benchNav)) vals.push((p.benchNav - 1) * 100);
    });
    const minV = Math.min(...vals) - 0.8, maxV = Math.max(...vals) + 0.8;
    const pxAt = i => cx + 24 + (i / (pts.length - 1)) * (cw - 48);
    const pyAt = v => cy + 26 + ((maxV - v) / Math.max(maxV - minV, 1)) * (ch - 52);

    // Benchmark line
    const bPts = pts.map((p, i) => isNumber(p.benchNav) ? [pxAt(i), pyAt((p.benchNav - 1) * 100)] : null).filter(Boolean);
    if (bPts.length >= 2) {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      bPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.restore();
    }
    // Portfolio line
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = pxAt(i), y = pyAt((p.nav - 1) * 100);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  ctx.fillStyle = '#38bdf8'; ctx.font = '16px "PingFang SC",sans-serif'; ctx.fillText('● 我的全自动净值', cx + 18, cy + 24);
  ctx.fillStyle = '#fbbf24'; ctx.fillText('--- 同期沪深300（QFQ）', cx + 180, cy + 24);

  // Holdings & footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('当前自动持仓结构', 64, 846);
  const posList = m.openPositions.slice(0, 3);
  if (posList.length) {
    posList.forEach((p, idx) => {
      const w = m.totalEquity > 0 && isNumber(p.marketValue) ? `${(p.marketValue / m.totalEquity * 100).toFixed(1)}%` : '—';
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '20px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`${p.code} ${p.name}   占比 ${w}   浮盈 ${signedMoneyText(p.unrealizedPnl)}`, 64, 886 + idx * 34);
    });
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('全额现金防守（等待下一调仓信号）', 64, 886);
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
  // Real reconciliation highlights strip (EVO-B2)
  const hlPng = computeAutoReportHighlights(data);
  ctx.fillStyle = 'rgba(56,189,248,0.10)';
  ctx.fillRect(64, 988, 772, 66);
  ctx.strokeStyle = 'rgba(56,189,248,0.34)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(64, 988, 772, 66);
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 19px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('★ 对账亮点：' + hlPng.beatText + '  ·  ' + hlPng.defenseStatus + '  ·  仓位 ' + hlPng.deployedPct, 82, 1028);

  ctx.fillStyle = '#64748b';
  ctx.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(`累计自动执行调仓 ${data.autoRebalCount} 次 · 最近执行 ${data.lastAutoDate} · 历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。`, 64, 1100);

  const link = document.createElement('a');
  link.download = `dingying-report-${data.asOf}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('高清战报图已开始下载！');
}

window.renderLiveSvgChartV2 = renderLiveSvgChartV2;

let currentCalcSubView = 'all';
function setCalcSubView(mode = 'all') {
  const valid = ['all', 'ledger', 'workbench'].includes(mode) ? mode : 'all';
  currentCalcSubView = valid;
  try { sessionStorage.setItem('dingying_calc_subview', valid); } catch {}
  const ledgerWrap = byId('calcViewLedger');
  const wbWrap = byId('calcViewWorkbench');
  if (ledgerWrap) ledgerWrap.hidden = valid === 'workbench';
  if (wbWrap) wbWrap.hidden = valid === 'ledger';
  document.querySelectorAll('#calcSubViewBar .subview-btn').forEach(btn => {
    const active = btn.getAttribute('data-calc-view') === valid;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  if (valid !== 'workbench' && typeof renderMyLiveDashboard === 'function') {
    setTimeout(() => renderMyLiveDashboard(), 40);
  }
}
function ensureCalcSubViewVisible(needed) {
  const isMobile = typeof window !== 'undefined' && (window.DingyingIsPhoneViewport?.() ?? window.innerWidth <= 768);
  if (needed === 'ledger' && currentCalcSubView !== 'ledger') {
    setCalcSubView(isMobile ? 'ledger' : 'all');
  } else if (needed === 'workbench' && currentCalcSubView !== 'workbench') {
    setCalcSubView(isMobile ? 'workbench' : 'all');
  }
}
window.setCalcSubView = setCalcSubView;
window.ensureCalcSubViewVisible = ensureCalcSubViewVisible;
if (typeof window !== 'undefined') {
  try {
    const isMob = window.DingyingIsPhoneViewport?.() ?? window.innerWidth <= 768;
    const savedView = sessionStorage.getItem('dingying_calc_subview');
    const initialView = isMob
      ? (savedView === 'workbench' ? 'workbench' : 'ledger')
      : (savedView && ['all', 'ledger', 'workbench'].includes(savedView) ? savedView : 'all');
    setTimeout(() => setCalcSubView(initialView), 0);
  } catch {}
}
window.openAutoReportCard = openAutoReportCard;
window.closeAutoReportCard = closeAutoReportCard;
window.copyAutoReportText = copyAutoReportText;
window.downloadAutoReportPng = downloadAutoReportPng;
