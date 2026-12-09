// r3: first-screen context, multi-position ledger rebalance integration, and audience-specific ordering.
let summaryDecision = null, marketFetchInFlight = false, accountDifferenceAcknowledged = '';
let ledgerPositionModeActive = false, ledgerPositionOwner = '';

function getActiveLedgerPositionDetails() {
  const owner = getMyLedgerKey();
  if (!ledgerPositionModeActive || !hasVipAccess() || ledgerPositionOwner !== owner) {
    ledgerPositionModeActive = false;
    return null;
  }
  const ledger = loadMyLiveLedger();
  const checked = window.DingyingLedger.validateLedger(ledger);
  if (!checked.ok || !checked.ledger.events.length) {
    ledgerPositionModeActive = false;
    return null;
  }
  const m = computeLivePortfolioMetrics(checked.ledger, liveSpotPrices);
  if (!m.valid) {
    ledgerPositionModeActive = false;
    return null;
  }
  return {
    cash: Math.max(0, Math.round(m.cash * 100) / 100),
    positions: m.openPositions.map(p => ({ code: p.code, shares: p.shares }))
  };
}

function exitLedgerPositionMode() {
  ledgerPositionModeActive = false;
  refreshAccountConsistency();
  recalc();
  showToast('已切回手动单标的算股模式。');
}

function setMarketBusy(busy) {
  marketFetchInFlight = busy;
  document.querySelectorAll('[data-market-refresh]').forEach(button => {
    button.disabled = busy;
    button.setAttribute('aria-busy', String(busy));
    if (button.dataset.summaryRefresh === 'true') button.textContent = busy ? '正在更新…' : '刷新价格';
  });
}

function renderDecisionIntelStrip(decision) {
  const intel = decision?.intelligence;
  const regime = decision?.marketRegime;
  if (!intel) return '';
  const convMap = {
    high: { cls: 'is-high', label: '高置信度' },
    moderate: { cls: 'is-mid', label: '稳健轮动' },
    defensive: { cls: 'is-def', label: '防守护盾' }
  };
  const conv = convMap[intel.conviction] || convMap.moderate;
  const runway = Number.isFinite(Number(intel.runwayPct)) ? Number(intel.runwayPct) : 13;
  const runwayFill = Math.max(8, Math.min(100, Math.round((runway / 13) * 100)));
  const breadthTxt = regime ? `${regime.eligibleCount}/${regime.totalCount}` : '—';
  return `<div class="intel-micro-strip" aria-label="AI 信号体检">
    <span class="intel-chip ${conv.cls}"><i class="fa-solid fa-signal" aria-hidden="true"></i>${conv.label}</span>
    <span class="intel-chip"><i class="fa-solid fa-compass" aria-hidden="true"></i>广度 <b>${escapeHtml(breadthTxt)}</b></span>
    <span class="intel-chip intel-runway" title="距 13% MA30 防追高红线的安全余量"><span>安全余量</span><span class="intel-bar"><i style="width:${runwayFill}%"></i></span><b>+${runway.toFixed(1)}%</b></span>
    <span class="intel-chip ${intel.shieldReady ? 'is-def' : ''}"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i>${intel.shieldReady ? '护盾就绪' : '护盾待命'}</span>
  </div>`;
}

function planSummaryMarkup(decision, message) {
  const preset = window.DingyingCatalog.resolvePreset(byId('stratMode').value, byId('poolType').value);
  const summary = decision?.summary, ready = !!(summary && summary.expiresAt > Date.now());
  const headline = marketFetchInFlight ? '正在为您同步最新盘面价格…' : ready ? decision.headline : '先同步最新价格，再查看本周买卖股数';
  const isConfirmedClose = ready && decision?.context?.signalKind === 'weekly-close-confirmed';
  const state = marketFetchInFlight ? '自动同步中' : ready ? (isConfirmedClose ? '本周收盘已定型' : '盘中实时参考') : preferencesNeedReview ? '参数待确认' : '待同步';
  const explanation = ready
    ? (isConfirmedClose ? '本周收盘趋势已定型，可结合券商实际可用资金核对下单。' : '盘中价格仍在波动，建议周五 14:45–14:56 尾盘定型后再核对下单。')
    : message || '同步最新价格后，输入您的证券账户金额与当前持仓，即可自动算好买卖股数。';
  const details = getActiveLedgerPositionDetails();
  const inputCapital = ready ? Number(decision.capital) : Number(byId('capital').value);
  const select = byId('curHold');
  const currentHold = details
    ? (details.positions.length ? `账本组合(${details.positions.map(p => p.code).join('+')})` : '账本空仓现金')
    : (select.options[select.selectedIndex]?.textContent || '待核对');
  return `<div class="summary-heading"><div><span class="summary-kicker">跟单算股摘要 · ${escapeHtml(preset.label)}${details ? ' · 已联动自动账本' : ''}</span><h2>${escapeHtml(headline)}</h2><p>${escapeHtml(explanation)}</p></div><span class="pill ${ready ? 'pill-top' : 'pill-warn'}">${state}</span></div>${ready ? renderDecisionIntelStrip(decision) : ''}<div class="summary-facts"><div><span>价格更新时间</span><strong>${ready ? escapeHtml(formatBjTime(decision.context.marketAsOf)) : '尚未同步'}</strong></div><div><span>核算总资产</span><strong>${moneyText(inputCapital)}</strong></div><div><span>当前持仓</span><strong>${escapeHtml(currentHold)}</strong></div></div><div class="summary-actions"><button class="btn btn-primary" data-market-refresh data-summary-refresh="true" onclick="fetchLiveMarketData(false)" ${marketFetchInFlight ? 'disabled' : ''}>${marketFetchInFlight ? '正在更新…' : '刷新价格'}</button><button class="btn btn-ghost" data-copy-plan onclick="copyOrderMemo()" ${ready && summary.copyable ? '' : 'disabled'}>复制下单清单</button><button class="btn summary-link" onclick="jumpToCalcStep(event,3)">查看详细买卖股数 ↓</button></div><div class="summary-footnote">${ready ? `盘中自动更新已开启 · 本轮有效至 ${escapeHtml(formatBjTime(summary.expiresAt))}；调整金额或持仓后自动重算。` : '价格就绪前不生成旧清单，避免误下单。'}</div>`;
}

