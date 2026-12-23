/**
 * 鼎盈决策系统 · 管理后台可观测性与周五 14:45 主动提醒模块 (Pure ES Module)
 * Release: 2026-12-11.14
 * Design: Single responsive layout powered by assets/tokens.css (zero mobile-shell double wrapping)
 */

export const ADMIN_OBS_MODULE_VERSION = '2026-12-23.65';

const CHANNEL_TYPE_LABELS = {
  wecom: '企业微信',
  feishu: '飞书',
  dingtalk: '钉钉',
  bark: 'Bark (iOS)',
  webhook: '通用 JSON Webhook'
};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getApiBase() {
  const cfg = (typeof window !== 'undefined' && window.DINGYING_CONFIG) || {};
  return String(cfg.apiBase || 'https://api.dingying.cc.cd').replace(/\/+$/, '');
}

function getAuthToken() {
  if (typeof window === 'undefined') return null;
  const hexRe = /^[a-f0-9]{64}$/i;
  const keys = ['etf_auth_token', 'dingying_token', 'dy_auth_token', 'auth_token', 'token', 'session_token'];
  for (const store of [window.localStorage, window.sessionStorage]) {
    if (!store) continue;
    for (const k of keys) {
      try {
        const v = store.getItem(k);
        if (v && hexRe.test(v.trim())) return v.trim();
      } catch (_) {}
    }
    try {
      for (let i = 0; i < store.length; i++) {
        const raw = store.getItem(store.key(i));
        if (!raw) continue;
        const t = raw.trim();
        if (hexRe.test(t)) return t;
        if (t.startsWith('{') && t.length < 4096 && t.includes('token')) {
          try {
            const obj = JSON.parse(t);
            if (obj && typeof obj.token === 'string' && hexRe.test(obj.token.trim())) return obj.token.trim();
          } catch (_) {}
        }
      }
    } catch (_) {}
  }
  return null;
}

