// r3: explicit state recovery, staged sign-in, idempotent VIP operations, cloud ledger sync, and password/admin ops.
let preferencesNeedReview = false, preferenceRecoveryIssues = [], preferenceRecoveryOwner = '';
let authOperationBusy = false;
const completedRegistrations = new Map();
const adminUserSnapshots = new Map(), vipUserLocks = new Set();
let vipCapabilitiesReady = false, vipSnapshotActor = '';

// Cloud personal ledger state (Full-Auto Trading Mode)
let cloudLedgerSyncBusy = false;
let cloudLedgerVersion = null;
let cloudLedgerOwner = '';
let cloudLedgerLastState = '待同步';
let cloudLedgerInitialized = null; // null=加载中, false=新VIP待填初始资金, true=已建账自动运行
let cloudAutoMeta = { autoFollow: true, strategyPreset: 'auto', lastAutoRebalDate: '', latestRebalanceDay: '' };

let cloudLedgerValuationSeries = null;
let publicLedgerValuationSeries = null;

function mergeClientMarketBarsIntoSeries(series) {
  const dailyCloseByCode = {};
  if (series?.dailyCloseByCode) {
    for (const [code, map] of Object.entries(series.dailyCloseByCode)) {
      dailyCloseByCode[code] = { ...map };
    }
  }
  const hs300ByDate = series?.hs300ByDate ? { ...series.hs300ByDate } : {};
  // Supplement with already-loaded client daily bars if available
  if (typeof latestMarketBars === 'object' && latestMarketBars) {
    for (const [code, bars] of Object.entries(latestMarketBars)) {
      if (!Array.isArray(bars) || !bars.length) continue;
      if (!dailyCloseByCode[code]) dailyCloseByCode[code] = {};
      for (const b of bars) {
        if (b?.date && Number(b.close) > 0 && !dailyCloseByCode[code][b.date]) {
          dailyCloseByCode[code][b.date] = Number(b.close);
        }
      }
    }
  }
  if (!Object.keys(dailyCloseByCode).length && !Object.keys(hs300ByDate).length) return null;
  return { dailyCloseByCode, hs300ByDate };
}

window.getMyLedgerValuationSeries = () => mergeClientMarketBarsIntoSeries(cloudLedgerValuationSeries);
window.setPublicLedgerValuationSeries = series => { publicLedgerValuationSeries = series || null; };
window.getPublicLedgerValuationSeries = delayed => delayed
  ? (publicLedgerValuationSeries || null)
  : mergeClientMarketBarsIntoSeries(publicLedgerValuationSeries);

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
    cloudLedgerValuationSeries = null;
    cloudLedgerVersion = getSavedCloudVersion();
    cloudLedgerInitialized = null;
  }
  cloudLedgerSyncBusy = true;
  updateCloudLedgerBadge('云端同步中…');
  try {
    const res = await apiRequest('/api/my-ledger', { method: 'GET' });
    if (!hasVipAccess() || getMyLedgerKey() !== owner) return;

    cloudAutoMeta = {
      autoFollow: res?.autoFollow !== false,
      strategyPreset: res?.strategyPreset || 'auto',
      lastAutoRebalDate: res?.lastAutoRebalDate || '',
      latestRebalanceDay: res?.latestRebalanceDay || ''
    };
    if (res?.valuationSeries) cloudLedgerValuationSeries = res.valuationSeries;

    const remoteLedger = res?.ledger;
    const remoteVer = Number.isSafeInteger(Number(res?.updatedAt)) ? Number(res.updatedAt) : null;

    if (!res?.initialized || !remoteLedger) {
      // Check if an existing veteran VIP already had real local events before upgrade
      const localLedger = loadMyLiveLedger();
      const localChecked = window.DingyingLedger.validateLedger(localLedger);
      if (localChecked.ok && localChecked.ledger.events.length > 0) {
        cloudLedgerVersion = null;
        await pushMyCloudLedger(localChecked.ledger, true);
        cloudLedgerInitialized = true;
        renderMyLiveDashboard();
      } else {
        cloudLedgerInitialized = false;
        cloudLedgerValuationSeries = null;
        setSavedCloudVersion(null);
        updateCloudLedgerBadge('待首次设置初始资金');
        renderMyLiveDashboard();
      }
      return;
    }

    const remoteChecked = window.DingyingLedger.validateLedger(remoteLedger);
    if (!remoteChecked.ok) {
      updateCloudLedgerBadge('云端格式待核对');
      return;
    }

    cloudLedgerInitialized = true;
    const remoteJson = JSON.stringify(remoteChecked.ledger);
    const localRaw = safeStorageGet(owner);
    if (localRaw && localRaw !== remoteJson) safeStorageSet(owner + '_undo', localRaw);
    safeStorageSet(owner, remoteJson);
    setSavedCloudVersion(remoteVer);
    updateCloudLedgerBadge(`☁️ 全自动已同步 (${formatBjTime(remoteVer)})`);
    renderMyLiveDashboard();

    if (res.autoJustExecuted?.updated) {
      const dates = (res.autoJustExecuted.executedDates || []).join('、');
      showToast(`系统已自动完成 ${dates} 调仓（${res.autoJustExecuted.addedCount || 0} 笔自动交易），持仓与收益已更新！`);
    } else if (!silent) {
      showToast('已同步最新全自动账本与持仓。');
    }
  } catch (e) {
    updateCloudLedgerBadge('云端暂离线，请稍后刷新');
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
    cloudLedgerInitialized = true;
    setSavedCloudVersion(Number(res.updatedAt));
    updateCloudLedgerBadge(`☁️ 已同步云端 (${formatBjTime(res.updatedAt)})`);
    if (!silent) showToast('个人账本已同步至云端。');
  } catch (e) {
    if (e.status === 409) {
      await syncMyCloudLedger(true);
    } else {
      updateCloudLedgerBadge('本机已保存（待联网上云）');
    }
  }
}

