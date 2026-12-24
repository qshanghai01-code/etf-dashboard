// r3: first-screen context, multi-position ledger rebalance integration, and audience-specific ordering.
let summaryDecision = null, summaryMessage = '', marketFetchInFlight = false, accountDifferenceAcknowledged = '';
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
  const wasBusy = marketFetchInFlight;
  marketFetchInFlight = busy;
  document.querySelectorAll('[data-market-refresh]').forEach(button => {
    button.disabled = busy;
    button.setAttribute('aria-busy', String(busy));
    if (button.dataset.summaryRefresh === 'true') button.textContent = busy ? '正在更新…' : '刷新价格';
  });
  // 同步结束时若还没有有效参考，重绘摘要卡，避免收尾前按“同步中”渲染出的状态一直留在页面上。
  const hasActiveDecision = !!(latestDecisionSummary && latestDecisionSummary.expiresAt > Date.now());
  if (wasBusy && !busy && !hasActiveDecision) renderPlanSummary(summaryDecision, summaryMessage);
}

function resolveDecisionRegimeBadge(decision) {
  const raw = String(
    decision?.marketRegime?.regime ||
    decision?.regime ||
    window.__dyAlpha5LiveState?.regime ||
    ''
  ).toUpperCase();
  if (raw.includes('CRASH') || raw.includes('极端避险') || raw.includes('危机护盾')) {
    return { cls: 'is-def', icon: 'fa-shield-halved', label: '极端避险 · 危机护盾' };
  }
  if (raw.includes('SLOW_BEAR') || raw.includes('BEAR') || raw.includes('慢熊防御') || raw.includes('防御护盾')) {
    return { cls: 'is-def', icon: 'fa-shield-halved', label: '慢熊防御 · 防御护盾' };
  }
  if (raw.includes('CHOP') || raw.includes('FAN') || raw.includes('震荡洗盘')) {
    return { cls: 'is-mid', icon: 'fa-scale-balanced', label: '震荡洗盘 · 分散趋势' };
  }
  if (raw.includes('BULL') || raw.includes('主升趋势') || raw.includes('龙头进攻')) {
    return { cls: 'is-high', icon: 'fa-fire', label: '主升趋势 · 龙头进攻' };
  }
  if (raw.includes('CROSS') || raw.includes('跨市场轮动')) {
    return { cls: 'is-mid', icon: 'fa-scale-balanced', label: '跨市场轮动 · 活引擎' };
  }
  const convMap = {
    high: { cls: 'is-high', icon: 'fa-signal', label: '高置信度' },
    moderate: { cls: 'is-mid', icon: 'fa-signal', label: '稳健轮动' },
    defensive: { cls: 'is-def', icon: 'fa-shield-halved', label: '防守护盾' }
  };
  return convMap[decision?.intelligence?.conviction] || convMap.moderate;
}

function resolveDecisionTargetItems(decision) {
  if (!decision || typeof decision !== 'object') return [];
  const items = [];
  if (Array.isArray(decision.allocations) && decision.allocations.length) {
    decision.allocations.forEach(a => {
      const w = Number(a?.weight);
      if (!Number.isFinite(w) || w <= 0.001) return;
      const pct = w <= 1.05 ? w * 100 : w;
      const code = String(a?.item?.code || a?.code || '');
      const name = String(a?.item?.name || a?.name || (code ? `ETF ${code}` : ''));
      if (name) items.push({ code, name, pct });
    });
  } else if (Array.isArray(decision.buys) && decision.buys.length) {
    decision.buys.forEach(b => {
      const w = Number(b?.weight ?? b?.targetWeight);
      if (!Number.isFinite(w) || w <= 0.001) return;
      const pct = w <= 1.05 ? w * 100 : w;
      const code = String(b?.code || '');
      const name = String(b?.name || (code ? `ETF ${code}` : ''));
      if (name) items.push({ code, name, pct });
    });
  } else if (decision.hold && (decision.hold.code || decision.hold.name)) {
    items.push({ code: String(decision.hold.code || ''), name: String(decision.hold.name || decision.hold.code), pct: 100 });
  }
  items.sort((a, b) => b.pct - a.pct);
  return items;
}

function renderRebalTargetListMarkup(items, regimeBadge) {
  if (!Array.isArray(items) || !items.length) return '';
  const rowsHtml = items.map(it => {
    const pctStr = `${it.pct.toFixed(1)}%`;
    const barW = Math.max(6, Math.min(100, it.pct)).toFixed(1);
    const codeHtml = it.code ? `<span class="dy-rebal-target-code">${escapeHtml(it.code)}</span>` : '';
    return `<div class="dy-rebal-target-row"><div class="dy-rebal-target-name"><span>${escapeHtml(it.name)}</span>${codeHtml}</div><div class="dy-rebal-bar-track"><span class="dy-rebal-bar-fill" style="width:${barW}%"></span></div><div class="dy-rebal-target-pct">${pctStr}</div></div>`;
  }).join('');
  const regimeTag = regimeBadge && regimeBadge.label && !/^(稳健轮动|高置信度|防守护盾)$/.test(regimeBadge.label)
    ? `<span style="color:#f3d77d;font-weight:600">${escapeHtml(regimeBadge.label)}</span>`
    : '';
  return `<div class="dy-rebal-target-list"><div class="dy-rebal-target-head"><span>本周目标配置（${items.length} 只标的）</span>${regimeTag}</div>${rowsHtml}</div>`;
}

function renderDecisionIntelStrip(decision) {
  const intel = decision?.intelligence;
  const regime = decision?.marketRegime;
  if (!intel) return '';
  const conv = resolveDecisionRegimeBadge(decision);
  const runway = Number.isFinite(Number(intel.runwayPct)) ? Number(intel.runwayPct) : 13;
  const runwayFill = Math.max(8, Math.min(100, Math.round((runway / 13) * 100)));
  const breadthTxt = regime ? `${regime.eligibleCount}/${regime.totalCount}` : '—';
  return `<div class="intel-micro-strip" aria-label="AI 信号体检">
    <span class="intel-chip ${conv.cls}"><i class="fa-solid ${conv.icon}" aria-hidden="true"></i>${escapeHtml(conv.label)}</span>
    <span class="intel-chip"><i class="fa-solid fa-compass" aria-hidden="true"></i>广度 <b>${escapeHtml(breadthTxt)}</b></span>
    <span class="intel-chip intel-runway" title="距 13% MA30 防追高红线的安全余量"><span>安全余量</span><span class="intel-bar"><i style="width:${runwayFill}%"></i></span><b>+${runway.toFixed(1)}%</b></span>
    <span class="intel-chip ${intel.shieldReady ? 'is-def' : ''}"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i>${intel.shieldReady ? '护盾就绪' : '护盾待命'}</span>
    ${(intel.limitUpBlockedCodes || []).length ? `<span class="intel-chip is-high" title="已自动跳过接近涨停无法买入的标的"><i class="fa-solid fa-bolt" aria-hidden="true"></i>涨停熔断已避开 ${escapeHtml(intel.limitUpBlockedCodes.join('/'))}</span>` : ''}
    ${(intel.premiumBlockedCodes || []).length ? `<span class="intel-chip is-high" title="已自动跳过场内溢价超 5% 的标的"><i class="fa-solid fa-filter-circle-xmark" aria-hidden="true"></i>高溢价已跳过 ${escapeHtml(intel.premiumBlockedCodes.join('/'))}</span>` : ''}
    ${typeof window.__buildMacroResonanceChipR52 === 'function' ? window.__buildMacroResonanceChipR52(decision) : ''}
  </div>`;
}

function planSummaryMarkup(decision, message) {
  const preset = window.DingyingCatalog.resolvePreset(byId('stratMode').value, byId('poolType').value);
  const summary = decision?.summary, ready = !!(summary && summary.expiresAt > Date.now());
  const marketReady = Object.keys(latestMarketBars || {}).length > 0 && !!liveSpotStamp;
  const priceTime = ready ? formatBjTime(decision.context.marketAsOf) : marketReady ? liveSpotStamp : '尚未同步';
  const targetItems = ready ? resolveDecisionTargetItems(decision) : [];
  const regimeBadge = ready ? resolveDecisionRegimeBadge(decision) : null;
  const headline = marketFetchInFlight
    ? '正在为您同步最新盘面价格…'
    : ready
      ? (targetItems.length ? '本周目标配置' : decision.headline)
      : preferencesNeedReview && marketReady
        ? '盘面价格已就绪，请先核对计划参数'
        : marketReady
          ? '盘面价格已就绪，正在生成本周参考'
          : '先同步最新价格，再查看本周买卖份数';
  const isConfirmedClose = ready && decision?.context?.signalKind === 'weekly-close-confirmed';
  const state = marketFetchInFlight ? '自动同步中' : ready ? (isConfirmedClose ? '本周收盘已定型' : '盘中实时参考') : preferencesNeedReview ? '参数待确认' : marketReady ? '待生成' : '待同步';
  const explanation = ready
    ? (isConfirmedClose ? '本周收盘趋势已定型，可结合券商实际可用资金核对下单。' : '盘中价格仍在波动，建议每周五 14:45–14:56 尾盘换仓后再核对下单。')
    : message || '同步最新价格后，输入您的证券账户金额与当前持仓，即可自动算好买卖份数。';
  const details = getActiveLedgerPositionDetails();
  const inputCapital = ready ? Number(decision.capital) : Number(byId('capital').value);
  const select = byId('curHold');
  const currentHold = details
    ? (details.positions.length ? `账本组合(${details.positions.map(p => p.code).join('+')})` : '账本空仓现金')
    : (select.options[select.selectedIndex]?.textContent || '待核对');
  return `<div class="summary-heading"><div><span class="summary-kicker">跟单算份摘要 · ${escapeHtml(preset.label)}${details ? ' · 已联动自动账本' : ''}</span><h2>${escapeHtml(headline)}</h2><p>${escapeHtml(explanation)}</p></div><span class="pill ${ready ? 'pill-top' : 'pill-warn'}">${state}</span></div>${ready ? renderRebalTargetListMarkup(targetItems, regimeBadge) : ''}${ready ? renderDecisionIntelStrip(decision) : ''}<div class="summary-facts"><div><span>价格更新时间</span><strong>${escapeHtml(priceTime)}</strong></div><div><span>核算总资产</span><strong>${moneyText(inputCapital)}</strong></div><div><span>当前持仓</span><strong>${escapeHtml(currentHold)}</strong></div></div><div class="summary-actions"><button class="btn btn-primary" data-market-refresh data-summary-refresh="true" onclick="fetchLiveMarketData(false)" ${marketFetchInFlight ? 'disabled' : ''}>${marketFetchInFlight ? '正在更新…' : '刷新价格'}</button><button class="btn btn-ghost" data-copy-plan onclick="copyOrderMemo()" ${ready && summary.copyable ? '' : 'disabled'}>复制下单清单</button><button class="btn btn-ghost" type="button" onclick="window.__downloadFridayReminderIcsR53 && window.__downloadFridayReminderIcsR53()" title="导出每周五 14:45（北京时间）系统日历提醒，支持手机与电脑"><i class="fa-regular fa-bell" aria-hidden="true" style="margin-right:4px;"></i>周五 14:45 提醒</button><button class="btn summary-link" onclick="jumpToCalcStep(event,3)">查看详细买卖份数 ↓</button></div>${typeof window.__buildIntraWeekRiskAlertR53 === 'function' ? window.__buildIntraWeekRiskAlertR53(decision) : ''}<div class="summary-footnote">${ready ? `盘中自动更新已开启 · 本轮有效至 ${escapeHtml(formatBjTime(summary.expiresAt))}；调整金额或持仓后自动重算。` : '价格就绪前不生成旧清单，避免误下单。'}</div>`;
}

