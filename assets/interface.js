// UI state and presentation. Accounting, catalogue and input checks live in shared/.
let decisionController = null, marketRequestId = 0, publicWritePending = false;
let publicSummaryFetchedAt = 0, lastAuthFocus = null, toastTimer = 0;
const SUMMARY_TTL_MS = 5 * 60 * 1000;
const byId = id => document.getElementById(id);
const isNumber = value => typeof value === 'number' && Number.isFinite(value);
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
    return `<tr><td>${escapeHtml(ev.date)}</td><td><span class="pill ${p.tone}">${escapeHtml(p.label)}</span></td><td class="trade-detail">${escapeHtml(p.detail)}</td><td>${deleteHandler ? `<button class="chip-btn" onclick="${deleteHandler}('${escapeHtml(ev.id)}')" aria-label="删除 ${escapeHtml(ev.date)} 的${escapeHtml(p.label)}记录">删除</button>` : ''}</td></tr>`;
  }).join('');
  const cards = events.map(ev => {
    const p = eventPresentation(ev);
    return `<article class="etf-mcard"><div class="etf-mcard-top"><strong>${escapeHtml(ev.date)} <span class="pill ${p.tone}">${escapeHtml(p.label)}</span></strong>${deleteHandler ? `<button class="chip-btn" onclick="${deleteHandler}('${escapeHtml(ev.id)}')">删除</button>` : ''}</div><p class="trade-detail">${escapeHtml(p.detail)}</p></article>`;
  }).join('');
  return `<div class="desktop-table-wrap"><table class="left-tbl"><thead><tr><th>日期</th><th>类型</th><th>成交 / 资金明细</th><th>操作</th></tr></thead><tbody>${rows || '<tr><td colspan="4">暂无记录</td></tr>'}</tbody></table></div><div class="mobile-cards-wrap">${cards || '<div class="empty-live">暂无记录</div>'}</div>`;
}