async function initMyAutoLedger(forceReset = false, overrideCap = null, overridePreset = null) {
  if (!hasVipAccess()) { showToast('请先登录有效 VIP 账号。', true); return; }
  const capVal = overrideCap !== null ? Number(overrideCap) : Number(byId('myInitSetupCap')?.value);
  const presetVal = overridePreset || byId('myInitSetupPreset')?.value || 'auto';
  if (!Number.isFinite(capVal) || capVal < 1000 || capVal > 1e9) {
    showToast('请输入有效的初始资金（1,000 元至 10 亿元）。', true);
    return;
  }
  const btn = byId('btnInitMyAutoLedger');
  if (btn) { btn.disabled = true; btn.textContent = '正在自动建仓并同步云端…'; }
  try {
    const res = await apiRequest('/api/my-ledger/init', {
      method: 'POST',
      body: JSON.stringify({ initialCapital: capVal, strategyPreset: presetVal, forceReset })
    });
    if (res?.valuationSeries) cloudLedgerValuationSeries = res.valuationSeries;
    const owner = getMyLedgerKey();
    cloudLedgerOwner = owner;
    cloudLedgerInitialized = true;
    cloudAutoMeta = {
      autoFollow: true,
      strategyPreset: res.strategyPreset || presetVal,
      lastAutoRebalDate: res.lastAutoRebalDate || '',
      latestRebalanceDay: res.latestRebalanceDay || ''
    };
    safeStorageSet(owner, JSON.stringify(res.ledger));
    setSavedCloudVersion(Number(res.updatedAt));
    updateCloudLedgerBadge(`☁️ 全自动已开启 (${formatBjTime(res.updatedAt)})`);
    renderMyLiveDashboard();
    if (res.autoExecuted) {
      setLedgerFeedback(`全自动账本已创建！系统已按初始资金 ${moneyText(capVal)} 自动完成首次建仓（${res.addedCount} 笔交易），今后每个调仓日将全自动买卖。`, true);
      showToast(`已开启全自动交易并自动完成首次建仓（${res.addedCount} 笔）！`);
    } else {
      setLedgerFeedback(`全自动账本已创建（初始资金 ${moneyText(capVal)}），系统将在下个调仓节点自动按比例建仓。`, true);
      showToast('全自动账本已开启！');
    }
  } catch (e) {
    setLedgerFeedback(`建账失败：${e.message}`);
    showToast(`建账失败：${e.message}`, true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i> 确认初始资金并开启全自动交易';
    }
  }
}

async function resetMyAutoLedgerPrompt() {
  if (!hasVipAccess()) return;
  const raw = prompt('重新建账将清空当前自动流水，并按您输入的新初始资金重新自动建仓。\n请输入新的初始资金（元，例如 50000）：', '50000');
  if (raw === null) return;
  const amt = Number(raw.trim());
  if (!Number.isFinite(amt) || amt < 1000 || amt > 1e9) {
    showToast('金额无效，请输入 1,000 至 10 亿元之间的数字。', true);
    return;
  }
  await initMyAutoLedger(true, amt, cloudAutoMeta.strategyPreset || 'auto');
}

