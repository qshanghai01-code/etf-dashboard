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
  showToast('已切回手动单标的估算模式。');
}

function setMarketBusy(busy) {
  marketFetchInFlight = busy;
  document.querySelectorAll('[data-market-refresh]').forEach(button => {
    button.disabled = busy;
    button.setAttribute('aria-busy', String(busy));
    if (button.dataset.summaryRefresh === 'true') button.textContent = busy ? '正在更新…' : '刷新行情';
  });
}

function planSummaryMarkup(decision, message) {
  const preset = window.DingyingCatalog.resolvePreset(byId('stratMode').value, byId('poolType').value);
  const summary = decision?.summary, ready = !!(summary && summary.expiresAt > Date.now());
  const headline = marketFetchInFlight ? '正在自动同步最新行情与参考…' : ready ? decision.headline : '先核对数据，再查看当前参考';
  const isConfirmedClose = ready && decision?.context?.signalKind === 'weekly-close-confirmed';
  const state = marketFetchInFlight ? '自动更新中' : ready ? (isConfirmedClose ? '周收盘定格参考' : '盘中观察参考') : preferencesNeedReview ? '参数待确认' : '待核对';
  const explanation = ready
    ? (isConfirmedClose ? '基于本周最后交易日收盘行情生成；请结合券商实际可用资金确认。' : '当前为实时观察参考；如需当日场内换仓，建议在 14:45–14:56 收盘前核对。')
    : message || '刷新行情，并核对账户总资产、持仓与费用。';
  const details = getActiveLedgerPositionDetails();
  const inputCapital = ready ? Number(decision.capital) : Number(byId('capital').value);
  const select = byId('curHold');
  const currentHold = details
    ? (details.positions.length ? `账本组合(${details.positions.map(p => p.code).join('+')})` : '账本空仓现金')
    : (select.options[select.selectedIndex]?.textContent || '待核对');
  return `<div class="summary-heading"><div><span class="summary-kicker">当前工作台 · ${escapeHtml(preset.label)}${details ? ' · 已联动实盘账本' : ''}</span><h2>${escapeHtml(headline)}</h2><p>${escapeHtml(explanation)}</p></div><span class="pill ${ready ? 'pill-top' : 'pill-warn'}">${state}</span></div><div class="summary-facts"><div><span>行情时点</span><strong>${ready ? escapeHtml(formatBjTime(decision.context.marketAsOf)) : '尚未通过核对'}</strong></div><div><span>核算总资产</span><strong>${moneyText(inputCapital)}</strong></div><div><span>核算持仓来源</span><strong>${escapeHtml(currentHold)}</strong></div></div><div class="summary-actions"><button class="btn btn-primary" data-market-refresh data-summary-refresh="true" onclick="fetchLiveMarketData(false)" ${marketFetchInFlight ? 'disabled' : ''}>${marketFetchInFlight ? '正在更新…' : '刷新行情'}</button><button class="btn btn-ghost" data-copy-plan onclick="copyOrderMemo()" ${ready && summary.copyable ? '' : 'disabled'}>复制参考摘要</button><button class="btn summary-link" onclick="jumpToCalcStep(event,3)">查看价格、数量和核对说明 ↓</button></div><div class="summary-footnote">${ready ? `自动更新已开启 · 有效至 ${escapeHtml(formatBjTime(summary.expiresAt))}；修改参数后立即重算。` : '未就绪时不复制旧参考，也不记录模拟成交。'}</div>`;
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
    box.innerHTML = `<div><strong>已启用「实盘账本组合」精确差额调仓核算</strong><p>当前按账本记录核算：${escapeHtml(desc)}，可用现金 ${moneyText(d.cash)}（支持风控版双持仓与多标的加减仓差额计算）。</p></div><div class="account-hint-actions"><button class="btn btn-ghost btn-sm" onclick="openPersonalLedger()">查看账本</button><button class="btn btn-ghost btn-sm" onclick="exitLedgerPositionMode()">切回手动单标的输入</button></div>`;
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
  box.innerHTML = `<div><strong>计划输入与实盘账本不同，可一键联动差额调仓</strong><p>账本记录：${escapeHtml(holdings)}；总资产估值 ${moneyText(diff.m.totalEquity)}${diff.m.estimated ? '（请先刷新行情获取最新估值）' : ''}。${diff.codes.length > 1 ? '检测到多标的持仓，带入账本后可直接计算各标的买卖差额股数。' : '两者可能对应不同账户或时点，不会未经确认自动覆盖。'}</p></div><div class="account-hint-actions"><button class="btn btn-primary btn-sm" onclick="applyLedgerAccountAfterConfirm()">带入账本组合算差额</button><button class="btn btn-ghost btn-sm" onclick="openPersonalLedger()">查看账本</button><button class="btn btn-ghost btn-sm" onclick="acknowledgeAccountDifference()">本次继续手动填写</button></div>`;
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
    showToast('请先点击第 1 步「刷新行情」，确保账本持仓有最新盘口价格后再带入。', true);
    return;
  }
  try {
    if (m.openPositions.length) {
      window.DingyingPlanning.inspectMarketSnapshot(latestMarketBars, m.openPositions.map(p => p.code), latestMarketMeta);
    }
  } catch {
    showToast('当前持仓标的的行情尚未就绪，请先点击「刷新行情」。', true);
    return;
  }
  if (m.totalEquity < 1000 || m.totalEquity > 1e8) {
    showToast('账本总资产超出支持范围（1,000 元 – 1 亿元），请先核对账本流水。', true);
    return;
  }
  const holdSummary = m.openPositions.length
    ? m.openPositions.map(p => `${p.code} (${p.shares.toLocaleString()} 股)`).join(' + ')
    : '空仓现金';
  if (!confirm(`确认按实盘账本组合计算本周调仓差额？\n总资产估算：${moneyText(m.totalEquity)}（可用现金 ${moneyText(m.cash)}）\n当前持仓：${holdSummary}\n行情时点：${liveSpotStamp || '已就绪'}\n提示：下单前仍请核对券商实际可卖股数与可用资金。`)) return;

  byId('capital').value = m.totalEquity.toFixed(2);
  if (m.openPositions.length === 1) byId('curHold').value = m.openPositions[0].code;
  else if (m.openPositions.length === 0) byId('curHold').value = 'NONE';
  ledgerPositionModeActive = true;
  ledgerPositionOwner = getMyLedgerKey();
  accountDifferenceAcknowledged = '';
  refreshAccountConsistency();
  recalc();
  showToast('已启用账本组合差额核算，正在生成精确买卖股数。');
}

function syncAudienceLayout() {
  const vip = hasVipAccess(), overview = byId('tab-overview'), teaser = byId('vipTeaserBanner'), calendar = byId('overviewCalBanner');
  if (!overview || !teaser || !calendar) return;
  document.body.classList.toggle('audience-vip', vip);
  teaser.hidden = vip;
  if (!vip) overview.insertBefore(teaser, calendar);
  const title = byId('overviewNextTitle'), primary = byId('overviewPrimaryAction'), secondary = byId('overviewSecondaryAction');
  if (title) title.textContent = vip ? '全自动量化引擎运行中，随时检阅复利增长。' : '设定初始本金，让量化引擎自动替你轮动生钱。';
  if (primary) {
    primary.textContent = vip ? '进入全自动量化舱 →' : '了解会员权益与开通方式 →';
    primary.onclick = vip ? () => switchTab('calc') : () => { switchTab('account'); byId('membershipInfo')?.scrollIntoView({ behavior: 'smooth' }); };
  }
  if (secondary) {
    secondary.textContent = vip ? '查看我的自动复利账本' : '查看策略说明';
    secondary.onclick = vip ? openPersonalLedger : () => switchTab('tdx');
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