function renderPublicOverviewV2() {
  updateEmptyPublicPresentation(null);
  const kpis = byId('publicLiveKpis'), chart = byId('publicLiveChartSection'), list = byId('publicLiveLedgerView');
  if (!kpis || !chart || !list) return;
  const status = byId('publicSpotStatus'), badge = byId('publicScopeBadge');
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
  const ledger = loadPublicLiveLedger();
  const m = computeLivePortfolioMetrics(ledger, delayed ? {} : liveSpotPrices, { valuationMode: delayed ? 'delayed' : 'current', asOf });
  if (badge) badge.textContent = delayed ? '延迟 7 天公示' : '管理员完整视图';
  if (status) { status.textContent = delayed ? `公示截止 ${asOf}` : liveSpotStamp ? `行情 ${liveSpotStamp}` : '暂按记录价估值'; status.classList.toggle('ok', delayed || !!liveSpotStamp); }
  if (!m.valid) { kpis.innerHTML = ''; chart.innerHTML = ledgerErrorHtml(m.issues); list.innerHTML = '<p class="muted-copy">请管理员先核对账本。</p>'; return; }
  updateEmptyPublicPresentation(m);
  const returnValue = m.hasTrades && m.returnAvailable ? formatPct(m.liveTwrPct) : m.valuationBlocked ? '待截止日估值' : m.hasTrades ? '待估值核对' : '—';
  kpis.innerHTML = metricCard(delayed ? '截至公示日 · 净值收益率' : '按录入记录 · 净值收益率', returnValue, delayed ? `统计范围截至 ${asOf}，不代表当前账户` : m.estimated ? '部分行情缺失，含最近成交价估值' : '记录核算，不代表第三方审计', { tone: m.returnAvailable && m.hasTrades ? directionClass(m.liveTwrPct) : '', small: !m.returnAvailable, badge: delayed ? '延迟视图' : '记录估值' })
    + metricCard(delayed ? '已公开卖出 · 已实现盈亏' : '累计盈亏估算', m.hasTrades ? signedMoneyText(delayed ? m.realizedPnl : m.totalPnl) : '—', delayed ? '只计截止日前已录入的卖出，不含浮盈' : `现金 ${moneyText(m.cash)} · 净投入 ${moneyText(m.netInvested)}`, { tone: directionClass(delayed ? m.realizedPnl : m.totalPnl) })
    + metricCard('卖出记录盈利占比', m.closedCount ? formatPct(m.winRatePct, false) : '待卖出记录', m.closedCount ? `盈利 ${m.winCount} / ${m.closedCount} 笔，含部分卖出；小样本不代表稳定性` : '没有卖出样本，不计算胜率', { small: !m.closedCount })
    + metricCard(delayed ? '公示截止日' : '记账采样点回撤', delayed ? asOf : m.hasTrades ? formatPct(isNumber(m.maxDDPct) ? -m.maxDDPct : null, false) : '—', delayed ? '保留原七天延迟政策，不公开近期持仓' : '非逐日最大回撤，不能代替完整风险指标', { small: delayed });
  if (!m.hasTrades) chart.innerHTML = `<div class="empty-live"><strong>暂无可展示的成交记录</strong><p>${delayed ? '可能尚未录入，或记录仍在七天公示延迟期内。这里不会把回测当作实盘。' : '请依据券商成交回报录入，计划不自动计入账本。'}</p></div>`;
  else if (!m.returnAvailable) chart.innerHTML = `<div class="valuation-note"><span class="status-dot"></span><div><strong>先保持统计口径一致</strong><p>${escapeHtml(m.returnUnavailableReason)} ${delayed ? '当前仅展示已实现盈亏与已公开成交；接入历史截止日估值前，不绘制混合时点的收益曲线。' : ''}</p></div></div>`;
  else {
    chart.innerHTML = '<div class="my-chart-cap">记账采样点净值 · 非逐日曲线</div><div class="chart-wrap"><svg id="publicLiveSvg" class="chart-svg" viewBox="0 0 960 260"></svg><div id="publicLiveTip" class="tooltip-box"></div></div>';
    renderLiveSvgChart('publicLiveSvg', 'publicLiveTip', m.navPoints);
  }
  const closed = m.closedTrades.slice().reverse().slice(0, 8);
  const closedHtml = closed.map(t => `<article class="closed-record"><div><strong>${escapeHtml(t.code)} ${escapeHtml(t.name)}</strong><small>${escapeHtml(t.date)} · ${t.fullyClosed ? '本次全部卖出' : '部分卖出'} · ${t.shares.toLocaleString()} 股</small></div><div class="${directionClass(t.pnl)}"><strong>${signedMoneyText(t.pnl)}</strong><small>${formatPct(t.retPct)} · 含录入费用</small></div></article>`).join('');
  list.innerHTML = `<div class="scope-note">${delayed ? `仅包含 ${escapeHtml(asOf)} 及以前已公开的记录，不代表现在的持仓。` : '管理员可见完整记录；其他用户仍按七天延迟公示。'}</div>${closedHtml || '<p class="muted-copy">此范围内尚无卖出记录。</p>'}`;
}

