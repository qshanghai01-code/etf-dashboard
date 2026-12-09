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

// RELEASE 2026-12-09.56: Anti-VIP-Sharing Client Defense (Layers 3 & 4)
// - Layer 3: Evicted-session friendly modal + login kick-out toast + tab-return session check
// - Layer 4A: Subtle dynamic diagonal user watermark on VIP real-time holdings & AI macro intel views
// - Layer 4B: Admin 7-day sharing & multi-subnet anomaly leaderboard with one-click force-logout
(function initAntiSharingClientR56() {
  if (typeof window === 'undefined' || window.__dyAntiSharingR56Init) return;
  window.__dyAntiSharingR56Init = true;

  let lastEvictModalAt = 0;
  let lastWmKey = '';

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function maskUserLabel(username) {
    const u = String(username || '').trim();
    if (!u) return 'VIP';
    if (u.length <= 2) return u[0] + '*';
    if (u.length <= 4) return u.slice(0, 1) + '**' + u.slice(-1);
    return u.slice(0, 2) + '***' + u.slice(-2);
  }

  function showSessionEvictedModal(message, reason) {
    const now = Date.now();
    if (now - lastEvictModalAt < 4000) return;
    lastEvictModalAt = now;

    const existing = document.getElementById('dySessionEvictedModalR56');
    if (existing) existing.remove();

    const isGuard = reason === 'SHARING_GUARD';
    const isAdmin = reason === 'ADMIN_REVOKED';
    const title = isGuard
      ? '账号触发防共享安全保护'
      : (isAdmin ? '会话已被管理员下线' : '账号已在其他设备登录');
    const accent = isGuard || isAdmin ? '#f87171' : '#f59e0b';
    const border = isGuard || isAdmin ? 'rgba(248,113,113,0.42)' : 'rgba(245,158,11,0.42)';
    const bg = isGuard || isAdmin ? 'rgba(248,113,113,0.12)' : 'rgba(245,158,11,0.12)';

    const wrap = document.createElement('div');
    wrap.id = 'dySessionEvictedModalR56';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(6,8,13,0.78);backdrop-filter:blur(6px);';
    wrap.innerHTML = `
      <div style="width:100%;max-width:420px;border-radius:16px;background:#11141c;border:1px solid ${border};box-shadow:0 24px 64px rgba(0,0,0,0.65);padding:20px 20px 18px;color:#e5e7eb;font-family:inherit;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
          <div style="width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${bg};color:${accent};font-size:16px;flex-shrink:0;">
            <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          </div>
          <div style="font-size:15px;font-weight:700;color:#f8fafc;">${esc(title)}</div>
        </div>
        <div style="font-size:13px;line-height:1.65;color:#cbd5e1;margin-bottom:16px;">${esc(message || '当前设备会话已失效，请重新登录。')}</div>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" data-dy-evict-close style="padding:8px 14px;border-radius:9px;border:1px solid rgba(148,163,184,0.28);background:transparent;color:#cbd5e1;font-size:13px;cursor:pointer;">我知道了</button>
          <button type="button" data-dy-evict-relogin style="padding:8px 16px;border-radius:9px;border:1px solid rgba(212,175,55,0.55);background:linear-gradient(135deg,#d4af37,#b88c24);color:#0b0e14;font-weight:700;font-size:13px;cursor:pointer;">重新登录</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    wrap.querySelector('[data-dy-evict-close]')?.addEventListener('click', () => wrap.remove());
    wrap.querySelector('[data-dy-evict-relogin]')?.addEventListener('click', () => {
      wrap.remove();
      if (typeof window.openAuthModal === 'function') window.openAuthModal('login');
    });
    wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
  }

  // Layer 3: Intercept /api/* responses to surface eviction notices & login kick-out toasts
  const origFetch = window.fetch.bind(window);
  window.fetch = async function wrappedFetchR56(input, init) {
    const res = await origFetch(input, init);
    try {
      const urlStr = typeof input === 'string' ? input : String(input?.url || '');
      if (urlStr.includes('/api/')) {
        if (res.status === 401) {
          res.clone().json().then((data) => {
            if (data && data.sessionEvicted) {
              showSessionEvictedModal(data.error, data.evictedReason);
            }
          }).catch(() => {});
        } else if (res.ok && urlStr.includes('/api/login')) {
          res.clone().json().then((data) => {
            if (data && data.ok && Number(data.evictedOlderSessions) > 0 && typeof window.showToast === 'function') {
              window.showToast(`登录成功（已自动下线较早登录的 ${data.evictedOlderSessions} 台设备，单账号最多 2 台同时在线）`);
            }
            setTimeout(() => { syncVipWatermarks(); maybeMountAdminMonitor(); }, 400);
          }).catch(() => {});
        } else if (res.ok && (urlStr.includes('/api/me') || urlStr.includes('/api/logout'))) {
          setTimeout(() => { syncVipWatermarks(); maybeMountAdminMonitor(); }, 250);
        }
      }
    } catch (_) {}
    return res;
  };

  // Layer 3: Silent session check when returning to tab after >= 3 minutes away
  let hiddenSince = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenSince = Date.now();
    } else if (hiddenSince && Date.now() - hiddenSince >= 3 * 60 * 1000) {
      hiddenSince = 0;
      try {
        if (typeof window.getSessionToken === 'function' && window.getSessionToken() && typeof window.apiRequest === 'function') {
          window.apiRequest('/api/me').catch(() => {});
        }
      } catch (_) {}
    }
  });

  // Layer 4A: Ultra-subtle dynamic diagonal watermark on VIP real-time holdings & AI macro intel views
  const WM_TARGETS = ['vipCalcContent', 'marketIntelHost', 'vipTdxContent'];

  function buildWatermarkDataUri(labelText) {
    const safe = esc(labelText);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="170" viewBox="0 0 320 170"><text x="160" y="92" fill="#f5d996" fill-opacity="0.048" font-family="system-ui,-apple-system,sans-serif" font-size="13" font-weight="600" text-anchor="middle" transform="rotate(-22 160 92)">${safe}</text></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }

  function syncVipWatermarks() {
    try {
      const user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      const isVip = Boolean(user && typeof window.hasVipAccess === 'function' && window.hasVipAccess(user));
      const todayBj = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
      const wmKey = isVip ? `${user.id || 0}:${user.username || ''}:${todayBj}` : '';

      if (!isVip) {
        if (lastWmKey !== '') {
          lastWmKey = '';
          WM_TARGETS.forEach(id => {
            const el = document.getElementById(id);
            const ov = el?.querySelector(':scope > .dy-vip-wm-r56');
            if (ov) ov.remove();
          });
        }
        return;
      }

      const label = `鼎盈 VIP · ${maskUserLabel(user.username)} · #${user.id || '--'} · ${todayBj}`;
      const bgImg = buildWatermarkDataUri(label);
      WM_TARGETS.forEach(id => {
        const host = document.getElementById(id);
        if (!host) return;
        const cs = window.getComputedStyle(host);
        if (cs.position === 'static') host.style.position = 'relative';
        let ov = host.querySelector(':scope > .dy-vip-wm-r56');
        if (!ov) {
          ov = document.createElement('div');
          ov.className = 'dy-vip-wm-r56';
          ov.setAttribute('aria-hidden', 'true');
          ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;user-select:none;z-index:4;border-radius:inherit;background-repeat:repeat;';
          host.appendChild(ov);
        }
        if (ov.dataset.wmKey !== wmKey) {
          ov.style.backgroundImage = bgImg;
          ov.dataset.wmKey = wmKey;
        }
      });
      lastWmKey = wmKey;
    } catch (_) {}
  }

  // Layer 4B: Admin 7-day sharing & multi-subnet anomaly leaderboard inside #adminPanelBody
  function fmtBjShort(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return '--';
    const d = new Date(n + 8 * 3600 * 1000);
    return `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  }

  function riskBadgeHtml(level) {
    if (level === 'high') {
      return '<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(248,113,113,0.16);color:#fca5a5;border:1px solid rgba(248,113,113,0.35);">高危</span>';
    }
    if (level === 'watch') {
      return '<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(245,158,11,0.16);color:#fcd34d;border:1px solid rgba(245,158,11,0.35);">关注</span>';
    }
    return '<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(52,211,153,0.12);color:#6ee7b7;border:1px solid rgba(52,211,153,0.28);">正常</span>';
  }

  async function refreshAdminMonitor() {
    const card = document.getElementById('adminSharingAnomaliesCardR56');
    const bodyEl = card?.querySelector('[data-dy-anomalies-body]');
    const metaEl = card?.querySelector('[data-dy-anomalies-meta]');
    if (!bodyEl || typeof window.apiRequest !== 'function') return;
    bodyEl.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:10px 0;">正在拉取近 7 天异常登录与互踢审计…</div>';
    try {
      const data = await window.apiRequest('/api/admin/sharing-anomalies');
      const items = Array.isArray(data?.items) ? data.items : [];
      const sum = data?.summary || { totalTracked: items.length, highRisk: 0, watch: 0 };
      if (metaEl) {
        metaEl.innerHTML = `已追踪 <strong>${sum.totalTracked}</strong> 个活跃账号 · 高危 <strong style="color:#fca5a5;">${sum.highRisk}</strong> · 关注 <strong style="color:#fcd34d;">${sum.watch}</strong>`;
      }
      if (!items.length) {
        bodyEl.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:10px 0;">近 7 天暂无非管理员登录审计记录。</div>';
        return;
      }
      const rowsHtml = items.map(it => `
        <tr style="border-top:1px solid rgba(148,163,184,0.12);">
          <td style="padding:8px 6px;white-space:nowrap;">
            <span style="font-weight:600;color:#f8fafc;">${esc(it.username)}</span>
            <span style="font-size:11px;color:#94a3b8;margin-left:4px;">#${it.userId}</span>
            ${it.isVip ? '<span style="margin-left:4px;font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(212,175,55,0.18);color:#f5d996;">VIP</span>' : ''}
          </td>
          <td style="padding:8px 6px;">${riskBadgeHtml(it.riskLevel)}</td>
          <td style="padding:8px 6px;text-align:right;font-variant-numeric:tabular-nums;color:${it.subnets24h > 6 ? '#fca5a5' : (it.subnets24h >= 4 ? '#fcd34d' : '#e2e8f0')};">${it.subnets24h}</td>
          <td style="padding:8px 6px;text-align:right;font-variant-numeric:tabular-nums;">${it.subnets7d}</td>
          <td style="padding:8px 6px;text-align:right;font-variant-numeric:tabular-nums;color:${it.evictions7d >= 3 ? '#fca5a5' : (it.evictions7d >= 1 ? '#fcd34d' : '#94a3b8')};">${it.evictions7d}</td>
          <td style="padding:8px 6px;text-align:right;font-variant-numeric:tabular-nums;">${it.activeSessions}</td>
          <td style="padding:8px 6px;white-space:nowrap;color:#94a3b8;font-size:11px;">${fmtBjShort(it.lastSeenAt)}</td>
          <td style="padding:8px 6px;text-align:right;">
            <button type="button" data-dy-revoke-uid="${it.userId}" data-dy-revoke-name="${esc(it.username)}" style="padding:4px 9px;border-radius:7px;border:1px solid rgba(248,113,113,0.38);background:rgba(248,113,113,0.1);color:#fecaca;font-size:11px;cursor:pointer;">强制下线</button>
          </td>
        </tr>`).join('');
      bodyEl.innerHTML = `
        <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;color:#e2e8f0;min-width:560px;">
            <thead>
              <tr style="color:#94a3b8;font-size:11px;text-align:left;">
                <th style="padding:6px;">账号</th>
                <th style="padding:6px;">风险</th>
                <th style="padding:6px;text-align:right;">24h网段</th>
                <th style="padding:6px;text-align:right;">7天网段</th>
                <th style="padding:6px;text-align:right;">7天互踢</th>
                <th style="padding:6px;text-align:right;">在线数</th>
                <th style="padding:6px;">最近活跃</th>
                <th style="padding:6px;text-align:right;">处置</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
      bodyEl.querySelectorAll('[data-dy-revoke-uid]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const uid = Number(btn.getAttribute('data-dy-revoke-uid'));
          const uname = btn.getAttribute('data-dy-revoke-name') || String(uid);
          if (!uid || !window.confirm(`确认强制下线账号「${uname}」的全部在线设备吗？`)) return;
          btn.disabled = true;
          btn.textContent = '处理中…';
          try {
            const res = await window.apiRequest('/api/admin/revoke-user-sessions', {
              method: 'POST',
              body: JSON.stringify({ userId: uid })
            });
            if (typeof window.showToast === 'function') {
              window.showToast(`已强制下线 ${uname} 的 ${res?.revokedCount ?? 0} 个在线会话`);
            }
            refreshAdminMonitor();
          } catch (err) {
            if (typeof window.showToast === 'function') window.showToast(`下线失败：${err?.message || '请重试'}`);
            btn.disabled = false;
            btn.textContent = '强制下线';
          }
        });
      });
    } catch (err) {
      bodyEl.innerHTML = `<div style="font-size:12px;color:#fca5a5;padding:8px 0;">加载防共享监控失败：${esc(err?.message || '请稍后重试')}</div>`;
    }
  }

  function maybeMountAdminMonitor() {
    try {
      const user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      const host = document.getElementById('adminPanelBody');
      if (!host) return;
      const existing = document.getElementById('adminSharingAnomaliesCardR56');
      if (!user || user.role !== 'admin') {
        if (existing) existing.remove();
        return;
      }
      if (existing) return;

      const card = document.createElement('section');
      card.id = 'adminSharingAnomaliesCardR56';
      card.style.cssText = 'margin-bottom:16px;padding:14px 16px;border-radius:14px;background:rgba(17,20,28,0.88);border:1px solid rgba(212,175,55,0.28);';
      card.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div>
            <div style="font-size:14px;font-weight:700;color:#f5d996;">
              <i class="fa-solid fa-user-shield" aria-hidden="true" style="margin-right:6px;"></i>防共享与异地登录监控（近 7 天）
            </div>
            <div data-dy-anomalies-meta style="font-size:11px;color:#94a3b8;margin-top:2px;">上限 2 台并发设备 · 24h 跨网段 &gt; 6 自动熔断</div>
          </div>
          <button type="button" data-dy-anomalies-refresh style="padding:6px 12px;border-radius:8px;border:1px solid rgba(212,175,55,0.38);background:rgba(212,175,55,0.1);color:#f5d996;font-size:12px;cursor:pointer;">
            <i class="fa-solid fa-rotate" aria-hidden="true" style="margin-right:5px;"></i>刷新监控
          </button>
        </div>
        <div data-dy-anomalies-body></div>`;
      host.prepend(card);
      card.querySelector('[data-dy-anomalies-refresh]')?.addEventListener('click', refreshAdminMonitor);
      refreshAdminMonitor();
    } catch (_) {}
  }

  setTimeout(() => { syncVipWatermarks(); maybeMountAdminMonitor(); }, 1000);
  setInterval(() => { syncVipWatermarks(); maybeMountAdminMonitor(); }, 4000);
})();

// RELEASE 2026-12-09.57: Self-Service Change Password UI (Desktop #userBar + Desktop/Mobile #accountPanelBody)
// Closes the anti-sharing security loop: changing password revokes all other active device sessions immediately.
(function initChangePasswordUiR57() {
  if (typeof window === 'undefined' || window.__dyChangePasswordR57Init) return;
  window.__dyChangePasswordR57Init = true;

  function openChangePasswordModalR57() {
    const existing = document.getElementById('dyChangePasswordModalR57');
    if (existing) existing.remove();

    const wrap = document.createElement('div');
    wrap.id = 'dyChangePasswordModalR57';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(6,8,13,0.78);backdrop-filter:blur(6px);';
    wrap.innerHTML = `
      <div style="width:100%;max-width:400px;border-radius:16px;background:#11141c;border:1px solid rgba(212,175,55,0.36);box-shadow:0 24px 64px rgba(0,0,0,0.68);padding:20px;color:#e5e7eb;font-family:inherit;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:9px;">
            <div style="width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(212,175,55,0.14);color:#f5d996;font-size:15px;">
              <i class="fa-solid fa-key" aria-hidden="true"></i>
            </div>
            <div style="font-size:15px;font-weight:700;color:#f8fafc;">修改账号密码</div>
          </div>
          <button type="button" data-dy-cp-close aria-label="关闭" style="border:none;background:transparent;color:#94a3b8;font-size:18px;cursor:pointer;padding:2px 6px;">&times;</button>
        </div>
        <div style="font-size:12px;line-height:1.55;color:#94a3b8;margin-bottom:14px;">修改成功后将自动下线其他所有已登录设备（当前设备保持登录）。</div>
        <form data-dy-cp-form style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">当前密码</label>
            <input name="currentPassword" type="password" required autocomplete="current-password" placeholder="请输入当前密码" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:13px;" />
          </div>
          <div>
            <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">新密码（6–128 位）</label>
            <input name="newPassword" type="password" required minlength="6" maxlength="128" autocomplete="new-password" placeholder="请输入新密码" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:13px;" />
          </div>
          <div>
            <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">确认新密码</label>
            <input name="confirmPassword" type="password" required minlength="6" maxlength="128" autocomplete="new-password" placeholder="请再次输入新密码" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:13px;" />
          </div>
          <div data-dy-cp-msg style="font-size:12px;min-height:16px;color:#fca5a5;"></div>
          <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:4px;">
            <button type="button" data-dy-cp-close style="padding:8px 14px;border-radius:9px;border:1px solid rgba(148,163,184,0.28);background:transparent;color:#cbd5e1;font-size:13px;cursor:pointer;">取消</button>
            <button type="submit" data-dy-cp-submit style="padding:8px 16px;border-radius:9px;border:1px solid rgba(212,175,55,0.55);background:linear-gradient(135deg,#d4af37,#b88c24);color:#0b0e14;font-weight:700;font-size:13px;cursor:pointer;">确认修改</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(wrap);

    wrap.querySelectorAll('[data-dy-cp-close]').forEach(btn => btn.addEventListener('click', () => wrap.remove()));
    wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });

    const form = wrap.querySelector('[data-dy-cp-form]');
    const msgEl = wrap.querySelector('[data-dy-cp-msg]');
    const submitBtn = wrap.querySelector('[data-dy-cp-submit]');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const currentPassword = String(fd.get('currentPassword') || '');
      const newPassword = String(fd.get('newPassword') || '');
      const confirmPassword = String(fd.get('confirmPassword') || '');
      if (newPassword.length < 6) {
        msgEl.textContent = '新密码长度至少为 6 个字符。';
        return;
      }
      if (newPassword !== confirmPassword) {
        msgEl.textContent = '两次输入的新密码不一致。';
        return;
      }
      if (currentPassword === newPassword) {
        msgEl.textContent = '新密码不能与当前密码相同。';
        return;
      }
      msgEl.textContent = '';
      submitBtn.disabled = true;
      submitBtn.textContent = '提交中…';
      try {
        await window.apiRequest('/api/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        wrap.remove();
        if (typeof window.showToast === 'function') {
          window.showToast('密码已修改，其他设备会话已自动下线。');
        }
      } catch (err) {
        msgEl.textContent = err?.message || '修改失败，请检查当前密码后重试。';
        submitBtn.disabled = false;
        submitBtn.textContent = '确认修改';
      }
    });
  }
  window.openChangePasswordModalR57 = openChangePasswordModalR57;

  function syncChangePasswordEntries() {
    try {
      const user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      const loggedIn = Boolean(user && user.username);

      // 1) Compact chip in desktop/top #userBar
      const userBar = document.getElementById('userBar');
      if (userBar) {
        const existingBtn = document.getElementById('btnChangePasswordTopR57');
        if (!loggedIn) {
          if (existingBtn) existingBtn.remove();
        } else if (!existingBtn) {
          const btn = document.createElement('button');
          btn.id = 'btnChangePasswordTopR57';
          btn.type = 'button';
          btn.className = 'btn btn-ghost btn-sm';
          btn.style.cssText = 'padding:5px 10px;font-size:12px;border-color:rgba(212,175,55,0.32);color:#f5d996;';
          btn.innerHTML = '<i class="fa-solid fa-key" aria-hidden="true" style="margin-right:4px;"></i>改密';
          btn.addEventListener('click', openChangePasswordModalR57);
          userBar.appendChild(btn);
        }
      }

      // 2) Full Security & Device Protection card inside #accountPanelBody (Desktop + Mobile)
      const accHost = document.getElementById('accountPanelBody');
      if (accHost) {
        const existingCard = document.getElementById('accountSecurityCardR57');
        if (!loggedIn) {
          if (existingCard) existingCard.remove();
        } else if (!existingCard) {
          const card = document.createElement('section');
          card.id = 'accountSecurityCardR57';
          card.style.cssText = 'margin-top:14px;padding:14px 16px;border-radius:14px;background:rgba(17,20,28,0.88);border:1px solid rgba(212,175,55,0.26);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;';
          card.innerHTML = `
            <div>
              <div style="font-size:14px;font-weight:700;color:#f5d996;"><i class="fa-solid fa-shield-halved" aria-hidden="true" style="margin-right:6px;"></i>账号安全与防共享保护</div>
              <div style="font-size:12px;color:#94a3b8;margin-top:3px;line-height:1.5;">当前账号最多允许 2 台设备同时在线（电脑 + 手机）；如怀疑密码泄露，修改密码后将立即下线其他全部设备。</div>
            </div>
            <button type="button" data-dy-open-cp style="padding:8px 14px;border-radius:9px;border:1px solid rgba(212,175,55,0.48);background:rgba(212,175,55,0.12);color:#f5d996;font-weight:600;font-size:12px;cursor:pointer;white-space:nowrap;">
              <i class="fa-solid fa-key" aria-hidden="true" style="margin-right:5px;"></i>修改密码并下线其他设备
            </button>`;
          card.querySelector('[data-dy-open-cp]')?.addEventListener('click', openChangePasswordModalR57);
          accHost.appendChild(card);
        }
      }
    } catch (_) {}
  }

  setTimeout(syncChangePasswordEntries, 1100);
  setInterval(syncChangePasswordEntries, 3500);
})();