function injectModuleStyles() {
  if (typeof document === 'undefined' || document.getElementById('dyAdminObsStyles')) return;
  const st = document.createElement('style');
  st.id = 'dyAdminObsStyles';
  st.textContent = `
    #dyAdminObsModule {
      margin-top: 18px;
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
      font-family: var(--dy-font-sans, sans-serif);
      color: var(--dy-text-primary, #f3f4f6);
    }
    .dy-obs-card {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 18px;
      box-shadow: var(--dy-shadow-elevated, 0 12px 32px rgba(0,0,0,0.45));
    }
    .dy-obs-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }
    .dy-obs-title {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
    }
    .dy-obs-sub {
      font-size: 12px;
      color: var(--dy-text-secondary, #9ca3af);
      margin-top: 3px;
    }
    .dy-obs-kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    .dy-obs-kpi {
      background: var(--dy-bg-elevated, #171a21);
      border: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
      border-radius: var(--dy-radius-md, 12px);
      padding: 12px;
    }
    .dy-obs-kpi-k { font-size: 11.5px; color: var(--dy-text-secondary, #9ca3af); }
    .dy-obs-kpi-v { font-size: 20px; font-weight: 800; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .dy-obs-kpi-v.is-gold { color: var(--dy-accent-gold-bright, #fbbf24); }
    .dy-obs-kpi-v.is-up { color: var(--dy-up, #f87171); }
    .dy-obs-kpi-v.is-down { color: var(--dy-down, #34d399); }
    .dy-obs-btn {
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      background: var(--dy-bg-elevated, #171a21);
      color: var(--dy-text-primary, #f3f4f6);
      border-radius: var(--dy-radius-sm, 8px);
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .dy-obs-btn-gold {
      background: linear-gradient(135deg, var(--dy-accent-gold, #f59e0b), var(--dy-accent-gold-bright, #fbbf24));
      color: var(--dy-accent-gold-text, #0b0d11);
      border-color: var(--dy-border-gold, rgba(245,158,11,0.38));
    }
    .dy-obs-btn-danger {
      border-color: rgba(248,113,113,0.4);
      color: var(--dy-up, #f87171);
    }
    .dy-obs-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 10px;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
    }
    .dy-obs-input, .dy-obs-select {
      width: 100%;
      box-sizing: border-box;
      background: var(--dy-bg-base, #0b0d11);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      color: var(--dy-text-primary, #f3f4f6);
      border-radius: var(--dy-radius-sm, 8px);
      padding: 8px 10px;
      font-size: 12.5px;
    }
    .dy-obs-table-wrap {
      overflow-x: auto;
      margin-top: 10px;
    }
    .dy-obs-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .dy-obs-table th, .dy-obs-table td {
      text-align: left;
      padding: 8px 10px;
      border-bottom: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
      white-space: nowrap;
    }
    .dy-obs-table th { color: var(--dy-text-secondary, #9ca3af); font-weight: 700; }
    .dy-obs-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: var(--dy-accent-gold-soft, rgba(245,158,11,0.14));
      color: var(--dy-accent-gold-bright, #fbbf24);
      border: 1px solid var(--dy-border-gold, rgba(245,158,11,0.38));
    }
    .dy-obs-pill.is-err {
      background: rgba(248,113,113,0.14);
      color: #fca5a5;
      border-color: rgba(248,113,113,0.36);
    }
    .dy-obs-pill.is-warn {
      background: rgba(245,158,11,0.16);
      color: #fbbf24;
      border-color: rgba(245,158,11,0.42);
    }
    .dy-obs-pill.is-ok {
      background: rgba(52,211,153,0.12);
      color: #6ee7b7;
      border-color: rgba(52,211,153,0.32);
    }
    .dy-obs-pill.is-muted {
      background: rgba(148,163,184,0.12);
      color: var(--dy-text-secondary, #9ca3af);
      border-color: rgba(148,163,184,0.24);
    }
    .dy-obs-status-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--dy-text-secondary, #9ca3af);
    }
    .dy-obs-filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 0 0 10px;
    }
    .dy-obs-filter-btn {
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      background: var(--dy-bg-elevated, #171a21);
      color: var(--dy-text-secondary, #9ca3af);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      font-variant-numeric: tabular-nums;
    }
    .dy-obs-filter-btn[aria-pressed="true"] {
      background: rgba(245,158,11,0.16);
      color: var(--dy-accent-gold-bright, #fbbf24);
      border-color: rgba(245,158,11,0.45);
    }
    .dy-obs-skel {
      height: 8px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(255,255,255,0.06) 25%, rgba(251,191,36,0.22) 50%, rgba(255,255,255,0.06) 75%);
      background-size: 200% 100%;
      animation: duSkelPulse 1.4s ease-in-out infinite;
    }
    .dy-obs-msg {
      margin-top: 8px;
      font-size: 12px;
      color: var(--dy-accent-gold-bright, #fbbf24);
      min-height: 16px;
    }
  `;
  document.head.appendChild(st);
}

let adminMountSeq = 0;
let sessionsMountSeq = 0;

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 12000) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
  try {
    const res = await fetch(url, {
      ...options,
      ...(ctrl && !options.signal ? { signal: ctrl.signal } : {})
    });
    const data = await res.json().catch(() => ({ ok: false }));
    return { ...data, status: res.status };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function apiJson(pathSuffix, options = {}) {
  const token = getAuthToken();
  if (!token) return { ok: false, status: 401, error: '未登录管理员账号' };
  if (typeof window !== 'undefined' && typeof window.apiRequest === 'function') {
    try {
      return await window.apiRequest(pathSuffix, options);
    } catch (err) {
      return { ok: false, status: Number(err && err.status) || 0, error: (err && err.message) || '请求失败' };
    }
  }
  const fallbackOptions = { ...options };
  delete fallbackOptions.forceRefresh;
  return fetchJsonWithTimeout(getApiBase() + pathSuffix, {
    ...fallbackOptions,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      ...(options.headers || {})
    }
  }, 12000);
}