function renderPlanSummary(decision = null, message = '') {
  const box = byId('planSummary');
  if (!box || !window.DingyingCatalog) return;
  summaryDecision = decision;
  summaryMessage = message;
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
    const desc = d.positions.map(p => `${p.code} ${p.shares.toLocaleString()} 份`).join(' + ') || '空仓';
    box.hidden = false;
    box.innerHTML = `<div><strong>已联动「自动账本持仓」精确算差额</strong><p>当前按账本持仓核算：${escapeHtml(desc)}，可用现金 ${moneyText(d.cash)}（支持多只 ETF 组合自动算出先卖后买份数）。</p></div><div class="account-hint-actions"><button class="btn btn-ghost btn-sm" onclick="openPersonalLedger()">查看账本</button><button class="btn btn-ghost btn-sm" onclick="exitLedgerPositionMode()">切回手动输入</button></div>`;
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

  const nextCapital = m.totalEquity.toFixed(2);
  const nextHold = m.openPositions.length === 1 ? m.openPositions[0].code : (m.openPositions.length === 0 ? 'NONE' : '');
  // 用户已明确确认按真实账本金额与持仓核算，带入动作本身即完成参数复核，避免被恢复提示二次拦截。
  const nextValues = { ...currentPreferenceValues(), capital: nextCapital, ...(nextHold ? { curHold: nextHold } : {}) };
  if (preferencesNeedReview && window.DingyingPreferences.parseTradingPreferences(JSON.stringify(nextValues)).recovered) {
    showToast('仍有无效参数，请核对后再确认。', true);
    return;
  }
  byId('capital').value = nextCapital;
  if (nextHold) byId('curHold').value = nextHold;
  if (preferencesNeedReview) clearPreferenceReview(nextValues);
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
    secondary.textContent = vip ? '券商跟单算份' : '查看 6 年牛熊成绩单';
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
// === RELEASE 2026-12-09.48: NATIONAL TEAM BROAD-ETF FLOW PROXY + 4-LAYER INTELLIGENCE & INTERPRETATION ENGINE (DUAL-END) ===
(function initInstitutionalMacroRadar() {
  let radarData = null;
  let radarFetching = false;
  let activeSubTab = 'cffex';
  let guideOpen = false;

  const NT_ETF_LABELS = {
    '510300': '华泰沪深300',
    '510310': '易方达300',
    '510330': '华夏沪深300',
    '510050': '华夏上证50',
    '510500': '南方中证500',
    '512100': '南方中证1000'
  };

  function getApiBase() {
    try {
      if (typeof AUTH_API_BASE === 'string' && AUTH_API_BASE.startsWith('http')) {
        return AUTH_API_BASE.replace(/\/+$/, '');
      }
    } catch (_) {}
    return 'https://api.dingying.cc.cd';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function filterChartPts(history, mode) {
    return (history || []).filter(r => {
      if (mode === 'cffex') return (r.cn != null || r.ns != null) && r.sh != null;
      if (mode === 'ntflow') return r.na != null && r.sh != null;
      if (mode === 'sent') return Array.isArray(r.st) && r.st.length === 4;
      return r.erp != null;
    });
  }

  function buildDualChartSvg(history, mode) {
    const pts = filterChartPts(history, mode);
    if (pts.length < 2) {
      return '<div style="padding:26px 0;text-align:center;color:#7d8898;font-size:12px;">暂无足够历史数据</div>';
    }
    const mobilePlot = document.documentElement.classList.contains('dy-app4-root') && window.DingyingIsPhoneViewport?.();
    const W = mobilePlot ? Math.max(240, window.innerWidth - 76) : 880;
    const H = mobilePlot ? 224 : 216, PL = 50, PR = 48, PT = 18, PB = 26;
    const tickIndices = mobilePlot ? [0, Math.floor((pts.length - 1) / 2), pts.length - 1] : [0, Math.floor(pts.length / 3), Math.floor(pts.length * 2 / 3), pts.length - 1];
    const cw = W - PL - PR, ch = H - PT - PB;
    const xAt = i => PL + (i / (pts.length - 1)) * cw;

    if (mode === 'cffex') {
      const hasCitic = pts.some(p => p.cn != null);
      const cnVals = pts.map(p => Number(hasCitic ? (p.cn ?? p.ns) : p.ns) / 10000);
      const nsVals = pts.map(p => Number(p.ns) / 10000);
      const shVals = pts.map(p => Number(p.sh));
      const allShort = hasCitic ? [...cnVals, ...nsVals] : cnVals;
      const nsMin = Math.floor(Math.min(...allShort) * 10 - 3) / 10;
      const nsMax = Math.ceil(Math.max(...allShort, 9.2) * 10 + 3) / 10;
      const shMin = Math.floor(Math.min(...shVals) / 50) * 50 - 30;
      const shMax = Math.ceil(Math.max(...shVals) / 50) * 50 + 30;
      const yNs = v => PT + ch - ((v - nsMin) / Math.max(0.1, nsMax - nsMin)) * ch;
      const ySh = v => PT + ch - ((v - shMin) / Math.max(1, shMax - shMin)) * ch;

      const cnPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yNs(cnVals[i]).toFixed(1)}`).join(' ');
      const areaPath = `${cnPath} L${xAt(pts.length - 1).toFixed(1)},${(PT + ch).toFixed(1)} L${xAt(0).toFixed(1)},${(PT + ch).toFixed(1)} Z`;
      const top20Path = hasCitic ? pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yNs(nsVals[i]).toFixed(1)}`).join(' ') : '';
      const shPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${ySh(shVals[i]).toFixed(1)}`).join(' ');

      // High-hedge regime band (>8.5万手)
      const yBand85 = yNs(8.5);
      const highBand = yBand85 > PT ? `<rect x="${PL}" y="${PT}" width="${cw}" height="${Math.max(0, yBand85 - PT).toFixed(1)}" fill="rgba(248,113,113,0.06)"/>
        <line x1="${PL}" y1="${yBand85.toFixed(1)}" x2="${W - PR}" y2="${yBand85.toFixed(1)}" stroke="rgba(248,113,113,0.45)" stroke-width="1" stroke-dasharray="4,3"/>
        <rect class="dy-warn-pill-16" x="${PL + 3}" y="${(yBand85 - 17).toFixed(1)}" width="124" height="14" rx="3" fill="rgba(11,13,17,0.88)" stroke="rgba(248,113,113,0.28)" stroke-width="0.6"/><text x="${PL + 7}" y="${(yBand85 - 6.5).toFixed(1)}" fill="rgba(252,165,165,0.95)" font-size="9.5">高位对冲警示带 (&gt;8.5万)</text>` : '';

      // Verified historical peak marker
      let maxIdx = 0;
      cnVals.forEach((v, i) => { if (v > cnVals[maxIdx]) maxIdx = i; });
      const pkX = xAt(maxIdx), pkY = yNs(cnVals[maxIdx]);
      const pkAnchor = pkX > W - 150 ? 'end' : 'middle';
      const pkDx = pkAnchor === 'end' ? -6 : 0;
      const peakBadge = `<circle cx="${pkX.toFixed(1)}" cy="${pkY.toFixed(1)}" r="3.5" fill="#f87171" stroke="#0b0d12" stroke-width="1.3"/>
        <text x="${(pkX + pkDx).toFixed(1)}" y="${Math.max(PT + 10, pkY - 7).toFixed(1)}" text-anchor="${pkAnchor}" fill="#fca5a5" font-size="9.5" font-weight="600">${pts[maxIdx].d.slice(5)} 峰 ${cnVals[maxIdx].toFixed(2)}万</text>`;

      const gridLines = [0, 0.33, 0.66, 1].map(t => {
        const y = PT + ch * (1 - t);
        const lv = (nsMin + (nsMax - nsMin) * t).toFixed(1);
        const rv = Math.round(shMin + (shMax - shMin) * t);
        return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,4"/>
          <text x="${PL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#c9ae78" font-size="10">${lv}万</text>
          <text x="${W - PR + 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" fill="#8b95a5" font-size="10">${rv}</text>`;
      }).join('');

      const xLabels = [...new Set(tickIndices)].map(idx =>
        `<text x="${xAt(idx).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#7d8898" font-size="10">${pts[idx].d.slice(2)}</text>`
      ).join('');
      const hitRects = pts.map((p, i) => {
        const x = xAt(i), w = cw / pts.length;
        return `<rect class="mr-hit" x="${(x - w / 2).toFixed(1)}" y="${PT}" width="${Math.max(4, w).toFixed(1)}" height="${ch}" fill="transparent" data-idx="${i}"/>`;
      }).join('');

      return `<svg class="mr-svg" viewBox="0 0 ${W} ${H}" data-mode="cffex">
        <defs><linearGradient id="mrNsGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(217,179,108,0.28)"/><stop offset="100%" stop-color="rgba(217,179,108,0.01)"/></linearGradient></defs>
        ${highBand}${gridLines}${xLabels}
        <path d="${areaPath}" fill="url(#mrNsGrad)"/>
        ${top20Path ? `<path d="${top20Path}" fill="none" stroke="rgba(217,179,108,0.42)" stroke-width="1.2" stroke-dasharray="4,3"/>` : ''}
        <path d="${cnPath}" fill="none" stroke="#e6c687" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="${shPath}" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-linejoin="round" opacity="0.86"/>
        ${peakBadge}
        <circle cx="${xAt(pts.length - 1).toFixed(1)}" cy="${yNs(cnVals[pts.length - 1]).toFixed(1)}" r="3.5" fill="#e6c687" stroke="#0b0d12" stroke-width="1.5"/>
        <line id="mrCrossX" x1="0" y1="${PT}" x2="0" y2="${PT + ch}" stroke="rgba(230,198,135,0.45)" stroke-dasharray="3,3" style="display:none;"/>
        ${hitRects}
      </svg>`;
    }

    if (mode === 'ntflow') {
      const aumVals = pts.map(p => Number(p.na));
      const flowVals = pts.map(p => Number(p.nf) || 0);
      const shVals = pts.map(p => Number(p.sh));
      const aMin = Math.floor(Math.min(...aumVals) / 500) * 500 - 300;
      const aMax = Math.ceil(Math.max(...aumVals) / 500) * 500 + 300;
      const shMin = Math.floor(Math.min(...shVals) / 50) * 50 - 30;
      const shMax = Math.ceil(Math.max(...shVals) / 50) * 50 + 30;
      const yAum = v => PT + ch * 0.72 - ((v - aMin) / Math.max(100, aMax - aMin)) * (ch * 0.68);
      const ySh = v => PT + ch * 0.72 - ((v - shMin) / Math.max(1, shMax - shMin)) * (ch * 0.68);

      const barBaseY = PT + ch * 0.84;
      const barMaxH = ch * 0.11;
      const maxAbsF = Math.max(200, ...flowVals.map(v => Math.abs(v)));
      const barW = Math.max(2.2, (cw / pts.length) * 0.62);
      const flowBars = pts.map((p, i) => {
        const v = flowVals[i];
        const h = Math.min(barMaxH, (Math.abs(v) / maxAbsF) * barMaxH);
        if (h < 0.8) return '';
        const x = xAt(i) - barW / 2;
        const y = v >= 0 ? (barBaseY - h) : barBaseY;
        const fill = v >= 0 ? 'rgba(248,113,113,0.78)' : 'rgba(52,211,153,0.72)';
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="0.8" fill="${fill}"/>`;
      }).join('');

      const aumPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAum(aumVals[i]).toFixed(1)}`).join(' ');
      const aumArea = `${aumPath} L${xAt(pts.length - 1).toFixed(1)},${(PT + ch * 0.72).toFixed(1)} L${xAt(0).toFixed(1)},${(PT + ch * 0.72).toFixed(1)} Z`;
      const shPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${ySh(shVals[i]).toFixed(1)}`).join(' ');

      // Highlight top single-day inflow burst
      let bestInIdx = 1;
      for (let i = 1; i < pts.length; i++) { if (flowVals[i] > flowVals[bestInIdx]) bestInIdx = i; }
      const bx = xAt(bestInIdx), by = yAum(aumVals[bestInIdx]);
      const burstAnchor = bx > W - 150 ? 'end' : 'middle';
      const burstNote = flowVals[bestInIdx] >= 200
        ? `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="3.5" fill="#f87171" stroke="#0b0d12" stroke-width="1.3"/>
           <text x="${(bx + (burstAnchor === 'end' ? -6 : 0)).toFixed(1)}" y="${Math.max(PT + 10, by - 8).toFixed(1)}" text-anchor="${burstAnchor}" fill="#fca5a5" font-size="9.5" font-weight="600">${pts[bestInIdx].d.slice(5)} 净申购 +${Math.round(flowVals[bestInIdx])}亿</text>`
        : '';

      const gridLines = [0, 0.5, 1].map(t => {
        const y = PT + ch * 0.72 - t * (ch * 0.68);
        const lv = Math.round(aMin + (aMax - aMin) * t);
        const rv = Math.round(shMin + (shMax - shMin) * t);
        return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,4"/>
          <text x="${PL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#c9ae78" font-size="10">${(lv / 10000).toFixed(2)}万亿</text>
          <text x="${W - PR + 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" fill="#8b95a5" font-size="10">${rv}</text>`;
      }).join('');
      const xLabels = [...new Set(tickIndices)].map(idx =>
        `<text x="${xAt(idx).toFixed(1)}" y="${H - 5}" text-anchor="middle" fill="#7d8898" font-size="10">${pts[idx].d.slice(2)}</text>`
      ).join('');
      const hitRects = pts.map((p, i) => {
        const x = xAt(i), w = cw / pts.length;
        return `<rect class="mr-hit" x="${(x - w / 2).toFixed(1)}" y="${PT}" width="${Math.max(4, w).toFixed(1)}" height="${ch}" fill="transparent" data-idx="${i}"/>`;
      }).join('');

      return `<svg class="mr-svg" viewBox="0 0 ${W} ${H}" data-mode="ntflow">
        <defs><linearGradient id="mrNtGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(230,198,135,0.26)"/><stop offset="100%" stop-color="rgba(230,198,135,0.01)"/></linearGradient></defs>
        ${gridLines}${xLabels}
        <line x1="${PL}" y1="${barBaseY.toFixed(1)}" x2="${W - PR}" y2="${barBaseY.toFixed(1)}" stroke="rgba(255,255,255,0.10)"/>
        <text x="${PL - 6}" y="${(barBaseY + 3).toFixed(1)}" text-anchor="end" fill="#7d8898" font-size="9">净申购</text>
        ${flowBars}
        <path d="${aumArea}" fill="url(#mrNtGrad)"/>
        <path d="${aumPath}" fill="none" stroke="#e6c687" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="${shPath}" fill="none" stroke="#cbd5e1" stroke-width="1.45" stroke-linejoin="round" opacity="0.85"/>
        ${burstNote}
        <circle cx="${xAt(pts.length - 1).toFixed(1)}" cy="${yAum(aumVals[pts.length - 1]).toFixed(1)}" r="3.5" fill="#e6c687" stroke="#0b0d12" stroke-width="1.5"/>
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
      const yIce = yS(15), yHot = yS(93);
      // Mark verified ice-point turning point if any index <= 15
      let iceIdx = -1, iceVal = 999;
      pts.forEach((p, i) => {
        const mn = Math.min(...p.st.map(Number));
        if (mn <= 15 && mn < iceVal) { iceVal = mn; iceIdx = i; }
      });
      const iceNote = iceIdx >= 0
        ? `<circle cx="${xAt(iceIdx).toFixed(1)}" cy="${yS(iceVal).toFixed(1)}" r="3.5" fill="#34d399" stroke="#0b0d12" stroke-width="1.3"/>
           <text x="${(xAt(iceIdx) + (xAt(iceIdx) > W - 150 ? -6 : 6)).toFixed(1)}" y="${(yS(iceVal) - 6).toFixed(1)}" text-anchor="${xAt(iceIdx) > W - 150 ? 'end' : 'start'}" fill="#6ee7b7" font-size="9.5" font-weight="600">${pts[iceIdx].d.slice(5)} 冰点 ${iceVal.toFixed(1)}</text>`
        : '';

      const xLabels = [...new Set(tickIndices)].map(idx =>
        `<text x="${xAt(idx).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#7d8898" font-size="10">${pts[idx].d.slice(2)}</text>`
      ).join('');
      const hitRects = pts.map((p, i) => {
        const x = xAt(i), w = cw / pts.length;
        return `<rect class="mr-hit" x="${(x - w / 2).toFixed(1)}" y="${PT}" width="${Math.max(4, w).toFixed(1)}" height="${ch}" fill="transparent" data-idx="${i}"/>`;
      }).join('');
      return `<svg class="mr-svg" viewBox="0 0 ${W} ${H}" data-mode="sent">
        <rect x="${PL}" y="${PT}" width="${cw}" height="${Math.max(0, yHot - PT).toFixed(1)}" fill="rgba(248,113,113,0.08)"/>
        <rect x="${PL}" y="${yIce.toFixed(1)}" width="${cw}" height="${Math.max(0, (PT + ch) - yIce).toFixed(1)}" fill="rgba(52,211,153,0.09)"/>
        ${gridLines}${xLabels}
        <line x1="${PL}" y1="${yHot.toFixed(1)}" x2="${W - PR}" y2="${yHot.toFixed(1)}" stroke="rgba(248,113,113,0.75)" stroke-width="1.2" stroke-dasharray="5,3"/>
        <text x="${W - PR + 5}" y="${(yHot + 3.5).toFixed(1)}" fill="#fca5a5" font-size="9.5">93 过热</text>
        <line x1="${PL}" y1="${yIce.toFixed(1)}" x2="${W - PR}" y2="${yIce.toFixed(1)}" stroke="rgba(52,211,153,0.78)" stroke-width="1.2" stroke-dasharray="5,3"/>
        <text x="${W - PR + 5}" y="${(yIce + 3.5).toFixed(1)}" fill="#6ee7b7" font-size="9.5">15 冰点</text>
        ${paths}${iceNote}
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
    const xLabels = [...new Set(tickIndices)].map(idx =>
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

  function renderNtBreakdownStrip(ntFlows) {
    const map = ntFlows?.etfs || {};
    const items = Object.entries(map)
      .map(([code, v]) => ({ code, name: NT_ETF_LABELS[code] || code, aum: Number(v.a) || 0, flow: Number(v.f) || 0 }))
      .sort((a, b) => b.aum - a.aum);
    if (!items.length) return '';
    return `<div class="mr-nt-strip">${items.map(it => {
      const fCls = it.flow > 0 ? 'is-pos' : (it.flow < 0 ? 'is-neg' : '');
      const fTxt = `${it.flow > 0 ? '+' : ''}${it.flow.toFixed(1)}亿`;
      return `<div class="mr-nt-tile">
        <div class="mr-nt-name">${escHtml(it.name)} <span>${escHtml(it.code)}</span></div>
        <div class="mr-nt-val">${it.aum.toFixed(0)}亿 <span class="mr-nt-flow ${fCls}">${fTxt}</span></div>
      </div>`;
    }).join('')}</div>`;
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

  function renderGuideDrawer(intelligence, tabKey) {
    const g = intelligence?.guides?.[tabKey];
    if (!g) return '';
    return `<details class="mr-guide"${guideOpen ? ' open' : ''}>
      <summary class="mr-guide-sum">
        <span><i class="fa-solid fa-lightbulb" style="color:#e6c687;margin-right:6px;" aria-hidden="true"></i>看懂这张图 · 作用与走势效应</span>
        <span class="mr-guide-now">${escHtml(g.now)}</span>
      </summary>
      <div class="mr-guide-grid">
        <div class="mr-guide-box"><div class="mr-guide-k">① 它看什么</div><div class="mr-guide-v">${escHtml(g.what)}</div></div>
        <div class="mr-guide-box"><div class="mr-guide-k">② 怎么走代表什么</div><div class="mr-guide-v">${escHtml(g.effect)}</div></div>
        <div class="mr-guide-box"><div class="mr-guide-k">③ 怎么配合交易用</div><div class="mr-guide-v">${escHtml(g.action)}</div></div>
      </div>
    </details>`;
  }

  function bindChartHover(card, history, mode) {
    const svg = card.querySelector('svg.mr-svg');
    const tip = card.querySelector('.mr-tip');
    if (!svg || !tip) return;
    const pts = filterChartPts(history, mode);
    const cross = svg.querySelector('#mrCrossX');
    const showIdx = idx => {
      const p = pts[idx];
      if (!p) return;
      if (cross) {
        const chartWidth = svg.viewBox.baseVal.width || 880;
        const x = 50 + (idx / Math.max(1, pts.length - 1)) * (chartWidth - 98);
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
      } else if (mode === 'ntflow') {
        const f = Number(p.nf) || 0;
        tip.innerHTML = `<div style="color:#e6c687;font-weight:700;">${escHtml(p.d)}</div>
          <div>6大宽基总规模：<strong>${Number(p.na).toFixed(1)} 亿元</strong></div>
          <div>区间净申购资金：<strong style="color:${f >= 0 ? '#fca5a5' : '#6ee7b7'}">${f >= 0 ? '+' : ''}${f.toFixed(1)} 亿元</strong>（${f >= 0 ? '净流入/托底' : '净赎回/兑现'}）</div>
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
    let pinnedIdx = -1;
    const hideTip = () => {
      pinnedIdx = -1;
      tip.classList.remove('show');
      if (cross) cross.style.display = 'none';
    };
    svg.querySelectorAll('.mr-hit').forEach(rect => {
      const idx = Number(rect.dataset.idx);
      rect.addEventListener('mouseenter', () => showIdx(idx));
      rect.addEventListener('click', e => {
        e.stopPropagation();
        if (pinnedIdx === idx && tip.classList.contains('show')) {
          hideTip();
        } else {
          pinnedIdx = idx;
          showIdx(idx);
        }
      });
    });
    svg.addEventListener('mouseleave', hideTip);
    tip.addEventListener('click', hideTip);
  }

  function positionApp4MacroRadar(host, card) {
    const radar = host.querySelector('.intel-radar-card');
    const timeline = host.querySelector('.intel-timeline-card');
    const mobile = window.DingyingIsPhoneViewport?.() && document.documentElement.classList.contains('dy-app4-root');
    const anchor = mobile && timeline ? timeline : radar;
    if (anchor && anchor.nextElementSibling !== card) anchor.insertAdjacentElement('afterend', card);
    else if (!card.parentElement) host.appendChild(card);
    if (radar && !radar.querySelector('.dy-app4-macro-jump')) {
      const jump = document.createElement('button');
      jump.type = 'button';
      jump.className = 'dy-app4-macro-jump';
      jump.textContent = '查看机构资金与宏观雷达 →';
      jump.addEventListener('click', () => {
        document.getElementById('macroRadarCard')?.scrollIntoView({behavior:'smooth',block:'start'});
      });
      radar.appendChild(jump);
    }
  }
  window.addEventListener('resize', () => {
    const host = document.getElementById('marketIntelHost');
    const card = document.getElementById('macroRadarCard');
    if (host && card) positionApp4MacroRadar(host,card);
  });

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
    positionApp4MacroRadar(host, card);

    const L = radarData.latest;
    const S = radarData.stats || {};
    const I = radarData.intelligence || null;
    const hasCitic = L.citicNetShortWan != null;
    const cDelta = Number(hasCitic ? L.citicDelta : L.cffexDelta) || 0;
    const deltaCls = cDelta > 0 ? 'is-up' : (cDelta < 0 ? 'is-dn' : 'is-neu');
    const deltaTxt = `${cDelta > 0 ? '+' : ''}${cDelta.toLocaleString('en-US')} 手`;
    const det = (hasCitic ? L.citicDetail : L.cffexDetail) || {};
    const detChips = ['IF', 'IH', 'IC', 'IM']
      .filter(k => det[k] != null)
      .map(k => `<span class="mr-mini-chip">${k} ${(Number(det[k]) / 10000).toFixed(2)}万</span>`)
      .join('');

    const nt = L.ntFlows || null;
    const nt5 = nt?.flow5d != null ? Number(nt.flow5d) : null;
    const ntCls = nt5 > 0 ? 'is-up' : (nt5 < 0 ? 'is-dn' : 'is-neu');

    const intelBanner = I ? `<div class="mr-intel-banner">
      <div class="mr-intel-top">
        <div class="mr-intel-head">
          <span class="mr-intel-tag"><i class="fa-solid fa-sparkles" aria-hidden="true"></i> 智能盘面定性</span>
          <strong class="mr-intel-title">${escHtml(I.regimeTitle)}</strong>
        </div>
        <span class="mr-intel-action">${escHtml(I.actionTag)}</span>
      </div>
      ${I.regimePlain ? `<div class="mr-intel-plain">${escHtml(I.regimePlain)}</div>` : ''}
      <div class="mr-intel-signals">${(I.signals || []).slice(0, 3).map(sig =>
        `<div class="mr-sig-pill tone-${escHtml(sig.tone || 'neu')}"><span class="mr-sig-badge">${escHtml(sig.tag)}</span><span>${escHtml(sig.text)}</span></div>`
      ).join('')}</div>
    </div>` : '';

    let stageBar = '';
    if (activeSubTab === 'cffex') {
      stageBar = `<div class="mr-legend">
          <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>中信期货（中信证券）净空单</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:rgba(217,179,108,0.45)"></span>前20合计对照</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#cbd5e1"></span>上证指数</span>
        </div>
        <span>中信近1年极值：谷 ${S.citicMin != null ? (S.citicMin / 10000).toFixed(2) : '--'}万（${escHtml((S.citicMinDate || '').slice(5))}） · 峰 ${S.citicMax != null ? (S.citicMax / 10000).toFixed(2) : '--'}万（${escHtml((S.citicMaxDate || '').slice(5))}）</span>`;
    } else if (activeSubTab === 'ntflow') {
      stageBar = `<div class="mr-legend">
          <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>6大核心宽基总规模（亿元）</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#f87171"></span>净申购/托底</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#34d399"></span>净赎回/兑现</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#cbd5e1"></span>上证指数</span>
        </div>
        <span>日频代理口径（上交所份额×净值） · 汇金官方持仓以中报/年报披露为准</span>`;
    } else if (activeSubTab === 'erp') {
      stageBar = `<div class="mr-legend">
          <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>沪深300 股债利差 ERP</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#34d399"></span>+2σ 机会轨 (${L.erpUpper2s ?? '--'}%)</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#f87171"></span>-2σ 警惕轨 (${L.erpLower2s ?? '--'}%)</span>
        </div>
        <span>2.5年均值 ${L.erpMean25y ?? '--'}% · 当前分位 ${L.erpPctile ?? '--'}%</span>`;
    } else if (activeSubTab === 'sent') {
      stageBar = `<div class="mr-legend">
          <span class="mr-legend-item"><span class="mr-dot" style="background:#e6c687"></span>上证50</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#e2e8f0"></span>沪深300</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#34d399"></span>中证500</span>
          <span class="mr-legend-item"><span class="mr-dot" style="background:#f87171"></span>中证1000</span>
        </div>
        <span>警戒带：≤15 冰点修复 · ≥93 过热警惕（日线四因子合成）</span>`;
    } else {
      stageBar = `<span>6 只核心宽基单日成交额与 20 日量比（单日破百亿或量比 ≥2.2x 高亮）</span><span>${escHtml(L.surgeAlert || '')}</span>`;
    }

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

    const ntStrip = activeSubTab === 'ntflow' && nt ? renderNtBreakdownStrip(nt) : '';
    const stageBody = activeSubTab === 'broad'
      ? renderBroadPanel(L)
      : `<div class="mr-svg-wrap">${buildDualChartSvg(radarData.history, activeSubTab)}<div class="mr-tip"></div></div>${sentStrip}${ntStrip}`;

    card.innerHTML = `
      <div class="mr-head">
        <div class="mr-title-wrap">
          <span class="mr-icon-well"><i class="fa-solid fa-compass-drafting" aria-hidden="true"></i></span>
          <div>
            <div class="mr-title">机构资金与宏观风向 <span class="mr-badge-ref">智能解盘 · 独立研判参考</span></div>
            <div class="mr-sub">中信期货净空 · 国家队宽基资金代理走势 · 股债利差 ERP · 四大指数情绪 · 期权 PCR</div>
          </div>
        </div>
        <div class="mr-controls">
          <span class="mr-date-pill">${escHtml(L.tradeDate)} 收盘</span>
          <div class="mr-tabs" role="tablist">
            <button type="button" class="mr-tab${activeSubTab === 'cffex' ? ' active' : ''}" data-mr-tab="cffex">中信净空单</button>
            <button type="button" class="mr-tab${activeSubTab === 'ntflow' ? ' active' : ''}" data-mr-tab="ntflow">国家队宽基走势</button>
            <button type="button" class="mr-tab${activeSubTab === 'sent' ? ' active' : ''}" data-mr-tab="sent">四大指数情绪</button>
            <button type="button" class="mr-tab${activeSubTab === 'erp' ? ' active' : ''}" data-mr-tab="erp">股债利差 ERP</button>
            <button type="button" class="mr-tab${activeSubTab === 'broad' ? ' active' : ''}" data-mr-tab="broad">成交与 PCR</button>
          </div>
        </div>
      </div>
      ${intelBanner}
      <div class="mr-kpi-grid">
        <div class="mr-kpi is-accent">
          <div class="mr-kpi-label"><span>中信期货净空单</span><span>${L.citicSharePct != null ? '占前20 ' + L.citicSharePct + '%' : 'IF+IH+IC+IM'}</span></div>
          <div class="mr-kpi-val">${hasCitic ? L.citicNetShortWan.toFixed(2) + ' 万手' : (L.cffexNetShortWan != null ? L.cffexNetShortWan.toFixed(2) + ' 万手' : '--')} <span class="mr-kpi-delta ${deltaCls}">${deltaTxt}</span></div>
          <div class="mr-chip-row">${detChips || '<span class="mr-mini-chip">全合约汇总</span>'}</div>
        </div>
        <div class="mr-kpi">
          <div class="mr-kpi-label"><span>国家队宽基代理规模</span><span>近5日净申购</span></div>
          <div class="mr-kpi-val">${nt ? nt.aum.toFixed(0) + ' 亿' : '--'} <span class="mr-kpi-delta ${ntCls}">${nt5 != null ? (nt5 >= 0 ? '+' : '') + nt5.toFixed(1) + ' 亿' : '--'}</span></div>
          <div class="mr-kpi-meta">当日 ${nt ? (nt.flow >= 0 ? '+' : '') + nt.flow.toFixed(1) + ' 亿' : '--'} · 6大核心宽基<span class="dy-nowrap">（上交所份额×净值）</span></div>
        </div>
        <div class="mr-kpi">
          <div class="mr-kpi-label"><span>沪深300 股债利差 ERP</span><span style="color:#e6c687;">${escHtml(L.erpRegime || '')}</span></div>
          <div class="mr-kpi-val">${L.erpPct != null ? Number(L.erpPct).toFixed(2) + '%' : '--'} <span class="mr-kpi-delta is-neu">分位 ${L.erpPctile != null ? Number(L.erpPctile).toFixed(1) + '%' : '--'}</span></div>
          <div class="mr-kpi-meta">PE-TTM ${L.hs300Pe ?? '--'} · 10Y国债 ${L.cn10yYield ?? '--'}% · ±2σ（${L.erpLower2s ?? '--'}%~${L.erpUpper2s ?? '--'}%）</div>
        </div>
        <div class="mr-kpi">
          <div class="mr-kpi-label"><span>四大宽基情绪温度</span><span style="color:#e6c687;">${escHtml(s4 ? s4.regime : '同步中')}</span></div>
          <div class="mr-kpi-val">${s4 && s4.avg != null ? Number(s4.avg).toFixed(1) : '--'} <span class="mr-kpi-delta is-neu">0–100 轨</span></div>
          <div class="mr-chip-row">${s4 ? `<span class="mr-mini-chip">50 · ${s4.sz50}</span><span class="mr-mini-chip">300 · ${s4.hs300}</span><span class="mr-mini-chip">500 · ${s4.zz500}</span><span class="mr-mini-chip">1000 · ${s4.zz1000}</span>` : '<span class="mr-mini-chip">≤15冰点 · ≥93过热</span>'}</div>
        </div>
      </div>
      <div class="mr-stage">
        <div class="mr-stage-bar">${stageBar}</div>
        ${stageBody}
        ${renderGuideDrawer(I, activeSubTab)}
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
    const detEl = card.querySelector('details.mr-guide');
    if (detEl) {
      detEl.addEventListener('toggle', () => { guideOpen = detEl.open; });
    }
    if (activeSubTab !== 'broad') {
      bindChartHover(card, radarData.history, activeSubTab);
    }
  }

  const RADAR_LS_KEY = 'dy_macro_radar_cache_v2';
  function readRadarCache() {
    try {
      const obj = JSON.parse(localStorage.getItem(RADAR_LS_KEY) || 'null');
      if (obj && obj.data && obj.data.ok && !obj.data.empty && (Date.now() - (obj.at || 0)) < 24 * 3600 * 1000) {
        return obj.data;
      }
    } catch (_) {}
    return null;
  }
  function writeRadarCache(data) {
    try { localStorage.setItem(RADAR_LS_KEY, JSON.stringify({ at: Date.now(), data })); } catch (_) {}
  }

  let radarFetchedAt = 0;
  const RADAR_MEM_TTL_MS = 10 * 60 * 1000;
  async function loadMacroRadarData(forceNet = false) {
    if (!radarData) {
      const cached = readRadarCache();
      if (cached) {
        radarData = cached;
        renderMacroRadarCard();
      }
    } else {
      renderMacroRadarCard();
    }
    const freshEnough = radarFetchedAt > 0 && (Date.now() - radarFetchedAt) < RADAR_MEM_TTL_MS;
    if (radarFetching || (freshEnough && !forceNet)) return;
    radarFetching = true;
    try {
      const url = `${getApiBase()}/api/macro-radar${forceNet ? '?refresh=1' : ''}`;
      for (let attempt = 0; attempt < 2; attempt++) {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 10000) : 0;
        try {
          const res = await fetch(url, {
            cache: forceNet ? 'no-store' : 'default',
            ...(ctrl ? { signal: ctrl.signal } : {})
          });
          if (res.ok) {
            const j = await res.json();
            if (j && j.ok && !j.empty) {
              radarData = j;
              radarFetchedAt = Date.now();
              writeRadarCache(j);
              renderMacroRadarCard();
              break;
            }
          }
        } catch (_) {
          if (attempt === 0) await new Promise(r => setTimeout(r, 500));
        } finally {
          if (timer) clearTimeout(timer);
        }
      }
    } finally {
      radarFetching = false;
    }
  }

  function observeMarketIntelHost() {
    const host = document.getElementById('marketIntelHost');
    if (!host) return;
    const obs = new MutationObserver(() => {
      if (radarData && !document.getElementById('macroRadarCard')) {
        renderMacroRadarCard();
      }
    });
    obs.observe(host, { childList: true });
    loadMacroRadarData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeMarketIntelHost, { once: true });
  } else {
    observeMarketIntelHost();
  }
  window.addEventListener('hashchange', () => setTimeout(() => loadMacroRadarData(false), 250));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') loadMacroRadarData(false);
  });
})();

