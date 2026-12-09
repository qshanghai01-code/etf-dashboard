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

  window.__dyMountAdminMonitorR56 = maybeMountAdminMonitor;
  setTimeout(() => { syncVipWatermarks(); maybeMountAdminMonitor(); }, 120);
  setInterval(() => { syncVipWatermarks(); maybeMountAdminMonitor(); }, 6000);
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

  window.__dySyncChangePwdR57 = syncChangePasswordEntries;
  setTimeout(syncChangePasswordEntries, 120);
  setInterval(syncChangePasswordEntries, 6000);
})();


// RELEASE 2026-12-09.58: Ledger CSV Export + Forgot-Password Guide + VIP Redeem Codes (User & Admin) + PWA Install Guide
(function initProductPolishR58() {
  if (typeof window === 'undefined' || window.__dyPolishR58Init) return;
  window.__dyPolishR58Init = true;

  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    syncAccountExtrasR58();
  });

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtBjShort(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n <= 0) return '--';
    const d = new Date(n + 8 * 3600 * 1000);
    return `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  }

  // 1) Personal Ledger CSV Export (UTF-8 BOM for Excel Chinese compatibility)
  function exportMyLedgerCsvR58() {
    try {
      const ledger = typeof window.loadMyLiveLedger === 'function' ? window.loadMyLiveLedger() : null;
      const events = Array.isArray(ledger?.events) ? ledger.events : [];
      if (!events.length) {
        if (typeof window.showToast === 'function') window.showToast('当前暂无可导出的交易流水。');
        return;
      }
      const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['日期', '类型', '代码', '名称', '价格', '股数', '手续费', '金额', '执行方式', '备注'];
      const rows = events.map(ev => {
        const typeMap = { BUY: '买入', SELL: '卖出', DEPOSIT: '追加本金', WITHDRAW: '转出资金' };
        const amt = ev.type === 'DEPOSIT' || ev.type === 'WITHDRAW'
          ? Number(ev.amount || 0).toFixed(2)
          : (Number(ev.price || 0) * Number(ev.shares || 0)).toFixed(2);
        const mode = String(ev.id || '').startsWith('AUTO_') ? '系统全自动' : (ev.type === 'DEPOSIT' || ev.type === 'WITHDRAW' ? '资金变动' : '历史记录');
        return [
          ev.date || '',
          typeMap[ev.type] || ev.type || '',
          ev.code || '',
          ev.name || '',
          ev.price != null ? Number(ev.price).toFixed(4) : '',
          ev.shares != null ? Number(ev.shares) : '',
          ev.fee != null ? Number(ev.fee).toFixed(2) : '0.00',
          amt,
          mode,
          ev.note || ''
        ].map(csvCell).join(',');
      });
      const csv = '\uFEFF' + [header.map(csvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
      a.href = url;
      a.download = `dingying-ledger-${today}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      if (typeof window.showToast === 'function') window.showToast(`已导出 ${events.length} 条流水（Excel 可直接打开）。`);
    } catch (_) {
      if (typeof window.showToast === 'function') window.showToast('导出失败，请稍后重试。');
    }
  }
  window.exportMyLedgerCsvR58 = exportMyLedgerCsvR58;

  function mountCsvButtonR58() {
    try {
      const titleBar = document.querySelector('#ledgerWorkbench .ledger-list-title');
      if (!titleBar || document.getElementById('btnExportLedgerCsvR58')) return;
      const btn = document.createElement('button');
      btn.id = 'btnExportLedgerCsvR58';
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.style.cssText = 'margin-left:6px;border-color:rgba(212,175,55,0.32);color:#f5d996;';
      btn.innerHTML = '<i class="fa-solid fa-file-csv" aria-hidden="true"></i> 导出 CSV';
      btn.addEventListener('click', exportMyLedgerCsvR58);
      titleBar.appendChild(btn);
    } catch (_) {}
  }

  // 2) Forgot-Password Help Link on Login Modal & Login Page
  function mountForgotPasswordHelpR58() {
    ['modalFormLogin', 'pageLoginFb'].forEach((targetId, idx) => {
      const host = document.getElementById(targetId);
      if (!host) return;
      const tipId = `dyForgotPwdWrapR58_${idx}`;
      if (document.getElementById(tipId)) return;
      const wrap = document.createElement('div');
      wrap.id = tipId;
      wrap.style.cssText = 'margin-top:8px;font-size:12px;color:#94a3b8;';
      wrap.innerHTML = `
        <button type="button" data-dy-fp-toggle style="border:none;background:transparent;color:#d4af37;font-size:12px;padding:0;cursor:pointer;text-decoration:underline;">忘记密码？</button>
        <div data-dy-fp-panel hidden style="margin-top:6px;padding:9px 11px;border-radius:9px;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.24);color:#cbd5e1;line-height:1.55;">
          为保护账号安全，请联系管理员并提供你的<strong>用户名</strong>进行人工核验与重置；重置登录后，可随时在「账号 → 修改密码」中重设个人密码。
        </div>`;
      wrap.querySelector('[data-dy-fp-toggle]')?.addEventListener('click', () => {
        const panel = wrap.querySelector('[data-dy-fp-panel]');
        if (panel) panel.hidden = !panel.hidden;
      });
      if (targetId === 'modalFormLogin') host.appendChild(wrap);
      else host.insertAdjacentElement('afterend', wrap);
    });
  }

  // 3) User Account Tab: VIP Redeem Code Card + PWA Add-to-Home-Screen Guide
  function isStandalonePwa() {
    return window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true;
  }

  function syncAccountExtrasR58() {
    try {
      const user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      const loggedIn = Boolean(user && user.username);
      const accHost = document.getElementById('accountPanelBody');
      if (!accHost) return;

      // VIP Redeem Card
      const existingRedeem = document.getElementById('vipRedeemCardR58');
      if (!loggedIn) {
        if (existingRedeem) existingRedeem.remove();
      } else if (!existingRedeem) {
        const card = document.createElement('section');
        card.id = 'vipRedeemCardR58';
        card.style.cssText = 'margin-top:14px;padding:14px 16px;border-radius:14px;background:rgba(17,20,28,0.88);border:1px solid rgba(212,175,55,0.32);';
        card.innerHTML = `
          <div style="font-size:14px;font-weight:700;color:#f5d996;margin-bottom:4px;">
            <i class="fa-solid fa-ticket" aria-hidden="true" style="margin-right:6px;"></i>VIP 卡密自助兑换
          </div>
          <div style="font-size:12px;color:#94a3b8;margin-bottom:10px;">输入月卡 / 季卡 / 年卡兑换码，立即自动开通或叠加延长 VIP 有效期。</div>
          <form data-dy-redeem-form style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <input name="code" type="text" required maxlength="36" placeholder="例如 DY-30D-XXXX-XXXX" autocomplete="off" style="flex:1 1 200px;min-width:170px;padding:8px 11px;border-radius:9px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:13px;text-transform:uppercase;letter-spacing:0.5px;" />
            <button type="submit" data-dy-redeem-btn style="padding:8px 16px;border-radius:9px;border:1px solid rgba(212,175,55,0.55);background:linear-gradient(135deg,#d4af37,#b88c24);color:#0b0e14;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;">立即兑换</button>
          </form>
          <div data-dy-redeem-msg style="font-size:12px;margin-top:7px;min-height:16px;"></div>`;
        const secCard = document.getElementById('accountSecurityCardR57');
        if (secCard) accHost.insertBefore(card, secCard);
        else accHost.appendChild(card);

        const form = card.querySelector('[data-dy-redeem-form]');
        const msgEl = card.querySelector('[data-dy-redeem-msg]');
        const btn = card.querySelector('[data-dy-redeem-btn]');
        form?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const code = String(new FormData(form).get('code') || '').trim().toUpperCase();
          if (!code) return;
          msgEl.style.color = '#94a3b8';
          msgEl.textContent = '正在核销卡密…';
          btn.disabled = true;
          try {
            const res = await window.apiRequest('/api/redeem-vip-code', {
              method: 'POST',
              body: JSON.stringify({ code })
            });
            msgEl.style.color = '#6ee7b7';
            msgEl.textContent = res?.message || '兑换成功！';
            form.reset();
            if (typeof window.showToast === 'function') window.showToast(res?.message || 'VIP 兑换成功！');
            if (typeof window.initializeAuthAndApp === 'function') {
              await window.initializeAuthAndApp();
            }
          } catch (err) {
            msgEl.style.color = '#fca5a5';
            msgEl.textContent = err?.message || '兑换失败，请检查卡密后重试。';
          } finally {
            btn.disabled = false;
          }
        });
      }

      // PWA Install Guide Card (shown when not already installed as standalone app)
      const existingPwa = document.getElementById('pwaInstallCardR58');
      if (isStandalonePwa()) {
        if (existingPwa) existingPwa.remove();
      } else if (!existingPwa) {
        const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
        const pwa = document.createElement('section');
        pwa.id = 'pwaInstallCardR58';
        pwa.style.cssText = 'margin-top:14px;padding:12px 15px;border-radius:14px;background:rgba(17,20,28,0.72);border:1px solid rgba(148,163,184,0.18);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;';
        pwa.innerHTML = `
          <div>
            <div style="font-size:13px;font-weight:700;color:#e2e8f0;"><i class="fa-solid fa-mobile-screen-button" aria-hidden="true" style="margin-right:6px;color:#f5d996;"></i>添加到手机主屏幕（全屏秒开）</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${isIos ? 'Safari 点击底部「分享」图标 → 选择「添加到主屏幕」，即可像独立 App 一样全屏使用鼎盈。' : '点击右侧按钮或在浏览器菜单选择「添加到主屏幕」，即可全屏秒开鼎盈终端。'}</div>
          </div>
          ${deferredInstallPrompt ? '<button type="button" data-dy-pwa-install style="padding:7px 13px;border-radius:9px;border:1px solid rgba(212,175,55,0.45);background:rgba(212,175,55,0.12);color:#f5d996;font-size:12px;font-weight:600;cursor:pointer;">一键安装</button>' : ''}`;
        pwa.querySelector('[data-dy-pwa-install]')?.addEventListener('click', async () => {
          if (!deferredInstallPrompt) return;
          deferredInstallPrompt.prompt();
          try { await deferredInstallPrompt.userChoice; } catch (_) {}
          deferredInstallPrompt = null;
          pwa.remove();
        });
        accHost.appendChild(pwa);
      }
    } catch (_) {}
  }

  // 4) Admin Redeem Code Management Card inside #adminPanelBody
  let lastUnusedCodesR58 = [];

  async function refreshAdminRedeemCodesR58() {
    const card = document.getElementById('adminRedeemCodesCardR58');
    const listEl = card?.querySelector('[data-dy-rc-list]');
    const metaEl = card?.querySelector('[data-dy-rc-meta]');
    if (!listEl || typeof window.apiRequest !== 'function') return;
    try {
      const data = await window.apiRequest('/api/admin/redeem-codes');
      const items = Array.isArray(data?.items) ? data.items : [];
      const sum = data?.summary || { total: items.length, unused: 0, redeemed: 0 };
      lastUnusedCodesR58 = items.filter(i => !i.redeemed).map(i => i.code);
      if (metaEl) {
        metaEl.innerHTML = `累计 <strong>${sum.total}</strong> 张 · 未使用 <strong style="color:#6ee7b7;">${sum.unused}</strong> · 已核销 <strong style="color:#94a3b8;">${sum.redeemed}</strong>`;
      }
      if (!items.length) {
        listEl.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:8px 0;">暂未生成兑换码，可在上方一键批量生成月卡 / 季卡 / 年卡。</div>';
        return;
      }
      const rows = items.slice(0, 25).map(it => `
        <tr style="border-top:1px solid rgba(148,163,184,0.12);">
          <td style="padding:7px 6px;font-family:ui-monospace,monospace;font-size:12px;color:${it.redeemed ? '#64748b' : '#f5d996'};">${esc(it.code)}</td>
          <td style="padding:7px 6px;white-space:nowrap;">${it.days} 天</td>
          <td style="padding:7px 6px;">${it.redeemed
            ? `<span style="font-size:11px;color:#94a3b8;">已核销（${esc(it.redeemedUsername || '--')} · ${fmtBjShort(it.redeemedAt)}）</span>`
            : '<span style="display:inline-block;padding:1px 6px;border-radius:999px;font-size:11px;background:rgba(52,211,153,0.14);color:#6ee7b7;">未使用</span>'}</td>
          <td style="padding:7px 6px;color:#94a3b8;font-size:11px;">${esc(it.note || '--')}</td>
        </tr>`).join('');
      listEl.innerHTML = `
        <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;margin-top:8px;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;color:#e2e8f0;min-width:500px;">
            <thead><tr style="color:#94a3b8;font-size:11px;text-align:left;"><th style="padding:6px;">卡密</th><th style="padding:6px;">天数</th><th style="padding:6px;">状态</th><th style="padding:6px;">备注</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    } catch (err) {
      listEl.innerHTML = `<div style="font-size:12px;color:#fca5a5;padding:8px 0;">加载兑换码失败：${esc(err?.message || '请重试')}</div>`;
    }
  }

  function maybeMountAdminRedeemCardR58() {
    try {
      const user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      const host = document.getElementById('adminPanelBody');
      if (!host) return;
      const existing = document.getElementById('adminRedeemCodesCardR58');
      if (!user || user.role !== 'admin') {
        if (existing) existing.remove();
        return;
      }
      if (existing) return;

      const card = document.createElement('section');
      card.id = 'adminRedeemCodesCardR58';
      card.style.cssText = 'margin-bottom:16px;padding:14px 16px;border-radius:14px;background:rgba(17,20,28,0.88);border:1px solid rgba(212,175,55,0.28);';
      card.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div>
            <div style="font-size:14px;font-weight:700;color:#f5d996;"><i class="fa-solid fa-ticket" aria-hidden="true" style="margin-right:6px;"></i>VIP 兑换码（卡密）批量管理</div>
            <div data-dy-rc-meta style="font-size:11px;color:#94a3b8;margin-top:2px;">支持自助核销、防重复兑换</div>
          </div>
          <button type="button" data-dy-rc-copy style="padding:5px 11px;border-radius:8px;border:1px solid rgba(212,175,55,0.38);background:rgba(212,175,55,0.1);color:#f5d996;font-size:12px;cursor:pointer;">复制未用卡密</button>
        </div>
        <form data-dy-rc-gen style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;">
          <select name="days" style="padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:12px;">
            <option value="30">月卡（30 天）</option>
            <option value="90">季卡（90 天）</option>
            <option value="365">年卡（365 天）</option>
            <option value="7">体验卡（7 天）</option>
          </select>
          <input name="count" type="number" min="1" max="50" value="5" style="width:72px;padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:12px;" title="生成数量" />
          <input name="note" type="text" maxlength="60" placeholder="备注（如 12月活动批次）" style="flex:1 1 160px;padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#0b0e14;color:#f8fafc;font-size:12px;" />
          <button type="submit" data-dy-rc-submit style="padding:7px 14px;border-radius:8px;border:1px solid rgba(212,175,55,0.55);background:linear-gradient(135deg,#d4af37,#b88c24);color:#0b0e14;font-weight:700;font-size:12px;cursor:pointer;">批量生成</button>
        </form>
        <div data-dy-rc-list></div>`;

      const monitorCard = document.getElementById('adminSharingAnomaliesCardR56');
      if (monitorCard && monitorCard.nextSibling) host.insertBefore(card, monitorCard.nextSibling);
      else host.prepend(card);

      card.querySelector('[data-dy-rc-copy]')?.addEventListener('click', async () => {
        if (!lastUnusedCodesR58.length) {
          if (typeof window.showToast === 'function') window.showToast('当前没有未使用的卡密。');
          return;
        }
        try {
          await navigator.clipboard.writeText(lastUnusedCodesR58.join('\n'));
          if (typeof window.showToast === 'function') window.showToast(`已复制 ${lastUnusedCodesR58.length} 条未使用卡密。`);
        } catch (_) {
          if (typeof window.showToast === 'function') window.showToast('复制失败，请手动选中复制。');
        }
      });

      const form = card.querySelector('[data-dy-rc-gen]');
      const submitBtn = card.querySelector('[data-dy-rc-submit]');
      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        submitBtn.disabled = true;
        submitBtn.textContent = '生成中…';
        try {
          const res = await window.apiRequest('/api/admin/redeem-codes/generate', {
            method: 'POST',
            body: JSON.stringify({
              days: Number(fd.get('days') || 30),
              count: Number(fd.get('count') || 5),
              note: String(fd.get('note') || '')
            })
          });
          if (typeof window.showToast === 'function') window.showToast(`已成功生成 ${res?.count || 0} 张 ${res?.days || 30} 天卡密。`);
          refreshAdminRedeemCodesR58();
        } catch (err) {
          if (typeof window.showToast === 'function') window.showToast(`生成失败：${err?.message || '请重试'}`);
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = '批量生成';
        }
      });

      refreshAdminRedeemCodesR58();
    } catch (_) {}
  }

  function runPolishSync() {
    mountCsvButtonR58();
    mountForgotPasswordHelpR58();
    syncAccountExtrasR58();
    maybeMountAdminRedeemCardR58();
  }

  window.__dyRunPolishSyncR58 = runPolishSync;
  setTimeout(runPolishSync, 120);
  setInterval(runPolishSync, 6000);
})();