async function updateMyAutoStrategy(preset) {
  if (!hasVipAccess()) return;
  const rebalanceNow = byId('myAutoRebalNow')?.checked === true;
  const sel = byId('myAutoPresetSelect');
  if (sel) sel.disabled = true;
  try {
    const res = await apiRequest('/api/my-ledger/settings', {
      method: 'POST',
      body: JSON.stringify({ strategyPreset: preset, rebalanceNow })
    });
    cloudAutoMeta.strategyPreset = res.strategyPreset || preset;
    if (res?.rebalanced && res.ledger) {
      if (res.valuationSeries) cloudLedgerValuationSeries = res.valuationSeries;
      if (res.lastAutoRebalDate) cloudAutoMeta.lastAutoRebalDate = res.lastAutoRebalDate;
      const owner = getMyLedgerKey();
      safeStorageSet(owner, JSON.stringify(res.ledger));
      if (Number.isSafeInteger(Number(res.updatedAt))) {
        setSavedCloudVersion(Number(res.updatedAt));
        updateCloudLedgerBadge(`☁️ 已即时重配 (${formatBjTime(res.updatedAt)})`);
      }
      renderMyLiveDashboard();
      setLedgerFeedback(`策略已切换并立即按最新收盘信号完成重配（新增 ${res.addedCount || 0} 笔自动交易）。`, true);
      showToast(`策略已切换并即时完成重配（${res.addedCount || 0} 笔自动交易）！`);
    } else if (rebalanceNow) {
      const reasonTip = res?.reason === 'drift_or_min_fee_guarded'
        ? '当前持仓与新策略差距在免摩擦死区内，未产生无效碎单。'
        : '当前持仓已与新策略目标一致，无需额外买卖。';
      setLedgerFeedback(`自动跟单策略已更新；${reasonTip}`, true);
      showToast(`策略已更新：${reasonTip}`);
    } else {
      showToast('自动跟单策略已更新，将在下个调仓日按新策略全自动执行。');
    }
  } catch (e) {
    showToast(`策略更新失败：${e.message}`, true);
    renderMyLiveDashboard();
  } finally {
    if (sel) sel.disabled = false;
  }
}

