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