// RELEASE 2026-12-09.59: Institutional Dark Footer & Unified Black-Gold Brand Polish
(function initEnterpriseLayoutR59() {
  if (typeof window === 'undefined' || window.__dyEnterpriseLayoutR59Init) return;
  window.__dyEnterpriseLayoutR59Init = true;

  function mountInstitutionalFooterR59() {
    try {
      if (document.getElementById('dyInstitutionalFooterR59')) return;
      const container = document.querySelector('.container');
      if (!container) return;
      const brandLogoSrc = document.querySelector('.brand-logo')?.getAttribute('src') || '';

      const footer = document.createElement('footer');
      footer.id = 'dyInstitutionalFooterR59';
      footer.className = 'dy-inst-footer';
      footer.setAttribute('aria-label', '机构信息与合规声明');
      footer.innerHTML = `
        <div class="dy-inst-footer-grid">
          <div>
            <div class="dy-inst-footer-brand">
              ${brandLogoSrc ? `<img src="${brandLogoSrc}" alt="鼎盈标志" />` : ''}
              <strong>鼎盈 · A股交易决策终端</strong>
            </div>
            <p>跨资产 ETF 周频轮动与全自动复利账本系统，覆盖 A 股宽基、跨境指数、黄金、商品与国债避险资产。</p>
          </div>
          <div>
            <h5>数据与核算口径</h5>
            <p>历史回测严格计入现金分红再投资与双边交易摩擦成本，实盘示范账本与历史回测独立分账，行情数据同步交易所公开日线与实时报价。</p>
          </div>
          <div>
            <h5>快捷导航</h5>
            <div class="dy-inst-footer-links">
              <button type="button" data-dy-ft-tab="overview">实盘总览</button>
              <button type="button" data-dy-ft-tab="news">盘面情报</button>
              <button type="button" data-dy-ft-tab="tdx">策略说明</button>
              <button type="button" data-dy-ft-tab="account">账号与安全</button>
              <button type="button" data-dy-ft-top>返回顶部 ↑</button>
            </div>
          </div>
        </div>
        <div class="dy-inst-footer-bottom">
          <span>风险提示：本系统仅提供量化模型跟踪与个人账本记录工具，不构成个体投资建议。市场有风险，投资需谨慎。</span>
          <span class="dy-inst-ver-pill">版本 2026-12-09.60 · 全天候巡航</span>
        </div>`;

      footer.querySelectorAll('[data-dy-ft-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tab = btn.getAttribute('data-dy-ft-tab');
          if (tab && typeof window.switchTab === 'function') {
            window.switchTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      });
      footer.querySelector('[data-dy-ft-top]')?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      container.appendChild(footer);
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(mountInstitutionalFooterR59, 300));
  } else {
    setTimeout(mountInstitutionalFooterR59, 300);
  }
})();