async function submitMyCashFlow() {
  if (!hasVipAccess()) return;
  const type = byId('myCashType')?.value;
  const amount = Number(byId('myCashAmount')?.value);
  const note = (byId('myCashNote')?.value || '').trim();
  const deployNow = type === 'DEPOSIT' ? (byId('myCashDeployNow')?.checked !== false) : false;
  if (!Number.isFinite(amount) || amount <= 0) {
    setLedgerFeedback('请输入有效的资金金额。');
    return;
  }
  const btn = byId('btnSubmitMyCash');
  if (btn) { btn.disabled = true; btn.textContent = deployNow ? '提交并即时配仓中…' : '提交中…'; }
  try {
    const res = await apiRequest('/api/my-ledger/cash', {
      method: 'POST',
      body: JSON.stringify({ type, amount, note, deployNow })
    });
    if (res?.valuationSeries) cloudLedgerValuationSeries = res.valuationSeries;
    if (res?.lastAutoRebalDate) cloudAutoMeta.lastAutoRebalDate = res.lastAutoRebalDate;
    const owner = getMyLedgerKey();
    safeStorageSet(owner, JSON.stringify(res.ledger));
    setSavedCloudVersion(Number(res.updatedAt));
    updateCloudLedgerBadge(`☁️ 已同步云端 (${formatBjTime(res.updatedAt)})`);
    byId('myCashAmount').value = '';
    byId('myCashNote').value = '';
    toggleMyCashForm(false);
    renderMyLiveDashboard();
    if (type === 'DEPOSIT' && res?.deployedNow) {
      setLedgerFeedback(`已追加本金 ${moneyText(amount)} 并立即按最新信号自动配仓（新增 ${res.deployAddedCount || 1} 笔买入），持仓股数已实时增长！`, true);
      showToast(`追加本金已即时配仓（${res.deployAddedCount || 1} 笔自动买入）！`);
    } else if (type === 'DEPOSIT' && deployNow && res?.deployReason === 'drift_or_min_fee_guarded') {
      setLedgerFeedback(`已记录追加本金 ${moneyText(amount)}。因本次可用金额低于最低佣金守卫线（¥2,500），为免高费率碎单已暂留现金，下个调仓日将并入总资产统一复利买入。`, true);
      showToast('入金已保存（低于防碎单门槛，暂留现金待调仓合并买入）。');
    } else {
      setLedgerFeedback(`已记录${type === 'DEPOSIT' ? '追加本金' : '转出资金'} ${moneyText(amount)}，下个调仓日系统将按最新总资产比例全自动买卖。`, true);
      showToast('资金变动已保存并同步云端。');
    }
  } catch (e) {
    setLedgerFeedback(`资金变动未保存：${e.message}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '确认资金变动'; }
  }
}

window.syncMyCloudLedger = syncMyCloudLedger;
window.pushMyCloudLedger = pushMyCloudLedger;
window.initMyAutoLedger = initMyAutoLedger;
window.resetMyAutoLedgerPrompt = resetMyAutoLedgerPrompt;
window.updateMyAutoStrategy = updateMyAutoStrategy;
window.submitMyCashFlow = submitMyCashFlow;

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

// =========================================================================
// P1-2 / P2-1 / P2-2 / P3-1 ENHANCEMENTS (Idle Repo Hint, Immediate Deploy UI,
// Compounding Attribution & Monthly Heatmap, 14:45 Pre-Holiday Countdown,
// Admin Auto-Sync Observability & Manual Compensation)
// =========================================================================

function computeExactRebalanceWindowCountdown(nowDate = new Date()) {
  const cal = window.DingyingCalendar;
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const today = window.DingyingLedger?.beijingDate ? window.DingyingLedger.beijingDate(nowDate) : new Date().toISOString().slice(0, 10);
  if (!cal?.weekLastTradingDay || !cal?.nextTradingDayAfter || !cal?.getBeijingMinutes) {
    return { date: '本周最后交易日', weekdayLabel: '周五', isPreHoliday: false, liveText: '本周最后交易日 14:45', stateLabel: '等待调仓窗口' };
  }
  const mins = cal.getBeijingMinutes(nowDate);
  let target = cal.weekLastTradingDay(today);
  if (!target || target < today || (target === today && mins >= 15 * 60 + 15)) {
    const nextTd = cal.nextTradingDayAfter(target && target >= today ? target : today);
    target = cal.weekLastTradingDay(nextTd) || nextTd;
  }
  const wd = cal.isoWeekday ? cal.isoWeekday(target) : 5;
  const weekdayLabel = names[wd] || '交易日';
  const isPreHoliday = wd !== 5;
  const windowStartMs = Date.parse(`${target}T14:45:00+08:00`);
  const autoExecMs = Date.parse(`${target}T15:15:00+08:00`);
  const diffMs = windowStartMs - nowDate.getTime();
  let liveText = '';
  let stateLabel = '';
  if (diffMs > 0) {
    const totalMins = Math.ceil(diffMs / 60000);
    const days = Math.floor(totalMins / 1440);
    const hours = Math.floor((totalMins % 1440) / 60);
    const remMins = totalMins % 60;
    liveText = days > 0 ? `${days}天 ${hours}小时 ${remMins}分` : (hours > 0 ? `${hours}小时 ${remMins}分` : `${remMins}分钟`);
    stateLabel = isPreHoliday ? '节前调仓窗口（14:45）' : '下次调仓窗口（14:45）';
  } else if (nowDate.getTime() < autoExecMs) {
    const remExec = Math.max(1, Math.ceil((autoExecMs - nowDate.getTime()) / 60000));
    liveText = `窗口已开启 · 距 15:15 自动执行 ${remExec}分`;
    stateLabel = '尾盘调仓窗口进行中';
  } else {
    liveText = '今日收盘自动调仓已完成';
    stateLabel = '已执行';
  }
  return {
    date: target,
    weekdayLabel,
    isPreHoliday,
    liveText,
    stateLabel,
    fullLabel: `${target}（${weekdayLabel}${isPreHoliday ? '·节前最后交易日' : ''}）14:45`
  };
}
window.computeExactRebalanceWindowCountdown = computeExactRebalanceWindowCountdown;

function mountP21InlineControls() {
  const cashWrap = byId('myCashFormWrap');
  if (cashWrap && !byId('myCashDeployNowWrap')) {
    const hint = cashWrap.querySelector('.field-hint');
    const opt = document.createElement('label');
    opt.id = 'myCashDeployNowWrap';
    opt.className = 'cash-deploy-opt';
    opt.innerHTML = '<input type="checkbox" id="myCashDeployNow" checked /><span><strong>追加本金后立即按最新收盘信号自动配仓</strong>（≥¥2,500 自动买入，免去等待周五的资金闲置）</span>';
    if (hint) {
      hint.textContent = '勾选即时配仓后，追加本金将按最近已收盘价与有效策略信号自动买入（严守 ¥2,500 防碎单底线）；取消勾选或转出资金则仅更新可用现金。';
      cashWrap.insertBefore(opt, hint);
    } else {
      cashWrap.appendChild(opt);
    }
    const typeSel = byId('myCashType');
    const syncVisibility = () => {
      const wrap = byId('myCashDeployNowWrap');
      if (wrap) wrap.style.display = typeSel?.value === 'WITHDRAW' ? 'none' : 'flex';
    };
    if (typeSel) {
      typeSel.addEventListener('change', syncVisibility);
      syncVisibility();
    }
  }
  const presetSel = byId('myAutoPresetSelect');
  if (presetSel && presetSel.parentElement && !byId('myAutoRebalNowWrap')) {
    const lbl = document.createElement('label');
    lbl.id = 'myAutoRebalNowWrap';
    lbl.className = 'auto-rebal-opt';
    lbl.title = '勾选后，切换跟单策略会立即按最近收盘信号执行一次差额重配';
    lbl.innerHTML = '<input type="checkbox" id="myAutoRebalNow" checked /><span>切换立即配仓</span>';
    presetSel.parentElement.appendChild(lbl);
  }
}

function updateLiveRebalCountdownDom() {
  const cd = computeExactRebalanceWindowCountdown();
  const el = byId('myRebalCountdownLive');
  if (el) {
    el.innerHTML = `<span>${escapeHtml(cd.stateLabel)}：${escapeHtml(cd.fullLabel)}</span><strong>${escapeHtml(cd.liveText)}</strong>`;
  }
}

function buildCompoundingAttributionAndMatrixHtml(m) {
  if (!m || !m.valid || !m.hasTrades) return '';
  const realized = isNumber(m.realizedPnl) ? m.realizedPnl : 0;
  const unrealized = isNumber(m.unrealizedPnl) ? m.unrealizedPnl : null;
  const excessYuan = isNumber(m.excessPnlYuan) ? m.excessPnlYuan : null;
  const fees = isNumber(m.totalFees) ? m.totalFees : 0;
  const months = Array.isArray(m.monthlyReturns) ? m.monthlyReturns : [];

  const attrHtml = `<section class="compounding-attr-panel" aria-label="复利收益归因拆解">
    <div class="compounding-attr-head">
      <strong><i class="fa-solid fa-layer-group" aria-hidden="true"></i> 复利收益归因拆解</strong>
      <span>已落袋复利与在途浮盈实时分账，透明追踪跑赢沪深300超额收益</span>
    </div>
    <div class="compounding-attr-grid">
      <div class="attr-tile">
        <span>已实现落袋复利</span>
        <strong class="${directionClass(realized)}">${signedMoneyText(realized)}</strong>
        <small>已平仓 ${m.closedCount || 0} 笔 · 胜率 ${m.closedCount && isNumber(m.winRatePct) ? formatPct(m.winRatePct, false) : '待样本'}</small>
      </div>
      <div class="attr-tile">
        <span>当前持仓浮盈</span>
        <strong class="${unrealized !== null ? directionClass(unrealized) : ''}">${unrealized !== null ? signedMoneyText(unrealized) : '—'}</strong>
        <small>在持 ${(m.openPositions || []).length} 只 ETF · 市值 ${isNumber(m.marketValue) ? moneyText(m.marketValue) : '—'}</small>
      </div>
      <div class="attr-tile">
        <span>跑赢沪深300超额金额</span>
        <strong class="${excessYuan !== null ? directionClass(excessYuan) : ''}">${excessYuan !== null ? signedMoneyText(excessYuan) : '—'}</strong>
        <small>${isNumber(m.excessReturnPct) ? `相对超额 ${formatPct(m.excessReturnPct)}` : '随逐日基准曲线自动核算'}</small>
      </div>
      <div class="attr-tile">
        <span>累计交易佣金摩擦</span>
        <strong>${moneyText(fees)}</strong>
        <small>已启用 ¥2,500 低消守卫 + 5% 死区控费</small>
      </div>
    </div>
  </section>`;

  if (!months.length) return attrHtml;

  const tilesHtml = months.slice().reverse().map(row => {
    const tone = row.retPct > 0.005 ? 'is-pos' : row.retPct < -0.005 ? 'is-neg' : 'is-flat';
    const alphaTxt = isNumber(row.alphaPct) ? `超额 ${formatPct(row.alphaPct)}` : '无基准';
    return `<article class="month-tile ${tone}">
      <div class="month-ym">${escapeHtml(row.ym)}</div>
      <div class="month-ret ${directionClass(row.retPct)}">${formatPct(row.retPct)}</div>
      <div class="month-pnl">${signedMoneyText(row.pnlYuan)}</div>
      <div class="month-meta">${escapeHtml(alphaTxt)} · ${row.trades || 0}笔</div>
    </article>`;
  }).join('');

  return attrHtml + `<section class="monthly-matrix-wrap" aria-label="月度复利盈亏矩阵">
    <div class="compounding-attr-head">
      <strong><i class="fa-solid fa-calendar-check" aria-hidden="true"></i> 月度复利热力账单</strong>
      <span>按自然月统计时间加权收益率、纯投资盈亏（免疫出入金）与相对沪深300超额</span>
    </div>
    <div class="monthly-matrix-grid">${tilesHtml}</div>
  </section>`;
}

if (typeof renderPersonalLedgerV2 === 'function') {
  const _origRenderPersonalLedgerV2 = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function patchedRenderPersonalLedgerV2() {
    _origRenderPersonalLedgerV2.apply(this, arguments);
    mountP21InlineControls();
    const pulseCard = byId('myWealthPulse')?.querySelector('.wealth-pulse-countdown');
    if (pulseCard && !byId('myRebalCountdownLive')) {
      const cd = computeExactRebalanceWindowCountdown();
      const row = document.createElement('div');
      row.id = 'myRebalCountdownLive';
      row.className = 'rebal-countdown-live';
      row.innerHTML = `<span>${escapeHtml(cd.stateLabel)}：${escapeHtml(cd.fullLabel)}</span><strong>${escapeHtml(cd.liveText)}</strong>`;
      pulseCard.appendChild(row);
    } else {
      updateLiveRebalCountdownDom();
    }
    const list = byId('myLiveChartAndList');
    const snap = window.__lastMyLedgerMetrics;
    if (list && snap?.metrics?.valid && snap.metrics.hasTrades) {
      let host = byId('myCompoundingAttrHost');
      if (!host) {
        host = document.createElement('div');
        host.id = 'myCompoundingAttrHost';
        list.insertBefore(host, list.firstChild);
      }
      host.innerHTML = buildCompoundingAttributionAndMatrixHtml(snap.metrics);
    }
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}

window.copyRepoCode = function copyRepoCode(code) {
  const txt = String(code || '').trim();
  if (!txt) return;
  const done = () => showToast(`已复制逆回购代码 ${txt}（15:00–15:30 收盘后仍可委托生息）`);
  if (typeof copyTextSafe === 'function') copyTextSafe(txt, done);
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(done).catch(done);
};

if (typeof renderServerDecision === 'function') {
  const _origRenderServerDecision = renderServerDecision;
  renderServerDecision = function patchedRenderServerDecision(decision) {
    _origRenderServerDecision.apply(this, arguments);
    const box = byId('decisionBox');
    if (!box || !decision) return;
    const sellList = Array.isArray(decision.sells) && decision.sells.length ? decision.sells : (decision.sell ? [decision.sell] : []);
    const buys = Array.isArray(decision.buys) ? decision.buys : [];
    const hasRealSell = sellList.length > 0;
    const hasRealBuy = buys.some(b => !b.kept && Number(b.shares) > 0);
    const buyEls = box.querySelectorAll('.exec-card.buy, .exec-card.keep');
    buys.forEach((b, idx) => {
      const cardEl = buyEls[decision.hold ? idx + 1 : idx];
      if (!cardEl) return;
      const tagEl = cardEl.querySelector('.exec-tag');
      if (!tagEl) return;
      if (b.isBondCarry) tagEl.textContent = `国债零头顺势承接 · ${(Number(b.weight) * 100).toFixed(0)}%配置`;
      else if (b.bondCarryMerged) tagEl.textContent = `主仓+国债零头合并 · ${(Number(b.weight) * 100).toFixed(0)}%配置`;
      else if (b.driftGuarded && b.kept) tagEl.textContent = `免摩擦死区保护 · 保留持仓`;
    });

    // P2: 2-step sell-before-buy anti-rejection guide + 14:45–14:56 execution window highlight
    if (hasRealSell && hasRealBuy) {
      box.querySelectorAll('.exec-card.sell .exec-tag').forEach(el => {
        if (!el.textContent.startsWith('第1步')) el.textContent = `第1步 · ${el.textContent}`;
      });
      box.querySelectorAll('.exec-card.buy .exec-tag').forEach(el => {
        if (!el.textContent.startsWith('第2步')) el.textContent = `第2步 · ${el.textContent}`;
      });
      const phase = window.DingyingCalendar?.getMarketPhaseInfo?.();
      const inCloseWindow = phase?.badge === '尾盘执行窗口';
      const seqEl = document.createElement('div');
      seqEl.className = `exec-sequence-banner${inCloseWindow ? ' is-live-window' : ''}`;
      seqEl.innerHTML = `<div><strong><i class="fa-solid fa-list-ol" aria-hidden="true"></i> 实盘防废单两步顺序</strong><span>① 先执行绿色「卖出」卡释放可用资金 → ② 核对券商可用余额后再按参考限价执行红色「买入」卡，避免资金未到账导致废单。</span></div>${inCloseWindow ? '<span class="pill pill-top">14:45–14:56 尾盘黄金窗口进行中</span>' : '<span class="pill pill-ok">先卖后买 · 防废单</span>'}`;
      const flowEl = box.querySelector('.exec-flow');
      if (flowEl) box.insertBefore(seqEl, flowEl);
    }

    if (decision.idleCash && Number(decision.idleCash.amount) >= 1000) {
      const repoEl = document.createElement('div');
      repoEl.className = 'idle-repo-banner';
      repoEl.innerHTML = `<div><strong><i class="fa-solid fa-coins" aria-hidden="true"></i> 闲置现金生息提示：约 ${moneyText(Number(decision.idleCash.amount))}</strong><p>${escapeHtml(decision.idleCash.hint || '剩余不可拆分零钱可配置 1 天期场内国债逆回购（沪市 204001 / 深市 131810，1,000 元起）。')} <strong>提示：A 股 15:00 收盘后至 15:30 仍可委托逆回购生息。</strong></p></div><div class="repo-copy-group"><button type="button" class="chip-btn" onclick="copyRepoCode('204001')">复制沪 204001</button><button type="button" class="chip-btn" onclick="copyRepoCode('131810')">复制深 131810</button></div>`;
      const notesEl = box.querySelector('.plan-notes');
      if (notesEl) box.insertBefore(repoEl, notesEl);
      else box.appendChild(repoEl);
    }
  };
  window.renderServerDecision = renderServerDecision;
}

async function loadAdminAutoSyncStatus() {
  if (!isAdminUser()) return;
  const grid = byId('adminAutoSyncStatusGrid');
  if (!grid) return;
  grid.innerHTML = '<div class="admin-sync-tile"><span>正在拉取云端巡航遥测…</span><strong>读取中</strong></div>';
  try {
    const res = await apiRequest('/api/admin/auto-sync-status', { method: 'GET' });
    const st = res?.status;
    if (!st) throw new Error('状态返回为空');
    const btOk = st.backtest?.upToDate;
    const plOk = st.publicLedger?.upToDate;
    const vipPending = Number(st.vipLedgers?.pendingUsers || 0);
    grid.innerHTML = `
      <div class="admin-sync-tile ${btOk ? 'is-ok' : 'is-warn'}">
        <span>回测曲线同步（截至 ${escapeHtml(st.latestClosedDay || '-')}）</span>
        <strong>${escapeHtml(st.backtest?.endDate || '未同步')} ${btOk ? '✓ 最新' : '⚠ 待补齐'}</strong>
        <small>${escapeHtml(st.backtest?.systemVersion || '')} · 冠军 ${escapeHtml(st.backtest?.bestKey || 'v4v')}</small>
      </div>
      <div class="admin-sync-tile ${plOk ? 'is-ok' : 'is-warn'}">
        <span>公开示范账本（调仓日 ${escapeHtml(st.latestRebalDay || '-')}）</span>
        <strong>${escapeHtml(st.publicLedger?.lastEventDate || '未建仓')} ${plOk ? '✓ 已对齐' : '⚠ 待同步'}</strong>
        <small>累计 ${st.publicLedger?.eventsCount || 0} 条流水 · 更新 ${escapeHtml(formatBjTime(st.publicLedger?.updatedAt))}</small>
      </div>
      <div class="admin-sync-tile ${vipPending === 0 ? 'is-ok' : 'is-warn'}">
        <span>VIP 全自动托管进度</span>
        <strong>${st.vipLedgers?.syncedUsers || 0} / ${st.vipLedgers?.activeAutoUsers || 0} 已同步</strong>
        <small>待补偿 ${vipPending} 人 · 账本总数 ${st.vipLedgers?.totalLedgers || 0} · 最新水印 ${escapeHtml(st.vipLedgers?.maxRebalDate || '-')}</small>
      </div>
      <div class="admin-sync-tile is-ok">
        <span>云端 Cron 定时巡航</span>
        <strong>${escapeHtml(st.cron || '15 7 * * 1-5')}</strong>
        <small>交易日 15:15 北京时间自动触发 · 版本 ${escapeHtml(st.release || 'live')}</small>
      </div>`;
  } catch (e) {
    grid.innerHTML = `<div class="alert alert-warn" style="grid-column:1/-1;">巡航状态读取失败：${escapeHtml(e.message)}</div>`;
  }
}

async function triggerAdminAutoSyncNow() {
  if (!isAdminUser()) return;
  const btn = byId('btnAdminTriggerAutoSync');
  const fb = byId('adminAutoSyncFb');
  if (btn) { btn.disabled = true; btn.textContent = '正在全链路补偿同步…'; }
  if (fb) fb.innerHTML = '<div class="alert alert-info">正在串联执行：收盘回测同步 → 公开示范账本调仓 → 全量 VIP 自动账本巡航…</div>';
  try {
    const res = await apiRequest('/api/admin/trigger-auto-sync', { method: 'POST', body: '{}' });
    const btMsg = res.backtest?.error ? `回测失败(${res.backtest.error})` : (res.backtest?.updated ? `回测新增 ${(res.backtest.addedDates || []).length} 日` : '回测已是最新');
    const plMsg = res.publicLedger?.error ? `公开账本失败(${res.publicLedger.error})` : (res.publicLedger?.updated ? `公开账本新增 ${res.publicLedger.addedCount || 0} 笔` : '公开账本已是最新');
    const vipMsg = res.vipLedgers?.error ? `VIP同步失败(${res.vipLedgers.error})` : `VIP 扫描 ${res.vipLedgers?.scanned || 0} 人 / 成交 ${res.vipLedgers?.tradedUsers || 0} 人(${res.vipLedgers?.totalAddedEvents || 0} 笔)`;
    if (fb) {
      fb.innerHTML = `<div class="alert alert-ok"><strong>全链路补偿同步完成（耗时 ${Number(res.durationMs || 0)} ms）</strong><p>${escapeHtml(btMsg)} · ${escapeHtml(plMsg)} · ${escapeHtml(vipMsg)}</p></div>`;
    }
    showToast(`云端补偿同步完成（${Number(res.durationMs || 0)} ms）`);
    await loadAdminAutoSyncStatus();
    if (typeof fetchPublicLiveLedger === 'function') fetchPublicLiveLedger(true, true);
  } catch (e) {
    if (fb) fb.innerHTML = `<div class="alert alert-err">补偿同步失败：${escapeHtml(e.message)}</div>`;
    showToast(`补偿同步失败：${e.message}`, true);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '立即同步收盘回测与自动账本'; }
  }
}
window.loadAdminAutoSyncStatus = loadAdminAutoSyncStatus;
window.triggerAdminAutoSyncNow = triggerAdminAutoSyncNow;

if (typeof renderAdminPanel === 'function') {
  const _origRenderAdminPanel = renderAdminPanel;
  renderAdminPanel = function patchedRenderAdminPanel() {
    _origRenderAdminPanel.apply(this, arguments);
    if (!isAdminUser()) return;
    const host = byId('adminPanelBody');
    if (!host || byId('adminAutoSyncCard')) return;
    const syncCard = document.createElement('div');
    syncCard.id = 'adminAutoSyncCard';
    syncCard.className = 'card';
    syncCard.style.marginBottom = '14px';
    syncCard.innerHTML = `<div class="card-head">
      <div>
        <div class="card-title"><i class="fa-solid fa-satellite-dish" aria-hidden="true"></i> 云端自动巡航状态与手动补偿 <span class="pill pill-ok">Cron 15:15</span></div>
        <div class="card-sub">实时观测收盘回测、公开示范账本与全量 VIP 自动账本同步水位；若盘后源站波动可一键手动补偿。</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-ghost btn-sm" onclick="loadAdminAutoSyncStatus()">刷新状态</button>
        <button type="button" class="btn btn-success btn-sm" id="btnAdminTriggerAutoSync" onclick="triggerAdminAutoSyncNow()">立即同步收盘回测与自动账本</button>
      </div>
    </div>
    <div id="adminAutoSyncFb"></div>
    <div id="adminAutoSyncStatusGrid" class="admin-sync-grid"></div>`;
    host.insertBefore(syncCard, host.firstChild);
    loadAdminAutoSyncStatus();
  };
  window.renderAdminPanel = renderAdminPanel;
}

if (typeof window !== 'undefined') {
  setInterval(updateLiveRebalCountdownDom, 60 * 1000);
}