function renderPlanSummary(decision = null, message = '') {
  const box = byId('planSummary');
  if (!box || !window.DingyingCatalog) return;
  summaryDecision = decision;
  box.innerHTML = planSummaryMarkup(decision, message);
  box.classList.toggle('is-ready', !!decision?.summary);
  refreshAccountConsistency();
}

function accountDifferenceState() {
  if (!hasVipAccess()) return null;
  const ledger = loadMyLiveLedger(), m = computeLivePortfolioMetrics(ledger, liveSpotPrices);
  if (!m.valid || !m.hasTrades) return null;
  const codes = m.openPositions.map(p => p.code), input = byId('curHold').value, capital = Number(byId('capital').value);
  const holdingMismatch = codes.length > 1 || (codes.length === 1 ? input !== codes[0] : input !== 'NONE');
  const capitalMismatch = isNumber(m.totalEquity) && Number.isFinite(capital) && Math.abs(capital - m.totalEquity) > 1;
  if (!holdingMismatch && !capitalMismatch && !ledgerPositionModeActive) return null;
  const signature = JSON.stringify([getMyLedgerKey(), planInputs(), safeStorageGet(getMyLedgerKey()), liveSpotStamp, ledgerPositionModeActive]);
  return { m, signature, holdingMismatch, capitalMismatch, input, capital, codes };
}

function refreshAccountConsistency() {
  const box = byId('accountConsistencyNotice');
  if (!box) return;
  if (ledgerPositionModeActive && getActiveLedgerPositionDetails()) {
    const d = getActiveLedgerPositionDetails();
    const desc = d.positions.map(p => `${p.code} ${p.shares.toLocaleString()} 股`).join(' + ') || '空仓';
    box.hidden = false;
    box.innerHTML = `<div><strong>已联动「自动账本持仓」精确算差额</strong><p>当前按账本持仓核算：${escapeHtml(desc)}，可用现金 ${moneyText(d.cash)}（支持多只 ETF 组合自动算出先卖后买股数）。</p></div><div class="account-hint-actions"><button class="btn btn-ghost btn-sm" onclick="openPersonalLedger()">查看账本</button><button class="btn btn-ghost btn-sm" onclick="exitLedgerPositionMode()">切回手动输入</button></div>`;
    return;
  }
  const diff = accountDifferenceState();
  if (!diff || diff.signature === accountDifferenceAcknowledged) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const holdings = diff.m.openPositions.map(p => `${p.code} ${p.shares.toLocaleString()} 股`).join('、') || '无持仓';
  box.hidden = false;
  box.innerHTML = `<div><strong>可一键带入您的自动账本持仓算差额</strong><p>账本当前持有：${escapeHtml(holdings)}；总资产约 ${moneyText(diff.m.totalEquity)}${diff.m.estimated ? '（请先刷新最新价格）' : ''}。${diff.codes.length > 1 ? '检测到多只持仓，一键带入后自动算出每只 ETF 的精确买卖股数。' : '带入后无需手工填金额与持仓，也不会改动您的账本记录。'}</p></div><div class="account-hint-actions"><button class="btn btn-primary btn-sm" onclick="applyLedgerAccountAfterConfirm()">带入账本组合算差额</button><button class="btn btn-ghost btn-sm" onclick="openPersonalLedger()">查看账本</button><button class="btn btn-ghost btn-sm" onclick="acknowledgeAccountDifference()">继续手动填写</button></div>`;
}

function acknowledgeAccountDifference() {
  const state = accountDifferenceState();
  if (state) accountDifferenceAcknowledged = state.signature;
  refreshAccountConsistency();
}