function renderPersonalLedgerV2() {
  ensureLedgerViewOwner();
  const ledger = loadMyLiveLedger(), m = computeLivePortfolioMetrics(ledger, liveSpotPrices);
  const kpis = byId('myLiveKpis'), list = byId('myLiveChartAndList');
  if (!kpis || !list) return;
  const backupAt = Number(safeStorageGet(getMyLedgerKey() + '_last_export'));
  if (byId('myBackupStamp')) byId('myBackupStamp').textContent = backupAt ? `上次导出 ${formatBjTime(backupAt)}` : '尚无本机导出记录';
  if (!m.valid) { kpis.innerHTML = ''; list.innerHTML = ledgerErrorHtml(m.issues); return; }
  kpis.innerHTML = metricCard('我的净值收益率', m.hasTrades ? m.returnAvailable ? formatPct(m.liveTwrPct) : '待估值核对' : '—', m.hasTrades ? m.estimated ? '含最近成交价估值，请刷新行情' : '按实际录入成交核算' : '首笔成交后开始统计', { tone: m.returnAvailable && m.hasTrades ? directionClass(m.liveTwrPct) : '', small: !m.returnAvailable })
    + metricCard('累计盈亏估算', m.hasTrades ? signedMoneyText(m.totalPnl) : '—', `现金 ${moneyText(m.cash)} · 净投入 ${moneyText(m.netInvested)}`, { tone: directionClass(m.totalPnl) })
    + metricCard('已实现 / 未实现盈亏', m.hasTrades ? `${signedMoneyText(m.realizedPnl)} / ${signedMoneyText(m.unrealizedPnl)}` : '—', `共 ${m.eventsCount} 笔记录 · ${m.closedCount} 笔卖出`, { small: true })
    + metricCard('记账采样点回撤', m.hasTrades ? formatPct(isNumber(m.maxDDPct) ? -m.maxDDPct : null, false) : '—', '非逐日最大回撤；无估值依据时不计算');
  let html = m.returnUnavailableReason ? `<div class="alert alert-warn">${escapeHtml(m.returnUnavailableReason)} 盈亏金额仍按记录与现有行情估算。</div>` : '';
  if (m.estimated) html += `<div class="scope-note">${escapeHtml(m.missingPrices.join('、'))} 缺少盘口，暂按最近成交价估值，不代表最新价格。</div>`;
  if (m.hasTrades && m.returnAvailable) html += '<div class="my-chart-cap">记账采样点净值 · 非逐日曲线</div><div class="chart-wrap"><svg id="myLiveSvg" class="chart-svg" viewBox="0 0 960 260"></svg><div id="myLiveTip" class="tooltip-box"></div></div>';
  if (m.openPositions.length) html += `<div class="position-list">${m.openPositions.map(p => `<article class="position-row"><div><strong>${escapeHtml(p.code)} ${escapeHtml(p.name)}</strong><small>${p.shares.toLocaleString()} 股 · 均摊成本 ¥${p.avgCost.toFixed(3)}</small></div><div><strong class="${directionClass(p.unrealizedPnl)}">${signedMoneyText(p.unrealizedPnl)}</strong><small>${p.estimated ? '最近成交价' : '盘口价'} ¥${p.curPrice.toFixed(3)}</small></div></article>`).join('')}</div>`;
  const checked = window.DingyingLedger.validateLedger(ledger);
  html += '<div id="ledgerWorkbench"></div>';
  list.innerHTML = html;
  renderLedgerWorkbench(checked.ledger);
  refreshAccountConsistency();
  if (m.hasTrades && m.returnAvailable) renderLiveSvgChart('myLiveSvg', 'myLiveTip', m.navPoints);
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
      const note=byId('myEvNote').value.trim();if(note)ev.note=note;
      ledger.events.push(ev);
    }
    saveMyLiveLedger(ledger); renderMyLiveDashboard();
    byId('myEvShares').value = ''; byId('myEvPrice').value = ''; byId('myEvNote').value = '';
    setLedgerFeedback('已保存到当前浏览器。建议及时导出备份；计划和真实成交仍分别统计。', true);
  } catch (e) { setLedgerFeedback(e.message); }
}
function deletePersonalEventV2(id) {
  if (!hasVipAccess() || !confirm('确认删除这条成交记录？删除后将重新核对现金与持仓，可撤销上次保存。')) return;
  try { const ledger = loadMyLiveLedger(); ledger.events = ledger.events.filter(e => e.id !== id); saveMyLiveLedger(ledger); renderMyLiveDashboard(); setLedgerFeedback('已删除，其他流水已重新校验。', true); }
  catch (e) { setLedgerFeedback(e.message); }
}
function clearPersonalLedgerV2() {
  if (!hasVipAccess() || !confirm('清空当前账号在本浏览器的账本？建议先导出备份，可撤销上次保存。')) return;
  try { const ledger = loadMyLiveLedger(); saveMyLiveLedger(createEmptyLiveLedger(Number(ledger.initialCapital) || 80000)); renderMyLiveDashboard(); setLedgerFeedback('账本已清空。上一个版本仍可通过“撤销上次保存”恢复。', true); }
  catch (e) { setLedgerFeedback(e.message); }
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
    if (!confirm(`${ownerNote}将导入 ${checked.ledger.events.length} 条记录并替换当前本地账本。原账本保留为上次保存版本，确认继续？`)) return;
    saveMyLiveLedger(checked.ledger); cancelLedgerEdit(); renderMyLiveDashboard(); setLedgerFeedback('导入成功，已核对流水编号、日期、现金和持仓。', true);
  } catch (e) { setLedgerFeedback(`未导入：${e.message}`); }
}
function undoMyLedger() {
  if (!hasVipAccess()) return;
  const previous = safeStorageGet(getMyLedgerKey() + '_undo');
  if (!previous) { setLedgerFeedback('没有可撤销的上次保存记录。'); return; }
  try {
    const ledger = JSON.parse(previous), checked = window.DingyingLedger.validateLedger(ledger);
    if (!checked.ok) throw new Error('上一个版本未通过校验，请先导出原始备份后人工核对。');
    if (!confirm('恢复到上次保存前的本地账本？')) return;
    saveMyLiveLedger(ledger); cancelLedgerEdit(); renderMyLiveDashboard(); setLedgerFeedback('已恢复上次保存前的账本。', true);
  } catch (e) { setLedgerFeedback(e.message); }
}

