// r3: explicit state recovery, staged sign-in, idempotent VIP operations, cloud ledger sync, and password/admin ops.
let preferencesNeedReview = false, preferenceRecoveryIssues = [], preferenceRecoveryOwner = '';
let authOperationBusy = false;
const completedRegistrations = new Map();
const adminUserSnapshots = new Map(), vipUserLocks = new Set();
let vipCapabilitiesReady = false, vipSnapshotActor = '';

// Cloud personal ledger state
let cloudLedgerSyncBusy = false;
let cloudLedgerVersion = null;
let cloudLedgerOwner = '';
let cloudLedgerLastState = '待同步';

function cloudMetaKey() {
  return getMyLedgerKey() + '_cloud_ver';
}

function getSavedCloudVersion() {
  const raw = safeStorageGet(cloudMetaKey());
  if (!raw) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function setSavedCloudVersion(ver) {
  cloudLedgerVersion = ver;
  if (ver === null || ver === undefined) {
    try { localStorage.removeItem(cloudMetaKey()); } catch {}
  } else {
    safeStorageSet(cloudMetaKey(), String(ver));
  }
}

function updateCloudLedgerBadge(text) {
  cloudLedgerLastState = text;
  const el = byId('myCloudSyncStamp');
  if (el) el.textContent = text;
}

async function syncMyCloudLedger(silent = true) {
  if (!hasVipAccess() || cloudLedgerSyncBusy) return;
  const owner = getMyLedgerKey();
  if (cloudLedgerOwner !== owner) {
    cloudLedgerOwner = owner;
    cloudLedgerVersion = getSavedCloudVersion();
  }
  cloudLedgerSyncBusy = true;
  updateCloudLedgerBadge('云端同步中…');
  try {
    const res = await apiRequest('/api/my-ledger', { method: 'GET' });
    if (!hasVipAccess() || getMyLedgerKey() !== owner) return;
    const remoteLedger = res?.ledger;
    const remoteVer = Number.isSafeInteger(Number(res?.updatedAt)) ? Number(res.updatedAt) : null;
    const localRaw = safeStorageGet(owner);
    const localLedger = loadMyLiveLedger();
    const localChecked = window.DingyingLedger.validateLedger(localLedger);
    const localHasData = localChecked.ok && (localChecked.ledger.events.length > 0 || (Number(localChecked.ledger.initialCapital) !== 100000 && Number(localChecked.ledger.initialCapital) !== 80000));

    if (!remoteLedger) {
      cloudLedgerVersion = null;
      if (localHasData) {
        await pushMyCloudLedger(localChecked.ledger, true);
      } else {
        updateCloudLedgerBadge('☁️ 云端已连接（尚无流水）');
      }
      return;
    }

    const remoteChecked = window.DingyingLedger.validateLedger(remoteLedger);
    if (!remoteChecked.ok) {
      updateCloudLedgerBadge('云端格式待核对');
      return;
    }

    const savedVer = getSavedCloudVersion();
    const remoteJson = JSON.stringify(remoteChecked.ledger);
    if (savedVer !== null && savedVer === remoteVer && localRaw && localRaw !== remoteJson && localChecked.ok) {
      // Local has newer unsynced edits based on the same cloud version (including initial capital edits)
      await pushMyCloudLedger(localChecked.ledger, silent);
    } else if (!localHasData || localRaw === remoteJson || (savedVer !== null && remoteVer > savedVer)) {
      if (localRaw && localRaw !== remoteJson) safeStorageSet(owner + '_undo', localRaw);
      safeStorageSet(owner, remoteJson);
      setSavedCloudVersion(remoteVer);
      updateCloudLedgerBadge(`☁️ 云端已同步 (${formatBjTime(remoteVer)})`);
      renderMyLiveDashboard();
      if (!silent) showToast('已从云端同步最新实盘账本。');
    } else {
      setSavedCloudVersion(remoteVer);
      updateCloudLedgerBadge(`☁️ 云端已同步 (${formatBjTime(remoteVer)})`);
    }
  } catch (e) {
    updateCloudLedgerBadge('仅本机已存（云端暂离线）');
    if (!silent) showToast(`云端账本同步暂未完成：${e.message}`, true);
  } finally {
    cloudLedgerSyncBusy = false;
  }
}

async function pushMyCloudLedger(ledgerToPush = null, silent = true) {
  if (!hasVipAccess()) return;
  const owner = getMyLedgerKey();
  const ledger = ledgerToPush || loadMyLiveLedger();
  const checked = window.DingyingLedger.validateLedger(ledger);
  if (!checked.ok) return;
  const baseVer = cloudLedgerOwner === owner && cloudLedgerVersion !== null ? cloudLedgerVersion : getSavedCloudVersion();
  updateCloudLedgerBadge('正在同步到云端…');
  try {
    const res = await apiRequest('/api/my-ledger', {
      method: 'POST',
      body: JSON.stringify({ ledger: checked.ledger, baseUpdatedAt: baseVer })
    });
    if (getMyLedgerKey() !== owner) return;
    setSavedCloudVersion(Number(res.updatedAt));
    updateCloudLedgerBadge(`☁️ 已同步云端 (${formatBjTime(res.updatedAt)})`);
    if (!silent) showToast('个人账本已备份至云端，手机与电脑可自动互通。');
  } catch (e) {
    if (e.status === 409) {
      updateCloudLedgerBadge('多设备版本冲突，请点云同步核对');
      if (!silent) showToast('另一台设备刚更新了账本，请先导出本机备份后再点击「云端同步」。', true);
    } else {
      updateCloudLedgerBadge('本机已保存（待联网上云）');
    }
  }
}

window.syncMyCloudLedger = syncMyCloudLedger;
window.pushMyCloudLedger = pushMyCloudLedger;

function preferenceRecoveryKey() { return 'dingying_r2_plan_recovery:' + (getCurrentUser()?.id || 'none'); }
function restoreTradingPreferencesR2() {
  if (!hasVipAccess()) return;
  const key = getUserStateKey(), raw = safeStorageGet(key);
  const parsed = window.DingyingPreferences.parseTradingPreferences(raw);
  const changedOwner = preferenceRecoveryOwner !== key;
  if (changedOwner || parsed.recovered) {
    preferencesNeedReview = parsed.recovered;
    preferenceRecoveryIssues = parsed.issues;
    preferenceRecoveryOwner = key;
  }
  if (parsed.recovered && raw !== null && !safeStorageSet(preferenceRecoveryKey(), JSON.stringify({ at: Date.now(), raw }))) {
    preferenceRecoveryIssues = [...parsed.issues, '原计划设置的备份未能写入；确认后会替换该设置，但不会清空账本。'];
  }
  for (const [name, value] of Object.entries(parsed.state)) {
    if (name === 'skipQdii') byId(name).checked = value;
    else byId(name).value = value;
  }
  renderPreferenceRecovery();
  updateActiveEngineNotice();
}
function renderPreferenceRecovery() {
  const box = byId('preferencesRecovery');
  if (!box) return;
  box.hidden = !preferencesNeedReview;
  box.innerHTML = preferencesNeedReview ? `<strong>计划参数已恢复，请先核对</strong><p>${preferenceRecoveryIssues.map(escapeHtml).join(' ')} 个人账本未被清空。当前默认值不代表真实账户，请核对资金、持仓和方案。</p><button class="btn btn-ghost btn-sm" onclick="confirmRecoveredPreferences()">已核对当前参数</button>` : '';
}
function confirmRecoveredPreferences() {
  const values = { capital: byId('capital').value, poolType: byId('poolType').value, stratMode: byId('stratMode').value, curHold: byId('curHold').value, commRate: byId('commRate').value, minComm: byId('minComm').value, skipQdii: byId('skipQdii').checked };
  const checked = window.DingyingPreferences.parseTradingPreferences(JSON.stringify(values));
  if (checked.recovered) { showToast('仍有无效参数，请核对后再确认。', true); return; }
  preferencesNeedReview = false;
  preferenceRecoveryIssues = [];
  const stored = safeStorageSet(getUserStateKey(), JSON.stringify(values));
  renderPreferenceRecovery();
  recalc();
  showToast(stored ? '参数已确认，个人账本保持不变。' : '本次参数已确认，但浏览器未保存设置；下次打开需重新核对。', !stored);
}

function setAuthOperationBusy(busy, stage = '') {
  authOperationBusy = busy;
  document.querySelectorAll('[data-auth-action]').forEach(button => {
    if (!button.dataset.idleText) button.dataset.idleText = button.textContent;
    button.disabled = busy;
    button.setAttribute('aria-busy', String(busy));
    button.textContent = busy ? stage || '处理中…' : button.dataset.idleText;
  });
}
async function applyAuthenticatedResult(result) {
  if (!result?.ok || !result.user || typeof result.token !== 'string') throw new Error('登录响应未确认，请重试。');
  setSessionToken(result.token);
  setCurrentUser(result.user);
  decodedVipPayload = null;
  let unavailable = false;
  if (hasVipAccess()) {
    try { await loadVipPayloadFromApi(); } catch { unavailable = true; }
  }
  closeAuthModal();
  refreshEntireApp();
  if (hasVipAccess()) syncMyCloudLedger(true);
  switchTab(hasVipAccess() ? 'calc' : 'account');
  if (unavailable) showToast('登录成功，但会员配置暂时不可用，请稍后刷新；不必重复登录。', true);
}
async function loginWithFeedback(userId, passwordId, feedbackId) {
  if (authOperationBusy) return;
  const username = byId(userId).value.trim(), password = byId(passwordId).value;
  if (!username || !password) { showMsgIn(feedbackId, '请输入用户名和密码。', false); return; }
  setAuthOperationBusy(true, '正在登录…');
  showMsgIn(feedbackId, '正在核验账号…', true);
  try {
    await applyAuthenticatedResult(await apiRequest('/api/login', { method: 'POST', body: JSON.stringify({ username, password }) }));
  } catch (e) {
    showMsgIn(feedbackId, escapeHtml(e.message) + (e.retryAfterSeconds ? `（${Math.ceil(e.retryAfterSeconds / 60)} 分钟后重试）` : ''), false);
  } finally {
    setAuthOperationBusy(false);
  }
}
function registeredAccountFeedback(feedbackId, username, error) {
  const box = byId(feedbackId);
  if (!box) return;
  box.innerHTML = `<div class="alert alert-warn" role="status"><strong>账号 ${escapeHtml(username)} 已注册成功</strong><p>自动登录暂未完成：${escapeHtml(error || '请手动登录')}。不要重复注册这个账号。</p><button class="btn btn-primary btn-sm" data-auth-action="login" data-username="${escapeHtml(username)}" onclick="openRegisteredLogin(this.dataset.username)">转到登录</button></div>`;
}
function openRegisteredLogin(username) {
  openAuthModal('login');
  byId('loginUser').value = username;
  byId('loginPass').value = '';
  showMsgIn('modalFeedback', '账号已创建，请输入密码完成登录。', true);
  setTimeout(() => byId('loginPass').focus(), 0);
}
async function registerWithFeedback(userId, passwordId, repeatId, feedbackId) {
  if (authOperationBusy) return;
  const username = byId(userId).value.trim(), password = byId(passwordId).value, repeated = byId(repeatId).value;
  if (completedRegistrations.has(username.toLowerCase())) { registeredAccountFeedback(feedbackId, username, '该账号已经创建，请直接登录'); return; }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { showMsgIn(feedbackId, '用户名须为 3–20 位字母、数字或下划线。', false); return; }
  if (password.length < 6 || password.length > 128 || password !== repeated) { showMsgIn(feedbackId, '密码须为 6–128 个字符，且两次输入一致。', false); return; }
  let created = false;
  setAuthOperationBusy(true, '正在注册…');
  showMsgIn(feedbackId, '第 1 步：正在创建账号…', true);
  try {
    const registration = await apiRequest('/api/register', { method: 'POST', body: JSON.stringify({ username, password }) });
    if (!registration?.ok) throw new Error(registration?.error || '注册结果未确认');
    created = true;
    completedRegistrations.set(username.toLowerCase(), Date.now());
    setAuthOperationBusy(true, '正在登录…');
    showMsgIn(feedbackId, '账号已创建。第 2 步：正在登录…', true);
    await applyAuthenticatedResult(await apiRequest('/api/login', { method: 'POST', body: JSON.stringify({ username, password }) }));
  } catch (e) {
    if (created) registeredAccountFeedback(feedbackId, username, e.message);
    else showMsgIn(feedbackId, escapeHtml(e.message) + ' 如请求结果未确认，可先尝试登录，避免重复操作。', false);
  } finally {
    if (created) { if (byId(passwordId)) byId(passwordId).value = ''; if (byId(repeatId)) byId(repeatId).value = ''; }
    setAuthOperationBusy(false);
  }
}

async function submitPasswordChange() {
  const cur = byId('chgOldPass')?.value || '';
  const nw = byId('chgNewPass')?.value || '';
  const nw2 = byId('chgNewPass2')?.value || '';
  if (!cur || !nw) { showMsgIn('chgPassFb', '请填写原密码与新密码。', false); return; }
  if (nw.length < 6 || nw.length > 128 || nw !== nw2) { showMsgIn('chgPassFb', '新密码须为 6–128 位，且两次输入一致。', false); return; }
  const btn = byId('btnSubmitChgPass');
  if (btn) btn.disabled = true;
  try {
    await apiRequest('/api/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword: cur, newPassword: nw })
    });
    byId('chgOldPass').value = '';
    byId('chgNewPass').value = '';
    byId('chgNewPass2').value = '';
    showMsgIn('chgPassFb', '密码已更新，其他设备上的旧登录会话已自动下线。', true);
  } catch (e) {
    showMsgIn('chgPassFb', escapeHtml(e.message || '修改密码失败'), false);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function adminResetUserPassword(userId, username) {
  if (!isAdminUser() || vipUserLocks.has(userId)) return;
  if (!confirm(`确认重置用户「${username}」的登录密码？\n重置后将生成一次性随机密码，并下线该账号已有的登录会话。`)) return;
  vipUserLocks.add(userId);
  applyVipLocks();
  try {
    const res = await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, { method: 'POST', body: '{}' });
    const box = byId('adminUsersFeedback');
    if (box) {
      box.innerHTML = `<div class="code-receipt"><strong>已重置 ${escapeHtml(res.username)} 的密码（仅展示一次）</strong><div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="mono-code">${escapeHtml(res.temporaryPassword)}</span><button class="btn btn-ghost btn-sm" onclick="writeClipboard('${escapeHtml(res.temporaryPassword)}').then(()=>showToast('临时密码已复制'))">复制临时密码</button></div><p style="font-size:12px;color:var(--muted);margin:6px 0 0;">请通过安全渠道发送给该用户，并提醒其登录后在「账号与会员」页修改密码。</p></div>`;
    }
  } catch (e) {
    setAdminUsersFeedback(`重置密码失败：${e.message}`, false);
  } finally {
    vipUserLocks.delete(userId);
    applyVipLocks();
  }
}

async function loadAdminVipOperations() {
  if (!isAdminUser()) return;
  const box = byId('adminVipOpsList');
  if (!box) return;
  box.innerHTML = '<p class="muted-copy">正在读取最近会员操作回执…</p>';
  try {
    const res = await apiRequest('/api/admin/vip-operations', { method: 'GET' });
    const ops = res.operations || [];
    if (!ops.length) {
      box.innerHTML = '<p class="muted-copy">暂无会员操作回执记录。</p>';
      return;
    }
    const rows = ops.map(o => {
      const act = o.action === 'revoke' ? '撤销会员' : `+${o.days} 天`;
      const afterText = Number(o.after_expires_at) > 0 ? formatBjTime(o.after_expires_at) : '未开通/已撤销';
      return `<tr><td>${escapeHtml(formatBjTime(o.created_at))}</td><td><strong>${escapeHtml(o.target_username || '-')}</strong></td><td><span class="pill ${o.action === 'revoke' ? 'pill-no' : 'pill-ok'}">${escapeHtml(act)}</span></td><td>${escapeHtml(afterText)}</td><td>${escapeHtml(o.actor_username || '-')}</td></tr>`;
    }).join('');
    box.innerHTML = `<div class="desktop-table-wrap" style="display:block;"><table class="left-tbl"><thead><tr><th>时间</th><th>目标账号</th><th>操作</th><th>变更后到期</th><th>管理员</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  } catch (e) {
    box.innerHTML = `<div class="alert alert-warn">读取操作记录失败：${escapeHtml(e.message)}</div>`;
  }
}

async function adminUploadBacktestRef(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file || !isAdminUser()) return;
  const fb = byId('adminBacktestUploadFb');
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('文件不能超过 2MB。');
    const parsed = JSON.parse(await file.text());
    const checked = window.DingyingBacktest.normalizeBacktestRef(parsed, { format: 'upload' });
    if (!checked.ok) throw new Error(checked.issues[0]);
    const summary = window.DingyingBacktest.summarizeBacktest(checked.ref);
    if (!confirm(`确认发布新的历史模拟数据？\n版本：${summary.systemVersion}\n区间：${summary.startDate} — ${summary.endDate}（${summary.points} 个交易日）\n最高收益版本：${summary.bestKey}`)) return;
    if (fb) fb.innerHTML = '<div class="alert alert-info">正在上传并校验版本锁…</div>';
    const res = await apiRequest('/api/admin/backtest-ref', {
      method: 'POST',
      body: JSON.stringify(parsed)
    });
    decodedVipPayload = null;
    publicBacktestSummaryCache = null;
    await loadVipPayloadFromApi();
    renderBacktestRefChart();
    if (fb) fb.innerHTML = `<div class="alert alert-ok">已成功发布：${escapeHtml(res.systemVersion)}（${escapeHtml(formatBjTime(res.updatedAt))}）</div>`;
  } catch (e) {
    if (fb) fb.innerHTML = `<div class="alert alert-err">未发布：${escapeHtml(e.message)}</div>`;
  }
}

function setVipCapabilities(capabilities) {
  vipCapabilitiesReady = capabilities?.vipOperationsVersion === 2;
  if (!vipCapabilitiesReady) setAdminUsersFeedback('会员写入暂不可用：需要配套 Worker 的操作回执支持。请勿在混用版本时重复续期。', false);
}
function cacheAdminUsers(users) {
  const actor = getCurrentUser()?.id || '';
  if (actor !== vipSnapshotActor) { adminUserSnapshots.clear(); vipSnapshotActor = actor; }
  for (const user of users) adminUserSnapshots.set(user.id, { ...user });
}
function applyVipLocks() {
  document.querySelectorAll('[data-vip-user]').forEach(button => {
    if (!button.dataset.idleText) button.dataset.idleText = button.textContent;
    const busy = vipUserLocks.has(button.dataset.vipUser);
    button.disabled = busy || !vipCapabilitiesReady;
    button.setAttribute('aria-busy', String(busy));
    button.textContent = busy ? '处理中…' : button.dataset.idleText;
    button.title = vipCapabilitiesReady ? '确认后执行；重复请求不会重复加天' : '请先部署配套 Worker';
  });
}
function vipPendingKey() { return 'dingying_vip_pending_r2_' + (getCurrentUser()?.id || 'none'); }
function readVipPending() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(vipPendingKey()) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : { __corrupt: true };
  } catch { return { __corrupt: true }; }
}
function saveVipPending(records) {
  try {
    const key = vipPendingKey(), text = JSON.stringify(records);
    sessionStorage.setItem(key, text);
    return sessionStorage.getItem(key) === text;
  } catch { return false; }
}
function validPendingVip(record, userId) {
  return record && record.userId === userId && record.actorId === getCurrentUser()?.id && typeof record.body?.operationId === 'string' && /^[0-9a-f-]{36}$/i.test(record.body.operationId) && Number.isSafeInteger(record.body.expectedVipExpiresAt) && record.body.expectedVipExpiresAt >= 0 && ['extend', 'revoke'].includes(record.kind) && Number.isInteger(record.days) && record.days >= 0 && record.days <= 3650 && (record.kind === 'revoke' ? record.body.revoke === true && record.days === 0 : record.body.days === record.days && record.days >= 1);
}
function pendingVipMessage(record, message) {
  const box = byId('adminUsersFeedback');
  if (!box) return;
  box.innerHTML = `<div class="alert alert-warn"><strong>${escapeHtml(message)}</strong><p>${escapeHtml(record.username)} 的上次${record.kind === 'revoke' ? '撤销' : `增加 ${record.days} 天`}操作尚需确认。重试会使用同一操作编号，不会新建另一笔续期。</p><button class="btn btn-ghost btn-sm" data-vip-user="${escapeHtml(record.userId)}" onclick="retryPendingVip('${escapeHtml(record.userId)}')">核对 / 重试上次操作</button></div>`;
  applyVipLocks();
}
function retryPendingVip(userId) { return changeVipUserR2(userId, 'retry'); }
async function changeVipUserR2(userId, kind) {
  if (!isAdminUser() || vipUserLocks.has(userId)) return;
  if (!vipCapabilitiesReady) { setAdminUsersFeedback('未确认配套服务，已阻止会员写入。请刷新列表或完成部署。', false); return; }
  const actorId = getCurrentUser().id, records = readVipPending(), existing = records[userId];
  if (records.__corrupt || (existing && !validPendingVip(existing, userId))) {
    setAdminUsersFeedback('本地待核对回执格式异常。本次未提交，请管理员先核对服务器操作记录，不要新建重复操作。', false);
    return;
  }
  let operation;
  vipUserLocks.add(userId);
  applyVipLocks();
  try {
    if (existing && validPendingVip(existing, userId)) {
      if (kind !== 'retry') { pendingVipMessage(existing, '请先确认上次操作结果，再创建新的会员操作。'); return; }
      operation = existing;
    } else {
      const user = adminUserSnapshots.get(userId);
      if (!user || user.role === 'admin' || kind === 'retry') { setAdminUsersFeedback('请先刷新用户列表并选择有效账号。', false); return; }
      const days = kind === 'revoke' ? 0 : Number(byId('adminVipDays')?.value);
      if (!Number.isInteger(days) || (kind !== 'revoke' && (days < 1 || days > 3650))) { setAdminUsersFeedback('续期天数须为 1–3650 的整数。', false); return; }
      const expiry = Number(user.vipExpiresAt) || 0;
      const next = kind === 'revoke' ? 0 : Math.max(Date.now(), expiry) + days * 86400000;
      const oldLabel = expiry ? formatBjTime(expiry) : '未开通 / 已撤销';
      if (!confirm(`确认${kind === 'revoke' ? '撤销会员' : `增加 ${days} 天 VIP`}？\n账号：${user.username}\n原到期：${oldLabel}\n${kind === 'revoke' ? '执行后无有效会员权限' : `预计到期：${formatBjTime(next)}`}\n提交后请等待回执，不要重复创建操作。`)) return;
      operation = { userId, actorId, username: user.username, kind, days, at: Date.now(), body: { operationId: crypto.randomUUID(), expectedVipExpiresAt: expiry, ...(kind === 'revoke' ? { revoke: true } : { days }) } };
      records[userId] = operation;
      if (!saveVipPending(records)) { setAdminUsersFeedback('浏览器无法保存操作编号，本次没有提交。请检查会话存储后重试。', false); return; }
    }
    setAdminUsersFeedback('正在提交并等待服务器回执…');
    const result = await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/vip-operations`, { method: 'POST', body: JSON.stringify(operation.body) });
    if (!isAdminUser() || getCurrentUser().id !== actorId) return;
    if (!result?.ok || result.operation?.id !== operation.body.operationId) throw new Error('服务器未返回匹配的操作回执，结果仍需确认');
    const remaining = readVipPending();
    delete remaining[userId];
    saveVipPending(remaining);
    await loadAdminUsers(adminUserPage);
    if (byId('adminVipOpsDetails')?.open) loadAdminVipOperations();
    const note = result.operation.replayed ? '上次操作已完成，本次没有重复执行。' : operation.kind === 'revoke' ? '会员资格已撤销。' : `已增加 ${operation.days} 天 VIP。`;
    setAdminUsersFeedback(`${note} 操作时到期：${result.operation.afterExpiresAt ? formatBjTime(result.operation.afterExpiresAt) : '未开通'}。`);
  } catch (e) {
    if (!isAdminUser() || getCurrentUser().id !== actorId) return;
    const definitive = [400, 409].includes(e.status) || e.code === 'VIP_OPERATION_MIGRATION_REQUIRED';
    if (operation && !definitive) pendingVipMessage(operation, `结果未确认：${e.message}`);
    else {
      const pending = readVipPending();
      delete pending[userId];
      saveVipPending(pending);
      if (e.status === 409) await loadAdminUsers(adminUserPage);
      setAdminUsersFeedback(`未执行本次变更：${e.message}`, false);
    }
  } finally {
    vipUserLocks.delete(userId);
    applyVipLocks();
  }
}
function renderPendingVipNotice() {
  if (!isAdminUser()) return;
  const pending = readVipPending();
  if (pending.__corrupt) { setAdminUsersFeedback('本地会员回执需人工核对，暂不创建新操作。', false); return; }
  const record = Object.values(pending).find(item => validPendingVip(item, item?.userId));
  if (record) pendingVipMessage(record, '发现待核对的会员操作回执。');
}
