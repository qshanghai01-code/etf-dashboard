// Personal ledger browsing workbench (Read-only Full-Auto Execution Log — Phase 47 Clean UX).
// Auto-hides filter inputs & pagination when records <= 5 so the read-only log never looks like a manual trade form.
let ledgerViewState = { owner: '', query: '', type: 'ALL', from: '', to: '', page: 1, pageSize: 20 };
let ledgerFilterTimer = 0;
let mobileLedgerFilterOpen = false;

function hasActiveLedgerFilters(f = ledgerViewState) {
  return Boolean((f.query && f.query.trim()) || (f.type && f.type !== 'ALL') || f.from || f.to);
}

function toggleMobileLedgerFilters() {
  mobileLedgerFilterOpen = !mobileLedgerFilterOpen;
  const panel = byId('ledgerFilterPanel');
  const btn = byId('btnToggleLedgerFilter');
  if (panel) panel.classList.toggle('is-open', mobileLedgerFilterOpen);
  if (btn) btn.setAttribute('aria-expanded', String(mobileLedgerFilterOpen));
}
window.toggleMobileLedgerFilters = toggleMobileLedgerFilters;

function ensureLedgerViewOwner() {
  const owner = getMyLedgerKey();
  if (ledgerViewState.owner !== owner) {
    ledgerViewState = { owner, query: '', type: 'ALL', from: '', to: '', page: 1, pageSize: 20 };
    mobileLedgerFilterOpen = false;
  }
}

function renderLedgerWorkbench(ledger) {
  ensureLedgerViewOwner();
  const box = byId('ledgerWorkbench');
  if (!box) return;
  const f = ledgerViewState;
  const totalCount = Array.isArray(ledger?.events) ? ledger.events.length : 0;
  const activeFilter = hasActiveLedgerFilters(f);
  const needFilterUi = totalCount > 5 || activeFilter;
  const showFilters = needFilterUi && (mobileLedgerFilterOpen || activeFilter);

  box.innerHTML = `<div class="ledger-list-title">
      <div>
        <strong>全自动交易与资金流水 <span class="pill pill-ok ledger-readonly-pill">只读记录 · 共 ${totalCount} 笔</span></strong>
        <span>系统每个调仓日按比例自动买卖并记账，下方仅展示历史成交，无需也不能手动改单</span>
      </div>
      <button type="button" id="btnToggleLedgerFilter" class="chip-btn ledger-filter-toggle ${activeFilter ? 'is-filtered' : ''} ${needFilterUi ? '' : 'is-compact-hidden'}" aria-expanded="${showFilters}" onclick="toggleMobileLedgerFilters()">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> ${activeFilter ? '筛选中' : '筛选流水'}
      </button>
    </div>
    <div id="ledgerFilterPanel" class="ledger-filters ${showFilters ? 'is-open' : ''} ${needFilterUi ? '' : 'is-compact-hidden'}">
      <div class="field ledger-search"><label for="ledgerSearch">标的 / 备注</label><input id="ledgerSearch" type="search" maxlength="100" placeholder="代码、名称或备注" value="${escapeHtml(f.query)}" oninput="setLedgerFilter('query',this.value)" /></div>
      <div class="field"><label for="ledgerTypeFilter">流水类型</label><select id="ledgerTypeFilter" onchange="setLedgerFilter('type',this.value)">${[['ALL','全部类型'],['BUY','自动买入'],['SELL','自动卖出'],['DEPOSIT','追加本金'],['WITHDRAW','转出资金']].map(([v,label])=>`<option value="${v}" ${f.type===v?'selected':''}>${label}</option>`).join('')}</select></div>
      <div class="field"><label for="ledgerFrom">起始日期</label><input id="ledgerFrom" type="date" value="${escapeHtml(f.from)}" onchange="setLedgerFilter('from',this.value)" /></div>
      <div class="field"><label for="ledgerTo">截止日期</label><input id="ledgerTo" type="date" value="${escapeHtml(f.to)}" onchange="setLedgerFilter('to',this.value)" /></div>
      <button class="btn btn-ghost btn-sm" onclick="clearLedgerFilters()">清除筛选</button>
    </div>
    <div id="ledgerFilterMessage" role="status"></div>
    <div id="ledgerRows"></div>
    <div id="ledgerPaginationBar" class="ledger-pagination ${totalCount > 5 ? '' : 'is-compact-hidden'}">
      <span id="ledgerPageInfo" aria-live="polite"></span>
      <div>
        <label for="ledgerPageSize">每页</label>
        <select id="ledgerPageSize" onchange="setLedgerFilter('pageSize',this.value)">${[10,20,50].map(n=>`<option value="${n}" ${f.pageSize===n?'selected':''}>${n} 条</option>`).join('')}</select>
        <button id="ledgerPrevPage" class="btn btn-ghost btn-sm" onclick="goLedgerPage(-1)">上一页</button>
        <button id="ledgerNextPage" class="btn btn-ghost btn-sm" onclick="goLedgerPage(1)">下一页</button>
      </div>
    </div>`;
  renderLedgerRows(ledger);
}