function getMarketCodes() {
  const pool = POOL_PRESETS[byId('poolType').value] || POOL_PRESETS.G7M;
  return [...new Set([...pool.filter(c => !(byId('skipQdii').checked && c === '513100')), '511010', ...(byId('curHold').value === 'NONE' ? [] : [byId('curHold').value])])];
}
function planInputs() {
  return { capital: byId('capital').value, mode: byId('stratMode').value, currentHold: byId('curHold').value, poolType: byId('poolType').value, commRate: byId('commRate').value, minComm: byId('minComm').value, skipQdii: byId('skipQdii').checked };
}
function setPlanCopyEnabled(enabled) {
  document.querySelectorAll('[data-copy-plan]').forEach(button => { button.disabled = !enabled; button.title = enabled ? '复制当前有效的观察参考，不会下单' : '需先生成有效结果；参数变化或过期后不可复制'; });
}
function invalidateDecision(message = '参考已失效，请重新生成。', type = 'info') {
  clearTimeout(decisionRefreshTimer); decisionRequestId++;
  if (decisionController) decisionController.abort();
  decisionController = null; latestDecisionSummary = null; setPlanCopyEnabled(false);
  const action = byId('stripAction');
  if (action) { action.textContent = message; action.className = 'strip-val'; }
  const box = byId('decisionBox');
  if (box) { box.className = 'decision-wrap'; box.innerHTML = `<div class="alert alert-${type === 'warn' ? 'warn' : 'info'}" role="status">${escapeHtml(message)}</div>`; }
  if (byId('memoMsg')) byId('memoMsg').style.display = 'none';
  renderPlanSummary(null,message);
  return decisionRequestId;
}
function queueDecisionV2() {
  const id = invalidateDecision('正在核对参数，旧参考已失效。');
  if (!hasVipAccess()) return;
  if (preferencesNeedReview) { updateActiveEngineNotice();invalidateDecision('计划设置已恢复，请核对后点击“已核对当前参数”。','warn');return; }
  saveUserTradingState(); updateActiveEngineNotice();
  const values = planInputs(), signature = JSON.stringify(values), identity = getUserStateKey();
  const selected = byId('curHold');
  byId('stripHold').textContent = selected.options[selected.selectedIndex]?.text || '待核对';
  if (!Object.keys(latestMarketBars).length) { invalidateDecision('请先刷新行情，核对时间后再生成参考。', 'warn'); return; }
  if (values.capital === '' || !Number.isFinite(Number(values.capital)) || Number(values.capital) < 1000 || Number(values.capital) > 1e8 || values.commRate === '' || !Number.isFinite(Number(values.commRate)) || Number(values.commRate) < 0 || Number(values.commRate) > 0.01 || values.minComm === '' || !Number.isFinite(Number(values.minComm)) || Number(values.minComm) < 0 || Number(values.minComm) > 1000) { invalidateDecision('请填写有效的资金与佣金参数。', 'warn'); return; }
  try { window.DingyingPlanning.inspectMarketSnapshot(latestMarketBars, getMarketCodes(), latestMarketMeta); }
  catch (e) { invalidateDecision(e.message, 'warn'); return; }
  decisionRefreshTimer = setTimeout(async () => {
    if (id !== decisionRequestId) return;
    decisionController = new AbortController();
    try {
      const result = await apiRequest('/api/decision', { method: 'POST', signal: AbortSignal.any([decisionController.signal, AbortSignal.timeout(15000)]), body: JSON.stringify({ ...values, schemaVersion: 2, date: todayIsoBj(), marketBars: latestMarketBars, marketMeta: latestMarketMeta }) });
      if (id !== decisionRequestId || identity !== getUserStateKey() || !hasVipAccess()) return;
      renderServerDecision(result.decision);
      latestDecisionSummary.inputSignature = signature;
    } catch (e) {
      if (id !== decisionRequestId) return;
      invalidateDecision(e.name === 'TimeoutError' ? '服务器响应超时，请重试。' : `暂不能生成参考：${e.message}`, 'warn');
      if (e.status === 401 || e.status === 403) { setCurrentUser(null); decodedVipPayload = null; if (e.status === 401) setSessionToken(null); refreshEntireApp(); switchTab('account'); }
    }
  }, 180);
}
function renderDecisionStatus(decision) {
  renderPlanSummary(decision);
  byId('stripData').textContent = formatBjTime(decision.context.marketAsOf);
  const label = byId('planModeNote');
  if (label) label.textContent = '实时观察参考 · 不是已确认的周收盘计划';
}
async function copyPlanV2() {
  const summary = latestDecisionSummary;
  if (!hasVipAccess() || !summary || !summary.copyable) return;
  if (summary.expiresAt <= Date.now() || summary.inputSignature !== JSON.stringify(planInputs())) { invalidateDecision('参数已变化或参考已过期，请重新生成。', 'warn'); return; }
  try {
    await writeClipboard(summary.memoTxt);
    const msg = byId('memoMsg'); msg.textContent = '参考摘要已复制，请核对有效时间；这不是成交记录。'; msg.style.display = 'block';
    setTimeout(() => { msg.style.display = 'none'; }, 4000);
  } catch (e) { showToast('复制未成功，请允许剪贴板权限后重试。', true); }
}
async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(text); return; } catch (e) {} }
  const input = document.createElement('textarea'); input.value = text; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select();
  let ok = false; try { ok = document.execCommand('copy'); } finally { input.remove(); }
  if (!ok) throw new Error('复制失败');
}
function quoteTimestamp(quote) {
  return typeof quote?.timeStr === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(quote.timeStr) ? Date.parse(quote.timeStr.replace(' ', 'T') + '+08:00') : NaN;
}
async function fetchMarketDataV2(silent = false) {
  if (!hasVipAccess() || marketFetchInFlight) return;
  setMarketBusy(true);
  const requestId = ++marketRequestId, identity = getUserStateKey(), codes = getMarketCodes(), selection = codes.join(',');
  const button = byId('btnLiveFetch'); button.disabled = true; button.textContent = '正在刷新行情…';
  latestMarketBars = {}; latestMarketMeta = {}; liveSpotPrices = {}; liveSpotStamp = '';
  invalidateDecision('行情正在更新，暂不生成或复制旧参考。');
  byId('stripData').textContent = '同步中';
  try {
    const [results, spots] = await Promise.all([Promise.all(codes.map(async code => ({ code, ...(await fetchSingleEtfBars(code)) }))), fetchLiveSpotMap()]);
    if (requestId !== marketRequestId || identity !== getUserStateKey() || !hasVipAccess()) return;
    if (getMarketCodes().join(',') !== selection) throw new Error('候选范围已变化，请按当前方案重新刷新行情。');
    const nextBars = {}, nextMeta = {}, sources = new Set();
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
    const context = window.DingyingPlanning.inspectMarketSnapshot(nextBars, codes, nextMeta);
    latestMarketBars = nextBars; latestMarketMeta = nextMeta;
    for (const [code, quote] of Object.entries(spots)) if (quote.date === context.dataDate && Number.isFinite(quoteTimestamp(quote)) && quote.price > 0) liveSpotPrices[code] = quote.price;
    liveSpotStamp = formatBjTime(context.marketAsOf);
    byId('stripData').textContent = liveSpotStamp; byId('step1Num').className = 'step-num done';
    setStatus(`<strong>所需行情已核对</strong> · ${escapeHtml(liveSpotStamp)}（北京时间）<br>${escapeHtml([...sources].join(' / '))} · 当前方案所需 ${codes.length}/${codes.length} 只齐全。盘中数据仅作观察，未确认为周收盘计划。`, 'ok');
    renderMyLiveDashboard(); renderPublicLiveOverview(); recalc();
  } catch (e) {
    if (requestId !== marketRequestId || identity !== getUserStateKey()) return;
    latestMarketBars = {}; latestMarketMeta = {}; liveSpotPrices = {}; liveSpotStamp = '';
    invalidateDecision(`本轮行情未就绪：${e.message}`, 'warn');
    byId('step1Num').className = 'step-num warn'; byId('stripData').textContent = '未通过核对';
    setStatus(`<strong>本轮未生成参考</strong><br>${escapeHtml(e.message)} 旧参考已失效，可稍后重试。`, 'warn');
    renderMyLiveDashboard(); renderPublicLiveOverview();
    if (!silent) showToast('行情未通过核对，未生成新参考。', true);
  } finally {
    if (requestId === marketRequestId) { setMarketBusy(false);button.disabled = false; button.textContent = '刷新行情'; }
  }
}
async function refreshPublicValuationV2(silent = false) {
  const button = byId('btnPublicLiveSpot'); if (button) { button.disabled = true; button.textContent = '正在同步…'; }
  try {
    await fetchPublicLiveLedger(true, true);
    if (isAdminUser() && publicLedgerLoaded) {
      liveSpotPrices = {}; liveSpotStamp = '';
      const spots = await fetchLiveSpotMap(), dates = [];
      for (const [code, quote] of Object.entries(spots)) {
        const stamp = quoteTimestamp(quote);
        if (Number.isFinite(stamp) && stamp <= Date.now() + 120000 && Date.now() - stamp < 7 * 86400000 && quote.price > 0) { liveSpotPrices[code] = quote.price; dates.push(stamp); }
      }
      if (dates.length) liveSpotStamp = formatBjTime(Math.min(...dates));
      if (hasVipAccess()) renderMyLiveDashboard();
    }
    renderPublicLiveOverview();
  } catch (e) { if (!silent) showToast(`同步失败：${e.message}`, true); }
  finally { if (button) { button.disabled = false; button.textContent = isAdminUser() ? '同步记录与行情' : '同步公开记录'; } }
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
  if (byId('presetDescription')) byId('presetDescription').textContent = preset.id === 'v4m' ? '在常用候选池增加医药 ETF。不代表只买医药，也不保证收益增强。' : preset.detail + '。切换方案不会改动你的成交记录。';
  const summary = currentBacktestSummary();
  const history = summary ? `已发布历史区间：${summary.startDate} — ${summary.endDate}；区间最高总收益版本：${catalog.VARIANT_LABELS[summary.bestKey] || '待核对'}。` : '历史摘要尚未就绪，不显示固定收益数字。';
  byId('activeEngineNotice').innerHTML = `<strong>当前方案：${escapeHtml(preset.label)}</strong><span class="engine-detail">${escapeHtml(preset.detail)}</span><small>${escapeHtml(history)} 历史最佳不会自动替你切换当前方案。</small>`;
  const notice = byId('strategyVersionNotice');
  if (notice) notice.innerHTML = `<strong>默认方案：医药增强版</strong> · 标准评分 + G7M。已有用户选择保留，不强制迁移。<br>${summary ? `历史数据：${escapeHtml(summary.systemVersion)} · ${escapeHtml(summary.startDate)} 至 ${escapeHtml(summary.endDate)} · ${summary.points} 个净值点。` : '历史数据待核对。'}<br><small>当前网页生成实时观察参考，不将盘中价格与周收盘回测直接视为同一执行结果。历史模拟不代表实盘或未来表现。</small>`;
}