// === RELEASE 2026-12-09.48: Market-News Instant-Paint SWR Cache + Auto-Retry + Retry Button ===
(function patchMarketNewsIntelSwr() {
  const orig = window.loadMarketNewsIntel;
  if (typeof orig !== 'function') return;
  const patched = async function loadMarketNewsIntelSwr(manual = false) {
    const vipNow = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
    const lsKey = 'dy_market_news_swr_v1_' + (vipNow ? 'vip' : 'std');
    let paintedFromCache = false;
    try {
      const saved = JSON.parse(localStorage.getItem(lsKey) || 'null');
      if (saved && saved.data && saved.data.ok && (Date.now() - (saved.at || 0)) < 12 * 3600 * 1000) {
        if (typeof renderMarketNewsIntelData === 'function') {
          const host = document.getElementById('marketIntelHost');
          if (host && !host.querySelector('.intel-radar-card')) {
            renderMarketNewsIntelData(saved.data);
            paintedFromCache = true;
          }
        }
      }
    } catch (_) {}

    await orig.call(this, manual);

    // Persist fresh response when available, or auto-retry once if error card rendered
    const host = document.getElementById('marketIntelHost');
    const errNote = host ? host.querySelector('.news-empty-note') : null;
    if (errNote && !paintedFromCache) {
      await new Promise(r => setTimeout(r, 600));
      await orig.call(this, manual);
      const stillErr = host.querySelector('.news-empty-note');
      if (stillErr && !stillErr.querySelector('button')) {
        stillErr.style.display = 'flex';
        stillErr.style.alignItems = 'center';
        stillErr.style.justifyContent = 'center';
        stillErr.style.gap = '12px';
        stillErr.style.flexWrap = 'wrap';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-secondary';
        btn.style.cssText = 'min-height:var(--dy-touch-target);min-width:var(--dy-touch-target);padding:5px 12px;font-size:12px;';
        btn.textContent = '重新连接';
        btn.addEventListener('click', () => patched(true));
        stillErr.appendChild(btn);
      }
    } else if (typeof marketNewsCache !== 'undefined' && marketNewsCache && marketNewsCache.data && marketNewsCache.data.ok) {
      try { localStorage.setItem(lsKey, JSON.stringify({ at: Date.now(), data: marketNewsCache.data })); } catch (_) {}
    }
  };
  try {
    const vipInit = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
    const savedInit = JSON.parse(localStorage.getItem('dy_market_news_swr_v1_' + (vipInit ? 'vip' : 'std')) || 'null');
    if (savedInit && savedInit.data && savedInit.data.ok && (Date.now() - (savedInit.at || 0)) < 12 * 3600 * 1000) {
      if (typeof renderMarketNewsIntelData === 'function' && document.getElementById('marketIntelHost')) {
        renderMarketNewsIntelData(savedInit.data);
      }
    }
  } catch (_) {}

  loadMarketNewsIntel = window.loadMarketNewsIntel = patched;

  // Idle background warmup so tapping 盘面情报 on Mobile/Desktop paints in 0ms
  setTimeout(() => {
    try {
      if (typeof marketNewsInFlight !== 'undefined' && marketNewsInFlight) return;
      patched(false);
    } catch (_) {}
  }, 180);
})();
// === RELEASE 2026-12-09.49: Full Top-3 / Champion Reconciliation (Desktop Yearly Summary, Cache Sig, 3-Regime Proof Card, Overview Sim Pillar Label) ===
(function patchBacktestReconciliationR49() {
  function getFullSummary() {
    const ref = window.__refChartFullBacktestRef || (typeof decodedVipPayload === 'object' ? decodedVipPayload?.backtest_ref : null);
    if (ref && window.DingyingBacktest?.summarizeBacktest) {
      return { ref, summary: window.DingyingBacktest.summarizeBacktest(ref) };
    }
    const sum = typeof currentBacktestSummary === 'function' ? currentBacktestSummary() : null;
    return { ref, summary: sum };
  }

  function reconcileDesktopYearlySummary() {
    const tdxCard = document.querySelector('#vipTdxContent .tdx-card');
    const tbody = tdxCard?.querySelector('table tbody');
    const { summary } = getFullSummary();
    if (!tbody || !summary?.variants) return;

    const flagshipKey = window.DingyingCatalog?.FLAGSHIP_VARIANT_KEY
      || window.DingyingCatalog?.FLAGSHIP_ENGINE?.key
      || 'v4a';
    const top3 = [flagshipKey].filter(k => summary.variants[k]);
    const core10 = summary.variants.core10Equal;
    const hs = summary.variants.hs300;
    const cell = (val, isDd = false) => {
      if (!isNumber(val)) return '<td>—</td>';
      const num = isDd ? -Math.abs(val) : val;
      const cls = isDd ? 'down' : directionClass(num);
      return '<td class="' + cls + '">' + escapeHtml(formatPct(num, !isDd)) + '</td>';
    };

    tbody.querySelectorAll('tr.yearly-summary-row').forEach(tr => tr.remove());
    const totalTr = document.createElement('tr');
    totalTr.className = 'yearly-summary-row is-total';
    totalTr.innerHTML = '<td><strong>近 6 年累计</strong></td>' +
      top3.map(k => cell(summary.variants[k]?.totalReturnPct)).join('') +
      cell(core10?.totalReturnPct) +
      cell(hs?.totalReturnPct);

    const ddTr = document.createElement('tr');
    ddTr.className = 'yearly-summary-row is-dd';
    ddTr.innerHTML = '<td><strong>最大回撤</strong></td>' +
      top3.map(k => cell(summary.variants[k]?.maxDrawdownPct, true)).join('') +
      cell(core10?.maxDrawdownPct, true) +
      cell(hs?.maxDrawdownPct, true);

    tbody.appendChild(totalTr);
    tbody.appendChild(ddTr);
  }

  function reconcileMarketProofCard() {
    const proofCard = document.getElementById('strategyMarketProofCard');
    const { ref, summary } = getFullSummary();
    const yearly = Array.isArray(ref?.yearly) ? ref.yearly : [];
    if (!proofCard || !yearly.length || !summary?.variants) return;

    const findYr = yr => yearly.find(r => String(r?.yr) === String(yr));
    const y22 = findYr('2022'), y24 = findYr('2024'), y25 = findYr('2025');
    const yLatest = yearly[yearly.length - 1];
    if (!y22 || !y24 || !y25 || !yLatest) return;

    const catalog = window.DingyingCatalog;
    const flagshipEngine = catalog?.FLAGSHIP_ENGINE || { key: 'v4a' };
    const flagshipName = catalog?.getFlagshipName?.() || catalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
    const leadKey = catalog?.FLAGSHIP_VARIANT_KEY || flagshipEngine.key || 'v4a';
    const leadLabel = flagshipName;

    const valOf = (row, k) => Number(row?.[k]);
    const l22 = valOf(y22, leadKey);
    const lBull = ((1 + valOf(y24, leadKey) / 100) * (1 + valOf(y25, leadKey) / 100) - 1) * 100;
    const core10Bull = ((1 + Number(y24.core10Equal) / 100) * (1 + Number(y25.core10Equal) / 100) - 1) * 100;
    const hsBull = ((1 + Number(y24.hs300) / 100) * (1 + Number(y25.hs300) / 100) - 1) * 100;
    const lLatest = valOf(yLatest, leadKey);
    const bearAlpha = l22 - Number(y22.hs300);
    const latestAlpha = lLatest - Number(yLatest.hs300);

    const mkBars = (stratV, hsV) => {
      const maxAbs = Math.max(Math.abs(stratV), Math.abs(hsV), 15);
      const mkRow = (lbl, val, isStrat) => {
        const w = Math.max(6, Math.round((Math.abs(val) / maxAbs) * 100));
        const tone = val >= 0 ? 'is-up' : 'is-down';
        return '<div class="evb-row">' +
          '<span class="evb-lbl">' + escapeHtml(lbl) + '</span>' +
          '<div class="evb-track"><div class="evb-fill ' + tone + (isStrat ? ' is-strat' : '') + '" style="width:' + w + '%"></div></div>' +
          '<b class="evb-val ' + (val >= 0 ? 'up' : 'down') + '">' + (val >= 0 ? '+' : '') + val.toFixed(1) + '%</b>' +
        '</div>';
      };
      return '<div class="era-vis-bars">' + mkRow('旗舰', stratV, true) + mkRow('沪深300', hsV, false) + '</div>';
    };

    proofCard.innerHTML = `<div class="card-head">
        <div>
          <div class="card-title"><i class="fa-solid fa-award" aria-hidden="true"></i> 三轮极端行情真实答卷：涨时跟得上，跌时守得住</div>
          <div class="card-sub">直接提取自上方同源前复权逐年成绩单（当前旗舰「${escapeHtml(leadLabel)}」已含分红与双边 5bp 手续费；两项基准按收盘价直接计算、未计入 5bp 交易摩擦）</div>
        </div>
        <span class="pill pill-top">跨越完整牛熊周期</span>
      </div>
      <div class="market-proof-grid">
        <article class="proof-era-card is-bear">
          <div class="era-badge-row">
            <span class="era-tag">2022 · 深度熊市</span>
            <span class="pill pill-ok">逆市跑赢 ${escapeHtml(formatPct(bearAlpha))}</span>
          </div>
          <h4>大盘普跌时，守住钱袋子</h4>
          <div class="era-nums">
            <div><span>${escapeHtml(leadLabel)}</span><strong class="${directionClass(l22)}">${escapeHtml(formatPct(l22))}</strong></div>
            <div><span>同池10核心ETF等权（月末再平衡）</span><strong class="${directionClass(y22.core10Equal)}">${escapeHtml(formatPct(y22.core10Equal))}</strong></div>
            <div><span>沪深300（QFQ）</span><strong class="${directionClass(y22.hs300)}">${escapeHtml(formatPct(y22.hs300))}</strong></div>
          </div>
          ${mkBars(l22, Number(y22.hs300))}
          <p>当多数权益资产单边下挫时，系统果断切入黄金与十年国债/短融防御护盾，避免本金腰斩，大跌行情也能睡安稳觉。</p>
        </article>
        <article class="proof-era-card is-bull">
          <div class="era-badge-row">
            <span class="era-tag">2024–2025 · 主升浪行情</span>
            <span class="pill pill-gold">两年复利爆发</span>
          </div>
          <h4>风口来临时，紧跟领涨龙头</h4>
          <div class="era-nums">
            <div><span>${escapeHtml(leadLabel)}</span><strong class="${directionClass(lBull)}">${escapeHtml(formatPct(lBull))}</strong></div>
            <div><span>同池10核心ETF等权（月末再平衡）</span><strong class="${directionClass(core10Bull)}">${escapeHtml(formatPct(core10Bull))}</strong></div>
            <div><span>沪深300（QFQ）</span><strong class="${directionClass(hsBull)}">${escapeHtml(formatPct(hsBull))}</strong></div>
          </div>
          ${mkBars(lBull, hsBull)}
          <p>行情反转启动时第一时间切回最强宽基主线，不踏空、不早早下车，把主升浪转化为实打实的本金滚雪球。</p>
        </article>
        <article class="proof-era-card is-chop">
          <div class="era-badge-row">
            <span class="era-tag">${escapeHtml(yLatest.yr)} · 震荡分化期</span>
            <span class="pill pill-ok">跑赢大盘 ${escapeHtml(formatPct(latestAlpha))}</span>
          </div>
          <h4>市场转弱时，把利润留在账上</h4>
          <div class="era-nums">
            <div><span>${escapeHtml(leadLabel)}</span><strong class="${directionClass(lLatest)}">${escapeHtml(formatPct(lLatest))}</strong></div>
            <div><span>同池10核心ETF等权（月末再平衡）</span><strong class="${directionClass(yLatest.core10Equal)}">${escapeHtml(formatPct(yLatest.core10Equal))}</strong></div>
            <div><span>沪深300（QFQ）</span><strong class="${directionClass(yLatest.hs300)}">${escapeHtml(formatPct(yLatest.hs300))}</strong></div>
          </div>
          ${mkBars(lLatest, Number(yLatest.hs300))}
          <p>热点快速轮动、大盘承压回落阶段，靠严格纪律避开高位接盘与跨境高溢价陷阱，稳步保住牛市胜利果实。</p>
        </article>
      </div>`;
  }

  function reconcileOverviewSimPillarLabel() {
    const duet = document.getElementById('simVisualDuet');
    if (!duet) return;
    const flagshipEngine = window.DingyingCatalog?.FLAGSHIP_ENGINE || { key: 'v4a' };
    const flagshipName = window.DingyingCatalog?.getFlagshipName?.() || flagshipEngine.name || 'DY-Alpha 6.4';
    const correctLabel = '鼎盈 · ' + flagshipName;
    const lbls = duet.querySelectorAll('.dy-pillar-stage .dy-pillar-lbl');
    if (lbls.length >= 2) {
      lbls[1].textContent = correctLabel;
    }
  }

  function runAllReconciles() {
    try { reconcileDesktopYearlySummary(); } catch (_) {}
    try { reconcileMarketProofCard(); } catch (_) {}
    try { reconcileOverviewSimPillarLabel(); } catch (_) {}
  }

  if (typeof window.renderYearlyWinbarStrip === 'function') {
    const _prevWinbarR49 = window.renderYearlyWinbarStrip;
    renderYearlyWinbarStrip = window.renderYearlyWinbarStrip = function r49ReconciledWinbar() {
      const host = document.getElementById('yearlyWinbarStrip');
      const { summary } = getFullSummary();
      const flagshipKey = window.DingyingCatalog?.resolveFlagshipKey
        ? window.DingyingCatalog.resolveFlagshipKey(summary)
        : (summary?.variants?.v4a ? 'v4a' : summary?.bestKey);
      const topSig = (summary?.topKeys || []).join(',')
        + '|' + (summary?.variants?.[flagshipKey]?.totalReturnPct ?? '')
        + '|' + (summary?.variants?.core10Equal?.totalReturnPct ?? '');
      if (host && host.dataset.r49TopSig !== topSig) {
        host.dataset.winbarSig = '';
        host.dataset.r49TopSig = topSig;
      }
      const res = _prevWinbarR49.apply(this, arguments);
      reconcileDesktopYearlySummary();
      return res;
    };
  }

  if (typeof window.renderBacktestRefChart === 'function') {
    const _prevChartR49 = window.renderBacktestRefChart;
    renderBacktestRefChart = window.renderBacktestRefChart = function r49ReconciledChart() {
      const res = _prevChartR49.apply(this, arguments);
      runAllReconciles();
      return res;
    };
  }

  if (typeof window.renderOverviewSimVisualDuet === 'function') {
    const _prevDuetR49 = window.renderOverviewSimVisualDuet;
    renderOverviewSimVisualDuet = window.renderOverviewSimVisualDuet = function r49ReconciledDuet() {
      const res = _prevDuetR49.apply(this, arguments);
      reconcileOverviewSimPillarLabel();
      return res;
    };
  }

  if (typeof window.renderOverviewWealthSimulator === 'function') {
    const _prevSimR49 = window.renderOverviewWealthSimulator;
    renderOverviewWealthSimulator = window.renderOverviewWealthSimulator = function r49ReconciledSim() {
      const res = _prevSimR49.apply(this, arguments);
      reconcileOverviewSimPillarLabel();
      return res;
    };
  }

  setTimeout(runAllReconciles, 400);
})();
// === RELEASE 2026-12-09.49: Hero Right-Side (#overviewAutoMatrix) Instant-Paint SWR Cache (Zero Blank Delay) ===
(function patchHeroAutoMatrixInstantPaintR49() {
  const SUMMARY_SWR_KEY = 'dy_public_bt_summary_swr_v1';

  function readSummarySwr() {
    try {
      const obj = JSON.parse(localStorage.getItem(SUMMARY_SWR_KEY) || 'null');
      if (obj && obj.summary && obj.summary.variants && (Date.now() - (obj.at || 0)) < 24 * 3600 * 1000) {
        return obj.summary;
      }
    } catch (_) {}
    return null;
  }

  function writeSummarySwr(sum) {
    if (!sum || !sum.variants) return;
    try {
      localStorage.setItem(SUMMARY_SWR_KEY, JSON.stringify({ at: Date.now(), summary: sum }));
    } catch (_) {}
  }

  // 1. Hydrate publicBacktestSummaryCache synchronously before async Worker boot completes
  try {
    if (typeof publicBacktestSummaryCache !== 'undefined' && !publicBacktestSummaryCache) {
      const cached = readSummarySwr();
      if (cached) publicBacktestSummaryCache = cached;
    }
  } catch (_) {}

  // 2. Wrap renderOverviewAutoMatrix to persist any fresh summary into SWR cache
  if (typeof window.renderOverviewAutoMatrix === 'function') {
    const _prevMatrixR49 = window.renderOverviewAutoMatrix;
    renderOverviewAutoMatrix = window.renderOverviewAutoMatrix = function r49SwrAutoMatrix() {
      const res = _prevMatrixR49.apply(this, arguments);
      try {
        const s = typeof currentBacktestSummary === 'function' ? currentBacktestSummary() : null;
        const flagshipKey = window.DingyingCatalog?.FLAGSHIP_VARIANT_KEY
          || window.DingyingCatalog?.FLAGSHIP_ENGINE?.key
          || 'v4a';
        if (s && s.variants && s.variants[flagshipKey]) {
          writeSummarySwr(s);
        }
      } catch (_) {}
      return res;
    };
  }

  // 3. Paint Hero right-side telemetry matrix immediately on script parse (0ms, no blank void)
  function paintNow() {
    try {
      if (typeof renderOverviewAutoMatrix === 'function' && document.getElementById('overviewAutoMatrix')) {
        renderOverviewAutoMatrix();
      }
      if (typeof renderOverviewWealthSimulator === 'function' && document.getElementById('overviewWealthSimCard')) {
        renderOverviewWealthSimulator();
      }
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paintNow, { once: true });
  } else {
    paintNow();
  }
})();
// Public-only instant shell. Membership and ledger visibility are server-verified.
(function initPublicInstantShell() {
  const PUB_SPOT_SWR_KEY = 'dy_public_spot_swr_v1';
  function clearLegacyPrivateShell() {
    // Remove earlier account and ledger snapshots; never read or restore them.
    for (const key of ['dy_session_swr_v1', 'dy_public_ledger_swr_v1']) {
      try { localStorage.removeItem(key); } catch (_) {}
    }
  }
  clearLegacyPrivateShell();

  window.__hydrateInstantShellR50 = function hydratePublicInstantShell() {
    clearLegacyPrivateShell();
    try {
      const sp = JSON.parse(localStorage.getItem(PUB_SPOT_SWR_KEY) || 'null');
      if (sp && sp.prices && (Date.now() - (sp.at || 0)) < 12 * 3600 * 1000 && typeof liveSpotPrices === 'object' && liveSpotPrices) {
        for (const [k, v] of Object.entries(sp.prices)) {
          if (!liveSpotPrices[k] && Number(v) > 0) liveSpotPrices[k] = Number(v);
        }
        if (sp.stamp && typeof liveSpotStamp !== 'undefined' && !liveSpotStamp) liveSpotStamp = sp.stamp;
      }
    } catch (_) {}
    try {
      if (typeof renderOverviewAutoMatrix === 'function') renderOverviewAutoMatrix();
      if (typeof renderPublicLiveOverview === 'function') renderPublicLiveOverview();
    } catch (_) {}
  };

  // Only public spot prices are persisted, not account identity, VIP payload,
  // or the role-dependent public-ledger response. Always fetch the ledger.
  if (typeof window.renderPublicLiveOverview === 'function') {
    const previous = window.renderPublicLiveOverview;
    renderPublicLiveOverview = window.renderPublicLiveOverview = function persistPublicSpot() {
      const result = previous.apply(this, arguments);
      try {
        if (typeof liveSpotPrices === 'object' && liveSpotPrices && Object.keys(liveSpotPrices).length >= 3) {
          localStorage.setItem(PUB_SPOT_SWR_KEY, JSON.stringify({
            at: Date.now(), prices: liveSpotPrices,
            stamp: typeof liveSpotStamp === 'string' ? liveSpotStamp : ''
          }));
        }
      } catch (_) {}
      return result;
    };
  }
})();