function fmtTime(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return '—';
  const d = new Date(n + 8 * 3600 * 1000);
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().slice(5, 16).replace('T', ' ');
}

export async function mountAdminObservability(hostEl, opts = {}) {
  if (typeof document === 'undefined') return null;
  const host = hostEl || document.getElementById('tab-admin');
  if (!host) return null;
  if (!host.classList.contains('active')) return null;

  injectModuleStyles();
  let root = document.getElementById('dyAdminObsModule');
  if (!root) {
    root = document.createElement('section');
    root.id = 'dyAdminObsModule';
    root.setAttribute('aria-label', '系统可观测性与周五提醒通道');
    host.appendChild(root);
  }

  const token = getAuthToken();
  if (!token) {
    root.innerHTML = '';
    return root;
  }

  if (!root.innerHTML.trim()) {
    root.innerHTML = `<div class="dy-obs-card"><div class="dy-obs-head"><div><h3 class="dy-obs-title">前端可观测性大盘（近 24 小时）</h3><div class="dy-obs-sub">正在同步探活状态、客户端遥测与安全审计…</div></div></div><div class="dy-obs-skel" aria-hidden="true"></div></div>`;
  }

  const mountId = ++adminMountSeq;
  const forceRefresh = Boolean(opts && opts.forceRefresh === true);
  const [telRes, chRes, healthRes, auditRes] = await Promise.all([
    apiJson('/api/admin/telemetry?hours=24', { forceRefresh }).catch(() => ({ ok: false })),
    apiJson('/api/admin/alerts/channels', { forceRefresh }).catch(() => ({ ok: false })),
    fetchJsonWithTimeout(getApiBase() + '/api/health/deep', {}, 8000).catch(() => ({ ok: false })),
    apiJson('/api/admin/audit-logs?limit=25', { forceRefresh }).catch(() => ({ ok: false }))
  ]);
  if (mountId !== adminMountSeq) return root;

  if (!telRes.ok && !chRes.ok) {
    root.innerHTML = '';
    return root;
  }

  const counts = { js_error: 0, unhandled_rejection: 0, api_slow: 0, api_error: 0 };
  for (const row of (telRes.byKind || [])) {
    if (row && row.kind in counts) counts[row.kind] = Number(row.cnt || 0);
  }
  const recentRows = (telRes.recent || []).slice(0, 15);
  const channels = chRes.channels || [];
  const auditLogs = (auditRes && auditRes.logs) || [];
  const win = chRes.fridayWindow || { bjDate: '—', bjTime: '—', inWindow: false, rule: '严格遵循周五 14:45–14:56 收盘窗口交易，周一不补' };

  root.innerHTML = `
    <div class="dy-obs-card">
      <div class="dy-obs-head">
        <div>
          <h3 class="dy-obs-title">前端可观测性大盘（近 24 小时）</h3>
          <div class="dy-obs-sub">实时采样 JS 异常、未捕获 Promise 拒绝与 ≥1500ms 慢接口 · 纯 ES Module 双端自适应</div>
        </div>
        <button type="button" class="dy-obs-btn" data-obs-refresh>刷新数据</button>
      </div>
      <div class="dy-obs-status-row">
        <span class="dy-obs-pill ${healthRes && healthRes.status === 'healthy' ? 'is-ok' : 'is-warn'}">深度探活：${healthRes && healthRes.status === 'healthy' ? '健康' : '需关注'}</span>
        <span>D1 延迟 <strong>${healthRes && healthRes.db && healthRes.db.latencyMs != null ? esc(healthRes.db.latencyMs + 'ms') : '—'}</strong></span>
        <span>· 最新交易日 <strong>${esc((healthRes && healthRes.dataFreshness && healthRes.dataFreshness.latestTradeDate) || '—')}</strong></span>
        <span>· Worker 版本 <strong>${esc((healthRes && healthRes.appRelease) || '—')}</strong></span>
      </div>
      <div class="dy-obs-kpis">
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">JS 报错</div><div class="dy-obs-kpi-v ${counts.js_error ? 'is-up' : 'is-down'}">${counts.js_error}</div></div>
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">Promise 拒绝</div><div class="dy-obs-kpi-v ${counts.unhandled_rejection ? 'is-up' : 'is-down'}">${counts.unhandled_rejection}</div></div>
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">慢接口 (≥1.5s)</div><div class="dy-obs-kpi-v ${counts.api_slow ? 'is-gold' : 'is-down'}">${counts.api_slow}</div></div>
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">接口 5xx / 断网</div><div class="dy-obs-kpi-v ${counts.api_error ? 'is-up' : 'is-down'}">${counts.api_error}</div></div>
      </div>
      ${recentRows.length ? `
        <div class="dy-obs-filters" role="group" aria-label="按遥测类型筛选">
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="all" aria-pressed="true">全部 (${recentRows.length})</button>
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="api_slow" aria-pressed="false">慢接口 (${recentRows.filter(r => r.kind === 'api_slow').length})</button>
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="api_error" aria-pressed="false">接口错误 (${recentRows.filter(r => r.kind === 'api_error').length})</button>
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="js" aria-pressed="false">JS 异常 (${recentRows.filter(r => r.kind === 'js_error' || r.kind === 'unhandled_rejection').length})</button>
        </div>
        <div class="dy-obs-table-wrap">
          <table class="dy-obs-table">
            <thead><tr><th>北京时间</th><th>类型</th><th>接口 / 页面</th><th>耗时 / 状态</th><th>摘要</th></tr></thead>
            <tbody data-obs-tel-body>
              ${recentRows.map((r) => {
                const kCls = r.kind === 'api_slow' ? 'is-warn' : 'is-err';
                return `
                <tr data-row-kind="${esc(r.kind)}">
                  <td>${esc(fmtTime(r.created_at))}</td>
                  <td><span class="dy-obs-pill ${kCls}">${esc(r.kind)}</span></td>
                  <td>${esc(r.endpoint || r.page || '—')}</td>
                  <td>${r.duration_ms != null ? esc(r.duration_ms + 'ms') : '—'} ${r.status_code ? '(' + esc(r.status_code) + ')' : ''}</td>
                  <td>${esc((r.message || '').slice(0, 64))}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div class="dy-obs-sub">近 24 小时无异常或慢请求上报，系统运行平稳。</div>'}
    </div>

    <div class="dy-obs-card">
      <div class="dy-obs-head">
        <div>
          <h3 class="dy-obs-title">周五 14:45 收盘窗口主动提醒通道</h3>
          <div class="dy-obs-sub"><span class="dy-obs-pill ${win.inWindow ? 'is-ok' : 'is-muted'}" style="margin-right:6px;">${win.inWindow ? '当前处于 14:45–14:56 窗口内' : '当前非窗口期'}</span>北京时间 ${esc(win.bjDate)} ${esc(win.bjTime)} · ${esc(win.rule)}</div>
        </div>
        <button type="button" class="dy-obs-btn dy-obs-btn-gold" data-alert-dispatch-friday>执行周五窗口校验推送</button>
      </div>
      ${channels.length ? `
        <div class="dy-obs-table-wrap">
          <table class="dy-obs-table">
            <thead><tr><th>通道名称</th><th>类型</th><th>Webhook（脱敏）</th><th>最近推送</th><th>操作</th></tr></thead>
            <tbody>
              ${channels.map((ch) => `
                <tr>
                  <td>${esc(ch.name)}</td>
                  <td><span class="dy-obs-pill">${esc(CHANNEL_TYPE_LABELS[ch.channelType] || ch.channelType)}</span></td>
                  <td>${esc(ch.webhookMasked)}</td>
                  <td>${esc(ch.lastSentDate || '未推送')} ${ch.lastStatus ? '(' + esc(ch.lastStatus) + ')' : ''}</td>
                  <td>
                    <button type="button" class="dy-obs-btn" data-alert-test="${ch.id}">测试</button>
                    <button type="button" class="dy-obs-btn dy-obs-btn-danger" data-alert-del="${ch.id}">删除</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div class="dy-obs-sub">暂未配置提醒通道，可在下方添加企业微信 / 飞书 / 钉钉 / Bark / 通用 Webhook。</div>'}
      <form class="dy-obs-form" data-alert-add-form>
        <input class="dy-obs-input" name="name" placeholder="通道名称（如：主交易群）" required maxlength="48" />
        <select class="dy-obs-select" name="channelType">
          <option value="wecom">企业微信</option>
          <option value="feishu">飞书</option>
          <option value="dingtalk">钉钉</option>
          <option value="bark">Bark (iOS)</option>
          <option value="webhook">通用 JSON Webhook</option>
        </select>
        <input class="dy-obs-input" name="webhookUrl" type="url" placeholder="https://..." required />
        <button type="submit" class="dy-obs-btn dy-obs-btn-gold">添加通道</button>
      </form>
      <div class="dy-obs-msg" data-obs-msg></div>
    </div>

    <div class="dy-obs-card">
      <div class="dy-obs-head">
        <div>
          <h3 class="dy-obs-title">安全审计日志（不可变留痕）</h3>
          <div class="dy-obs-sub">记录会话强制下线、通知通道变更与窗口推送操作（IP 自动脱敏）</div>
        </div>
      </div>
      ${auditLogs.length ? `
        <div class="dy-obs-table-wrap">
          <table class="dy-obs-table">
            <thead><tr><th>北京时间</th><th>操作人</th><th>动作</th><th>对象</th><th>详情</th><th>来源 IP</th></tr></thead>
            <tbody>
              ${auditLogs.map((a) => `
                <tr>
                  <td>${esc(fmtTime(a.created_at))}</td>
                  <td>${esc(a.actor_name || '—')} (${esc(a.actor_role || '—')})</td>
                  <td><span class="dy-obs-pill">${esc(a.action)}</span></td>
                  <td>${esc(a.target || '—')}</td>
                  <td>${esc((a.detail || '—').slice(0, 48))}</td>
                  <td>${esc(a.ip_masked || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div class="dy-obs-sub">暂无安全审计记录。</div>'}
    </div>
  `;

  const msgEl = root.querySelector('[data-obs-msg]');
  const setMsg = (txt) => { if (msgEl) msgEl.textContent = txt; };

  const refreshBtn = root.querySelector('[data-obs-refresh]');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = '刷新中…';
      try { await mountAdminObservability(host, { forceRefresh: true }); } finally { refreshBtn.disabled = false; refreshBtn.textContent = '刷新数据'; }
    });
  }

  const filterBtns = root.querySelectorAll('[data-obs-kind]');
  const telBody = root.querySelector('[data-obs-tel-body]');
  if (filterBtns.length && telBody) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-obs-kind') || 'all';
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        telBody.querySelectorAll('tr[data-row-kind]').forEach((tr) => {
          const rk = tr.getAttribute('data-row-kind') || '';
          const show = target === 'all' || (target === 'js' ? (rk === 'js_error' || rk === 'unhandled_rejection') : rk === target);
          tr.style.display = show ? '' : 'none';
        });
      });
    });
  }

  const dispatchBtn = root.querySelector('[data-alert-dispatch-friday]');
  if (dispatchBtn) {
    dispatchBtn.addEventListener('click', async () => {
      dispatchBtn.disabled = true;
      setMsg('正在校验北京时间周五 14:45–14:56 窗口...');
      try {
        const r = await apiJson('/api/admin/alerts/dispatch', {
          method: 'POST',
          body: JSON.stringify({ mode: 'friday_window', force: false })
        });
        if (r.skipped) setMsg('当前非周五 14:45–14:56 窗口，已按铁律跳过推送（周一不补）。');
        else if (r.ok) { setMsg('推送完成，成功通道数：' + (r.sentCount || 0)); mountAdminObservability(host, { forceRefresh: true }); }
        else setMsg(r.error || '推送失败');
      } catch (err) {
        setMsg((err && err.message) || '推送请求失败，请检查网络');
      } finally {
        dispatchBtn.disabled = false;
      }
    });
  }

  root.querySelectorAll('[data-alert-test]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-alert-test'));
      btn.disabled = true;
      setMsg('正在发送连通性测试...');
      try {
        const r = await apiJson('/api/admin/alerts/dispatch', {
          method: 'POST',
          body: JSON.stringify({ mode: 'test', channelId: id })
        });
        setMsg(r.ok ? ('测试完成，成功：' + (r.sentCount || 0)) : (r.error || '测试失败'));
        if (r.ok) mountAdminObservability(host, { forceRefresh: true });
      } catch (err) {
        setMsg((err && err.message) || '测试请求失败');
      } finally {
        btn.disabled = false;
      }
    });
  });

  root.querySelectorAll('[data-alert-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-alert-del'));
      btn.disabled = true;
      try {
        const r = await apiJson('/api/admin/alerts/channels', {
          method: 'POST',
          body: JSON.stringify({ action: 'delete', id })
        });
        if (r.ok) mountAdminObservability(host, { forceRefresh: true });
        else setMsg(r.error || '删除失败');
      } catch (err) {
        setMsg((err && err.message) || '删除请求失败');
      } finally {
        btn.disabled = false;
      }
    });
  });

  const form = root.querySelector('[data-alert-add-form]');
  if (form) {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      const fd = new FormData(form);
      setMsg('正在保存通知通道...');
      try {
        const r = await apiJson('/api/admin/alerts/channels', {
          method: 'POST',
          body: JSON.stringify({
            action: 'upsert',
            name: String(fd.get('name') || '').trim(),
            channelType: String(fd.get('channelType') || 'webhook'),
            webhookUrl: String(fd.get('webhookUrl') || '').trim(),
            enabled: true
          })
        });
        if (r.ok) mountAdminObservability(host, { forceRefresh: true });
        else setMsg(r.error || '保存失败');
      } catch (err) {
        setMsg((err && err.message) || '保存请求失败');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  return root;
}


export async function mountAccountSessionsCard(hostEl) {
  if (typeof document === 'undefined') return null;
  const host = hostEl || document.getElementById('tab-account');
  if (!host) return null;

  injectModuleStyles();
  let card = document.getElementById('dyAccountSessionsCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'dyAccountSessionsCard';
    card.className = 'dy-obs-card';
    card.style.marginTop = '16px';
    host.appendChild(card);
  }

  const token = getAuthToken();
  if (!token) {
    card.style.display = 'none';
    card.innerHTML = '';
    return card;
  }

  const mountId = ++sessionsMountSeq;
  const res = await apiJson('/api/account/sessions').catch(() => ({ ok: false }));
  if (mountId !== sessionsMountSeq) return card;
  if (!res || !res.ok) {
    card.style.display = 'none';
    return card;
  }

  const sessions = res.sessions || [];
  const otherCount = sessions.filter((s) => !s.isCurrent).length;
  card.style.display = 'block';
  card.innerHTML = `
    <div class="dy-obs-head">
      <div>
        <h3 class="dy-obs-title">账号活跃设备与会话安全</h3>
        <div class="dy-obs-sub">当前活跃会话 <strong>${sessions.length}</strong> 个 · 支持随时撤销其它设备登录态</div>
      </div>
      <button type="button" class="dy-obs-btn dy-obs-btn-danger" data-sess-revoke-others ${otherCount === 0 ? 'disabled' : ''}>一键退出其它设备 (${otherCount})</button>
    </div>
    <div class="dy-obs-table-wrap">
      <table class="dy-obs-table">
        <thead><tr><th>会话标识</th><th>状态</th><th>登录时间（北京时间）</th><th>有效期至</th><th>操作</th></tr></thead>
        <tbody>
          ${sessions.map((s) => `
            <tr>
              <td><code>${esc(s.sessionPrefix)}</code></td>
              <td>${s.isCurrent ? '<span class="dy-obs-pill">当前设备</span>' : '其它设备'}</td>
              <td>${esc(fmtTime(s.createdAt))}</td>
              <td>${esc(fmtTime(s.expiresAt))}</td>
              <td>${s.isCurrent ? '—' : `<button type="button" class="dy-obs-btn dy-obs-btn-danger" data-sess-revoke-one="${esc(s.sessionPrefix)}">下线</button>`}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div class="dy-obs-msg" data-sess-msg></div>
  `;

  const msgEl = card.querySelector('[data-sess-msg]');
  const setMsg = (t) => { if (msgEl) msgEl.textContent = t; };

  const revokeAllBtn = card.querySelector('[data-sess-revoke-others]');
  if (revokeAllBtn) {
    revokeAllBtn.addEventListener('click', async () => {
      revokeAllBtn.disabled = true;
      setMsg('正在退出其它所有设备...');
      try {
        const r = await apiJson('/api/account/sessions/revoke', {
          method: 'POST',
          body: JSON.stringify({ mode: 'others' })
        });
        if (r.ok) { setMsg('已下线 ' + (r.revoked || 0) + ' 个其它设备。'); mountAccountSessionsCard(host); }
        else setMsg(r.error || '操作失败');
      } catch (err) {
        setMsg((err && err.message) || '请求失败');
      } finally {
        revokeAllBtn.disabled = false;
      }
    });
  }

  card.querySelectorAll('[data-sess-revoke-one]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const prefix = btn.getAttribute('data-sess-revoke-one');
      btn.disabled = true;
      try {
        const r = await apiJson('/api/account/sessions/revoke', {
          method: 'POST',
          body: JSON.stringify({ mode: 'single', sessionPrefix: prefix })
        });
        if (r.ok) mountAccountSessionsCard(host);
        else setMsg(r.error || '操作失败');
      } catch (err) {
        setMsg((err && err.message) || '请求失败');
      } finally {
        btn.disabled = false;
      }
    });
  });

  return card;
}

export function initAdminObservability() {
  if (typeof window === 'undefined' || window.__DY_ADMIN_OBS_INIT__) return;
  window.__DY_ADMIN_OBS_INIT__ = true;
  let lastAdminMountAt = 0;
  let lastSessionsMountAt = 0;
  const MOUNT_COOLDOWN_MS = 15000;
  const maybeMount = (force = false) => {
    const now = Date.now();
    const tab = document.getElementById('tab-admin');
    const obsRoot = document.getElementById('dyAdminObsModule');
    if (tab && tab.classList.contains('active')) {
      if (obsRoot) obsRoot.style.display = '';
      if (force || !obsRoot || now - lastAdminMountAt >= MOUNT_COOLDOWN_MS) {
        lastAdminMountAt = now;
        mountAdminObservability(tab);
      }
    }
    const accTab = document.getElementById('tab-account');
    if (accTab && accTab.classList.contains('active')) {
      if (force || now - lastSessionsMountAt >= MOUNT_COOLDOWN_MS) {
        lastSessionsMountAt = now;
        mountAccountSessionsCard(accTab);
      }
    }
  };
  const adminTabEl = document.getElementById('tab-admin');
  if (adminTabEl && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => maybeMount(false)).observe(adminTabEl, { attributes: true, attributeFilter: ['class', 'data-admin-view'] });
  }
  window.addEventListener('hashchange', () => setTimeout(() => maybeMount(false), 120));
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(() => maybeMount(true), 300), { once: true });
  } else {
    setTimeout(() => maybeMount(true), 300);
  }
}