function renderLedgerRows(ledger = loadMyLiveLedger()) {
  const checked = window.DingyingLedger.validateLedger(ledger);
  const box = byId('ledgerRows');
  if (!box) return;
  if (!checked.ok) { box.innerHTML = ledgerErrorHtml(checked.issues); return; }
  const result = window.DingyingWorkbench.selectLedgerEvents(checked.ledger, ledgerViewState);
  ledgerViewState.page = result.page;
  const msgEl = byId('ledgerFilterMessage');
  if (msgEl) msgEl.innerHTML = result.error ? `<div class="alert alert-warn">${escapeHtml(result.error)}</div>` : '';
  const sourcePill = ev => String(ev.id || '').startsWith('AUTO_')
    ? '<span class="pill pill-ok">系统全自动</span>'
    : (ev.type === 'DEPOSIT' || ev.type === 'WITHDRAW')
      ? '<span class="pill pill-top">资金变动</span>'
      : '<span class="pill pill-warn">历史记录</span>';
  const rows = result.events.map(ev => {
    const p = eventPresentation(ev);
    return `<tr><td>${escapeHtml(ev.date)}</td><td><span class="pill ${p.tone}">${escapeHtml(p.label)}</span></td><td class="trade-detail">${escapeHtml(p.detail)}${ev.note ? `<small class="trade-note">${escapeHtml(ev.note)}</small>` : ''}</td><td>${sourcePill(ev)}</td></tr>`;
  }).join('');
  const cards = result.events.map(ev => {
    const p = eventPresentation(ev);
    return `<article class="etf-mcard"><div class="etf-mcard-top"><strong>${escapeHtml(ev.date)} <span class="pill ${p.tone}">${escapeHtml(p.label)}</span></strong>${sourcePill(ev)}</div><p class="trade-detail">${escapeHtml(p.detail)}</p>${ev.note ? `<p class="trade-note">${escapeHtml(ev.note)}</p>` : ''}</article>`;
  }).join('');
  const empty = result.total ? '当前筛选下没有记录，可清除筛选查看全部。' : '尚无交易流水，开启全自动交易后系统将自动建仓并记录每笔买卖。';
  box.innerHTML = `<div class="desktop-table-wrap"><table class="left-tbl"><thead><tr><th>日期</th><th>类型</th><th>成交明细 / 备注</th><th>执行方式</th></tr></thead><tbody>${rows || `<tr><td colspan="4" class="muted-copy">${empty}</td></tr>`}</tbody></table></div><div class="mobile-cards-wrap">${cards || `<div class="empty-live">${empty}</div>`}</div>`;

  const pageInfo = byId('ledgerPageInfo');
  if (pageInfo) pageInfo.textContent = `共 ${result.total} 条 · 筛选 ${result.matched} 条 · 第 ${result.page} / ${result.pages} 页`;
  const prevBtn = byId('ledgerPrevPage');
  if (prevBtn) prevBtn.disabled = result.page <= 1;
  const nextBtn = byId('ledgerNextPage');
  if (nextBtn) nextBtn.disabled = result.page >= result.pages;
  const pager = byId('ledgerPaginationBar');
  if (pager) pager.classList.toggle('is-compact-hidden', result.total <= 5 && result.pages <= 1);
}

function setLedgerFilter(key, value) {
  if (!['query', 'type', 'from', 'to', 'pageSize'].includes(key)) return;
  ledgerViewState[key] = key === 'pageSize' ? Number(value) : value;
  ledgerViewState.page = 1;
  clearTimeout(ledgerFilterTimer);
  ledgerFilterTimer = setTimeout(() => renderLedgerRows(), key === 'query' ? 120 : 0);
}

function clearLedgerFilters() {
  const owner = getMyLedgerKey();
  ledgerViewState = { owner, query: '', type: 'ALL', from: '', to: '', page: 1, pageSize: 20 };
  mobileLedgerFilterOpen = false;
  renderLedgerWorkbench(loadMyLiveLedger());
}

function goLedgerPage(delta) {
  ledgerViewState.page += delta;
  renderLedgerRows();
}

function cancelLedgerEdit() {}
function initLedgerWorkbenchUi() {}