function buildMemberGate(title) {
  const user = getCurrentUser();
  return `<section class="vip-gate-card"><div class="member-eyebrow"><span class="vip-tag active">VIP 会员工作台</span><span>${user ? `${escapeHtml(user.username)} · 尚无有效会员权限` : '先了解，再决定'}</span></div><h2>${escapeHtml(title)}</h2><p class="member-lead">把每周的判断和真实成交分开，让每一步都有依据。</p><div class="member-benefits"><div><b>01</b><strong>行情与目标配置</strong><span>先核对数据，再查看方案参考</span></div><div><b>02</b><strong>同源历史比较</strong><span>区间、收益与回撤一起看</span></div><div><b>03</b><strong>独立成交账本</strong><span>按实际回报记录，支持备份恢复</span></div></div><div class="vip-gate-grid vip-teaser-dynamic"><div class="vip-blur-box"><div class="vip-teaser-win-label">医药增强版 · 历史模拟总收益</div><div class="vip-teaser-win-pct">读取中</div><div class="vip-teaser-hs300-pct">正在核对已发布数据…</div></div><div class="vip-blur-box"><div class="teaser-risk-title">不只看收益，也看风险</div><div class="teaser-risk-values">年化与最大回撤将在数据核对后显示</div><div class="teaser-risk-note">历史模拟不代表实盘收益，不保证未来表现。</div></div></div><div class="member-actions"><button class="btn btn-gold" onclick="switchTab('account'); document.getElementById('membershipInfo')?.scrollIntoView({behavior:'smooth'})">${user ? '查看开通方式' : '了解会员权益'} →</button>${user ? '<button class="btn btn-ghost" onclick="copyMyUsername()">复制我的账号</button>' : '<button class="btn btn-ghost" onclick="openAuthModal(\'register\')">注册账号</button><button class="member-login" onclick="openAuthModal(\'login\')">已有账号？登录</button>'}<button class="member-retry" onclick="loadPublicBacktestSummaryTeaser(true)">重试摘要</button></div><p class="member-disclaimer">开通有效 VIP 后可使用专享区。注册不自动开通会员；不连接券商，不自动下单，不承诺收益。</p></section>`;
}
async function loadSummaryV2(force = false) {
  if (hasVipAccess()) { updateActiveEngineNotice(); return; }
  if (!document.querySelector('.vip-teaser-dynamic')) return;
  try {
    if (force || !publicBacktestSummaryCache || Date.now() - publicSummaryFetchedAt > SUMMARY_TTL_MS) {
      if (!publicBacktestSummaryPromise) publicBacktestSummaryPromise = apiRequest('/api/public-backtest-summary', { method: 'GET' }).then(result => {
        if (!result?.ok || !result.summary || !result.summary.variants?.v4m || !isNumber(result.summary.variants.v4m.totalReturnPct)) throw new Error('历史摘要暂不可用');
        publicBacktestSummaryCache = result.summary; publicSummaryFetchedAt = Date.now(); return result.summary;
      }).finally(() => { publicBacktestSummaryPromise = null; });
      await publicBacktestSummaryPromise;
    }
    const s = publicBacktestSummaryCache, chosen = s.variants.v4m, benchmark = s.variants.hs300;
    document.querySelectorAll('.vip-teaser-dynamic').forEach(box => {
      box.querySelector('.vip-teaser-win-label').textContent = `医药增强版 · 历史模拟总收益（${s.startDate} — ${s.endDate}）`;
      const pct = box.querySelector('.vip-teaser-win-pct'); pct.textContent = formatPct(chosen.totalReturnPct); pct.className = 'vip-teaser-win-pct ' + directionClass(chosen.totalReturnPct);
      box.querySelector('.vip-teaser-hs300-pct').textContent = `同期沪深300 ${formatPct(benchmark?.totalReturnPct)} · 数据来自已发布回测`;
      const risk = box.querySelector('.teaser-risk-values');
      if (risk) risk.innerHTML = `<div><span>年化收益</span><strong>${formatPct(chosen.cagrPct)}</strong></div><div><span>最大回撤</span><strong>${isNumber(chosen.maxDrawdownPct) ? formatPct(-chosen.maxDrawdownPct, false) : '—'}</strong></div>`;
      const note = box.querySelector('.teaser-risk-note');
      if (note) note.textContent = `${isNumber(chosen.cagrPct) ? '' : '不足一年或尚无年化数据，不展示年化。'}历史模拟不代表实盘，不保证未来表现。`;
    });
    updateActiveEngineNotice();
  } catch (e) {
    document.querySelectorAll('.vip-teaser-dynamic').forEach(box => {
      box.querySelector('.vip-teaser-win-pct').textContent = '暂不可用';
      box.querySelector('.vip-teaser-hs300-pct').textContent = '未用旧数字替代，可点击“重试摘要”。';
      const risk = box.querySelector('.teaser-risk-values'); if (risk) risk.textContent = '等待同源数据核对';
    });
  }
}
function renderAccountPanel() {
  renderAccountPanelBase();
  const box = byId('accountPanelBody'), user = getCurrentUser(), active = hasVipAccess();
  const config = window.DINGYING_CONFIG || {};
  let supportUrl = '';
  try { const url = new URL(config.supportUrl); if (url.protocol === 'https:' && !url.username && !url.password) supportUrl = url.href; } catch (e) {}
  const section = document.createElement('section'); section.id = 'membershipInfo'; section.className = 'card membership-info';
  section.innerHTML = `<div class="card-head"><div><div class="card-title">${active ? '会员使用指南' : '先看清权益，再选择开通'}</div><div class="card-sub">提供工作流程与记录工具，不提供收益保证。</div></div><span class="pill ${active ? 'pill-gold' : 'pill-top'}">${active ? '权限有效' : user ? '已注册 · 未开通' : '游客可先了解'}</span></div><div class="benefits-table"><div><strong>功能</strong><strong>公开浏览</strong><strong>有效 VIP</strong></div><div><span>延迟公开成交与历史摘要</span><span>可查看</span><span>可查看</span></div><div><span>当前方案与行情观察参考</span><span>使用说明</span><span>可使用</span></div><div><span>完整历史曲线与年度对比</span><span>摘要</span><span>可查看</span></div><div><span>个人本地账本与备份恢复</span><span>使用说明</span><span>可使用</span></div></div><div class="membership-next"><div><strong>${active ? '按流程使用，按实际成交记账' : '开通流程：注册账号 → 确认服务条款 → 管理员开通'}</strong><p>${config.membershipTerms ? escapeHtml(config.membershipTerms) : '本站尚未配置公开价格与期限说明，请先通过已知管理员渠道确认，不要向陌生收款信息付款。'}</p></div><div class="membership-buttons">${active ? '<button class="btn btn-primary" onclick="switchTab(\'calc\')">进入本周计划 →</button>' : !user ? '<button class="btn btn-primary" onclick="openAuthModal(\'register\')">先创建账号</button>' : '<button class="btn btn-primary" onclick="copyMyUsername()">复制账号，便于开通核对</button>'}${supportUrl ? `<a class="btn btn-ghost" href="${escapeHtml(supportUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(config.supportLabel || '了解开通方式')}</a>` : '<span class="support-unconfigured">正式客服入口待站点管理员配置</span>'}</div></div><p class="muted-copy">历史曲线属于模拟，不是你的账户业绩。个人账本目前仅保存在当前浏览器，请定期备份。</p>`;
  box.appendChild(section);
}
async function copyMyUsername() {
  if (!getCurrentUser()) { openAuthModal('register'); return; }
  try { await writeClipboard(getCurrentUser().username); showToast('账号已复制。请仅通过已确认的管理员渠道申请开通。'); }
  catch (e) { showToast('复制失败，请手动记录账号。', true); }
}
function renderAdminPanel() {
  renderAdminPanelBase();
  if (!isAdminUser()) return;
  renderPendingVipNotice();
  const card = document.querySelector('.admin-danger-zone');
  if (!card) return;
  const ledger = loadPublicLiveLedger(), m = computeLivePortfolioMetrics(ledger, liveSpotPrices);
  const table = card.querySelector('.desktop-table-wrap');
  if (table) table.remove();
  const list = document.createElement('div'); list.className = 'admin-ledger-list'; list.innerHTML = eventListHtml((m.valid ? ledger.events : []).slice().reverse(), 'adminDeletePublicLiveEvent'); card.appendChild(list);
  const notice = document.createElement('div'); notice.className = 'admin-ledger-note';
  notice.innerHTML = !m.valid ? ledgerErrorHtml(m.issues) : `<div class="scope-note">${publicLedgerError ? escapeHtml(publicLedgerError) : `保存到服务器 · 版本时间 ${escapeHtml(formatBjTime(publicLedgerUpdatedAt))}。多人同时修改时会阻止覆盖。`} ${escapeHtml(publicLedgerMigrationNote || '')}</div>`;
  card.insertBefore(notice, card.querySelector('.kpi-row'));
}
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
    const focusable = [...byId('authModal').querySelectorAll('button, input, [tabindex="0"]')].filter(el => !el.disabled && el.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    expirePlanIfNeeded();
    if (!hasVipAccess()) loadPublicBacktestSummaryTeaser();
  });
  setInterval(expirePlanIfNeeded, 10000);
  window.addEventListener('storage', event => {
    if (event.key === getMyLedgerKey() && hasVipAccess()) { renderMyLiveDashboard(); setLedgerFeedback('此账本已在另一标签页更新，请核对最新记录。', true); }
    if (event.key === AUTH_TOKEN_KEY) { invalidateDecision('登录状态已变化，请刷新页面核对。', 'warn'); showToast('另一标签页修改了登录状态，请刷新。', true); }
  });
}
function expirePlanIfNeeded() {
  if (latestDecisionSummary && (!hasVipAccess() || latestDecisionSummary.expiresAt <= Date.now())) invalidateDecision('参考已过期，请刷新行情后重新生成。', 'warn');
  const user = getCurrentUser();
  if (user && user.role !== 'admin' && user.isVip === true && !hasVipAccess(user)) {
    setCurrentUser({ ...user, isVip: false }); decodedVipPayload = null;
    marketRequestId++; setMarketBusy(false); latestMarketBars = {}; latestMarketMeta = {};
    refreshEntireApp();
  }
}