// === RELEASE 2026-12-09.52: Decision Macro-Resonance Chip + Personal Ledger Execution Slippage Audit ===
(function patchDecisionMacroAndSlippageR52() {
  window.__jumpToMacroRadarR52 = function jumpToMacroRadarR52() {
    try {
      if (typeof switchTab === 'function') switchTab('news');
      setTimeout(() => {
        const el = document.getElementById('macroRadarCard');
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 180);
    } catch (_) {}
  };

  window.__buildMacroResonanceChipR52 = function buildMacroResonanceChipR52(decision) {
    try {
      const saved = JSON.parse(localStorage.getItem('dy_macro_radar_cache_v2') || 'null');
      const intel = saved?.data?.intelligence;
      if (!intel || !intel.regimeTitle) return '';
      const conv = decision?.intelligence?.conviction || 'moderate';
      const sigs = Array.isArray(intel.signals) ? intel.signals : [];
      const warnCnt = sigs.filter(s => s && (s.tone === 'warn' || s.tone === 'bad')).length;
      const goodCnt = sigs.filter(s => s && s.tone === 'good').length;
      const titleShort = String(intel.regimeTitle).split('·')[0].trim();
      const actionShort = String(intel.actionTag || titleShort).trim();

      let cls = '';
      let label = `宏观平稳 · ${titleShort}`;
      let tip = `机构资金与宏观风向：${intel.regimeTitle}（${actionShort}）。点击前往盘面情报查看完整 4 层雷达。`;
      if (conv === 'defensive' && warnCnt > 0) {
        cls = 'is-def';
        label = `防御共振 · 宏观预警`;
      } else if (conv !== 'defensive' && warnCnt >= 2) {
        cls = 'is-high';
        label = `宏观警惕 · ${actionShort}`;
      } else if (conv !== 'defensive' && goodCnt > 0 && warnCnt === 0) {
        cls = 'is-mid';
        label = `宏观共振 · ${titleShort}`;
      }
      return `<button type="button" class="intel-chip ${cls}" style="cursor:pointer;border:none;font:inherit;" title="${escapeHtml(tip)}" onclick="window.__jumpToMacroRadarR52()"><i class="fa-solid fa-radar" aria-hidden="true"></i>${escapeHtml(label)} ↗</button>`;
    } catch (_) {
      return '';
    }
  };

  function computeSlippageAudit(ledger) {
    const events = Array.isArray(ledger?.events) ? ledger.events : [];
    const barsMap = typeof latestMarketBars === 'object' && latestMarketBars ? latestMarketBars : null;
    if (!events.length || !barsMap) return null;

    let matched = 0;
    let totalNotional = 0;
    let totalSlipYuan = 0; // positive = paid more / sold lower than close (slippage cost); negative = beat close
    for (const ev of events) {
      if (!ev || (ev.type !== 'BUY' && ev.type !== 'SELL')) continue;
      const bars = Array.isArray(barsMap[ev.code]) ? barsMap[ev.code] : null;
      if (!bars || !bars.length) continue;
      const bar = bars.find(b => b && b.date === ev.date);
      const closePx = Number(bar?.close);
      const tradePx = Number(ev.price);
      const shares = Number(ev.shares);
      if (!(closePx > 0 && tradePx > 0 && shares > 0)) continue;
      const notional = closePx * shares;
      const diffYuan = ev.type === 'BUY'
        ? (tradePx - closePx) * shares
        : (closePx - tradePx) * shares;
      matched += 1;
      totalNotional += notional;
      totalSlipYuan += diffYuan;
    }
    if (!matched || totalNotional <= 0) return null;
    const avgBps = (totalSlipYuan / totalNotional) * 10000;
    return { matched, totalNotional, totalSlipYuan, avgBps };
  }

  function renderSlippageAuditBar() {
    try {
      const list = document.getElementById('myLiveChartAndList');
      if (!list || typeof loadMyLiveLedger !== 'function') return;
      const existing = document.getElementById('mySlippageAuditBarR52');
      const ledger = loadMyLiveLedger();
      const audit = computeSlippageAudit(ledger);
      if (!audit) {
        if (existing) existing.remove();
        return;
      }
      const beatClose = audit.totalSlipYuan <= 0;
      const toneColor = beatClose ? '#34d399' : '#f59e0b';
      const yuanTxt = `${beatClose ? '省下' : '偏离'} ¥${Math.abs(audit.totalSlipYuan).toFixed(2)}`;
      const bpsTxt = `${audit.avgBps > 0 ? '+' : ''}${audit.avgBps.toFixed(1)} bp`;
      const html = `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 13px;margin:10px 0 4px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);font-size:12px;color:#cbd5e1;">
        <span><i class="fa-solid fa-scale-balanced" style="color:#e6c687;margin-right:6px;" aria-hidden="true"></i><strong>实盘成交偏离体检</strong>（近 ${audit.matched} 笔可核对交易 vs 同日收盘参考价）</span>
        <span>平均滑点 <strong style="color:${toneColor};">${bpsTxt}</strong> · 累计 <strong style="color:${toneColor};">${yuanTxt}</strong></span>
      </div>`;
      if (existing) {
        existing.innerHTML = html;
      } else {
        const wrap = document.createElement('div');
        wrap.id = 'mySlippageAuditBarR52';
        wrap.innerHTML = html;
        list.insertAdjacentElement('afterbegin', wrap);
      }
    } catch (_) {}
  }

  if (typeof window.renderPersonalLedgerV2 === 'function') {
    const _prevLedgerR52 = window.renderPersonalLedgerV2;
    renderPersonalLedgerV2 = window.renderPersonalLedgerV2 = function r52LedgerWithSlippage() {
      const res = _prevLedgerR52.apply(this, arguments);
      renderSlippageAuditBar();
      return res;
    };
  }
})();


// === RELEASE 2026-12-09.53: Friday 14:45 Rebalance Calendar (.ics) Reminder + Intra-Week Black-Swan Holding Alert ===
(function patchFridayReminderAndIntraWeekAlertR53() {
  const LIMIT_20_SET = new Set(['159915', '588000']);

  function getNextBeijingFridayYmd() {
    const bjNow = new Date(Date.now() + 8 * 3600 * 1000);
    const wd = bjNow.getUTCDay(); // 0=Sun..5=Fri..6=Sat
    let add = (5 - wd + 7) % 7;
    const bjMins = bjNow.getUTCHours() * 60 + bjNow.getUTCMinutes();
    if (add === 0 && bjMins >= 15 * 60) add = 7;
    const target = new Date(bjNow.getTime() + add * 86400000);
    const y = target.getUTCFullYear();
    const m = String(target.getUTCMonth() + 1).padStart(2, '0');
    const d = String(target.getUTCDate()).padStart(2, '0');
    return `${y}${m}${d}`;
  }

  window.__buildFridayReminderIcsTextR53 = function buildFridayReminderIcsTextR53() {
    const startYmd = getNextBeijingFridayYmd();
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Dingying//Weekly Rebalance Reminder//CN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VTIMEZONE',
      'TZID:Asia/Shanghai',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'TZOFFSETFROM:+0800',
      'TZOFFSETTO:+0800',
      'TZNAME:CST',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      `UID:dingying-friday-rebalance-1445@dingying.cc.cd`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Shanghai:${startYmd}T144500`,
      `DTEND;TZID=Asia/Shanghai:${startYmd}T145600`,
      'RRULE:FREQ=WEEKLY;BYDAY=FR',
      'SUMMARY:鼎盈量化 · 周五尾盘调仓窗口 (14:45-14:56)',
      'DESCRIPTION:打开鼎盈终端核对本周调仓信号：\n1. 刷新实时行情并核对涨停熔断与高溢价提示\n2. 在 14:45-14:56 尾盘定型后按算股清单执行\n直达链接：https://dingying.cc.cd/',
      'URL:https://dingying.cc.cd/',
      'BEGIN:VALARM',
      'TRIGGER:-PT5M',
      'ACTION:DISPLAY',
      'DESCRIPTION:5分钟后进入鼎盈周五尾盘调仓窗口 (14:45)',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n') + '\r\n';
  };

  window.__downloadFridayReminderIcsR53 = function downloadFridayReminderIcsR53() {
    try {
      const ics = window.__buildFridayReminderIcsTextR53();
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dingying-friday-rebalance.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (_) {}
      }, 400);
      if (typeof showToast === 'function') {
        showToast('已导出「每周五 14:45 调仓提醒」日历文件，打开即可添加到手机或电脑日历。');
      }
    } catch (_) {
      if (typeof showToast === 'function') showToast('导出日历文件失败，请稍后重试。', true);
    }
  };

  // Collect currently held codes (personal ledger positions if active, else curHold selector)
  function collectActiveHeldCodes() {
    try {
      if (typeof getActiveLedgerPositionDetails === 'function') {
        const det = getActiveLedgerPositionDetails();
        if (det && Array.isArray(det.positions) && det.positions.length) {
          return det.positions.map(p => String(p.code));
        }
      }
      if (typeof hasVipAccess === 'function' && hasVipAccess() && typeof loadMyLiveLedger === 'function' && typeof computeLivePortfolioMetrics === 'function') {
        const m = computeLivePortfolioMetrics(loadMyLiveLedger(), typeof liveSpotPrices === 'object' ? liveSpotPrices : {});
        if (m && m.valid && Array.isArray(m.openPositions) && m.openPositions.length) {
          return m.openPositions.map(p => String(p.code));
        }
      }
      const sel = document.getElementById('curHold');
      if (sel && sel.value && sel.value !== 'NONE') return [String(sel.value)];
    } catch (_) {}
    return [];
  }

  function inspectHeldStress(codes) {
    const barsMap = typeof latestMarketBars === 'object' && latestMarketBars ? latestMarketBars : null;
    if (!barsMap || !codes.length) return [];
    const alerts = [];
    for (const code of codes) {
      const bars = Array.isArray(barsMap[code]) ? barsMap[code] : [];
      if (bars.length < 4) continue;
      const lastBar = bars[bars.length - 1];
      const prevBar = bars[bars.length - 2];
      const bar3Ago = bars[bars.length - 4];
      const spot = typeof liveSpotPrices === 'object' && liveSpotPrices && Number(liveSpotPrices[code]) > 0
        ? Number(liveSpotPrices[code])
        : Number(lastBar?.close);
      const prevClose = Number(prevBar?.close);
      const close3Ago = Number(bar3Ago?.close);
      if (!(spot > 0 && prevClose > 0)) continue;

      const dayChg = (spot / prevClose - 1) * 100;
      const chg3d = close3Ago > 0 ? (spot / close3Ago - 1) * 100 : 0;
      let ma30Pct = null;
      if (bars.length >= 30) {
        const slice30 = bars.slice(-30);
        const sum30 = slice30.reduce((s, b) => s + (Number(b?.close) || 0), 0);
        const ma30 = sum30 / slice30.length;
        if (ma30 > 0) ma30Pct = (spot / ma30 - 1) * 100;
      }

      const dayThr = LIMIT_20_SET.has(code) ? -7.0 : -4.5;
      const reasons = [];
      if (dayChg <= dayThr) reasons.push(`单日急跌 ${dayChg.toFixed(2)}%`);
      if (chg3d <= -8.0) reasons.push(`近3日累计 ${chg3d.toFixed(2)}%`);
      if (ma30Pct !== null && ma30Pct <= -3.0) reasons.push(`跌破 MA30 (${ma30Pct.toFixed(1)}%)`);
      if (reasons.length) {
        const name = (window.DingyingCatalog?.ETF_CATALOG?.[code]?.name) || code;
        alerts.push({ code, name, reasons });
      }
    }
    return alerts;
  }

  window.__buildIntraWeekRiskAlertR53 = function buildIntraWeekRiskAlertR53() {
    try {
      const held = collectActiveHeldCodes();
      const alerts = inspectHeldStress(held);
      if (!alerts.length) return '';
      const summary = alerts.map(a => `<strong>${escapeHtml(a.code)} ${escapeHtml(a.name)}</strong>（${escapeHtml(a.reasons.join(' · '))}）`).join('；');
      return `<div id="intraWeekRiskAlertR53" style="margin-top:10px;padding:10px 13px;border-radius:10px;background:rgba(248,113,113,0.09);border:1px solid rgba(248,113,113,0.32);font-size:12px;line-height:1.55;color:#fecaca;">
        <div style="font-weight:700;color:#fca5a5;margin-bottom:2px;"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" style="margin-right:6px;"></i>周内持仓异动风控预警</div>
        <div>检测到当前持仓触发急跌阈值：${summary}。主策略默认遵循周五收盘纪律以防周中震荡洗盘；若属突发黑天鹅，请结合风险承受度评估是否提前减仓切入国债/黄金护盾。</div>
      </div>`;
    } catch (_) {
      return '';
    }
  };

  // In-tab Beijing Friday 14:45-14:56 live toast reminder (once per Friday)
  function checkFridayWindowToast() {
    try {
      const bj = new Date(Date.now() + 8 * 3600 * 1000);
      if (bj.getUTCDay() !== 5) return;
      const mins = bj.getUTCHours() * 60 + bj.getUTCMinutes();
      if (mins < 14 * 60 + 45 || mins > 14 * 60 + 56) return;
      const todayKey = bj.toISOString().slice(0, 10);
      if (localStorage.getItem('dy_fri_alert_day_v1') === todayKey) return;
      localStorage.setItem('dy_fri_alert_day_v1', todayKey);
      if (typeof showToast === 'function') {
        showToast('已进入周五 14:45–14:56 调仓窗口，请点击「刷新价格」核对本周最终买卖股数！');
      }
    } catch (_) {}
  }
  setTimeout(checkFridayWindowToast, 4000);
  setInterval(checkFridayWindowToast, 60000);
})();