function applyLedgerAccountAfterConfirm() {
  if (!hasVipAccess()) return;
  const m = computeLivePortfolioMetrics(loadMyLiveLedger(), liveSpotPrices);
  if (!m.valid || !isNumber(m.totalEquity) || m.estimated) {
    showToast('请先点击第 1 步「刷新行情」，确保账本持仓拿到最新价格后再带入。', true);
    return;
  }
  try {
    if (m.openPositions.length) {
      window.DingyingPlanning.inspectMarketSnapshot(latestMarketBars, m.openPositions.map(p => p.code), latestMarketMeta);
    }
  } catch {
    showToast('当前持仓标的的价格尚未同步，请先点击「刷新行情」。', true);
    return;
  }
  if (m.totalEquity < 1000 || m.totalEquity > 1e8) {
    showToast('账本总资产超出支持范围（1,000 元 – 1 亿元），请先核对账本流水。', true);
    return;
  }
  const holdSummary = m.openPositions.length
    ? m.openPositions.map(p => `${p.code} (${p.shares.toLocaleString()} 股)`).join(' + ')
    : '空仓现金';
  if (!confirm(`确认按自动账本持仓计算本周买卖差额？\n总资产估算：${moneyText(m.totalEquity)}（可用现金 ${moneyText(m.cash)}）\n当前持仓：${holdSummary}\n价格时间：${liveSpotStamp || '已同步'}\n提示：实际下单前请以券商可用余额与可卖股数为准。`)) return;

  byId('capital').value = m.totalEquity.toFixed(2);
  if (m.openPositions.length === 1) byId('curHold').value = m.openPositions[0].code;
  else if (m.openPositions.length === 0) byId('curHold').value = 'NONE';
  ledgerPositionModeActive = true;
  ledgerPositionOwner = getMyLedgerKey();
  accountDifferenceAcknowledged = '';
  refreshAccountConsistency();
  recalc();
  showToast('已联动账本组合，正在核算精确买卖股数。');
}

function syncAudienceLayout() {
  const vip = hasVipAccess(), overview = byId('tab-overview'), teaser = byId('vipTeaserBanner'), calendar = byId('overviewCalBanner');
  if (!overview || !teaser || !calendar) return;
  document.body.classList.toggle('audience-vip', vip);
  teaser.hidden = vip;
  const title = byId('overviewNextTitle'), primary = byId('overviewPrimaryAction'), secondary = byId('overviewSecondaryAction');
  if (title) title.textContent = vip ? '您的自动复利账本运行中，随时查看最新收益。' : '顺风抓紧主升浪，逆风守住钱袋子。';
  if (primary) {
    primary.textContent = vip ? '进入我的自动账本 →' : '查看 VIP 权益与开通方式 →';
    primary.onclick = vip ? () => switchTab('calc') : () => { switchTab('account'); byId('membershipInfo')?.scrollIntoView({ behavior: 'smooth' }); };
  }
  if (secondary) {
    secondary.textContent = vip ? '券商跟单算股' : '查看 6 年牛熊成绩单';
    secondary.onclick = vip ? () => { switchTab('calc'); if (typeof window.setCalcSubView === 'function') window.setCalcSubView('workbench'); } : () => switchTab('tdx');
  }
}

function updateEmptyPublicPresentation(metrics) {
  const card = byId('publicLedgerCard');
  if (!card) return;
  const compact = !hasVipAccess() && metrics?.valid && !metrics.hasTrades;
  card.classList.toggle('is-empty-public', !!compact);
}