// RELEASE 2026-12-09.60: High-Tech Enterprise Linear SVG Icons, Institutional Quant Copy & Keyboard Shortcuts
(function initEnterpriseTechR60() {
  if (typeof window === 'undefined' || window.__dyEnterpriseTechR60Init) return;
  window.__dyEnterpriseTechR60Init = true;

  const LINEAR_ICONS = {
    overview: '<svg class="dy-nav-svg-r60" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/></svg>',
    calc: '<svg class="dy-nav-svg-r60" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/></svg>',
    news: '<svg class="dy-nav-svg-r60" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
    tdx: '<svg class="dy-nav-svg-r60" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/></svg>',
    account: '<svg class="dy-nav-svg-r60" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.8 4.8-5.5 8-5.5s6.4 1.7 8 5.5"/></svg>',
    admin: '<svg class="dy-nav-svg-r60" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/><path d="M9.5 12l1.8 1.8 3.7-3.8"/></svg>'
  };

  function upgradeNavIconsAndShortcutsR60() {
    try {
      const kbdOrder = { overview: '1', calc: '2', news: '3', tdx: '4', account: '5' };
      document.querySelectorAll('#desktopTabs .tab-btn[data-tab]').forEach(btn => {
        const tab = btn.getAttribute('data-tab');
        const svg = LINEAR_ICONS[tab];
        const firstIco = btn.querySelector(':scope > i.fa-solid, :scope > i.fa-regular');
        if (svg && firstIco && !btn.querySelector('.dy-nav-svg-r60')) {
          firstIco.outerHTML = svg;
        }
        if (kbdOrder[tab] && !btn.querySelector('.dy-kbd-r60')) {
          const k = document.createElement('kbd');
          k.className = 'dy-kbd-r60';
          k.textContent = kbdOrder[tab];
          k.title = `按数字键 ${kbdOrder[tab]} 快速切换`;
          btn.appendChild(k);
        }
      });

      document.querySelectorAll('#mobileNav .mnav-btn[data-tab]').forEach(btn => {
        const tab = btn.getAttribute('data-tab');
        const svg = LINEAR_ICONS[tab];
        const icoWrap = btn.querySelector('.ico');
        if (svg && icoWrap && !icoWrap.querySelector('.dy-nav-svg-r60')) {
          icoWrap.innerHTML = svg;
        }
      });
    } catch (_) {}
  }

  function refineInstitutionalCopyR60() {
    try {
      const sub = document.querySelector('.brand-copy .subtitle');
      if (sub && sub.textContent.includes('滚雪球')) {
        sub.textContent = '跨资产 ETF 周频量化轮动引擎 · 实盘分账复利终端';
      }
      const brandPills = document.querySelectorAll('.brand-row .brand-pill');
      if (brandPills.length >= 3) {
        if (brandPills[1].textContent.includes('躲大跌')) brandPills[1].textContent = '8 大跨市场 ETF 实时监测';
        if (brandPills[2].textContent.includes('每周仅调仓')) brandPills[2].textContent = '周频低换手自动调仓';
      }
      const heroTitle = document.getElementById('overviewNextTitle');
      if (heroTitle && heroTitle.textContent.includes('钱袋子')) {
        heroTitle.textContent = '全天候自适应轮动，顺势聚焦主线，弱势自动防御。';
      }
      const introH4s = document.querySelectorAll('#tab-overview .rule-box h4');
      introH4s.forEach(h4 => {
        const t = h4.textContent || '';
        if (t.includes('弱势杂毛')) {
          h4.textContent = '01 · 趋势动量聚焦：只配置强势领涨主线，自动剔除弱势标的';
        } else if (t.includes('安心睡觉')) {
          h4.textContent = '02 · 逆风智能风控：大盘转弱或高溢价（>5%）自动切换黄金与国债防御';
        } else if (t.includes('滚雪球')) {
          h4.textContent = '03 · 周频低换手复利：每周仅调仓一次，利润自动并入下期本金滚动';
        }
      });
    } catch (_) {}
  }

  // Desktop keyboard shortcuts: 1-5 to switch primary tabs when not typing
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const tag = String(document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
    const map = { '1': 'overview', '2': 'calc', '3': 'news', '4': 'tdx', '5': 'account' };
    const target = map[e.key];
    if (target && typeof window.switchTab === 'function') {
      window.switchTab(target);
    }
  });


  // Zero-delay MutationObserver: re-mount Admin, Account & Ledger enhancement cards immediately (<1ms) when panels re-render
  function installInstantMountObserversR60() {
    if (window.__dyInstantObsR60) return;
    window.__dyInstantObsR60 = true;
    const syncAll = () => {
      if (typeof window.__dyMountAdminMonitorR56 === 'function') window.__dyMountAdminMonitorR56();
      if (typeof window.__dySyncChangePwdR57 === 'function') window.__dySyncChangePwdR57();
      if (typeof window.__dyRunPolishSyncR58 === 'function') window.__dyRunPolishSyncR58();
    };
    const ids = ['adminPanelBody', 'accountPanelBody', 'ledgerWorkbench', 'userBar'];
    let scheduled = false;
    const trigger = () => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        syncAll();
      });
    };
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new MutationObserver(trigger);
      obs.observe(el, { childList: true });
    });
    document.addEventListener('click', (e) => {
      if (e.target?.closest?.('.tab-btn, .mnav-btn, [data-dy-ft-tab]')) {
        setTimeout(syncAll, 0);
        setTimeout(syncAll, 80);
      }
    }, true);
    syncAll();
  }

  function applyR60() {
    upgradeNavIconsAndShortcutsR60();
    refineInstitutionalCopyR60();
    installInstantMountObserversR60();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyR60);
  } else {
    applyR60();
  }
  setTimeout(applyR60, 600);
})();