function initWorkspaceR2() {
  initLedgerWorkbenchUi();
  document.querySelectorAll('.field').forEach(field => {
    const label = field.querySelector('label'), input = field.querySelector('input:not([type=checkbox]),select');
    if (label && input?.id && !label.htmlFor) label.htmlFor = input.id;
  });
}
// === RELEASE 2026-12-09.43: CITIC FUTURES NET SHORT PRIMARY + 4-INDEX SENTIMENT GAUGE (DUAL-END) ===
(function initInstitutionalMacroRadar() {
  let radarData = null;
  let radarFetching = false;
  let activeSubTab = 'cffex';

  function getApiBase() {
    try {
      if (typeof AUTH_API_BASE === 'string' && AUTH_API_BASE.startsWith('http')) {
        return AUTH_API_BASE.replace(/\/+$/, '');
      }
    } catch (_) {}
    return 'https://api.dingying.ccwu.cc';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildDualChartSvg(history, mode) {
    const pts = (history || []).filter(r => mode === 'cffex' ? ((r.cn != null || r.ns != null) && r.sh != null) : (mode === 'sent' ? (Array.isArray(r.st) && r.st.length === 4) : (r.erp != null)));
    if (pts.length < 2) {
      return '<div style="padding:26px 0;text-align:center;color:#7d8898;font-size:12px;">暂无足够历史数据</div>';
    }
    const W = 880, H = 205, PL = 46, PR = 46, PT = 16, PB = 26;
    const cw = W - PL - PR, ch = H - PT - PB;
    const xAt = i => PL + (i / (pts.length - 1)) * cw;

    if (mode === 'cffex') {
      const hasCitic = pts.some(p => p.cn != null);
      const cnVals = pts.map(p => Number(hasCitic ? (p.cn ?? p.ns) : p.ns) / 10000);
      const nsVals = pts.map(p => Number(p.ns) / 10000);
      const shVals = pts.map(p => Number(p.sh));
      const allShort = hasCitic ? [...cnVals, ...nsVals] : cnVals;
      const nsMin = Math.floor(Math.min(...allShort) * 10 - 3) / 10;
      const nsMax = Math.ceil(Math.max(...allShort) * 10 + 3) / 10;
      const shMin = Math.floor(Math.min(...shVals) / 50) * 50 - 30;
      const shMax = Math.ceil(Math.max(...shVals) / 50) * 50 + 30;
      const yNs = v => PT + ch - ((v - nsMin) / Math.max(0.1, nsMax - nsMin)) * ch;
      const ySh = v => PT + ch - ((v - shMin) / Math.max(1, shMax - shMin)) * ch;

      const cnPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yNs(cnVals[i]).toFixed(1)}`).join(' ');
      const areaPath = `${cnPath} L${xAt(pts.length - 1).toFixed(1)},${(PT + ch).toFixed(1)} L${xAt(0).toFixed(1)},${(PT + ch).toFixed(1)} Z`;
      const top20Path = hasCitic ? pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yNs(nsVals[i]).toFixed(1)}`).join(' ') : '';
      const shPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${ySh(shVals[i]).toFixed(1)}`).join(' ');

      const gridLines = [0, 0.33, 0.66, 1].map(t => {
        const y = PT + ch * (1 - t);
        const lv = (nsMin + (nsMax - nsMin) * t).toFixed(1);
        const rv = Math.round(shMin + (shMax - shMin) * t);
        return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,4"/>
          <text x="${PL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#c9ae78" font-size="10">${lv}万</text>
          <text x="${W - PR + 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" fill="#8b95a5" font-size="10">${rv}</text>`;
      }).join('');

      const xLabels = [0, Math.floor(pts.length / 3), Math.floor(pts.length * 2 / 3), pts.length - 1].map(idx =>
        `<text x="${xAt(idx).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#7d8898" font-size="10">${pts[idx].d.slice(2)}</text>`
      ).join('');

      const hitRects = pts.map((p, i) => {
        const x = xAt(i), w = cw / pts.length;
        return `<rect class="mr-hit" x="${(x - w / 2).toFixed(1)}" y="${PT}" width="${Math.max(4, w).toFixed(1)}" height="${ch}" fill="transparent" data-idx="${i}"/>`;
      }).join('');

      return `<svg class="mr-svg" viewBox="0 0 ${W} ${H}" data-mode="cffex">
        <defs>
          <linearGradient id="mrNsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(217,179,108,0.30)"/>
            <stop offset="100%" stop-color="rgba(217,179,108,0.01)"/>
          </linearGradient>
        </defs>
        ${gridLines}${xLabels}
        <path d="${areaPath}" fill="url(#mrNsGrad)"/>
        ${top20Path ? `<path d="${top20Path}" fill="none" stroke="rgba(217,179,108,0.42)" stroke-width="1.2" stroke-dasharray="4,3"/>` : ''}
        <path d="${cnPath}" fill="none" stroke="#e6c687" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="${shPath}" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-linejoin="round" opacity="0.86"/>
        <circle cx="${xAt(pts.length - 1).toFixed(1)}" cy="${yNs(cnVals[pts.length - 1]).toFixed(1)}" r="3.5" fill="#e6c687" stroke="#0b0d12" stroke-width="1.5"/>
        <line id="mrCrossX" x1="0" y1="${PT}" x2="0" y2="${PT + ch}" stroke="rgba(230,198,135,0.45)" stroke-dasharray="3,3" style="display:none;"/>
        ${hitRects}
      </svg>`;
    }

    if (mode === 'sent') {
      const yS = v => PT + ch - (Math.max(0, Math.min(100, Number(v))) / 100) * ch;
      const colors = ['#e6c687', '#e2e8f0', '#34d399', '#f87171'];
      const paths = [0, 1, 2, 3].map(ci => {
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yS(p.st[ci]).toFixed(1)}`).join(' ');
        return `<path d="${d}" fill="none" stroke="${colors[ci]}" stroke-width="${ci === 0 ? 2 : 1.6}" stroke-linejoin="round" opacity="${ci === 1 ? 0.9 : 0.95}"/>`;
      }).join('');
      const gridLines = [0, 25, 50, 75, 100].map(v => {
        const y = yS(v);
        return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.055)" stroke-dasharray="3,4"/>
          <text x="${PL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#8b95a5" font-size="10">${v}</text>`;
      }).join('');
      const yIce = yS(15).toFixed(1), yHot = yS(93).toFixed(1);
      const xLabels = [0, Math.floor(pts.length / 3), Math.floor(pts.length * 2 / 3), pts.length - 1].map(idx =>
        `<text x="${xAt(idx).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#7d8898" font-size="10">${pts[idx].d.slice(2)}</text>`
      ).join('');
      const hitRects = pts.map((p, i) => {
        const x = xAt(i), w = cw / pts.length;
        return `<rect class="mr-hit" x="${(x - w / 2).toFixed(1)}" y="${PT}" width="${Math.max(4, w).toFixed(1)}" height="${ch}" fill="transparent" data-idx="${i}"/>`;
      }).join('');
      return `<svg class="mr-svg" viewBox="0 0 ${W} ${H}" data-mode="sent">
        ${gridLines}${xLabels}
        <line x1="${PL}" y1="${yHot}" x2="${W - PR}" y2="${yHot}" stroke="rgba(52,211,153,0.75)" stroke-width="1.3" stroke-dasharray="5,3"/>
        <text x="${W - PR + 5}" y="${(Number(yHot) + 3.5).toFixed(1)}" fill="#34d399" font-size="9.5">93 过热</text>
        <line x1="${PL}" y1="${yIce}" x2="${W - PR}" y2="${yIce}" stroke="rgba(52,211,153,0.75)" stroke-width="1.3" stroke-dasharray="5,3"/>
        <text x="${W - PR + 5}" y="${(Number(yIce) + 3.5).toFixed(1)}" fill="#34d399" font-size="9.5">15 冰点</text>
        ${paths}
        <line id="mrCrossX" x1="0" y1="${PT}" x2="0" y2="${PT + ch}" stroke="rgba(230,198,135,0.45)" stroke-dasharray="3,3" style="display:none;"/>
        ${hitRects}
      </svg>`;
    }

    // ERP ±2σ chart
    const erpVals = pts.map(p => Number(p.erp));
    const upVals = pts.map(p => p.eu != null ? Number(p.eu) : Number(p.erp));
    const loVals = pts.map(p => p.el != null ? Number(p.el) : Number(p.erp));
    const mnVals = pts.map(p => p.em != null ? Number(p.em) : Number(p.erp));
    const vMin = Math.floor((Math.min(...erpVals, ...loVals) - 0.3) * 10) / 10;
    const vMax = Math.ceil((Math.max(...erpVals, ...upVals) + 0.3) * 10) / 10;
    const yV = v => PT + ch - ((v - vMin) / Math.max(0.2, vMax - vMin)) * ch;

    const bandPath =
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yV(upVals[i]).toFixed(1)}`).join(' ') + ' ' +
      pts.slice().reverse().map((p, ri) => {
        const i = pts.length - 1 - ri;
        return `L${xAt(i).toFixed(1)},${yV(loVals[i]).toFixed(1)}`;
      }).join(' ') + ' Z';
    const upPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yV(upVals[i]).toFixed(1)}`).join(' ');
    const loPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yV(loVals[i]).toFixed(1)}`).join(' ');
    const mnPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yV(mnVals[i]).toFixed(1)}`).join(' ');
    const erpPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yV(erpVals[i]).toFixed(1)}`).join(' ');

    const gridLines = [0, 0.33, 0.66, 1].map(t => {
      const y = PT + ch * (1 - t);
      const lv = (vMin + (vMax - vMin) * t).toFixed(1);
      return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,4"/>
        <text x="${PL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="10">${lv}%</text>`;
    }).join('');
    const xLabels = [0, Math.floor(pts.length / 3), Math.floor(pts.length * 2 / 3), pts.length - 1].map(idx =>
      `<text x="${xAt(idx).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#7d8898" font-size="10">${pts[idx].d.slice(2)}</text>`
    ).join('');
    const hitRects = pts.map((p, i) => {
      const x = xAt(i), w = cw / pts.length;
      return `<rect class="mr-hit" x="${(x - w / 2).toFixed(1)}" y="${PT}" width="${Math.max(4, w).toFixed(1)}" height="${ch}" fill="transparent" data-idx="${i}"/>`;
    }).join('');

    return `<svg class="mr-svg" viewBox="0 0 ${W} ${H}" data-mode="erp">
      ${gridLines}${xLabels}
      <path d="${bandPath}" fill="rgba(255,255,255,0.035)"/>
      <path d="${upPath}" fill="none" stroke="rgba(52,211,153,0.55)" stroke-width="1.2" stroke-dasharray="4,3"/>
      <path d="${loPath}" fill="none" stroke="rgba(248,113,113,0.55)" stroke-width="1.2" stroke-dasharray="4,3"/>
      <path d="${mnPath}" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="1.1" stroke-dasharray="2,3"/>
      <path d="${erpPath}" fill="none" stroke="#e6c687" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="${xAt(pts.length - 1).toFixed(1)}" cy="${yV(erpVals[pts.length - 1]).toFixed(1)}" r="3.5" fill="#e6c687" stroke="#0b0d12" stroke-width="1.5"/>
      <line id="mrCrossX" x1="0" y1="${PT}" x2="0" y2="${PT + ch}" stroke="rgba(230,198,135,0.45)" stroke-dasharray="3,3" style="display:none;"/>
      ${hitRects}
    </svg>`;
  }

  function renderBroadPanel(latest) {
    const map = latest?.broadEtfs || {};
    const list = Object.entries(map)
      .map(([code, v]) => ({ code, name: v.name || code, yi: Number(v.turnover_yi) || 0, vr: Number(v.vol_ratio) || 1 }))
      .sort((a, b) => b.yi - a.yi);
    const maxYi = Math.max(120, ...list.map(x => x.yi));
    const cards = list.map(item => {
      const surge = item.yi >= 100 || item.vr >= 2.2;
      const pct = Math.min(100, Math.round((item.yi / maxYi) * 100));
      return `<div class="mr-broad-item${surge ? ' is-surge' : ''}">
        <div class="mr-broad-top">
          <span class="mr-broad-name">${escHtml(item.name)} <span style="color:#7d8898;font-weight:400;">${escHtml(item.code)}</span></span>
          <span class="mr-broad-num">${item.yi.toFixed(2)} 亿 <span style="color:${item.vr >= 1.8 ? '#e6c687' : '#8b95a5'};font-weight:500;">· 量比 ${item.vr.toFixed(2)}x</span></span>
        </div>
        <div class="mr-broad-track"><div class="mr-broad-fill" style="width:${pct}%"></div></div>
      </div>`;
    }).join('');
    const pcr = latest?.pcrValue != null ? Number(latest.pcrValue).toFixed(3) : '--';
    return `<div class="mr-broad-list">${cards || '<div style="color:#7d8898;font-size:12px;">暂无宽基明细</div>'}</div>
      <div class="mr-pcr-strip">
        <span><strong style="color:#f8fafc;">沪深300 ETF 期权持仓 PCR：</strong><strong style="color:#e6c687;">${pcr}</strong>（${escHtml(latest?.pcrLabel || '中性平衡')}）</span>
        <span style="color:#8b95a5;">参考阈值：≤0.65 情绪偏乐观 · ≥1.00 恐慌对冲升温</span>
      </div>`;
  }

  function bindChartHover(card, history, mode) {
    const svg = card.querySelector('svg.mr-svg');
    const tip = card.querySelector('.mr-tip');
    if (!svg || !tip) return;
    const pts = (history || []).filter(r => mode === 'cffex' ? ((r.cn != null || r.ns != null) && r.sh != null) : (mode === 'sent' ? (Array.isArray(r.st) && r.st.length === 4) : (r.erp != null)));
    const cross = svg.querySelector('#mrCrossX');
    const showIdx = idx => {
      const p = pts[idx];
      if (!p) return;
      if (cross) {
        const x = 46 + (idx / Math.max(1, pts.length - 1)) * (880 - 92);
        cross.setAttribute('x1', x.toFixed(1));
        cross.setAttribute('x2', x.toFixed(1));
        cross.style.display = '';
      }
      if (mode === 'cffex') {
        const cSign = Number(p.cd) > 0 ? '+' : '';
        const nSign = Number(p.nd) > 0 ? '+' : '';
        tip.innerHTML = `<div style="color:#e6c687;font-weight:700;">${escHtml(p.d)}</div>
          ${p.cn != null ? `<div>中信期货净空：<strong>${(Number(p.cn) / 10000).toFixed(2)} 万手</strong>（${cSign}${Number(p.cd || 0).toLocaleString('en-US')}手）</div>` : ''}
          <div>前20合计净空：<strong>${(Number(p.ns) / 10000).toFixed(2)} 万手</strong>（${nSign}${Number(p.nd || 0).toLocaleString('en-US')}手）</div>
          <div>上证指数：<strong>${Number(p.sh).toFixed(1)}</strong></div>`;
      } else if (mode === 'sent') {
        const avg = ((p.st[0] + p.st[1] + p.st[2] + p.st[3]) / 4).toFixed(1);
        tip.innerHTML = `<div style="color:#e6c687;font-weight:700;">${escHtml(p.d)} · 均值 ${avg}</div>
          <div>上证50 <strong>${p.st[0]}</strong> · 沪深300 <strong>${p.st[1]}</strong></div>
          <div>中证500 <strong>${p.st[2]}</strong> · 中证1000 <strong>${p.st[3]}</strong></div>`;
      } else {
        tip.innerHTML = `<div style="color:#e6c687;font-weight:700;">${escHtml(p.d)}</div>
          <div>股债利差 ERP：<strong>${Number(p.erp).toFixed(2)}%</strong>（2.5年分位 ${p.ep != null ? Number(p.ep).toFixed(1) + '%' : '--'}）</div>
          <div>±2σ 轨道：${p.el != null ? Number(p.el).toFixed(2) + '%' : '--'} ~ ${p.eu != null ? Number(p.eu).toFixed(2) + '%' : '--'}</div>`;
      }
      tip.classList.add('show');
    };
    svg.querySelectorAll('.mr-hit').forEach(rect => {
      rect.addEventListener('mouseenter', () => showIdx(Number(rect.dataset.idx)));
      rect.addEventListener('click', () => showIdx(Number(rect.dataset.idx)));
    });
    svg.addEventListener('mouseleave', () => {
      tip.classList.remove('show');
      if (cross) cross.style.display = 'none';
    });
  }

  function renderMacroRadarCard() {
    const host = document.getElementById('marketIntelHost');
    if (!host || !radarData || radarData.empty || !radarData.latest) return;

    let card = document.getElementById('macroRadarCard');
    if (!card) {
      card = document.createElement('section');
      card.id = 'macroRadarCard';
      card.className = 'mr-card';
      card.setAttribute('aria-label', '机构资金与宏观风向');
    }
    const radarCard = host.querySelector('.intel-radar-card');
    if (radarCard && radarCard.nextSibling !== card) {
      radarCard.insertAdjacentElement('afterend', card);
    } else if (!card.parentElement) {
      host.appendChild(card);
    }

    const L = radarData.latest;
    const S = radarData.stats || {};
    const hasCitic = L.citicNetShortWan != null;
    const cDelta = Number(hasCitic ? L.citicDelta : L.cffexDelta) || 0;
    const deltaCls = cDelta > 0 ? 'is-up' : (cDelta < 0 ? 'is-dn' : 'is-neu');
    const deltaTxt = `${cDelta > 0 ? '+' : ''}${cDelta.toLocaleString('en-US')} 手`;
    const det = (hasCitic ? L.citicDetail : L.cffexDetail) || {};
    const detChips = ['IF', 'IH', 'IC', 'IM']
      .filter(k => det[k] != null)
      .map(k => `<span class="mr-mini-chip">${k} ${(Number(det[k]) / 10000).toFixed(2)}万</span>`)
      .join('');

    const stageBar = activeSubTab === 'cffex'
      ? `<div class="mr-legend">
          <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>中信期货（中信证券）净空单</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:rgba(217,179,108,0.45)"></span>前20合计对照</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#cbd5e1"></span>上证指数</span>
        </div>
        <span>中信近1年极值：谷 ${S.citicMin != null ? (S.citicMin / 10000).toFixed(2) : '--'}万（${escHtml((S.citicMinDate || '').slice(5))}） · 峰 ${S.citicMax != null ? (S.citicMax / 10000).toFixed(2) : '--'}万（${escHtml((S.citicMaxDate || '').slice(5))}）</span>`
      : (activeSubTab === 'erp'
        ? `<div class="mr-legend">
            <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>沪深300 股债利差 ERP</span>
            <span class="mr-legend-item"><span class="mr-dot" style="background:#34d399"></span>+2σ 机会轨 (${L.erpUpper2s ?? '--'}%)</span>
            <span class="mr-legend-item"><span class="mr-dot" style="background:#f87171"></span>-2σ 警惕轨 (${L.erpLower2s ?? '--'}%)</span>
          </div>
          <span>2.5年均值 ${L.erpMean25y ?? '--'}% · 当前分位 ${L.erpPctile ?? '--'}%</span>`
        : (activeSubTab === 'sent'
          ? `<div class="mr-legend">
              <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>上证50</span>
              <span class="mr-legend-item"><span class="mr-dot" style="background:#e2e8f0"></span>沪深300</span>
              <span class="mr-legend-item"><span class="mr-dot" style="background:#34d399"></span>中证500</span>
              <span class="mr-legend-item"><span class="mr-dot" style="background:#f87171"></span>中证1000</span>
            </div>
            <span>警戒轨：≤15 冰点修复 · ≥93 过热警惕（日线四因子合成）</span>`
          : `<span>6 只核心宽基单日成交额与 20 日量比（单日破百亿或量比 ≥2.2x 高亮）</span><span>${escHtml(L.surgeAlert || '')}</span>`));

    const s4 = L.sentiment4 || null;
    const sentStrip = activeSubTab === 'sent' && s4
      ? `<div class="mr-sent-strip">${[
          ['上证50', s4.sz50, '#e6c687'],
          ['沪深300', s4.hs300, '#e2e8f0'],
          ['中证500', s4.zz500, '#34d399'],
          ['中证1000', s4.zz1000, '#f87171']
        ].map(([nm, v, clr]) => {
          const cls = Number(v) <= 15 ? ' is-ice' : (Number(v) >= 93 ? ' is-hot' : '');
          return `<div class="mr-sent-tile"><span class="mr-sent-name"><span class="mr-dot" style="background:${clr}"></span>${nm}</span><span class="mr-sent-num${cls}">${Number(v).toFixed(1)}</span></div>`;
        }).join('')}</div>`
      : '';
    const stageBody = activeSubTab === 'broad'
      ? renderBroadPanel(L)
      : `<div class="mr-svg-wrap">${buildDualChartSvg(radarData.history, activeSubTab)}<div class="mr-tip"></div></div>${sentStrip}`;

    card.innerHTML = `
      <div class="mr-head">
        <div class="mr-title-wrap">
          <span class="mr-icon-well"><i class="fa-solid fa-compass-drafting" aria-hidden="true"></i></span>
          <div>
            <div class="mr-title">机构资金与宏观风向 <span class="mr-badge-ref">纯投研参考 · 不干预 v4a</span></div>
            <div class="mr-sub">中信期货（中信证券）净空单 · 沪深300 股债利差 ERP · 6只宽基托底与期权 PCR · 四大指数情绪</div>
          </div>
        </div>
        <div class="mr-controls">
          <span class="mr-date-pill">${escHtml(L.tradeDate)} 收盘</span>
          <div class="mr-tabs" role="tablist">
            <button type="button" class="mr-tab${activeSubTab === 'cffex' ? ' active' : ''}" data-mr-tab="cffex">中信净空单</button>
            <button type="button" class="mr-tab${activeSubTab === 'erp' ? ' active' : ''}" data-mr-tab="erp">股债利差 ERP</button>
            <button type="button" class="mr-tab${activeSubTab === 'broad' ? ' active' : ''}" data-mr-tab="broad">宽基与 PCR</button>
            <button type="button" class="mr-tab${activeSubTab === 'sent' ? ' active' : ''}" data-mr-tab="sent">四大指数情绪</button>
          </div>
        </div>
      </div>
      <div class="mr-kpi-grid">
        <div class="mr-kpi is-accent">
          <div class="mr-kpi-label"><span>中信期货净空单</span><span>${L.citicSharePct != null ? '占前20 ' + L.citicSharePct + '%' : 'IF+IH+IC+IM'}</span></div>
          <div class="mr-kpi-val">${hasCitic ? L.citicNetShortWan.toFixed(2) + ' 万手' : (L.cffexNetShortWan != null ? L.cffexNetShortWan.toFixed(2) + ' 万手' : '--')} <span class="mr-kpi-delta ${deltaCls}">${deltaTxt}</span></div>
          <div class="mr-chip-row">${detChips || '<span class="mr-mini-chip">全合约汇总</span>'}</div>
          ${hasCitic && L.cffexNetShortWan != null ? `<div class="mr-kpi-meta">前20合计 ${L.cffexNetShortWan.toFixed(2)} 万手（日变动 ${Number(L.cffexDelta) > 0 ? '+' : ''}${Number(L.cffexDelta || 0).toLocaleString('en-US')}手）</div>` : ''}
        </div>
        <div class="mr-kpi">
          <div class="mr-kpi-label"><span>沪深300 股债利差 ERP</span><span style="color:#e6c687;">${escHtml(L.erpRegime || '')}</span></div>
          <div class="mr-kpi-val">${L.erpPct != null ? Number(L.erpPct).toFixed(2) + '%' : '--'} <span class="mr-kpi-delta is-neu">分位 ${L.erpPctile != null ? Number(L.erpPctile).toFixed(1) + '%' : '--'}</span></div>
          <div class="mr-kpi-meta">PE-TTM ${L.hs300Pe ?? '--'} · 10Y国债 ${L.cn10yYield ?? '--'}% · 2.5年 ±2σ（${L.erpLower2s ?? '--'}%~${L.erpUpper2s ?? '--'}%）</div>
        </div>
        <div class="mr-kpi">
          <div class="mr-kpi-label"><span>6只宽基成交 & 300期权PCR</span><span>${Number(L.broadEtfSurgeCount) > 0 ? L.broadEtfSurgeCount + ' 只放量' : '成交平稳'}</span></div>
          <div class="mr-kpi-val">${L.broadEtfTurnoverYi != null ? Number(L.broadEtfTurnoverYi).toFixed(1) + ' 亿' : '--'} <span class="mr-kpi-delta is-neu">PCR ${L.pcrValue != null ? Number(L.pcrValue).toFixed(3) : '--'}</span></div>
          <div class="mr-kpi-meta">${escHtml(L.surgeAlert || '')} · 期权情绪：${escHtml(L.pcrLabel || '--')}</div>
        </div>
        <div class="mr-kpi">
          <div class="mr-kpi-label"><span>四大宽基情绪温度</span><span style="color:#e6c687;">${escHtml(s4 ? s4.regime : '同步中')}</span></div>
          <div class="mr-kpi-val">${s4 && s4.avg != null ? Number(s4.avg).toFixed(1) : '--'} <span class="mr-kpi-delta is-neu">0–100 轨</span></div>
          <div class="mr-chip-row">${s4 ? `<span class="mr-mini-chip">50·${s4.sz50}</span><span class="mr-mini-chip">300·${s4.hs300}</span><span class="mr-mini-chip">500·${s4.zz500}</span><span class="mr-mini-chip">1000·${s4.zz1000}</span>` : '<span class="mr-mini-chip">≤15冰点 · ≥93过热</span>'}</div>
        </div>
      </div>
      <div class="mr-stage">
        <div class="mr-stage-bar">${stageBar}</div>
        ${stageBody}
      </div>
      <div class="mr-foot">
        <span><i class="fa-solid fa-shield-halved" style="color:#c9ae78;margin-right:5px;" aria-hidden="true"></i>${escHtml(radarData.backtestAudit?.summary || '纯机构投研参考层，不干扰周五自动轮动。')}</span>
      </div>
    `;

    card.querySelectorAll('[data-mr-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-mr-tab');
        if (next && next !== activeSubTab) {
          activeSubTab = next;
          renderMacroRadarCard();
        }
      });
    });
    if (activeSubTab !== 'broad') {
      bindChartHover(card, radarData.history, activeSubTab);
    }
  }

  async function loadMacroRadarData() {
    if (radarFetching || radarData) {
      if (radarData) renderMacroRadarCard();
      return;
    }
    radarFetching = true;
    try {
      const res = await fetch(`${getApiBase()}/api/macro-radar`, { cache: 'default' });
      if (res.ok) {
        const j = await res.json();
        if (j && j.ok && !j.empty) {
          radarData = j;
          renderMacroRadarCard();
        }
      }
    } catch (_) {
    } finally {
      radarFetching = false;
    }
  }

  function observeMarketIntelHost() {
    const host = document.getElementById('marketIntelHost');
    if (!host) return;
    const obs = new MutationObserver(() => {
      if (radarData && !document.getElementById('macroRadarCard') && host.querySelector('.intel-radar-card')) {
        renderMacroRadarCard();
      }
    });
    obs.observe(host, { childList: true });
    loadMacroRadarData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(observeMarketIntelHost, 300), { once: true });
  } else {
    setTimeout(observeMarketIntelHost, 300);
  }
  window.addEventListener('hashchange', () => setTimeout(loadMacroRadarData, 250));
})();
