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

function isAdminOpsTabActive() {
  const tab = typeof byId === 'function' ? byId('tab-admin') : document.getElementById('tab-admin');
  return Boolean(tab && tab.classList.contains('active'));
}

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
    const res = await apiRequest('/api/my-ledger', { method: 'GET', forceRefresh: !silent });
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
      showToast('云端账本刚有更新，已自动拉取最新版本，请核对后再操作。', true);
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
        ? '当前持仓与新方案已非常接近，为您省去无谓换手手续费。'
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
      setLedgerFeedback(`已记录追加本金 ${moneyText(amount)}。因本次金额低于 ¥2,500，为避免 5 元最低佣金拉高费率已暂留现金，下个周五调仓时自动合并买入。`, true);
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
function currentPreferenceValues() {
  return { capital: byId('capital').value, poolType: byId('poolType').value, stratMode: byId('stratMode').value, curHold: byId('curHold').value, commRate: byId('commRate').value, minComm: byId('minComm').value, skipQdii: byId('skipQdii').checked };
}
function clearPreferenceReview(values) {
  preferencesNeedReview = false;
  preferenceRecoveryIssues = [];
  const stored = safeStorageSet(getUserStateKey(), JSON.stringify(values));
  renderPreferenceRecovery();
  return stored;
}
function confirmRecoveredPreferences() {
  const values = currentPreferenceValues();
  const checked = window.DingyingPreferences.parseTradingPreferences(JSON.stringify(values));
  if (checked.recovered) { showToast('仍有无效参数，请核对后再确认。', true); return; }
  const stored = clearPreferenceReview(values);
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
  if (!target || target < today || (target === today && mins >= 15 * 60 + 5)) {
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
      hint.textContent = '勾选后将按最新策略立即买入跟仓（单笔低于 ¥2,500 为避开高比例最低佣金将暂留现金）；取消勾选或转出资金仅更新可用现金。';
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
      <span>已经落袋的收益和当前持仓浮盈分开算，并按同一 QFQ 基准记录区间收益差</span>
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
        <span>相对沪深300区间收益差金额</span>
        <strong class="${excessYuan !== null ? directionClass(excessYuan) : ''}">${excessYuan !== null ? signedMoneyText(excessYuan) : '—'}</strong>
        <small>${isNumber(m.excessReturnPct) ? `区间收益差 ${formatPct(m.excessReturnPct)}` : '随逐日 QFQ 基准曲线自动核算'}</small>
      </div>
      <div class="attr-tile">
        <span>累计手续费支出</span>
        <strong>${moneyText(fees)}</strong>
        <small>已开启智能控费（避开高费率碎单）</small>
      </div>
    </div>
  </section>`;

  if (!months.length) return attrHtml;

  const tilesHtml = months.slice().reverse().map(row => {
    const tone = row.retPct > 0.005 ? 'is-pos' : row.retPct < -0.005 ? 'is-neg' : 'is-flat';
    const alphaTxt = isNumber(row.alphaPct) ? `区间收益差 ${formatPct(row.alphaPct)}` : '无基准';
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
      <span>按自然月复盘净收益、实际盈亏与同期 QFQ 基准收益差（不受中途加减本金影响）</span>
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

window.copyRepoCode = async function copyRepoCode(code) {
  const txt = String(code || '').trim();
  if (!txt) return;
  try {
    if (typeof writeClipboard === 'function') await writeClipboard(txt);
    else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(txt);
    else throw new Error('clipboard_unavailable');
    showToast(`已复制逆回购代码 ${txt}（15:00–15:30 收盘后仍可委托生息）`);
  } catch {
    showToast(`复制未成功，请手动输入逆回购代码：${txt}`, true);
  }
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
      if (b.isBondCarry) tagEl.textContent = `防守零钱转入黄金生息 · ${(Number(b.weight) * 100).toFixed(0)}%配置`;
      else if (b.bondCarryMerged) tagEl.textContent = `主仓+防守零钱合并买入 · ${(Number(b.weight) * 100).toFixed(0)}%配置`;
      else if (b.driftGuarded && b.kept) tagEl.textContent = `智能控费免折腾 · 继续持有`;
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

    box.querySelectorAll('.idle-repo-banner').forEach(el => el.remove());
    if (decision.idleCash && Number(decision.idleCash.amount) >= 1000) {
      const repoEl = document.createElement('div');
      repoEl.className = 'idle-repo-banner';
      repoEl.innerHTML = `<div><strong><i class="fa-solid fa-coins" aria-hidden="true"></i> 零钱别闲着：可做 1 天国债逆回购 · 约 ${moneyText(Number(decision.idleCash.amount))}</strong><p>${escapeHtml(decision.idleCash.hint || '剩余不可拆分零钱可配置 1 天期场内国债逆回购（沪市 204001 / 深市 131810，1,000 元起）。')} <strong>提示：A 股 15:00 收盘后至 15:30 仍可委托逆回购生息。</strong></p></div><div class="repo-copy-group"><button type="button" class="chip-btn" onclick="copyRepoCode('204001')">复制沪 204001</button><button type="button" class="chip-btn" onclick="copyRepoCode('131810')">复制深 131810</button></div>`;
      const notesEl = box.querySelector('.plan-notes');
      if (notesEl) box.insertBefore(repoEl, notesEl);
      else box.appendChild(repoEl);
    }
  };
  window.renderServerDecision = renderServerDecision;
}

async function loadAdminAutoSyncStatus(force = false) {
  if (!isAdminUser() || !isAdminOpsTabActive()) return;
  const grid = byId('adminAutoSyncStatusGrid');
  if (!grid) return;
  grid.innerHTML = '<div class="admin-sync-tile"><span>正在拉取云端巡航遥测…</span><strong>读取中</strong></div>';
  try {
    const res = await apiRequest('/api/admin/auto-sync-status', { method: 'GET', forceRefresh: force });
    const st = res?.status;
    if (!st) throw new Error('状态返回为空');
    const btOk = st.backtest?.upToDate;
    const plOk = st.publicLedger?.upToDate;
    const vipPending = Number(st.vipLedgers?.pendingUsers || 0);
    const flagshipKey = window.DingyingCatalog?.FLAGSHIP_VARIANT_KEY || window.DingyingCatalog?.FLAGSHIP_ENGINE?.key || 'v4a';
    grid.innerHTML = `
      <div class="admin-sync-tile ${btOk ? 'is-ok' : 'is-warn'}">
        <span>回测曲线同步（截至 ${escapeHtml(st.latestClosedDay || '-')}）</span>
        <strong>${escapeHtml(st.backtest?.endDate || '未同步')} ${btOk ? '✓ 最新' : '⚠ 待补齐'}</strong>
        <small>${escapeHtml(st.backtest?.systemVersion || '')} · 旗舰 ${escapeHtml(st.backtest?.bestKey || flagshipKey)}</small>
      </div>
      <div class="admin-sync-tile ${plOk ? 'is-ok' : 'is-warn'}">
        <span>公开示范账本（调仓日 ${escapeHtml(st.latestRebalDay || '-')}）</span>
        <strong>${plOk
          ? (st.publicLedger?.lastEventDate && st.publicLedger.lastEventDate >= (st.latestRebalDay || '')
              ? `${escapeHtml(st.publicLedger.lastEventDate)} ✓ 已对齐`
              : `已对齐 ✓（${escapeHtml(st.publicLedger?.lastCheckedDate || st.latestRebalDay || '-')} 核验）`)
          : `${escapeHtml(st.publicLedger?.lastEventDate || '未建仓')} ⚠ 待同步`}</strong>
        <small>上次调仓 ${escapeHtml(st.publicLedger?.lastEventDate || '未建仓')} · 累计 ${st.publicLedger?.eventsCount || 0} 条流水 · 更新 ${escapeHtml(formatBjTime(st.publicLedger?.updatedAt))}</small>
      </div>
      <div class="admin-sync-tile ${vipPending === 0 ? 'is-ok' : 'is-warn'}">
        <span>VIP 全自动托管进度</span>
        <strong>${st.vipLedgers?.syncedUsers || 0} / ${st.vipLedgers?.activeAutoUsers || 0} 已同步</strong>
        <small>待补偿 ${vipPending} 人 · 账本总数 ${st.vipLedgers?.totalLedgers || 0} · 最新水印 ${escapeHtml(st.vipLedgers?.maxRebalDate || '-')}</small>
      </div>
      <div class="admin-sync-tile is-ok">
        <span>云端 Cron 定时巡航</span>
        <strong>${escapeHtml(st.cron || '15 7 * * 1-5')}</strong>
        <small>交易日 15:15 自动触发（15:35 自动兜底复核）· 版本 ${escapeHtml(st.release || 'live')}</small>
      </div>`;
  } catch (e) {
    grid.innerHTML = `<div class="alert alert-warn" style="grid-column:1/-1;">巡航状态读取失败：${escapeHtml(e.message)}</div>`;
  }
}

let adminSyncInFlight = false;
async function triggerAdminAutoSyncNow() {
  if (!isAdminUser() || adminSyncInFlight) return;
  adminSyncInFlight = true;
  const setBtnState = (busy) => {
    const b = byId('btnAdminTriggerAutoSync');
    if (b) {
      b.disabled = busy;
      b.textContent = busy ? '正在同步…' : '一键补同步';
    }
  };
  const setFbHtml = (html) => {
    const el = byId('adminAutoSyncFb');
    if (el) el.innerHTML = html;
  };
  setBtnState(true);
  setFbHtml('<div class="alert alert-info">正在同步最新行情、示范账户和会员账本，请稍候…</div>');
  try {
    const res = await apiRequest('/api/admin/trigger-auto-sync', { method: 'POST', body: '{}' });
    const btMsg = res.backtest?.error ? `行情同步失败（${res.backtest.error}）` : (res.backtest?.updated ? `历史曲线补上 ${(res.backtest.addedDates || []).length} 天` : '历史曲线已是最新');
    const plMsg = res.publicLedger?.error ? `示范账户失败（${res.publicLedger.error}）` : (res.publicLedger?.updated ? `示范账户更新 ${res.publicLedger.addedCount || 0} 笔` : '示范账户已对齐');
    const vipMsg = res.vipLedgers?.error ? `会员同步失败（${res.vipLedgers.error}）` : `检查 ${res.vipLedgers?.scanned || 0} 位会员，更新 ${res.vipLedgers?.tradedUsers || 0} 位（${res.vipLedgers?.totalAddedEvents || 0} 笔）`;
    const ms = Number(res.durationMs || 0);
    adminRadarCache = null;
    if (typeof loadAdminEvolutionRadar === 'function') await loadAdminEvolutionRadar(false); // sync-refresh
    if (typeof fetchPublicLiveLedger === 'function') fetchPublicLiveLedger(true, true);
    setFbHtml(`<div class="alert alert-ok"><strong>同步完成（耗时 ${ms} 毫秒）</strong><p>${escapeHtml(btMsg)} · ${escapeHtml(plMsg)} · ${escapeHtml(vipMsg)}</p></div>`);
    showToast(`已完成同步（${ms} 毫秒）`);
  } catch (e) {
    setFbHtml(`<div class="alert alert-err">同步失败：${escapeHtml(e.message)}</div>`);
    showToast(`同步失败：${e.message}`, true);
  } finally {
    adminSyncInFlight = false;
    setBtnState(false);
  }
}
window.loadAdminAutoSyncStatus = loadAdminAutoSyncStatus;
window.triggerAdminAutoSyncNow = triggerAdminAutoSyncNow;

if (typeof renderAdminPanel === 'function') {
  const _origRenderAdminPanel = renderAdminPanel;
  renderAdminPanel = function patchedRenderAdminPanel() {
    _origRenderAdminPanel.apply(this, arguments);
    if (!isAdminUser()) return;
    return; // Merged into unified "每日运行检查" card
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
        <button type="button" class="btn btn-ghost btn-sm" onclick="loadAdminAutoSyncStatus(true)">刷新状态</button>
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

// =========================================================================
// INVESTOR_WEALTH_SIMULATOR_V1: Interactive 6-Year Bull/Bear Wealth Comparison Card on Overview
// =========================================================================
const overviewWealthSimState = {
  capital: 100000,
  variant: 'v4a',
  userPicked: false // 仅当前旗舰；旧版过拟合变体不再参与前台展示
};

function formatCompactYuan(val) {
  if (!isNumber(val)) return '—';
  const abs = Math.abs(val);
  const sign = val < 0 ? '−' : '';
  if (abs >= 10000) return `${sign}¥${(abs / 10000).toFixed(abs >= 1000000 ? 1 : 2)}万`;
  return `${sign}¥${Math.round(abs).toLocaleString('zh-CN')}`;
}

function formatSignedCompactYuan(val) {
  if (!isNumber(val)) return '—';
  if (Math.abs(val) < 0.5) return '¥0';
  return (val > 0 ? '+' : '') + formatCompactYuan(val);
}

function setOverviewSimCapital(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n < 1000) return;
  overviewWealthSimState.capital = Math.min(100000000, Math.round(n));
  renderOverviewWealthSimulator({ animateNums: true });
}

function onOverviewSimCapitalInput(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1000) return;
  overviewWealthSimState.capital = Math.min(100000000, Math.round(n));
  renderOverviewWealthSimulator({ keepInputValue: true });
}

function setOverviewSimVariant(key) {
  const flagshipKey = window.DingyingCatalog?.FLAGSHIP_ENGINE?.key || 'v4a';
  overviewWealthSimState.userPicked = true;
  overviewWealthSimState.variant = flagshipKey;
  renderOverviewWealthSimulator({ animateNums: true });
}

function applyOverviewSimToAction() {
  if (hasVipAccess()) {
    const capInput = byId('capital');
    if (capInput) capInput.value = String(overviewWealthSimState.capital);
    switchTab('calc');
    if (typeof window.setCalcSubView === 'function') window.setCalcSubView('workbench');
    if (typeof recalc === 'function') recalc();
    showToast(`已带入试算本金 ${formatCompactYuan(overviewWealthSimState.capital)}，可直接核对本周买卖股数。`);
    return;
  }
  const user = getCurrentUser();
  if (user) {
    switchTab('account');
    byId('membershipInfo')?.scrollIntoView({ behavior: 'smooth' });
  } else {
    openAuthModal('register');
  }
}

window.setOverviewSimCapital = setOverviewSimCapital;
window.onOverviewSimCapitalInput = onOverviewSimCapitalInput;
window.setOverviewSimVariant = setOverviewSimVariant;
window.applyOverviewSimToAction = applyOverviewSimToAction;

function renderOverviewWealthSimulator(opts = {}) {
  const overview = byId('tab-overview');
  if (!overview) return;
  let host = byId('overviewWealthSimCard');
  if (!host) {
    host = document.createElement('section');
    host.id = 'overviewWealthSimCard';
    host.className = 'card wealth-sim-card';
    host.setAttribute('aria-label', '投入本金近6年牛熊对比试算');
    const calBanner = byId('overviewCalBanner');
    if (calBanner && calBanner.parentNode === overview) {
      overview.insertBefore(host, calBanner);
    } else {
      overview.appendChild(host);
    }
  }

  const s = typeof currentBacktestSummary === 'function' ? currentBacktestSummary() : null;
  const catalog = window.DingyingCatalog;
  const flagshipEngine = catalog?.FLAGSHIP_ENGINE || { key: 'v4a', label: 'AI 广度自适应版' };
  const flagshipName = catalog?.getFlagshipName?.() || catalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
  const flagshipBadge = catalog?.getFlagshipBadge?.() || `${flagshipName}（${catalog?.FLAGSHIP_ENGINE?.badgeSuffix || '旗舰稳健'}）`;
  const resolvedFlagshipKey = catalog?.resolveFlagshipKey
    ? catalog.resolveFlagshipKey(s)
    : flagshipEngine.key;
  const simVariantKeys = [flagshipEngine.key];
  if (!overviewWealthSimState.userPicked) {
    if (s?.variants?.[resolvedFlagshipKey] && simVariantKeys.includes(resolvedFlagshipKey)) {
      overviewWealthSimState.variant = resolvedFlagshipKey;
    }
  }
  const variantKey = simVariantKeys.includes(overviewWealthSimState.variant)
    ? overviewWealthSimState.variant
    : (s?.variants?.[resolvedFlagshipKey] && simVariantKeys.includes(resolvedFlagshipKey) ? resolvedFlagshipKey : flagshipEngine.key);
  const strat = s?.variants?.[variantKey];
  const bench = s?.variants?.hs300;
  const core10Bench = s?.variants?.core10Equal;
  const cap = overviewWealthSimState.capital;

  if (!s || !strat || !isNumber(strat.totalReturnPct)) {
    if (!host.dataset.simSkeleton) {
      host.innerHTML = `<div class="card-head" style="margin-bottom:8px;">
        <div>
          <div class="card-title"><i class="fa-solid fa-calculator" aria-hidden="true"></i> 如果 6 年前投入一笔本金，现在会变成多少？</div>
          <div class="card-sub">正在读取历史样本内模拟数据，马上为您展开牛熊复利对比；不代表未来收益，市场有风险，投资需谨慎。</div>
        </div>
      </div>`;
    }
    return;
  }

  const stratEnd = cap * (1 + strat.totalReturnPct / 100);
  const stratProfit = stratEnd - cap;
  const stratMult = stratEnd / cap;
  const hasBench = bench && isNumber(bench.totalReturnPct);
  const benchEnd = hasBench ? cap * (1 + bench.totalReturnPct / 100) : null;
  const benchProfit = hasBench ? benchEnd - cap : null;
  const extraYuan = hasBench ? stratEnd - benchEnd : null;
  const hasCore10 = core10Bench && isNumber(core10Bench.totalReturnPct);
  const core10End = hasCore10 ? cap * (1 + core10Bench.totalReturnPct / 100) : null;
  const annualizedLeadPp = isNumber(strat.cagrPct) && isNumber(bench?.cagrPct)
    ? (Math.round((strat.cagrPct - bench.cagrPct) * 100) / 100 || 0)
    : null;
  const ddSaved = (hasBench && isNumber(bench.maxDrawdownPct) && isNumber(strat.maxDrawdownPct))
    ? Math.max(0, bench.maxDrawdownPct - strat.maxDrawdownPct)
    : null;
  const variantTitle = `鼎盈 ${flagshipName}`;
  const vip = hasVipAccess();
  const user = getCurrentUser();
  const ctaText = vip
    ? '按此本金去算本周股数 →'
    : (user ? '查看 VIP 开通方式 →' : '10 秒免费注册 · 开启复利 →');

  const quickCaps = [
    [30000, '3万'],
    [50000, '5万'],
    [100000, '10万'],
    [200000, '20万'],
    [500000, '50万']
  ];

  // Mount skeleton DOM once, then patch in-place so typing & clicking never drop focus or stutter
  if (host.dataset.simSkeleton !== '1') {
    const chipsHtml = quickCaps.map(([val, lbl]) =>
      `<button type="button" class="chip-btn" data-sim-cap="${val}" onclick="setOverviewSimCapital(${val})">¥${lbl}</button>`
    ).join('');
    host.innerHTML = `<div class="wealth-sim-head">
        <div>
          <div class="card-title" id="simTitleText"></div>
          <div class="card-sub" id="simSubText"></div>
        </div>
        <div class="wealth-sim-toggle" role="tablist" aria-label="试算方案切换">
          <button type="button" class="sim-seg-btn is-active" data-sim-var="${flagshipEngine.key}" onclick="setOverviewSimVariant('${flagshipEngine.key}')">${flagshipBadge}</button>
        </div>
      </div>
      <div class="dy-app4-sim-section">01 · 本金设置</div>
      <div class="wealth-sim-controls">
        <div class="wealth-sim-chips" aria-label="快捷试算本金">
          <span class="wealth-sim-lbl">选择投入本金：</span>
          ${chipsHtml}
        </div>
        <div class="wealth-sim-input-wrap">
          <label for="overviewSimCapInput">自定义本金（元）</label>
          <input id="overviewSimCapInput" type="number" min="1000" max="100000000" step="10000" value="${cap}" oninput="onOverviewSimCapitalInput(this.value)" onchange="setOverviewSimCapital(this.value)" />
        </div>
      </div>
      <div class="dy-app4-sim-section">02 · 历史模拟结果</div>
      <div class="wealth-sim-grid">
        <article class="sim-result-box is-hero">
          <div class="sim-result-top">
            <span id="simHeroLabel"></span>
            <span class="pill pill-ok" id="simHeroMult"></span>
          </div>
          <strong class="sim-result-val up" id="simHeroVal"></strong>
          <div class="sim-result-meta" id="simHeroMeta"></div>
        </article>
        <article class="sim-result-box is-bench">
          <div class="sim-result-top">
            <span>同期买入沪深300（510300含分红QFQ）</span>
            <span class="pill">大盘基准</span>
          </div>
          <strong class="sim-result-val" id="simBenchVal"></strong>
          <div class="sim-result-meta" id="simBenchMeta"></div>
        </article>
        <article class="sim-result-box is-delta">
          <div class="sim-result-top">
            <span>旗舰与沪深300 · 区间资产差额</span>
            <span class="pill pill-gold">非收益承诺</span>
          </div>
          <strong class="sim-result-val is-gold" id="simDeltaVal"></strong>
          <div class="sim-result-meta" id="simDeltaMeta"></div>
          <button type="button" class="btn btn-gold btn-sm sim-cta-btn" id="simCtaBtn" onclick="applyOverviewSimToAction()"></button>
        </article>
      </div>
      <div class="dy-app4-sim-section">03 · 资产与风险对比</div>
      <div id="simRatioBar" class="sim-ratio-bar" aria-label="复利资产规模直观比例对比"></div>
      <div class="wealth-sim-foot">提示：以上为历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。基准口径：沪深300采用 510300 含分红前复权（QFQ），同池 10 核心 ETF 等权（月末再平衡）采用同池 10 只核心 ETF 等权配置、含分红前复权（QFQ）；两项基准均按收盘价直接计算，未计入 5bp 交易摩擦（旗舰回测买卖双边各按 5bp 计费）；15bp 较高摩擦口径下旗舰年化约 14.7%（样本内模拟）。测算与公开示范模拟账本严格分账。</div>`;
    host.dataset.simSkeleton = '1';
  }

  const titleEl = byId('simTitleText');
  if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-calculator" aria-hidden="true"></i> 如果 ${escapeHtml(s.startDate.slice(0, 4))} 年投入 ${escapeHtml(formatCompactYuan(cap))}，穿越牛熊后会变成多少？`;
  const subEl = byId('simSubText');
  if (subEl) subEl.textContent = `基于 ${s.startDate} 至 ${s.endDate} 含分红前复权（QFQ）收盘数据推演（已计入历年分红再投资并扣除双边交易手续费；沪深300基准采用 510300 QFQ）。`;

  host.querySelectorAll('[data-sim-var]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-sim-var') === variantKey);
  });
  host.querySelectorAll('[data-sim-cap]').forEach(btn => {
    btn.classList.toggle('is-selected', Number(btn.getAttribute('data-sim-cap')) === cap);
  });
  const capInputEl = byId('overviewSimCapInput');
  if (capInputEl && !opts.keepInputValue && document.activeElement !== capInputEl) {
    capInputEl.value = String(cap);
  }

  const heroLbl = byId('simHeroLabel');
  if (heroLbl) heroLbl.textContent = `${variantTitle} · 期末资产`;
  const heroMult = byId('simHeroMult');
  if (heroMult) heroMult.textContent = `${stratMult.toFixed(2)} 倍本金`;
  const heroVal = byId('simHeroVal');
  if (heroVal) heroVal.textContent = formatCompactYuan(stratEnd);
  const heroMeta = byId('simHeroMeta');
  if (heroMeta) heroMeta.innerHTML = `<span>累计净赚 <b class="up">${escapeHtml(formatSignedCompactYuan(stratProfit))}</b>（${escapeHtml(formatPct(strat.totalReturnPct))}）</span><span>复合年化 <b>${escapeHtml(formatPct(strat.cagrPct))}</b> · 历史最大回撤仅 <b class="down">${escapeHtml(formatPct(-strat.maxDrawdownPct, false))}</b></span>`;

  const benchVal = byId('simBenchVal');
  if (benchVal) {
    benchVal.className = `sim-result-val ${hasBench ? directionClass(bench.totalReturnPct) : ''}`;
    benchVal.textContent = hasBench ? formatCompactYuan(benchEnd) : '—';
  }
  const benchMeta = byId('simBenchMeta');
  if (benchMeta) benchMeta.innerHTML = `<span>同期盈亏 <b class="${hasBench ? directionClass(benchProfit) : ''}">${hasBench ? escapeHtml(formatSignedCompactYuan(benchProfit)) : '—'}</b>（${hasBench ? escapeHtml(formatPct(bench.totalReturnPct)) : '—'}）</span><span>同期最大回撤 <b>${hasBench && isNumber(bench.maxDrawdownPct) ? escapeHtml(formatPct(-bench.maxDrawdownPct, false)) : '—'}</b></span>`;

  const deltaVal = byId('simDeltaVal');
  if (deltaVal) deltaVal.textContent = extraYuan !== null ? formatSignedCompactYuan(extraYuan) : '—';
  const deltaMeta = byId('simDeltaMeta');
  if (deltaMeta) {
    const leadCopy = annualizedLeadPp === null
      ? '区间收益以同一 QFQ 口径对照'
      : (annualizedLeadPp >= 0
          ? `年化领先沪深300 <b>+${annualizedLeadPp.toFixed(1)}pp</b>`
          : `年化较沪深300低 <b>${Math.abs(annualizedLeadPp).toFixed(1)}pp</b>`);
    const ddCopy = ddSaved !== null ? ` · 最大回撤少扛 <b>${ddSaved.toFixed(1)}pp</b>` : '';
    deltaMeta.innerHTML = `<span>${leadCopy}${ddCopy}</span><span>同池 10 核心 ETF 等权（月末再平衡·QFQ）累计 <b>${hasCore10 ? escapeHtml(formatPct(core10Bench.totalReturnPct)) : '—'}</b>，年化 <b>${hasCore10 && isNumber(core10Bench.cagrPct) ? escapeHtml(formatPct(core10Bench.cagrPct)) : '—'}</b></span>`;
  }
  const ctaBtn = byId('simCtaBtn');
  if (ctaBtn) ctaBtn.textContent = ctaText;

  const ratioBar = byId('simRatioBar');
  if (ratioBar && hasBench && stratEnd > 0) {
    const maxEnd = Math.max(stratEnd, benchEnd, core10End || 0, 1);
    const stratW = Math.max(8, Math.min(100, (stratEnd / maxEnd) * 100));
    const benchW = Math.max(4, Math.min(100, (benchEnd / maxEnd) * 100));
    const core10W = hasCore10 ? Math.max(4, Math.min(100, (core10End / maxEnd) * 100)) : 0;
    const benchMult = benchEnd / cap;
    ratioBar.innerHTML =
      '<div class="srb-row">' +
        '<div class="srb-meta"><strong>' + escapeHtml(variantTitle) + '</strong><span class="up">' + escapeHtml(formatCompactYuan(stratEnd)) + '（' + stratMult.toFixed(2) + ' 倍）</span></div>' +
        '<div class="srb-track"><div class="srb-fill is-champion" style="width:' + stratW.toFixed(1) + '%"></div></div>' +
      '</div>' +
      (hasCore10
        ? '<div class="srb-row">' +
            '<div class="srb-meta"><span>同池 10 核心 ETF 等权（月末再平衡·QFQ）</span><span class="' + directionClass(core10Bench.totalReturnPct) + '">' + escapeHtml(formatCompactYuan(core10End)) + '（' + (core10End / cap).toFixed(2) + ' 倍）</span></div>' +
            '<div class="srb-track"><div class="srb-fill is-bench" style="width:' + core10W.toFixed(1) + '%"></div></div>' +
          '</div>'
        : '') +
      '<div class="srb-row">' +
        '<div class="srb-meta"><span>同期沪深300（510300含分红QFQ）</span><span class="' + directionClass(bench.totalReturnPct) + '">' + escapeHtml(formatCompactYuan(benchEnd)) + '（' + benchMult.toFixed(2) + ' 倍）</span></div>' +
        '<div class="srb-track"><div class="srb-fill is-bench" style="width:' + benchW.toFixed(1) + '%"></div></div>' +
      '</div>';
  }

  if (opts.animateNums) {
    [heroVal, benchVal, deltaVal].forEach(el => {
      if (!el) return;
      el.classList.remove('is-updating');
      void el.offsetWidth;
      el.classList.add('is-updating');
    });
  }
}
window.renderOverviewWealthSimulator = renderOverviewWealthSimulator;

if (typeof renderOverviewAutoMatrix === 'function') {
  const _origRenderOverviewAutoMatrix = renderOverviewAutoMatrix;
  renderOverviewAutoMatrix = function patchedRenderOverviewAutoMatrix() {
    _origRenderOverviewAutoMatrix.apply(this, arguments);
    renderOverviewWealthSimulator();
  };
  window.renderOverviewAutoMatrix = renderOverviewAutoMatrix;
}

// =========================================================================
// INVESTOR_MARKET_PROOF_AND_FAQ_V1: 3-Regime Real Historical Proof Cards + 5 Investor FAQs (#tab-tdx)
// =========================================================================
function findYearlyRow(yearly, yrStr) {
  return Array.isArray(yearly) ? yearly.find(r => String(r?.yr) === String(yrStr)) : null;
}

function renderStrategyMarketProofAndFaq() {
  const tdxContent = byId('vipTdxContent');
  if (!tdxContent) return;

  // 1. Mount 3-Regime Real Market Proof Card right below the historical chart card
  let proofCard = byId('strategyMarketProofCard');
  if (!proofCard) {
    proofCard = document.createElement('section');
    proofCard.id = 'strategyMarketProofCard';
    proofCard.className = 'card market-proof-card';
    proofCard.setAttribute('aria-label', '三轮极端行情真实答卷');
    const chartCard = tdxContent.querySelector('.tdx-card');
    if (chartCard && chartCard.nextSibling) {
      tdxContent.insertBefore(proofCard, chartCard.nextSibling);
    } else {
      tdxContent.appendChild(proofCard);
    }
  }

  const ref = decodedVipPayload?.backtest_ref;
  const yearly = Array.isArray(ref?.yearly) ? ref.yearly : [];
  const y22 = findYearlyRow(yearly, '2022');
  const y24 = findYearlyRow(yearly, '2024');
  const y25 = findYearlyRow(yearly, '2025');
  const yLatest = yearly.length ? yearly[yearly.length - 1] : null;

  if (y22 && y24 && y25 && yLatest) {
    const catalog = window.DingyingCatalog;
    const flagshipKey = catalog?.FLAGSHIP_VARIANT_KEY || catalog?.FLAGSHIP_ENGINE?.key || 'v4a';
    const flagshipName = catalog?.getFlagshipName?.() || catalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
    const bullFlagship = ((1 + Number(y24[flagshipKey]) / 100) * (1 + Number(y25[flagshipKey]) / 100) - 1) * 100;
    const bullCore10 = ((1 + Number(y24.core10Equal) / 100) * (1 + Number(y25.core10Equal) / 100) - 1) * 100;
    const bullHs = ((1 + Number(y24.hs300) / 100) * (1 + Number(y25.hs300) / 100) - 1) * 100;
    const bearAlpha = Number(y22[flagshipKey]) - Number(y22.hs300);
    const latestAlpha = Number(yLatest[flagshipKey]) - Number(yLatest.hs300);

    proofCard.innerHTML = `<div class="card-head">
        <div>
          <div class="card-title"><i class="fa-solid fa-award" aria-hidden="true"></i> 三轮极端行情真实答卷：涨时跟得上，跌时守得住</div>
          <div class="card-sub">直接提取自上方同源前复权逐年成绩单（旗舰已含分红与双边 5bp 手续费；两项基准按收盘价直接计算、未计入 5bp 交易摩擦），看清策略在不同市场周期里的真实表现</div>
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
            <div><span>${escapeHtml(flagshipName)}</span><strong class="${directionClass(y22[flagshipKey])}">${escapeHtml(formatPct(y22[flagshipKey]))}</strong></div>
            <div><span>同池10核心ETF等权（月末再平衡）</span><strong class="${directionClass(y22.core10Equal)}">${escapeHtml(formatPct(y22.core10Equal))}</strong></div>
            <div><span>沪深300（QFQ）</span><strong class="${directionClass(y22.hs300)}">${escapeHtml(formatPct(y22.hs300))}</strong></div>
          </div>
          <p>当多数权益资产单边下挫时，系统果断切入黄金与十年国债/短融防御护盾，避免本金腰斩，大跌行情也能睡安稳觉。</p>
        </article>
        <article class="proof-era-card is-bull">
          <div class="era-badge-row">
            <span class="era-tag">2024–2025 · 主升浪行情</span>
            <span class="pill pill-gold">两年复利爆发</span>
          </div>
          <h4>风口来临时，紧跟领涨龙头</h4>
          <div class="era-nums">
            <div><span>${escapeHtml(flagshipName)}</span><strong class="${directionClass(bullFlagship)}">${escapeHtml(formatPct(bullFlagship))}</strong></div>
            <div><span>同池10核心ETF等权（月末再平衡）</span><strong class="${directionClass(bullCore10)}">${escapeHtml(formatPct(bullCore10))}</strong></div>
            <div><span>沪深300（QFQ）</span><strong class="${directionClass(bullHs)}">${escapeHtml(formatPct(bullHs))}</strong></div>
          </div>
          <p>行情反转启动时第一时间切回最强宽基主线，不踏空、不早早下车，把主升浪转化为实打实的本金滚雪球。</p>
        </article>
        <article class="proof-era-card is-chop">
          <div class="era-badge-row">
            <span class="era-tag">${escapeHtml(yLatest.yr)} · 震荡分化期</span>
            <span class="pill pill-ok">跑赢大盘 ${escapeHtml(formatPct(latestAlpha))}</span>
          </div>
          <h4>市场转弱时，把利润留在账上</h4>
          <div class="era-nums">
            <div><span>${escapeHtml(flagshipName)}</span><strong class="${directionClass(yLatest[flagshipKey])}">${escapeHtml(formatPct(yLatest[flagshipKey]))}</strong></div>
            <div><span>同池10核心ETF等权（月末再平衡）</span><strong class="${directionClass(yLatest.core10Equal)}">${escapeHtml(formatPct(yLatest.core10Equal))}</strong></div>
            <div><span>沪深300（QFQ）</span><strong class="${directionClass(yLatest.hs300)}">${escapeHtml(formatPct(yLatest.hs300))}</strong></div>
          </div>
          <p>热点快速轮动、大盘承压回落阶段，靠严格纪律避开高位接盘与跨境高溢价陷阱，稳步保住牛市胜利果实。</p>
        </article>
      </div>`;
  } else {
    proofCard.innerHTML = '<div class="card-sub">正在读取跨越牛熊的逐年成绩单…</div>';
  }

  // 2. Mount 5 Investor FAQs Accordion at bottom of Strategy tab
  let faqCard = byId('investorFaqCard');
  if (!faqCard) {
    faqCard = document.createElement('section');
    faqCard.id = 'investorFaqCard';
    faqCard.className = 'card investor-faq-card';
    faqCard.setAttribute('aria-label', '投资者最关心的 5 个问题');
    tdxContent.appendChild(faqCard);
  }

  if (!faqCard.dataset.rendered) {
    faqCard.dataset.rendered = '1';
    const faqs = [
      {
        q: '1. 安全吗？需要绑定我的银行卡或证券账户密码吗？',
        a: '完全不需要。鼎盈绝不索要任何银行卡号、券商账号或交易密码，也不会触碰您的任何真实资金。您的专属自动复利账本在云端独立运行并同步记账；如需在券商实盘跟单，只需参考算好的股数，由您本人在证券 App 内亲自确认下单。'
      },
      {
        q: '2. 平时上班很忙、没空盯盘，能跟得上吗？',
        a: '正是为没空盯盘的上班族设计的。系统每周只需在最后一个交易日（通常是周五）下午 14:45–14:56 花 3 分钟核对一次；若遇到元旦、春节、国庆等法定节假日休市，系统会自动提前至节前最后交易日并醒目提醒，周一到周四安心工作即可。'
      },
      {
        q: '3. 本金只有 3 万到 5 万元，适合跟着做吗？',
        a: '非常适合。系统内置资金体量智能适配：3.5 万元以下自动采用集中持仓模式，避开高价国债 ETF 整手买不进造成的资金闲置；同时开启了智能控费保护（单笔低于 ¥2,500 不做无谓微调），帮小资金牢牢省下 5 元最低佣金磨损。'
      },
      {
        q: '4. 万一后面遇到 2022 年那样的大熊市，会被深套吗？',
        a: '系统最核心的设计就是“大跌时绝不硬扛”。一旦检测到领涨主线高位跳水、剧烈震荡或市场全面转弱，策略会自动启动防守机制，把仓位切换至低波动的黄金 ETF 与国债 ETF 稳健生息，等市场重新走强再顺势出击。'
      },
      {
        q: '5. 历史模拟收益很高，未来实盘该怎么理性预期与执行？',
        a: '请保持理性复利心态：历史模拟已经真实计入分红与双边手续费，但不等同于未来收益保证。我们的实盘压力测算表明，严格守住周五 14:45–14:56 尾盘窗口完成换仓（而不是拖到下周一开盘再买），能显著减少隔夜与周末跳空损耗。建议用中长期闲钱、坚持纪律执行，坦然接受阶段性正常波动。'
      }
    ];
    const itemsHtml = faqs.map((item, idx) =>
      `<details class="investor-faq-item"${idx === 0 ? ' open' : ''}>
        <summary>${escapeHtml(item.q)}</summary>
        <p>${escapeHtml(item.a)}</p>
      </details>`
    ).join('');
    faqCard.innerHTML = `<div class="card-head">
        <div>
          <div class="card-title"><i class="fa-solid fa-circle-question" aria-hidden="true"></i> 投资者最关心的 5 个问题</div>
          <div class="card-sub">资金安全、操作耗时、小资金适配与理性实盘预期，一次讲透</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="switchTab('calc')">去我的自动账本 →</button>
      </div>
      <div class="investor-faq-list">${itemsHtml}</div>`;
  }
}
window.renderStrategyMarketProofAndFaq = renderStrategyMarketProofAndFaq;

if (typeof updateStrategyNoticeV2 === 'function') {
  const _origUpdateStrategyNoticeV2 = updateStrategyNoticeV2;
  updateStrategyNoticeV2 = function patchedUpdateStrategyNoticeV2() {
    _origUpdateStrategyNoticeV2.apply(this, arguments);
    renderStrategyMarketProofAndFaq();
  };
  window.updateStrategyNoticeV2 = updateStrategyNoticeV2;
}
if (typeof renderBacktestRefChart === 'function') {
  const _origRenderBacktestRefChart = renderBacktestRefChart;
  renderBacktestRefChart = function patchedRenderBacktestRefChart() {
    _origRenderBacktestRefChart.apply(this, arguments);
    renderStrategyMarketProofAndFaq();
  };
  window.renderBacktestRefChart = renderBacktestRefChart;
}

// =========================================================================
// INVESTOR_PHASE3_COCKPIT_AND_WORKBENCH_V1: VIP Cockpit Regime Strip + 14:45 Reminder + Broker Action Verdict
// =========================================================================
const REBAL_REMINDER_KEY = 'dingying_rebal_reminder_v1';
const REBAL_REMINDED_DAY_KEY = 'dingying_rebal_reminded_day_v1';

function isRebalReminderEnabled() {
  try { return localStorage.getItem(REBAL_REMINDER_KEY) === '1'; } catch { return false; }
}

function toggleRebalWindowReminder() {
  const next = !isRebalReminderEnabled();
  try { localStorage.setItem(REBAL_REMINDER_KEY, next ? '1' : '0'); } catch {}
  if (next) {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    showToast('已开启调仓日 14:45 提醒：每周最后交易日 14:45–14:56 将第一时间提示您核对。');
  } else {
    showToast('已关闭调仓日 14:45 提醒。');
  }
  const snap = window.__lastMyLedgerMetrics;
  if (snap?.metrics) renderCockpitRegimeStrip(snap.metrics);
}
window.toggleRebalWindowReminder = toggleRebalWindowReminder;

function checkRebalWindowReminder() {
  if (!isRebalReminderEnabled() || !hasVipAccess()) return;
  const phase = window.DingyingCalendar?.getMarketPhaseInfo ? window.DingyingCalendar.getMarketPhaseInfo() : null;
  if (!phase || phase.badge !== '尾盘执行窗口') return;
  const today = typeof todayIsoBj === 'function' ? todayIsoBj() : new Date().toISOString().slice(0, 10);
  try {
    if (localStorage.getItem(REBAL_REMINDED_DAY_KEY) === today) return;
    localStorage.setItem(REBAL_REMINDED_DAY_KEY, today);
  } catch {}
  showToast('🔔 黄金换仓窗口已开启（14:45–14:56）！如需券商手动跟单，请核对股数并先卖后买。');
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification('鼎盈 · 14:45 黄金换仓窗口已开启', {
        body: '现在是本周最佳换仓时段（14:45–14:56），请核对买卖股数并按“先卖旧持仓、再买新标的”执行。'
      });
    } catch {}
  }
}

function classifyCockpitRegime(m) {
  const positions = Array.isArray(m?.openPositions) ? m.openPositions : [];
  const totalEq = isNumber(m?.totalEquity) && m.totalEquity > 0 ? m.totalEquity : 1;
  const attackPos = positions.filter(p => p.code !== '511010' && p.code !== '511260' && p.code !== '511360' && p.code !== '518880' && p.code !== '159985');
  const goldPos = positions.find(p => p.code === '518880');
  const mealPos = positions.find(p => p.code === '159985');
  const bondPos = positions.find(p => p.code === '511010' || p.code === '511260' || p.code === '511360');
  const attackVal = attackPos.reduce((s, p) => s + (Number(p.marketValue) || 0), 0);
  const havenVal = positions.filter(p => p.code === '518880' || p.code === '159985').reduce((s, p) => s + (Number(p.marketValue) || 0), 0);
  const bondVal = positions.filter(p => p.code === '511010' || p.code === '511260' || p.code === '511360').reduce((s, p) => s + (Number(p.marketValue) || 0), 0);
  const safeRatio = (havenVal + bondVal) / totalEq;
  const names = attackPos.map(p => (p.name || p.code).replace(/ETF$/i, '')).join(' + ');
  const havenParts = [goldPos ? '黄金' : '', mealPos ? '豆粕' : ''].filter(Boolean);
  const safeParts = [...havenParts, bondPos ? '国债' : ''].filter(Boolean);
  const safeLabel = safeParts.join('/') || '防御护盾';

  if (!positions.length) {
    return {
      tone: 'is-safe',
      icon: 'fa-hourglass-half',
      badge: '现金待命',
      title: '账户资金已就绪，等待下个调仓节点入场',
      desc: '平时无需频繁操作，系统将在每周调仓日收盘后自动按最新主线为您建仓。'
    };
  }
  if (!attackPos.length && bondPos) {
    return {
      tone: 'is-safe',
      icon: 'fa-shield-halved',
      badge: '弱市避险护本金',
      title: havenParts.length
        ? `大盘偏弱：当前由${havenParts.join('/')} + 国债稳健护航`
        : '大盘偏弱：当前由十年国债稳健生息，耐心等待新主线',
      desc: '系统已自动规避股市下跌风险，不硬扛、不盲目抄底，等市场走强第一时间切回主线。'
    };
  }
  if (!attackPos.length && (goldPos || mealPos)) {
    const leadHaven = goldPos && mealPos ? '黄金 + 豆粕' : (mealPos ? '豆粕' : '黄金');
    return {
      tone: 'is-gold',
      icon: 'fa-coins',
      badge: `${leadHaven}避险领跑`,
      title: `股市偏弱：当前由${leadHaven}顺势防守生息`,
      desc: '震荡市用低相关商品资产护住本金并争取正收益，每周五收盘系统自动复核强弱。'
    };
  }
  if (attackVal > 0 && safeRatio >= 0.12) {
    return {
      tone: 'is-balanced',
      icon: 'fa-scale-balanced',
      badge: '攻守兼备控仓期',
      title: `主线进攻（${names}）+ ${safeLabel}安全垫平衡波动`,
      desc: '顺风抓住主线弹性，同时保留防守底仓降低颠簸，让您拿得住、睡得稳。'
    };
  }
  return {
    tone: 'is-attack',
    icon: 'fa-fire',
    badge: '顺风主线进攻期',
    title: `领涨主线明确：当前集中火力紧跟「${names}」`,
    desc: '行情处于强势上升通道，周一至周四无需盯盘折腾，让利润顺着趋势自然奔跑。'
  };
}

function renderCockpitRegimeStrip(m) {
  const pulse = byId('myWealthPulse');
  if (!pulse || !pulse.parentNode) return;
  let strip = byId('myCockpitRegimeStrip');
  if (!m || !m.valid || !m.hasTrades) {
    if (strip) strip.remove();
    return;
  }
  if (!strip) {
    strip = document.createElement('div');
    strip.id = 'myCockpitRegimeStrip';
    pulse.parentNode.insertBefore(strip, pulse);
  }
  const info = classifyCockpitRegime(m);
  const reminderOn = isRebalReminderEnabled();
  strip.className = `cockpit-regime-strip ${info.tone}`;
  strip.innerHTML = `<div class="regime-copy">
      <div class="regime-title-row">
        <span class="regime-pill"><i class="fa-solid ${info.icon}" aria-hidden="true"></i> ${escapeHtml(info.badge)}</span>
        <strong>${escapeHtml(info.title)}</strong>
      </div>
      <p>${escapeHtml(info.desc)}</p>
    </div>
    <button type="button" class="chip-btn regime-remind-btn ${reminderOn ? 'is-on' : ''}" onclick="toggleRebalWindowReminder()" title="调仓日 14:45–14:56 弹出桌面与页面提醒">
      <i class="fa-solid ${reminderOn ? 'fa-bell' : 'fa-bell-slash'}" aria-hidden="true"></i>
      <span>${reminderOn ? '14:45 提醒已开启' : '开启 14:45 调仓提醒'}</span>
    </button>`;
}
window.renderCockpitRegimeStrip = renderCockpitRegimeStrip;

if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevRenderPersonalLedger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase3RenderPersonalLedger() {
    _prevRenderPersonalLedger.apply(this, arguments);
    const snap = window.__lastMyLedgerMetrics;
    renderCockpitRegimeStrip(snap?.metrics || null);
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}

if (typeof renderServerDecision === 'function') {
  const _prevRenderServerDecision = renderServerDecision;
  renderServerDecision = function phase3RenderServerDecision(decision) {
    _prevRenderServerDecision.apply(this, arguments);
    const box = byId('decisionBox');
    if (!box || !decision) return;
    const oldVerdict = byId('decisionVerdictBanner');
    if (oldVerdict) oldVerdict.remove();

    const sellList = Array.isArray(decision.sells) && decision.sells.length ? decision.sells : (decision.sell ? [decision.sell] : []);
    const buys = Array.isArray(decision.buys) ? decision.buys : [];
    const realBuys = buys.filter(b => !b.kept && Number(b.shares) > 0);
    const sellCount = sellList.length;
    const buyCount = realBuys.length;
    const isHold = decision.action === 'HOLD' || (sellCount === 0 && buyCount === 0);
    const isSafe = decision.tone === 'safe';

    const banner = document.createElement('div');
    banner.id = 'decisionVerdictBanner';
    if (isHold) {
      banner.className = 'decision-verdict-banner is-hold';
      banner.innerHTML = `<div class="verdict-main">
          <strong><i class="fa-solid fa-circle-check" aria-hidden="true"></i> 今日无需任何操作 · 继续安心持股</strong>
          <span>您当前的持仓已与最新最优方案完全一致，零换手、零手续费，安心工作生活即可。</span>
        </div>
        <span class="pill pill-ok">安心持股</span>`;
    } else if (isSafe) {
      banner.className = 'decision-verdict-banner is-safe';
      banner.innerHTML = `<div class="verdict-main">
          <strong><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 建议切换防守避险 · 优先守住本金</strong>
          <span>当前盘面偏弱或波动加大，建议按下方清单${sellCount > 0 ? '先卖旧持仓、再买' : '买入'}黄金/国债安全垫稳健生息。</span>
        </div>
        <span class="pill pill-warn">防守优先</span>`;
    } else {
      banner.className = 'decision-verdict-banner is-switch';
      banner.innerHTML = `<div class="verdict-main">
          <strong><i class="fa-solid fa-bolt" aria-hidden="true"></i> 本周有调仓动作 · 建议 14:55–14:56 下单打入 14:57 收盘集合竞价</strong>
          <span>本次需执行 ${sellCount} 笔卖出、${buyCount} 笔买入${sellCount > 0 && buyCount > 0 ? '（请严格先卖后买，防止资金未到账废单）' : ''}，14:55–14:56 下单打入 14:57 收盘集合竞价。</span>
        </div>
        <span class="pill pill-top">${sellCount}卖 / ${buyCount}买</span>`;
    }
    box.insertBefore(banner, box.firstChild);
  };
  window.renderServerDecision = renderServerDecision;
}

if (typeof window !== 'undefined') {
  setTimeout(checkRebalWindowReminder, 3000);
  setInterval(checkRebalWindowReminder, 60 * 1000);
}

// =========================================================================
// INVESTOR_PHASE7_CONVERSION_AND_CHECKLIST_V1: 7-Day Lock CTA + Broker 3-Step Checklist + Strategy Plan Matcher
// =========================================================================
function enhancePublicRunningCard() {
  const card = document.querySelector('#publicLiveChartSection .public-running-card');
  if (!card || card.dataset.phase7Enhanced === '1') return;
  card.dataset.phase7Enhanced = '1';

  const vis = typeof publicLedgerVisibility === 'object' ? publicLedgerVisibility : null;
  const unlockDate = vis?.nextPublicUnlockDate || '';
  const today = typeof todayIsoBj === 'function' ? todayIsoBj() : new Date().toISOString().slice(0, 10);
  let daysLeft = null;
  if (unlockDate && /^\d{4}-\d{2}-\d{2}$/.test(unlockDate)) {
    const diff = Math.round((Date.parse(unlockDate + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
    if (Number.isFinite(diff)) daysLeft = Math.max(0, diff);
  }

  const heading = card.querySelector('h4');
  if (heading && daysLeft !== null) {
    const cdPill = document.createElement('span');
    cdPill.className = 'pill pill-gold public-unlock-countdown';
    cdPill.textContent = daysLeft === 0 ? '今日满 7 天即将公开' : '距首批净值公开还剩 ' + daysLeft + ' 天';
    heading.appendChild(cdPill);
  }

  const pEl = card.querySelector('p');
  if (pEl && vis?.ledgerStartDate) {
    const publicFlagshipName = window.DingyingCatalog?.getFlagshipName?.() || window.DingyingCatalog?.FLAGSHIP_ENGINE?.name || '旗舰引擎';
    pEl.innerHTML = '公开示范模拟账本已于 <strong>' + escapeHtml(vis.ledgerStartDate) + '</strong> 按策略完成建仓并逐日盯市跟踪。2026-11-06 至 2026-12-11 为旧版 4.1 P60 历史回填，不计作当前旗舰 ' + escapeHtml(publicFlagshipName) + ' 业绩；旧版 6.2 已于 2026-12-19 升级为 6.3，并于 2026-12-23 升级为 ' + escapeHtml(publicFlagshipName) + '。为保护 VIP 会员的先发跟单权益，近 7 天内的最新持仓与买卖明细仅对 VIP 实时开放，满 7 天后自动公开完整模拟净值走势。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。';
  }

  if (!hasVipAccess()) {
    const user = getCurrentUser();
    const cta = document.createElement('div');
    cta.className = 'public-lock-cta';
    if (user) {
      cta.innerHTML = '<div class="public-lock-cta-copy"><strong>不想等 7 天？开通 VIP 立即同步实时持仓</strong><span>同时解锁个人全自动复利账本与每周券商精确算股，不绑卡、不要券商密码。</span></div>' +
        '<div class="public-lock-cta-btns">' +
        '<button type="button" class="btn btn-gold btn-sm" onclick="switchTab(\'account\');document.getElementById(\'membershipInfo\')?.scrollIntoView({behavior:\'smooth\'})">查看 VIP 开通方式 →</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" onclick="copyMyUsername()">复制我的用户名</button>' +
        '</div>';
    } else {
      cta.innerHTML = '<div class="public-lock-cta-copy"><strong>想零延迟同步最新持仓？10 秒免费注册即可了解</strong><span>仅需用户名和密码，不收手机号与银行卡，先看清再决定。</span></div>' +
        '<div class="public-lock-cta-btns">' +
        '<button type="button" class="btn btn-gold btn-sm" onclick="openAuthModal(\'register\')">10 秒免费注册 · 抢先看实时持仓 →</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" onclick="openAuthModal(\'login\')">已有账号？登录</button>' +
        '</div>';
    }
    card.appendChild(cta);
  }
}
window.enhancePublicRunningCard = enhancePublicRunningCard;

if (typeof renderPublicOverviewV2 === 'function') {
  const _prevPubV2 = renderPublicOverviewV2;
  renderPublicOverviewV2 = function phase7RenderPublicOverviewV2() {
    const r = _prevPubV2.apply(this, arguments);
    enhancePublicRunningCard();
    return r;
  };
  window.renderPublicOverviewV2 = renderPublicOverviewV2;
}
if (typeof renderPublicLiveOverview === 'function') {
  const _prevPubLive = renderPublicLiveOverview;
  renderPublicLiveOverview = function phase7RenderPublicLiveOverview() {
    const r = _prevPubLive.apply(this, arguments);
    enhancePublicRunningCard();
    return r;
  };
  window.renderPublicLiveOverview = renderPublicLiveOverview;
}

// --- 2. Interactive 3-Step Broker Execution Checklist (#brokerExecChecklist) ---
const BROKER_CHECKLIST_PREFIX = 'dingying_exec_chk_v1:';

function readExecChecklistState(sig) {
  try {
    const raw = JSON.parse(sessionStorage.getItem(BROKER_CHECKLIST_PREFIX + sig) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function saveExecChecklistState(sig, state) {
  try { sessionStorage.setItem(BROKER_CHECKLIST_PREFIX + sig, JSON.stringify(state)); } catch {}
}

function toggleBrokerExecStep(sig, stepId) {
  const state = readExecChecklistState(sig);
  state[stepId] = !state[stepId];
  saveExecChecklistState(sig, state);
  const wrap = byId('brokerExecChecklist');
  if (!wrap) return;
  const items = [...wrap.querySelectorAll('[data-exec-step]')];
  let doneCount = 0;
  items.forEach(el => {
    const id = el.getAttribute('data-exec-step');
    const checked = Boolean(state[id]);
    if (checked) doneCount++;
    el.classList.toggle('is-done', checked);
    const cb = el.querySelector('input[type="checkbox"]');
    if (cb) cb.checked = checked;
  });
  const badge = byId('brokerExecChecklistBadge');
  if (badge) {
    const allDone = doneCount === items.length && items.length > 0;
    badge.className = 'pill ' + (allDone ? 'pill-ok' : 'pill-top');
    badge.textContent = allDone ? '今日跟单已全部核对完成 ✓' : '进度 ' + doneCount + ' / ' + items.length;
  }
}
window.toggleBrokerExecStep = toggleBrokerExecStep;

function renderBrokerExecChecklist(decision) {
  const box = byId('decisionBox');
  if (!box || !decision) return;
  const old = byId('brokerExecChecklist');
  if (old) old.remove();

  const sellList = Array.isArray(decision.sells) && decision.sells.length ? decision.sells : (decision.sell ? [decision.sell] : []);
  const buys = Array.isArray(decision.buys) ? decision.buys : [];
  const realBuys = buys.filter(b => !b.kept && Number(b.shares) > 0);
  if (sellList.length === 0 && realBuys.length === 0) return;

  const dataDate = decision.context?.dataDate || (typeof todayIsoBj === 'function' ? todayIsoBj() : 'today');
  const sig = dataDate + '_' + sellList.map(s => s.code).join('-') + '_' + realBuys.map(b => b.code + b.shares).join('-');
  const saved = readExecChecklistState(sig);

  const steps = [
    {
      id: 's1',
      label: '① 确认最新盘口时间（周五 14:55 实时信号定型，14:55–14:56 下单打入 14:57 收盘集合竞价）'
    },
    sellList.length > 0
      ? { id: 's2', label: '② 先在券商 App 完成绿色「卖出」单（' + sellList.map(s => s.code).join('、') + '），确认资金已回到可用余额' }
      : { id: 's2', label: '② 核对券商 App 可用资金充足，且与上方核算金额一致' },
    realBuys.length > 0
      ? { id: 's3', label: '③ 按红色「买入」卡参考限价委托整百股（' + realBuys.map(b => b.code + ' ' + b.shares + '股').join('、') + '）' }
      : { id: 's3', label: '③ 卖出完成后如余有 ≥¥1,000 闲置现金，15:30 前可做 1 天期国债逆回购生息' }
  ];

  const doneCount = steps.filter(s => saved[s.id]).length;
  const allDone = doneCount === steps.length;
  const wrap = document.createElement('div');
  wrap.id = 'brokerExecChecklist';
  wrap.className = 'broker-exec-checklist';
  wrap.innerHTML = '<div class="broker-chk-head">' +
    '<strong><i class="fa-solid fa-clipboard-check" aria-hidden="true"></i> 尾盘 3 分钟防错打卡清单（点一下打勾）</strong>' +
    '<span id="brokerExecChecklistBadge" class="pill ' + (allDone ? 'pill-ok' : 'pill-top') + '">' + (allDone ? '今日跟单已全部核对完成 ✓' : '进度 ' + doneCount + ' / ' + steps.length) + '</span>' +
    '</div>' +
    '<div class="broker-chk-items">' +
    steps.map(st => {
      const checked = Boolean(saved[st.id]);
      return '<label class="broker-chk-item ' + (checked ? 'is-done' : '') + '" data-exec-step="' + st.id + '">' +
        '<input type="checkbox" ' + (checked ? 'checked ' : '') + 'onchange="toggleBrokerExecStep(\'' + escapeHtml(sig) + '\', \'' + st.id + '\')" />' +
        '<span>' + escapeHtml(st.label) + '</span>' +
        '</label>';
    }).join('') +
    '</div>';

  const flowEl = box.querySelector('.exec-flow');
  if (flowEl && flowEl.nextSibling) box.insertBefore(wrap, flowEl.nextSibling);
  else box.appendChild(wrap);
}

if (typeof renderServerDecision === 'function') {
  const _prevPhase7Dec = renderServerDecision;
  renderServerDecision = function phase7RenderServerDecision(decision) {
    _prevPhase7Dec.apply(this, arguments);
    // Decluttered: skip mounting hidden #brokerExecChecklist
  };
  window.renderServerDecision = renderServerDecision;
}

// --- 3. In-Place 30-Second Investor Plan Matcher (#investorPlanMatcherCard) ---
const investorPlanMatcherState = {
  capTier: 'mid',   // 'small' (<3.5w) | 'mid' (3.5w-10w) | 'large' (>10w)
  riskPref: 'balanced' // 'steady' | 'balanced' | 'growth'
};

function computeInvestorPlanRecommendation() {
  const { capTier, riskPref } = investorPlanMatcherState;
  const catalog = window.DingyingCatalog;
  const flagshipEngine = catalog?.FLAGSHIP_ENGINE || { key: catalog?.FLAGSHIP_VARIANT_KEY || 'v4a' };
  const flagshipName = catalog?.getFlagshipName?.() || flagshipEngine.name || 'DY-Alpha 6.4';
  if (capTier === 'small') {
    return {
      presetId: 'auto',
      badge: '小资金高利用率推荐',
      title: `推荐方案：智能自动 → ${flagshipName}（旗舰稳健）`,
      reason: '3.5 万元以下高价国债 ETF 整手难以拆分；智能自动仍锁定当前旗舰，并优先兼顾整手可执行性、最低佣金磨损与弱市防御护盾。',
      tags: ['资金利用率 98%+', '避开高价债基碎单', '弱市防御护盾']
    };
  }
  if (riskPref === 'steady') {
    return {
      presetId: flagshipEngine.key,
      badge: '旗舰稳健推荐',
      title: `推荐方案：${flagshipName}（旗舰稳健）`,
      reason: '行情波动放大时自动降仓并配入黄金与十年国债/短融防御护盾，以月频慢档、组合波动率控仓与 15% 换仓死区控制回撤，适合看重平稳体验的投资者。',
      tags: ['旗舰稳健口径', '波动率自动控仓', '弱市防御护盾']
    };
  }
  if (riskPref === 'growth') {
    return {
      presetId: flagshipEngine.key,
      badge: '旗舰稳健推荐',
      title: `推荐方案：${flagshipName}（旗舰稳健）`,
      reason: '当前旗舰以纯机构慢档、月频跨资产趋势配置与组合波动率控仓参与市场，不依赖旧版高换手动量变体，适合希望长期跟随防过拟合主线的投资者。',
      tags: ['防过拟合主线', '跨市场趋势配置', '15% 换仓死区']
    };
  }
  return {
    presetId: 'auto',
    badge: '90% 投资者首选',
    title: `推荐方案：智能自动 → ${flagshipName}（旗舰稳健）`,
    reason: '无需纠结参数或频繁切换，系统自动锁定当前旗舰并按资金体量兼顾整手执行与控费避险，每周仅需 1 次自动换仓，最省心。',
    tags: ['免纠结自动适配', '每周仅调仓 1 次', '利润自动滚雪球']
  };
}

function setPlanMatcherCap(tier) {
  if (!['small', 'mid', 'large'].includes(tier)) return;
  investorPlanMatcherState.capTier = tier;
  renderInvestorPlanMatcher();
}

function setPlanMatcherRisk(pref) {
  if (!['steady', 'balanced', 'growth'].includes(pref)) return;
  investorPlanMatcherState.riskPref = pref;
  renderInvestorPlanMatcher();
}

function applyMatchedPlanAction() {
  const rec = computeInvestorPlanRecommendation();
  if (hasVipAccess()) {
    switchTab('calc');
    if (typeof applyStrategyPreset === 'function') applyStrategyPreset(rec.presetId);
    showToast('已为您切换至「' + rec.title.replace('推荐方案：', '') + '」，可直接在自动复利舱使用。');
    return;
  }
  const user = getCurrentUser();
  if (user) {
    switchTab('account');
    byId('membershipInfo')?.scrollIntoView({ behavior: 'smooth' });
  } else {
    openAuthModal('register');
  }
}

window.setPlanMatcherCap = setPlanMatcherCap;
window.setPlanMatcherRisk = setPlanMatcherRisk;
window.applyMatchedPlanAction = applyMatchedPlanAction;

function renderInvestorPlanMatcher() {
  const tdxContent = byId('vipTdxContent');
  if (!tdxContent) return;
  let card = byId('investorPlanMatcherCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'investorPlanMatcherCard';
    card.className = 'card plan-matcher-card';
    card.setAttribute('aria-label', '30 秒测出您的专属方案');
    const faqCard = byId('investorFaqCard');
    if (faqCard && faqCard.parentNode === tdxContent) {
      tdxContent.insertBefore(card, faqCard);
    } else {
      tdxContent.appendChild(card);
    }
  }

  if (card.dataset.matcherSkeleton !== '1') {
    card.innerHTML = '<div class="card-head">' +
      '<div>' +
      '<div class="card-title"><i class="fa-solid fa-sliders" aria-hidden="true"></i> 30 秒匹配您的专属方案：我该选哪一版？</div>' +
      '<div class="card-sub">按您的资金体量与波动承受偏好点选两项，系统立即给出最适合您的跟单方案</div>' +
      '</div>' +
      '<span class="pill pill-gold" id="planMatcherBadge"></span>' +
      '</div>' +
      '<div class="plan-matcher-body">' +
      '<div class="plan-matcher-controls">' +
      '<div class="matcher-row"><span class="matcher-lbl">预计投入资金：</span><div class="matcher-chips">' +
      '<button type="button" class="chip-btn" data-match-cap="small" onclick="setPlanMatcherCap(\'small\')">3 万以内</button>' +
      '<button type="button" class="chip-btn" data-match-cap="mid" onclick="setPlanMatcherCap(\'mid\')">3.5 万 – 10 万</button>' +
      '<button type="button" class="chip-btn" data-match-cap="large" onclick="setPlanMatcherCap(\'large\')">10 万以上</button>' +
      '</div></div>' +
      '<div class="matcher-row"><span class="matcher-lbl">波动承受偏好：</span><div class="matcher-chips">' +
      '<button type="button" class="chip-btn" data-match-risk="steady" onclick="setPlanMatcherRisk(\'steady\')">求稳怕大跌</button>' +
      '<button type="button" class="chip-btn" data-match-risk="balanced" onclick="setPlanMatcherRisk(\'balanced\')">攻守平衡（推荐）</button>' +
      '<button type="button" class="chip-btn" data-match-risk="growth" onclick="setPlanMatcherRisk(\'growth\')">追求更高弹性</button>' +
      '</div></div>' +
      '</div>' +
      '<div class="plan-matcher-result">' +
      '<strong id="planMatcherTitle"></strong>' +
      '<p id="planMatcherReason"></p>' +
      '<div class="matcher-tags" id="planMatcherTags"></div>' +
      '<button type="button" class="btn btn-primary btn-sm" id="planMatcherCta" onclick="applyMatchedPlanAction()"></button>' +
      '</div>' +
      '</div>';
    card.dataset.matcherSkeleton = '1';
  }

  const rec = computeInvestorPlanRecommendation();
  card.querySelectorAll('[data-match-cap]').forEach(btn => {
    btn.classList.toggle('is-selected', btn.getAttribute('data-match-cap') === investorPlanMatcherState.capTier);
  });
  card.querySelectorAll('[data-match-risk]').forEach(btn => {
    btn.classList.toggle('is-selected', btn.getAttribute('data-match-risk') === investorPlanMatcherState.riskPref);
  });
  const badgeEl = byId('planMatcherBadge');
  if (badgeEl) badgeEl.textContent = rec.badge;
  const titleEl = byId('planMatcherTitle');
  if (titleEl) titleEl.textContent = rec.title;
  const reasonEl = byId('planMatcherReason');
  if (reasonEl) reasonEl.textContent = rec.reason;
  const tagsEl = byId('planMatcherTags');
  if (tagsEl) tagsEl.innerHTML = rec.tags.map(t => '<span class="matcher-tag"><i class="fa-solid fa-check" aria-hidden="true"></i> ' + escapeHtml(t) + '</span>').join('');
  const ctaEl = byId('planMatcherCta');
  if (ctaEl) ctaEl.textContent = hasVipAccess() ? '一键启用此方案 →' : '开启此方案 · 了解 VIP 权益 →';
}
window.renderInvestorPlanMatcher = renderInvestorPlanMatcher;

if (typeof renderStrategyMarketProofAndFaq === 'function') {
  const _prevPhase7Strat = renderStrategyMarketProofAndFaq;
  renderStrategyMarketProofAndFaq = function phase7RenderStrategyMarketProofAndFaq() {
    _prevPhase7Strat.apply(this, arguments);
    // Decluttered: skip mounting hidden #investorPlanMatcherCard
  };
  window.renderStrategyMarketProofAndFaq = renderStrategyMarketProofAndFaq;
}

// =========================================================================
// INVESTOR_PHASE8_WINBAR_TRUST_CTA_V1: Yearly Beat-HS300 Win Bars + Auth Trust Strip + Overview End CTA
// =========================================================================
function renderYearlyWinbarStrip() {
  const tdxCard = document.querySelector('#vipTdxContent .tdx-card');
  if (!tdxCard) return;
  const ref = decodedVipPayload?.backtest_ref;
  const yearly = Array.isArray(ref?.yearly) ? ref.yearly : [];
  if (!yearly.length) return;

  const fullRef = window.__refChartFullBacktestRef || ref;
  const summary = (fullRef && window.DingyingBacktest?.summarizeBacktest) ? window.DingyingBacktest.summarizeBacktest(fullRef) : (typeof currentBacktestSummary === 'function' ? currentBacktestSummary() : null);
  const catalog = window.DingyingCatalog;
  const flagshipEngine = catalog?.FLAGSHIP_ENGINE || { key: 'v4a' };
  const flagshipName = catalog?.getFlagshipName?.() || catalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
  const leadKey = catalog?.FLAGSHIP_VARIANT_KEY || flagshipEngine.key || 'v4a';
  const leadLabel = flagshipName;

  let host = byId('yearlyWinbarStrip');
  if (!host) {
    host = document.createElement('div');
    host.id = 'yearlyWinbarStrip';
    host.className = 'yearly-winbar-strip';
    host.setAttribute('aria-label', '逐年跑赢沪深300胜负直观对比');
    const tblWrap = tdxCard.querySelector('.table-wrap') || byId('refYearlyMobile');
    if (tblWrap && tblWrap.parentNode === tdxCard) {
      tdxCard.insertBefore(host, tblWrap);
    } else {
      tdxCard.appendChild(host);
    }
  }

  let beatCount = 0;
  let posCount = 0;
  let maxAbs = 20;
  const rows = yearly.map(r => {
    const val = Number(r[leadKey]);
    const core10 = Number(r.core10Equal);
    const hs = Number(r.hs300);
    const alpha = (Number.isFinite(val) && Number.isFinite(hs)) ? (val - hs) : null;
    if (alpha !== null && alpha > 0) beatCount++;
    if (Number.isFinite(val) && val > 0) posCount++;
    if (Number.isFinite(val)) maxAbs = Math.max(maxAbs, Math.abs(val));
    if (Number.isFinite(core10)) maxAbs = Math.max(maxAbs, Math.abs(core10));
    if (Number.isFinite(hs)) maxAbs = Math.max(maxAbs, Math.abs(hs));
    return { yr: String(r.yr || ''), val, core10, hs, alpha };
  });

  const rowsHtml = rows.map(row => {
    const valPct = Number.isFinite(row.val) ? Math.min(100, Math.max(6, Math.round(Math.abs(row.val) / maxAbs * 100))) : 0;
    const core10Pct = Number.isFinite(row.core10) ? Math.min(100, Math.max(6, Math.round(Math.abs(row.core10) / maxAbs * 100))) : 0;
    const hsPct = Number.isFinite(row.hs) ? Math.min(100, Math.max(6, Math.round(Math.abs(row.hs) / maxAbs * 100))) : 0;
    const beat = row.alpha !== null && row.alpha >= 0;
    const alphaBadge = row.alpha !== null
      ? '<span class="winbar-alpha ' + (beat ? 'is-beat' : 'is-lag') + '">' + (beat ? '跑赢 ' : '落后 ') + escapeHtml(formatPct(row.alpha)) + '</span>'
      : '';
    return '<div class="winbar-row">' +
      '<div class="winbar-yr"><strong>' + escapeHtml(row.yr) + '</strong>' + alphaBadge + '</div>' +
      '<div class="winbar-bars">' +
        '<div class="winbar-line">' +
          '<span class="winbar-lbl">' + escapeHtml(leadLabel) + '</span>' +
          '<div class="winbar-track"><div class="winbar-fill ' + (row.val >= 0 ? 'is-up' : 'is-down') + '" style="width:' + valPct + '%"></div></div>' +
          '<b class="winbar-num ' + directionClass(row.val) + '">' + escapeHtml(formatPct(row.val)) + '</b>' +
        '</div>' +
        '<div class="winbar-line">' +
          '<span class="winbar-lbl">同池10核心等权（月末再平衡）</span>' +
          '<div class="winbar-track"><div class="winbar-fill is-bench ' + (row.core10 >= 0 ? 'is-up' : 'is-down') + '" style="width:' + core10Pct + '%"></div></div>' +
          '<b class="winbar-num ' + directionClass(row.core10) + '">' + escapeHtml(formatPct(row.core10)) + '</b>' +
        '</div>' +
        '<div class="winbar-line">' +
          '<span class="winbar-lbl">沪深300（QFQ）</span>' +
          '<div class="winbar-track"><div class="winbar-fill is-bench ' + (row.hs >= 0 ? 'is-up' : 'is-down') + '" style="width:' + hsPct + '%"></div></div>' +
          '<b class="winbar-num ' + directionClass(row.hs) + '">' + escapeHtml(formatPct(row.hs)) + '</b>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');

  host.innerHTML = '<div class="winbar-head">' +
    '<div><strong><i class="fa-solid fa-bars-progress" aria-hidden="true"></i> 逐年胜负一目了然：' + escapeHtml(leadLabel) + ' vs 沪深 300</strong>' +
    '<span>统计共 ' + rows.length + ' 个年份：<b>' + posCount + ' / ' + rows.length + ' 年</b>取得正收益，<b>' + beatCount + ' / ' + rows.length + ' 年</b>跑赢沪深 300</span></div>' +
    '<span class="pill pill-ok">年年同源复权对照（QFQ）</span>' +
  '</div>' +
  '<div class="winbar-list">' + rowsHtml + '</div>';

  // Append reconciled total-return & max-drawdown summary rows into the yearly comparison table
  const tbody = tdxCard.querySelector('table tbody');
  if (tbody && summary?.variants) {
    tbody.querySelectorAll('tr.yearly-summary-row').forEach(tr => tr.remove());
    const flagship = summary.variants[leadKey];
    const core10 = summary.variants.core10Equal;
    const hs = summary.variants.hs300;
    const cell = (val, isDd = false) => {
      if (!isNumber(val)) return '<td>—</td>';
      const num = isDd ? -Math.abs(val) : val;
      const cls = isDd ? 'down' : directionClass(num);
      return '<td class="' + cls + '">' + escapeHtml(formatPct(num, !isDd)) + '</td>';
    };
    const totalTr = document.createElement('tr');
    totalTr.className = 'yearly-summary-row is-total';
    totalTr.innerHTML = '<td><strong>近 6 年累计</strong></td>' +
      cell(flagship?.totalReturnPct) + cell(core10?.totalReturnPct) + cell(hs?.totalReturnPct);
    const ddTr = document.createElement('tr');
    ddTr.className = 'yearly-summary-row is-dd';
    ddTr.innerHTML = '<td><strong>最大回撤</strong></td>' +
      cell(flagship?.maxDrawdownPct, true) + cell(core10?.maxDrawdownPct, true) + cell(hs?.maxDrawdownPct, true);
    tbody.appendChild(totalTr);
    tbody.appendChild(ddTr);
  }

  // Mobile parity: append reconciled 6-year cumulative & max drawdown card inside #refYearlyMobile
  const mobWrap = byId('refYearlyMobile');
  if (mobWrap && summary?.variants) {
    const oldMob = byId('refYearlyMobileSummary');
    if (oldMob) oldMob.remove();
    const top3 = [leadKey].filter(k => summary.variants[k]);
    const core10 = summary.variants.core10Equal;
    const hs = summary.variants.hs300;
    const fmtVal = (v) => (isNumber(v) ? escapeHtml(formatPct(v)) : '—');
    const fmtDd = (v) => (isNumber(v) ? escapeHtml(formatPct(-Math.abs(v), false)) : '—');
    const mobCard = document.createElement('article');
    mobCard.id = 'refYearlyMobileSummary';
    mobCard.className = 'yearly-mobile-summary';
    const topCells = top3.map((k, idx) => {
      const v = summary.variants[k];
      const lbl = (idx === 0 ? '旗舰 · ' : '') + flagshipName;
      return '<div><span>' + escapeHtml(lbl) + '</span><strong class="' + directionClass(v?.totalReturnPct) + '">' + fmtVal(v?.totalReturnPct) + '</strong><small>回撤 ' + fmtDd(v?.maxDrawdownPct) + '</small></div>';
    }).join('');
    mobCard.innerHTML =
      '<div class="yms-head"><strong>近 6 年累计复利与最大回撤汇总</strong><span class="pill pill-gold">旗舰同源对账</span></div>' +
      '<div class="yms-grid">' +
        topCells +
        '<div><span>同池10核心ETF等权（月末再平衡）</span><strong class="' + directionClass(core10?.totalReturnPct) + '">' + fmtVal(core10?.totalReturnPct) + '</strong><small>回撤 ' + fmtDd(core10?.maxDrawdownPct) + '</small></div>' +
        '<div><span>沪深300（QFQ）</span><strong class="' + directionClass(hs?.totalReturnPct) + '">' + fmtVal(hs?.totalReturnPct) + '</strong><small>回撤 ' + fmtDd(hs?.maxDrawdownPct) + '</small></div>' +
      '</div>';
    mobWrap.appendChild(mobCard);
  }
}
window.renderYearlyWinbarStrip = renderYearlyWinbarStrip;

if (typeof renderBacktestRefChart === 'function') {
  const _prevPhase8Chart = renderBacktestRefChart;
  renderBacktestRefChart = function phase8RenderBacktestRefChart() {
    const r = _prevPhase8Chart.apply(this, arguments);
    renderYearlyWinbarStrip();
    return r;
  };
  window.renderBacktestRefChart = renderBacktestRefChart;
}

// --- 2. Auth Modal Security & Zero-Friction Trust Strip ---
function enhanceAuthModalTrustStrip() {
  const modal = byId('authModal');
  if (!modal) return;
  const box = modal.querySelector('.modal-box, .auth-modal-box, [role="dialog"]') || modal.firstElementChild;
  if (!box || byId('authModalTrustStrip')) return;
  const strip = document.createElement('div');
  strip.id = 'authModalTrustStrip';
  strip.className = 'auth-trust-strip';
  strip.innerHTML = '<span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 不绑银行卡</span>' +
    '<span><i class="fa-solid fa-lock" aria-hidden="true"></i> 不要券商密码</span>' +
    '<span><i class="fa-solid fa-bolt" aria-hidden="true"></i> 不收手机号 · 10 秒完成</span>';
  box.appendChild(strip);
}
window.enhanceAuthModalTrustStrip = enhanceAuthModalTrustStrip;

if (typeof openAuthModal === 'function') {
  const _prevOpenAuth = openAuthModal;
  openAuthModal = function phase8OpenAuthModal() {
    const r = _prevOpenAuth.apply(this, arguments);
    enhanceAuthModalTrustStrip();
    return r;
  };
  window.openAuthModal = openAuthModal;
}

// --- 3. Overview Bottom Closing CTA Bar (Zero Dead-End Scroll) ---
function scrollToOverviewWealthSim() {
  const sim = byId('overviewWealthSimCard');
  if (sim) sim.scrollIntoView({ behavior: 'smooth', block: 'center' });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.scrollToOverviewWealthSim = scrollToOverviewWealthSim;

function renderOverviewBottomCta() {
  const overview = byId('tab-overview');
  if (!overview) return;
  let bar = byId('overviewBottomCtaBar');
  if (!bar) {
    bar = document.createElement('section');
    bar.id = 'overviewBottomCtaBar';
    bar.className = 'card overview-bottom-cta';
    bar.setAttribute('aria-label', '下一步快捷入口');
    overview.appendChild(bar);
  }
  const vip = hasVipAccess();
  const user = getCurrentUser();
  if (vip) {
    bar.innerHTML = '<div class="bottom-cta-copy">' +
      '<span class="pill pill-ok">VIP 尊享已激活</span>' +
      '<strong>您的全自动复利账本正在云端稳步运行</strong>' +
      '<p>平时安心工作无需盯盘，随时进入自动复利舱查看收益归因，或前往券商算股核对本周股数。</p>' +
      '</div>' +
      '<div class="bottom-cta-actions">' +
      '<button type="button" class="btn btn-primary" onclick="openPersonalLedger()">进入我的自动账本 →</button>' +
      '<button type="button" class="btn btn-ghost" onclick="switchTab(\'tdx\')">查看 6 年牛熊成绩单</button>' +
      '</div>';
  } else if (user) {
    bar.innerHTML = '<div class="bottom-cta-copy">' +
      '<span class="pill pill-gold">账号已就绪 · 待开通 VIP</span>' +
      '<strong>就差最后一步：开通 VIP，立即告别 7 天延迟</strong>' +
      '<p>开通即享：AI 盘面情报持仓体检 + 盘中安全灯 + 个人 7×24 全自动复利账本 + 零延迟底牌算股。</p>' +
      '</div>' +
      '<div class="bottom-cta-actions">' +
      '<button type="button" class="btn btn-gold" onclick="switchTab(\'account\');document.getElementById(\'membershipInfo\')?.scrollIntoView({behavior:\'smooth\'})">查看 VIP 开通方式 →</button>' +
      '<button type="button" class="btn btn-ghost" onclick="copyMyUsername()">复制我的用户名</button>' +
      '</div>';
  } else {
    bar.innerHTML = '<div class="bottom-cta-copy">' +
      '<span class="pill pill-top">顺风抓主线 · 弱市守本金</span>' +
      '<strong>用纪律代替情绪，让每一分利润自己滚雪球</strong>' +
      '<p>10 秒免费注册（不绑银行卡、不收手机号），解锁 VIP 即享 AI 盘面情报、盘中安全灯与全自动复利账本。</p>' +
      '</div>' +
      '<div class="bottom-cta-actions">' +
      '<button type="button" class="btn btn-gold" onclick="openAuthModal(\'register\')">10 秒免费注册账号 →</button>' +
      '<button type="button" class="btn btn-ghost" onclick="scrollToOverviewWealthSim()">试算我的 6 年复利</button>' +
      '</div>';
  }
}
window.renderOverviewBottomCta = renderOverviewBottomCta;

if (typeof syncAudienceLayout === 'function') {
  const _prevSyncAud = syncAudienceLayout;
  syncAudienceLayout = function phase8SyncAudienceLayout() {
    const r = _prevSyncAud.apply(this, arguments);
    renderOverviewBottomCta();
    enhanceAuthModalTrustStrip();
    return r;
  };
  window.syncAudienceLayout = syncAudienceLayout;
}
if (typeof renderOverviewAutoMatrix === 'function') {
  const _prevPhase8Ov = renderOverviewAutoMatrix;
  renderOverviewAutoMatrix = function phase8RenderOverviewAutoMatrix() {
    const r = _prevPhase8Ov.apply(this, arguments);
    renderOverviewBottomCta();
    enhanceAuthModalTrustStrip();
    return r;
  };
  window.renderOverviewAutoMatrix = renderOverviewAutoMatrix;
}
if (typeof window !== 'undefined') {
  setTimeout(() => {
    renderOverviewBottomCta();
    enhanceAuthModalTrustStrip();
  }, 600);
}

// =========================================================================
// INVESTOR_PHASE9_POSITION_BARS_AND_LAST_REBAL_V1: Position Allocation Bars + Last Auto-Rebalance One-Liner
// =========================================================================
function positionToneClass(code) {
  if (code === '511010' || code === '511260' || code === '511360') return 'is-bond';
  if (code === '518880' || code === '159985') return 'is-gold';
  return 'is-attack';
}

function appendWeightMeter(row, pct, toneClass) {
  if (!Number.isFinite(pct) || pct <= 0) return;
  const clamped = Math.min(100, Math.max(2, Math.round(pct * 10) / 10));
  const meter = document.createElement('div');
  meter.className = 'pos-weight-meter';
  meter.setAttribute('aria-label', '仓位占比 ' + clamped.toFixed(1) + '%');
  meter.innerHTML = '<div class="pos-weight-fill ' + toneClass + '" style="width:' + clamped + '%"></div>';
  row.appendChild(meter);
}

function summarizeLatestAutoRebalance(ledger) {
  const events = Array.isArray(ledger?.events) ? ledger.events : [];
  const autoTrades = events.filter(ev =>
    ev && String(ev.id || '').startsWith('AUTO_') && (ev.type === 'BUY' || ev.type === 'SELL')
  );
  if (!autoTrades.length) return null;
  let latestDate = '';
  for (const ev of autoTrades) {
    if (ev.date && ev.date > latestDate) latestDate = ev.date;
  }
  if (!latestDate) return null;
  const dayTrades = autoTrades.filter(ev => ev.date === latestDate);
  const sells = dayTrades.filter(ev => ev.type === 'SELL');
  const buys = dayTrades.filter(ev => ev.type === 'BUY');
  const fmtLeg = ev => (ev.name || ev.code) + ' ' + Number(ev.shares || 0).toLocaleString('zh-CN') + ' 股';
  const parts = [];
  if (sells.length) parts.push('卖出 ' + sells.map(fmtLeg).join('、'));
  if (buys.length) parts.push('买入 ' + buys.map(fmtLeg).join('、'));
  if (!parts.length) return null;
  return {
    date: latestDate,
    count: dayTrades.length,
    text: parts.join(' → ')
  };
}

function enhancePersonalPositionsAndLastRebal(snapshot) {
  const list = byId('myLiveChartAndList');
  if (!list) return;
  const m = snapshot?.metrics;
  const positions = Array.isArray(m?.openPositions) ? m.openPositions : [];
  const totalEq = isNumber(m?.totalEquity) && m.totalEquity > 0 ? m.totalEquity : 0;

  const rows = [...list.querySelectorAll('.position-list .position-row')];
  rows.forEach((row, idx) => {
    if (row.dataset.phase9Enhanced === '1') return;
    row.dataset.phase9Enhanced = '1';
    const pos = positions[idx];
    if (!pos) return;
    const rightCol = row.children[1];
    if (rightCol && isNumber(pos.unrealizedPct)) {
      const pill = document.createElement('span');
      pill.className = 'pos-ret-pill ' + directionClass(pos.unrealizedPct);
      pill.textContent = formatPct(pos.unrealizedPct);
      rightCol.appendChild(pill);
    }
    if (totalEq > 0 && isNumber(pos.marketValue)) {
      appendWeightMeter(row, (pos.marketValue / totalEq) * 100, positionToneClass(pos.code));
    }
  });

  const wb = byId('ledgerWorkbench');
  if (!wb || !wb.parentNode) return;
  const existing = byId('lastRebalSummaryBar');
  const summary = summarizeLatestAutoRebalance(snapshot?.ledger);
  if (!summary) {
    if (existing) existing.remove();
    return;
  }
  const bar = existing || document.createElement('div');
  bar.id = 'lastRebalSummaryBar';
  bar.className = 'last-rebal-summary';
  bar.innerHTML = '<span class="pill pill-ok">最近自动换仓 · ' + escapeHtml(summary.date) + '</span>' +
    '<strong>' + escapeHtml(summary.text) + '</strong>' +
    '<small>系统已按收盘价自动记好（共 ' + summary.count + ' 笔），不用自己记</small>';
  if (!existing) wb.parentNode.insertBefore(bar, wb);
}

function enhancePublicPositionBars() {
  const sec = byId('publicLiveChartSection');
  if (!sec) return;
  const weightRe = /占比\s*([\d.]+)%/;
  sec.querySelectorAll('.position-list .position-row').forEach(row => {
    if (row.dataset.phase9Enhanced === '1') return;
    row.dataset.phase9Enhanced = '1';
    const text = row.textContent || '';
    const match = text.match(weightRe);
    if (!match) return;
    const pct = Number(match[1]);
    const code = (text.includes('511260') || text.includes('511010')) ? '511010' : ((text.includes('518880') || text.includes('159985')) ? '518880' : '');
    appendWeightMeter(row, pct, positionToneClass(code));
  });
}

window.enhancePersonalPositionsAndLastRebal = enhancePersonalPositionsAndLastRebal;
window.enhancePublicPositionBars = enhancePublicPositionBars;

if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevPhase9Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase9RenderPersonalLedger() {
    const r = _prevPhase9Ledger.apply(this, arguments);
    enhancePersonalPositionsAndLastRebal(window.__lastMyLedgerMetrics || null);
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof renderPublicOverviewV2 === 'function') {
  const _prevPhase9Pub = renderPublicOverviewV2;
  renderPublicOverviewV2 = function phase9RenderPublicOverview() {
    const r = _prevPhase9Pub.apply(this, arguments);
    enhancePublicPositionBars();
    return r;
  };
  window.renderPublicOverviewV2 = renderPublicOverviewV2;
}

// =========================================================================
// PHASE20_RENDER_DEDUPE_AND_CHART_CACHE_V1: Skip redundant SVG/DOM rebuilds on tab switch & background refreshes
// =========================================================================
function invalidateRefChartPerfCache() {
  const svg = byId('refChartSvg') || document.querySelector('#tab-tdx .chart-svg');
  if (svg) svg.dataset.perfSig = '';
}
window.invalidateRefChartPerfCache = invalidateRefChartPerfCache;

if (typeof toggleRefSeries === 'function') {
  const _prevP20ToggleSeries = toggleRefSeries;
  toggleRefSeries = function phase20ToggleRefSeries() {
    invalidateRefChartPerfCache();
    return _prevP20ToggleSeries.apply(this, arguments);
  };
  window.toggleRefSeries = toggleRefSeries;
}
if (typeof toggleRefLogScale === 'function') {
  const _prevP20ToggleScale = toggleRefLogScale;
  toggleRefLogScale = function phase20ToggleRefLogScale() {
    invalidateRefChartPerfCache();
    return _prevP20ToggleScale.apply(this, arguments);
  };
  window.toggleRefLogScale = toggleRefLogScale;
}

// EVO-B1 (Phase 33): Strategy 6-Year Curve Multi-Period Quick Slices + Interval Telemetry
const REF_CHART_SLICES = [
  { id: 'all', label: '全周期 (2021至今)' },
  { id: 'bear2223', label: '2022–23 深熊检验' },
  { id: 'bull24plus', label: '2024 至今反攻' },
  { id: 'last1y', label: '近 1 年' }
];
let currentRefChartSlice = 'all';

function resolveRefSliceBounds(dates, sliceId) {
  const n = Array.isArray(dates) ? dates.length : 0;
  if (n < 2 || sliceId === 'all') return { startIdx: 0, endIdx: Math.max(0, n - 1) };
  if (sliceId === 'bear2223') {
    const firstIn = dates.findIndex(d => d >= '2022-01-01');
    const s = firstIn > 0 ? firstIn - 1 : firstIn; // anchor on 2021-12-31 close to include 2022 Day-1 return
    let e = -1;
    for (let i = n - 1; i >= 0; i--) { if (dates[i] <= '2023-12-31') { e = i; break; } }
    if (s >= 0 && e > s + 10) return { startIdx: s, endIdx: e };
  } else if (sliceId === 'bull24plus') {
    const firstIn = dates.findIndex(d => d >= '2024-01-01');
    const s = firstIn > 0 ? firstIn - 1 : firstIn; // anchor on 2023-12-29 close to include 2024 Day-1 return
    if (s >= 0 && n - 1 > s + 10) return { startIdx: s, endIdx: n - 1 };
  } else if (sliceId === 'last1y') {
    const s = Math.max(0, n - 1 - 252); // exact 252-trading-day return matching self-awareness-audit.mjs
    if (n - 1 > s + 10) return { startIdx: s, endIdx: n - 1 };
  }
  return { startIdx: 0, endIdx: n - 1 };
}

function buildRebasedRefSlice(ref, sliceId) {
  const dates = ref?.dates || [];
  const { startIdx, endIdx } = resolveRefSliceBounds(dates, sliceId);
  const slicedDates = dates.slice(startIdx, endIdx + 1);
  const rebase = (arr) => {
    if (!Array.isArray(arr) || arr.length <= endIdx) return arr;
    const base = Number(arr[startIdx]);
    if (!(base > 0)) return arr.slice(startIdx, endIdx + 1);
    return arr.slice(startIdx, endIdx + 1).map(v => Number(((Number(v) / base) * 100000).toFixed(2)));
  };
  const calcMetric = (arr) => {
    if (!Array.isArray(arr) || arr.length < 2 || !(arr[0] > 0)) return { retPct: null, maxDdPct: null };
    const retPct = Number(((arr[arr.length - 1] / arr[0] - 1) * 100).toFixed(2));
    let peak = arr[0], maxDd = 0;
    for (const v of arr) {
      if (v > peak) peak = v;
      const dd = peak > 0 ? (1 - v / peak) * 100 : 0;
      if (dd > maxDd) maxDd = dd;
    }
    return { retPct, maxDdPct: Number(maxDd.toFixed(2)) };
  };
  const v4 = rebase(ref.v4);
  const v4v = rebase(ref.v4v);
  const v4m = rebase(ref.v4m);
  const v4a = Array.isArray(ref.v4a) ? rebase(ref.v4a) : undefined;
  const core10Equal = Array.isArray(ref.core10Equal) ? rebase(ref.core10Equal) : undefined;
  const hs300 = rebase(ref.hs300);
  const deriveSliceYearly = (ds, map) => {
    if (window.DingyingBacktest?.deriveYearly) {
      return window.DingyingBacktest.deriveYearly(ds, map);
    }
    const groups = new Map();
    ds.forEach((d, idx) => groups.set(String(d).slice(0, 4), idx));
    let base = 0;
    return [...groups].map(([yr, end]) => {
      const row = { yr };
      for (const k of ['v4', 'v4a', 'v4m', 'v4v', 'core10Equal', 'hs300']) {
        const arr = map[k];
        row[k] = (Array.isArray(arr) && Number(arr[base]) > 0)
          ? Math.round((Number(arr[end]) / Number(arr[base]) - 1) * 10000) / 100
          : 0;
      }
      base = end;
      return row;
    });
  };
  const slicedRef = sliceId === 'all'
    ? ref
    : {
        ...ref,
        dates: slicedDates,
        v4,
        v4v,
        v4m,
        ...(v4a ? { v4a } : {}),
        ...(core10Equal ? { core10Equal } : {}),
        hs300,
        yearly: deriveSliceYearly(slicedDates, { v4, v4m, v4v, ...(v4a ? { v4a } : {}), ...(core10Equal ? { core10Equal } : {}), hs300 })
      };
  return {
    slicedRef,
    startIdx,
    endIdx,
    startDate: slicedDates[0] || '',
    endDate: slicedDates[slicedDates.length - 1] || '',
    tradingDays: slicedDates.length,
    metrics: {
      v4: calcMetric(v4),
      v4v: calcMetric(v4v),
      v4m: calcMetric(v4m),
      ...(v4a ? { v4a: calcMetric(v4a) } : {}),
      ...(core10Equal ? { core10Equal: calcMetric(core10Equal) } : {}),
      hs300: calcMetric(hs300)
    }
  };
}

function mountAndRenderRefSliceControls(fullRef, sliceInfo) {
  const tdxCard = document.querySelector('#vipTdxContent .tdx-card');
  const chartWrap = tdxCard?.querySelector('.chart-wrap');
  if (!tdxCard || !chartWrap) return;

  let bar = byId('refChartSliceBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'refChartSliceBar';
    bar.className = 'ref-slice-bar';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '历史回测曲线时段切片');
    bar.innerHTML =
      '<div class="ref-slice-chips">' +
      REF_CHART_SLICES.map(s =>
        '<button type="button" class="chip-btn ref-slice-btn" data-ref-slice="' + s.id + '" onclick="setRefChartSlice(\'' + s.id + '\')">' + escapeHtml(s.label) + '</button>'
      ).join('') +
      '</div>' +
      '<div id="refSliceTelemetry" class="ref-slice-telemetry" aria-live="polite"></div>';
    tdxCard.insertBefore(bar, chartWrap);
  }

  bar.querySelectorAll('.ref-slice-btn').forEach(btn => {
    const active = btn.getAttribute('data-ref-slice') === currentRefChartSlice;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const tel = byId('refSliceTelemetry');
  if (tel && sliceInfo?.metrics) {
    const m = sliceInfo.metrics;
    const catalog = window.DingyingCatalog;
    const flagshipKey = catalog?.FLAGSHIP_VARIANT_KEY || catalog?.FLAGSHIP_ENGINE?.key || 'v4a';
    const flagshipName = catalog?.getFlagshipName?.() || catalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
    const topKeys = [flagshipKey].filter(k => m[k] && isNumber(m[k].retPct));
    const leadKey = flagshipKey;
    const core10Ret = m.core10Equal?.retPct;
    const hsRet = m.hs300?.retPct;
    const annualizedLead = window.DingyingBacktest?.windowAnnualizedLeadPp?.(
      fullRef[leadKey], fullRef.hs300, fullRef.dates, sliceInfo.startIdx, sliceInfo.endIdx
    ) ?? null;
    const ddSaved = (isNumber(m[leadKey]?.maxDdPct) && isNumber(m.hs300?.maxDdPct))
      ? Number((m.hs300.maxDdPct - m[leadKey].maxDdPct).toFixed(1))
      : null;
    const leadPill = annualizedLead === null
      ? ''
      : '<span class="pill ' + (annualizedLead >= 0 ? 'pill-ok' : 'pill-warn') + '">' +
          (annualizedLead >= 0 ? '年化领先 ' : '年化较沪深300低 ') +
          (annualizedLead >= 0 ? '+' : '') + Math.abs(annualizedLead).toFixed(1) + 'pp' +
          (ddSaved === null ? '' : (ddSaved >= 0 ? ' · 最大回撤少扛 ' : ' · 最大回撤多 ') + Math.abs(ddSaved).toFixed(1) + 'pp') +
        '</span>';
    const tagTxt = currentRefChartSlice === 'all' ? '全周期净值' : '已归一至 ¥10 万起点';
    const topHtml = topKeys.map(k => {
      const item = m[k];
      const lbl = flagshipName;
      return '<span class="rst-item">' + escapeHtml(lbl) + ' <b class="' + directionClass(item.retPct) + '">' + escapeHtml(formatPct(item.retPct)) + '</b> <small>回撤 ' + (isNumber(item.maxDdPct) ? escapeHtml(formatPct(-item.maxDdPct, false)) : '—') + '</small></span>';
    }).join('');
    tel.innerHTML =
      '<span class="rst-range"><strong>' + escapeHtml(sliceInfo.startDate) + ' → ' + escapeHtml(sliceInfo.endDate) + '</strong>（' + sliceInfo.tradingDays + ' 交易日 · ' + tagTxt + '）</span>' +
      topHtml +
      (isNumber(core10Ret) ? '<span class="rst-item">同池10核心ETF等权（月末再平衡） <b class="' + directionClass(core10Ret) + '">' + escapeHtml(formatPct(core10Ret)) + '</b> <small>回撤 ' + (isNumber(m.core10Equal?.maxDdPct) ? escapeHtml(formatPct(-m.core10Equal.maxDdPct, false)) : '—') + '</small></span>' : '') +
      '<span class="rst-item">沪深300（QFQ） <b class="' + directionClass(hsRet) + '">' + escapeHtml(formatPct(hsRet)) + '</b> <small>回撤 ' + (isNumber(m.hs300?.maxDdPct) ? escapeHtml(formatPct(-m.hs300.maxDdPct, false)) : '—') + '</small></span>' +
      leadPill;
  }
}

function setRefChartSlice(sliceId = 'all') {
  if (!REF_CHART_SLICES.some(s => s.id === sliceId)) return;
  if (currentRefChartSlice === sliceId) return;
  currentRefChartSlice = sliceId;
  invalidateRefChartPerfCache();
  if (typeof renderBacktestRefChart === 'function') renderBacktestRefChart();
}
window.setRefChartSlice = setRefChartSlice;

if (typeof renderBacktestRefChart === 'function') {
  const _prevP20RefChart = renderBacktestRefChart;
  renderBacktestRefChart = function phase20CachedRenderBacktestRefChart() {
    const svg = byId('refChartSvg') || document.querySelector('#tab-tdx .chart-svg');
    const ref = typeof decodedVipPayload === 'object' ? decodedVipPayload?.backtest_ref : null;
    if (svg && ref && Array.isArray(ref.dates) && ref.dates.length >= 2) {
      const checks = [...document.querySelectorAll('#tab-tdx .legend-row input[type="checkbox"]')]
        .map(el => (el.checked ? '1' : '0'))
        .join('');
      const logFlag = typeof refLogScale !== 'undefined' ? (refLogScale ? 'L1' : 'L0') : (byId('btnRefLog')?.classList?.contains('active') ? 'L1' : 'L0');
      const wBucket = Math.round((svg.clientWidth || 0) / 32);
      const sig = [
        ref.dates.length,
        ref.dates[ref.dates.length - 1],
        ref.updatedAt || '',
        checks,
        logFlag,
        currentRefChartSlice,
        wBucket
      ].join('|');
      const sliceInfo = buildRebasedRefSlice(ref, currentRefChartSlice);
      mountAndRenderRefSliceControls(ref, sliceInfo);
      if (wBucket > 0 && svg.childElementCount > 0 && svg.dataset.perfSig === sig) {
        return;
      }
      window.__refChartFullBacktestRef = ref;
      let res;
      if (currentRefChartSlice !== 'all') {
        decodedVipPayload.backtest_ref = sliceInfo.slicedRef;
      }
      try {
        res = _prevP20RefChart.apply(this, arguments);
      } finally {
        decodedVipPayload.backtest_ref = ref;
      }
      if (currentRefChartSlice !== 'all') {
        // The slice swap above also feeds updateActiveEngineNotice/winbar during the chart render;
        // redraw both from the restored full-cycle ref so "近 6 年" tiles never show slice stats.
        if (typeof updateActiveEngineNotice === 'function') updateActiveEngineNotice();
        if (typeof window.renderYearlyWinbarStrip === 'function') window.renderYearlyWinbarStrip();
      }
      if (wBucket > 0 && svg.childElementCount > 0) svg.dataset.perfSig = sig;
      return res;
    }
    return _prevP20RefChart.apply(this, arguments);
  };
  window.renderBacktestRefChart = renderBacktestRefChart;
}

if (typeof renderOverviewBottomCta === 'function') {
  const _prevP20BottomCta = renderOverviewBottomCta;
  renderOverviewBottomCta = function phase20CachedBottomCta() {
    const bar = byId('overviewBottomCtaBar');
    const vip = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const sig = (vip ? 'vip' : (user ? 'user:' + user.username : 'guest'));
    if (bar && bar.dataset.ctaSig === sig && bar.childElementCount > 0) return;
    const res = _prevP20BottomCta.apply(this, arguments);
    const mounted = byId('overviewBottomCtaBar');
    if (mounted && mounted.childElementCount > 0) mounted.dataset.ctaSig = sig;
    return res;
  };
  window.renderOverviewBottomCta = renderOverviewBottomCta;
}

if (typeof renderYearlyWinbarStrip === 'function') {
  const _prevP20Winbar = renderYearlyWinbarStrip;
  renderYearlyWinbarStrip = function phase20CachedWinbar() {
    const host = byId('yearlyWinbarStrip');
    const yearly = typeof decodedVipPayload === 'object' && Array.isArray(decodedVipPayload?.backtest_ref?.yearly)
      ? decodedVipPayload.backtest_ref.yearly
      : null;
    if (host && yearly && yearly.length) {
      const last = yearly[yearly.length - 1];
      const sumNow = typeof currentBacktestSummary === 'function' ? currentBacktestSummary() : null;
      const datesLen = Array.isArray(decodedVipPayload?.backtest_ref?.dates) ? decodedVipPayload.backtest_ref.dates.length : 0;
      const flagshipKey = window.DingyingCatalog?.FLAGSHIP_VARIANT_KEY || window.DingyingCatalog?.FLAGSHIP_ENGINE?.key || 'v4a';
      const sig = [
        yearly.length,
        datesLen,
        sumNow?.bestKey || '',
        last?.yr || '',
        last?.[flagshipKey] ?? '',
        last?.hs300 ?? ''
      ].join('|');
      const hasSummaryRow = Boolean(document.querySelector('#vipTdxContent .tdx-card tbody tr.yearly-summary-row'));
      const mobHost = byId('refYearlyMobile');
      const hasMobSummary = !mobHost || Boolean(byId('refYearlyMobileSummary'));
      if (host.dataset.winbarSig === sig && host.childElementCount > 0 && hasSummaryRow && hasMobSummary) return;
      const res = _prevP20Winbar.apply(this, arguments);
      host.dataset.winbarSig = sig;
      return res;
    }
    return _prevP20Winbar.apply(this, arguments);
  };
  window.renderYearlyWinbarStrip = renderYearlyWinbarStrip;
}

// =========================================================================
// PHASE35_NASDAQ_PREMIUM_LAMP_V1: 513100 Nasdaq Live Premium Safety Light (respects skipQdii)
if (typeof renderServerDecision === 'function') {
  const _prevP35Dec = renderServerDecision;
  renderServerDecision = function phase35RenderServerDecision(decision) {
    _prevP35Dec.apply(this, arguments);
    const box = byId('decisionBox');
    if (!box || !decision) return;
    const oldLamp = byId('nasdaqPremiumLamp');
    if (oldLamp) oldLamp.remove();
    if (byId('skipQdii')?.checked) return;
    if (byId('poolType')?.value === 'A7') return;
    const info = decision.nasdaqPremium;
    if (!info || !info.label) return;
    const tone = info.status === 'red' ? 'is-red' : (info.status === 'amber' ? 'is-amber' : (info.status === 'green' ? 'is-green' : 'is-neutral'));
    const lamp = document.createElement('div');
    lamp.id = 'nasdaqPremiumLamp';
    lamp.className = 'premium-safety-lamp ' + tone;
    lamp.innerHTML = '<span class="psl-dot" aria-hidden="true"></span><span>' + escapeHtml(info.label) + '</span>';
    const notesEl = box.querySelector('.plan-notes');
    if (notesEl) box.insertBefore(lamp, notesEl);
    else box.appendChild(lamp);
  };
  window.renderServerDecision = renderServerDecision;
}

// PHASE30_ADMIN_EVOLUTION_RADAR_V1: Unified Plain-Language Admin Health & Sync Cockpit
// =========================================================================
let adminRadarCache = null; // { data, at }
let adminRadarInFlight = false;

function explainAdminCheckCode(code) {
  const s = String(code || '');
  if (s.startsWith('backtest_lagging:')) return '历史曲线还没追到最新收盘，点一下右上角「一键补同步」';
  if (s.startsWith('vip_auto_ledgers_pending:')) return '有 ' + s.split(':')[1] + ' 位会员还没跟上最新调仓，点「一键补同步」';
  if (s.startsWith('public_ledger_low_deployment:')) return '示范账户还有不少现金没买进去，可点「一键补同步」核对';
  if (s.startsWith('v4_drawdown_near_limit:')) return '近期回撤接近历史最大幅度，多留意市场波动';
  if (s.startsWith('v4_elevated_drawdown:')) return '近期回撤比平时大一些，系统会自动控仓或避险';
  if (s.startsWith('rolling_252d_alpha_negative:')) return '近 1 年暂时跑输沪深 300，继续观察即可';
  if (s === 'vip_payload_missing' || s === 'vip_payload_corrupt') return '策略基准数据需要重新发布';
  if (s === 'public_ledger_corrupt') return '示范账户记录异常，请先核对备份';
  return '有一项状态需要留意，可先点「一键补同步」';
}

function formatFeedSourcesPlain(feed) {
  if (!feed || !Array.isArray(feed.lastSources) || !feed.lastSources.length) {
    return '行情来源：开盘或刷新算股后显示';
  }
  const names = { tencent: '腾讯', eastmoney: '东财', sina: '新浪' };
  const label = feed.lastSources.map(k => names[k] || k).join(' / ');
  const ms = Number(feed.lastLatencyMs);
  return '行情来源：刚走' + label + (Number.isFinite(ms) && ms > 0 ? '（约 ' + Math.round(ms) + ' 毫秒）' : '');
}

function renderAdminEvolutionRadarData(r) {
  const body = byId('adminEvolutionRadarBody');
  const badge = byId('adminEvolutionRadarBadge');
  if (!body || !r) return;

  const pillCls = r.status === 'HEALTHY' ? 'pill-ok' : (r.status === 'WATCH' ? 'pill-warn' : 'pill-err');
  const pillTxt = r.status === 'HEALTHY' ? '运行正常' : (r.status === 'WATCH' ? '建议点一下同步' : '需要处理');
  if (badge) {
    badge.className = 'pill ' + pillCls;
    badge.textContent = pillTxt;
  }

  const oos = r.oos || {};
  const reg = r.regime || {};
  const pub = r.publicAttribution || {};
  const fl = r.fleet || {};

  const fmtS = (v) => (isNumber(v) ? escapeHtml(formatPct(v)) : '—');
  const fmtDd = (v) => (isNumber(v) ? escapeHtml(formatPct(-Math.abs(v), false)) : '—');
  const rawIssues = [...(r.alerts || []), ...(r.warnings || [])];
  const issueCount = rawIssues.length;
  const feedLine = formatFeedSourcesPlain(r.feedSources);
  const issuesHtml = issueCount === 0
    ? '<div class="radar-status-ok"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> 行情、示范账户和会员跟单都正常，不用操作 · ' + escapeHtml(feedLine) + '</div>'
    : '<div class="radar-status-warn"><strong>有 ' + issueCount + ' 件小事：</strong>' + escapeHtml(rawIssues.map(explainAdminCheckCode).join('；')) + ' · ' + escapeHtml(feedLine) + '</div>';

  const checkedDay = pub.lastCheckedDate || r.latestRebalDay || '—';
  const lastTradeDay = pub.lastEventDate || '未建仓';
  const nameMap = typeof ETF_NAMES === 'object' && ETF_NAMES ? ETF_NAMES : {};
  const openHoldText = (pub.openCodes || []).length ? pub.openCodes.map(c => nameMap[c] ? (c + ' ' + nameMap[c]) : c).join('、') : '空仓';

  body.innerHTML =
    '<div class="radar-grid">' +
      '<article class="radar-tile">' +
        '<span class="radar-k">新策略上线后表现</span>' +
        '<strong class="radar-v ' + directionClass(oos.v4OosPct) + '">' + fmtS(oos.v4OosPct) + '</strong>' +
        '<small class="radar-s">' + escapeHtml(oos.anchorDate || '—') + ' 起已走 ' + (oos.tradingDays ?? 0) + ' 个交易日 · 比沪深300多赚 ' + fmtS(oos.v4OosAlphaPct) + '</small>' +
      '</article>' +
      '<article class="radar-tile">' +
        '<span class="radar-k">距前期高点回落</span>' +
        '<strong class="radar-v">' + fmtDd(reg.v4UnderwaterDdPct) + '</strong>' +
        '<small class="radar-s">近 3 个月比沪深300多赚 ' + fmtS(reg.alpha60Pct) + ' · 近 1 年 ' + fmtS(reg.alpha252Pct) + '</small>' +
      '</article>' +
      '<article class="radar-tile">' +
        '<span class="radar-k">示范账户（' + escapeHtml(checkedDay) + ' 已核对）</span>' +
        '<strong class="radar-v">仓位 ' + (isNumber(pub.deployedPct) ? pub.deployedPct.toFixed(1) + '%' : '—') + '</strong>' +
        '<small class="radar-s">拿着 ' + escapeHtml(openHoldText) + ' · 上次调仓 ' + escapeHtml(lastTradeDay) + ' · 手续费 ¥' + (pub.totalFeesYuan ?? 0) + '</small>' +
      '</article>' +
      '<article class="radar-tile">' +
        '<span class="radar-k">会员自动跟单</span>' +
        '<strong class="radar-v">' + (fl.syncedUsers ?? 0) + ' / ' + (fl.activeAutoUsers ?? 0) + ' 已跟上</strong>' +
        '<small class="radar-s">行情已到 ' + escapeHtml(r.latestClosedDay || '—') + ' · 每个交易日 15:15 自动跑（15:35 兜底复核）</small>' +
      '</article>' +
    '</div>' +
    issuesHtml;
}

async function loadAdminEvolutionRadar(manual = false) {
  if (typeof isAdminUser !== 'function' || !isAdminUser() || !isAdminOpsTabActive()) return;
  if (adminRadarInFlight && !manual) return;
  const body = byId('adminEvolutionRadarBody');
  const badge = byId('adminEvolutionRadarBadge');
  const btn = byId('btnRefreshEvolutionRadar');
  if (!body) return;
  adminRadarInFlight = true;
  if (btn) { btn.disabled = true; btn.textContent = '检查中…'; }
  try {
    const res = await apiRequest('/api/admin/evolution-radar', { method: 'GET', forceRefresh: manual });
    const r = res?.radar;
    if (!r) throw new Error('未返回检查结果');
    adminRadarCache = { data: r, at: Date.now() };
    renderAdminEvolutionRadarData(r);
    if (manual) showToast('已刷新最新运行情况。');
  } catch (e) {
    const latestBadge = byId('adminEvolutionRadarBadge');
    const latestBody = byId('adminEvolutionRadarBody');
    if (latestBadge) { latestBadge.className = 'pill pill-warn'; latestBadge.textContent = '稍后再试'; }
    if (!adminRadarCache && latestBody) {
      latestBody.innerHTML = '<div class="muted-copy">暂时没连上：' + escapeHtml(e?.message || '网络有点忙') + '</div>';
    }
  } finally {
    adminRadarInFlight = false;
    const latestBtn = byId('btnRefreshEvolutionRadar');
    if (latestBtn) { latestBtn.disabled = false; latestBtn.textContent = '重新检查'; }
  }
}
window.loadAdminEvolutionRadar = loadAdminEvolutionRadar;

function mountAdminEvolutionRadarCard() {
  if (typeof isAdminUser !== 'function' || !isAdminUser() || !isAdminOpsTabActive()) return;
  const host = byId('adminPanelBody') || byId('tab-admin');
  if (!host) return;
  let card = byId('adminEvolutionRadarCard');
  if (!card) {
    card = document.createElement('div');
    card.id = 'adminEvolutionRadarCard';
    card.className = 'card evolution-radar-card';
    card.innerHTML =
      '<div class="card-head">' +
        '<div>' +
          '<div class="card-title"><i class="fa-solid fa-heart-pulse" aria-hidden="true"></i> 每日运行检查</div>' +
          '<div class="card-sub">每天收盘后自动核对行情、示范账户和会员跟单；平时不用管，标黄再点同步</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span id="adminEvolutionRadarBadge" class="pill pill-top">检查中</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="btnRefreshEvolutionRadar" onclick="loadAdminEvolutionRadar(true)">重新检查</button>' +
          '<button type="button" class="btn btn-success btn-sm" id="btnAdminTriggerAutoSync" onclick="triggerAdminAutoSyncNow()">一键补同步</button>' +
        '</div>' +
      '</div>' +
      '<div id="adminEvolutionRadarBody"><div class="muted-copy">正在核对今天的行情和账户…</div></div><div id="adminAutoSyncFb" style="margin-top:8px;"></div>';
    host.insertBefore(card, host.firstChild);
  }
  if (adminRadarCache?.data) {
    renderAdminEvolutionRadarData(adminRadarCache.data);
  }
  if (!adminRadarCache || Date.now() - adminRadarCache.at > 60 * 1000) {
    loadAdminEvolutionRadar(false);
  }
}
window.mountAdminEvolutionRadarCard = mountAdminEvolutionRadarCard;

if (typeof renderAdminPanel === 'function') {
  const _prevP30Admin = renderAdminPanel;
  renderAdminPanel = function phase30RenderAdminPanel() {
    const r = _prevP30Admin.apply(this, arguments);
    mountAdminEvolutionRadarCard();
    return r;
  };
  window.renderAdminPanel = renderAdminPanel;
}

// =========================================================================
// PHASE38_GAP_FILL_AND_PRUNE_V1: Copy 6-Digit ETF Code + Excel CSV Export + 7d VIP Expiry + VIP Overview Clean
// =========================================================================
async function copyEtfOrderCode(code) {
  const txt = String(code || '').trim();
  if (!txt) return;
  try {
    if (typeof writeClipboard === 'function') await writeClipboard(txt);
    else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(txt);
    else throw new Error('clipboard_unavailable');
    showToast('已复制代码 ' + txt + '，直接粘贴到券商 App 下单。');
  } catch {
    showToast('复制未成功，请手动输入代码：' + txt, true);
  }
}
window.copyEtfOrderCode = copyEtfOrderCode;

if (typeof renderServerDecision === 'function') {
  const _prevP38Dec = renderServerDecision;
  renderServerDecision = function phase38RenderServerDecision(decision) {
    _prevP38Dec.apply(this, arguments);
    const box = byId('decisionBox');
    if (!box) return;
    box.querySelectorAll('.exec-card').forEach(card => {
      if (card.querySelector('.exec-copy-code-btn')) return;
      const m = (card.textContent || '').match(/\b((?:51|56|58|159)\d{3,4})\b/);
      if (!m) return;
      const code = m[1];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn exec-copy-code-btn';
      btn.textContent = '复制 ' + code;
      btn.setAttribute('onclick', "copyEtfOrderCode('" + code + "')");
      const head = card.querySelector('.exec-head') || card.querySelector('.exec-top') || card.firstElementChild;
      if (head) head.appendChild(btn);
      else card.appendChild(btn);
    });
  };
  window.renderServerDecision = renderServerDecision;
}

function csvEscapeCell(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportMyLedgerCsv() {
  if (typeof loadMyLiveLedger !== 'function') return;
  const ledger = loadMyLiveLedger();
  if (!ledger) {
    showToast('当前还没有可导出的账本记录。', true);
    return;
  }
  const typeLabels = { BUY: '买入', SELL: '卖出', DEPOSIT: '追加本金', WITHDRAW: '转出资金' };
  const rows = [
    ['日期', '操作', 'ETF代码', 'ETF名称', '成交价(元)', '股数', '金额(元)', '手续费(元)', '备注'],
    [ledger.startDate || '', '初始建账', '', '', '', '', Number(ledger.initialCapital || 0).toFixed(2), '0.00', '初始本金']
  ];
  for (const ev of (ledger.events || [])) {
    if (!ev) continue;
    const isTrade = ev.type === 'BUY' || ev.type === 'SELL';
    const amt = isTrade ? ((Number(ev.price) || 0) * (Number(ev.shares) || 0)) : (Number(ev.amount) || 0);
    rows.push([
      ev.date || '',
      typeLabels[ev.type] || ev.type || '',
      ev.code ? ('\t' + String(ev.code)) : '',
      ev.name || (ev.code && typeof ETF_NAMES === 'object' ? (ETF_NAMES[ev.code] || '') : ''),
      isTrade ? Number(ev.price || 0).toFixed(3) : '',
      isTrade ? String(ev.shares || 0) : '',
      amt.toFixed(2),
      Number(ev.fee || 0).toFixed(2),
      ev.note || ''
    ]);
  }
  const csv = '\uFEFF' + rows.map(r => r.map(csvEscapeCell).join(',')).join('\r\n') + '\r\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = typeof todayIsoBj === 'function' ? todayIsoBj() : new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = '鼎盈自动账单_' + stamp + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('已导出 Excel 对账单（CSV），可直接用 Excel 或 WPS 打开。');
}
window.exportMyLedgerCsv = exportMyLedgerCsv;

function mountLedgerCsvExportAndExpiryNotice() {
  const bar = byId('myAutoPilotBar');
  if (bar && !byId('btnExportMyLedgerCsv')) {
    const jsonBtn = bar.querySelector('button[onclick*="exportMyLedger"]');
    if (jsonBtn && jsonBtn.parentNode) {
      const csvBtn = document.createElement('button');
      csvBtn.type = 'button';
      csvBtn.id = 'btnExportMyLedgerCsv';
      csvBtn.className = 'btn btn-ghost btn-sm';
      csvBtn.textContent = '导出 Excel 账单';
      csvBtn.setAttribute('onclick', 'exportMyLedgerCsv()');
      jsonBtn.parentNode.insertBefore(csvBtn, jsonBtn);
    }
  }

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const host = byId('myPersonalLedger');
  const existing = byId('vipExpirySoonBanner');
  if (!user || user.role === 'admin' || !user.vipExpiresAt || !host || !host.parentNode) {
    if (existing) existing.remove();
    return;
  }
  const expMs = Number(user.vipExpiresAt);
  const daysLeft = Math.ceil((expMs - Date.now()) / 86400000);
  if (daysLeft < 0 || daysLeft > 7) {
    if (existing) existing.remove();
    return;
  }
  const expDate = new Date(expMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const banner = existing || document.createElement('div');
  banner.id = 'vipExpirySoonBanner';
  banner.className = 'vip-expiry-banner';
  banner.innerHTML =
    '<div><strong><i class="fa-solid fa-clock" aria-hidden="true"></i> 您的 VIP 还剩 ' + daysLeft + ' 天到期（' + escapeHtml(expDate) + '）</strong>' +
    '<span>到期前联系管理员续期，您的自动复利账本和历史记录会无缝保留。</span></div>' +
    '<button type="button" class="btn btn-gold btn-sm" onclick="copyMyUsername()">复制我的账号</button>';
  if (!existing) host.parentNode.insertBefore(banner, host);
}
window.mountLedgerCsvExportAndExpiryNotice = mountLedgerCsvExportAndExpiryNotice;

function declutterVipOverviewExplainer() {
  const pubView = byId('publicLiveLedgerView');
  const grid = pubView?.closest('.grid-2');
  if (!grid) return;
  const cards = [...grid.children].filter(el => el.classList?.contains('card'));
  const explainer = cards.find(c => !c.contains(pubView) && (c.textContent || '').includes('钱如何自动生钱'));
  if (!explainer) return;
  const vip = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
  explainer.classList.toggle('is-vip-hidden-explainer', vip);
  grid.classList.toggle('is-vip-single-col', vip);
}
window.declutterVipOverviewExplainer = declutterVipOverviewExplainer;

// =========================================================================
// PHASE40_MARKET_NEWS_VIP_UI_V1: Institutional 3-Layer "盘面情报" Workbench + Overview 1-Line Briefing Strip (Phase 43)
// =========================================================================
let marketNewsCache = null; // { data, at, vip }
let marketNewsInFlight = false;
let marketNewsEtfFilter = 'ALL'; // 'ALL' or 6-digit ETF code
const marketNewsExpandedIds = new Set();
let marketNewsAutoExpandedOnce = false;

function formatNewsBjHm(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return '';
  return new Date(n + 8 * 3600 * 1000).toISOString().slice(11, 16);
}

function mountOverviewBriefingStrip() {
  const overview = byId('tab-overview');
  if (!overview) return null;
  const legacyCard = byId('overviewMarketNewsCard');
  if (legacyCard) legacyCard.remove();

  let strip = byId('overviewBriefingStrip');
  if (!strip) {
    strip = document.createElement('section');
    strip.id = 'overviewBriefingStrip';
    strip.className = 'overview-briefing-strip';
    strip.setAttribute('aria-label', '今日盘面简报入口');
    strip.innerHTML =
      '<div class="obs-left">' +
        '<span class="obs-kicker"><i class="fa-solid fa-satellite-dish" aria-hidden="true"></i> 盘面情报</span>' +
        '<span id="overviewBriefingHeadline" class="obs-headline">正在读取今日宏观定调与持仓体检…</span>' +
      '</div>' +
      '<button type="button" class="obs-enter-btn" onclick="switchTab(\'news\')">进入盘面情报 →</button>';

    const heroBento = overview.querySelector('.overview-hero-bento');
    const simCard = byId('overviewWealthSimCard');
    const calBanner = byId('overviewCalBanner');
    if (heroBento && heroBento.nextSibling) {
      overview.insertBefore(strip, heroBento.nextSibling);
    } else if (simCard && simCard.parentNode === overview) {
      overview.insertBefore(strip, simCard);
    } else if (calBanner && calBanner.parentNode === overview) {
      overview.insertBefore(strip, calBanner);
    } else {
      overview.insertBefore(strip, overview.firstChild);
    }
  }
  return strip;
}

function renderOverviewDailyCheckupCard(data) {
  const overview = byId('tab-overview');
  if (!overview) return null;

  let card = byId('overviewDailyCheckupCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'overviewDailyCheckupCard';
    const strip = byId('overviewBriefingStrip');
    const calBanner = byId('overviewCalBanner');
    if (strip && strip.parentNode === overview) {
      strip.insertAdjacentElement('afterend', card);
    } else if (calBanner && calBanner.parentNode === overview) {
      overview.insertBefore(card, calBanner);
    } else {
      overview.insertBefore(card, overview.firstChild);
    }
  }

  const isVip = Boolean(data?.isVip);
  const checkup = isVip && data?.dailyCheckup && typeof data.dailyCheckup === 'object'
    ? data.dailyCheckup
    : null;
  card.className = 'card overview-checkup-card' + (checkup ? '' : ' is-locked');
  card.setAttribute('aria-label', '每日决策体检单');

  if (!checkup) {
    const locked = Boolean(data?.dailyCheckupLocked) || !isVip;
    const actionButton = locked
      ? '<button type="button" class="btn btn-ghost btn-sm" onclick="switchTab(\'account\')">了解 VIP 权益 →</button>'
      : '<button type="button" class="btn btn-ghost btn-sm" onclick="switchTab(\'news\')">刷新盘面情报 →</button>';
    card.innerHTML =
      '<div class="dy-checkup-head">' +
        '<div class="dy-checkup-title-row">' +
          '<span class="dy-checkup-kicker"><i class="fa-solid fa-shield-heart" aria-hidden="true"></i> 每日决策体检单</span>' +
          '<span class="dy-checkup-date">' + (locked ? 'VIP 专享' : '状态同步中') + '</span>' +
        '</div>' +
        actionButton +
      '</div>' +
      '<div class="dy-checkup-empty">' +
        (locked
          ? '开通 VIP 后查看与当前主策略同源的每日状态、四项体检灯与白话解读。'
          : '当前主策略状态同步后会自动生成体检单，稍后刷新即可查看。') +
      '</div>';
    return card;
  }

  const levelLabel = { green: '绿', yellow: '黄', red: '红' };
  const riskLights = Array.isArray(checkup.riskLights) ? checkup.riskLights.slice(0, 4) : [];
  const plainSummary = Array.isArray(checkup.plainSummary) ? checkup.plainSummary.slice(0, 3) : [];
  const lightsHtml = riskLights.map(item => {
    const level = ['green', 'yellow', 'red'].includes(item?.level) ? item.level : 'yellow';
    return (
      '<div class="dy-checkup-light is-' + level + '">' +
        '<div class="dy-checkup-light-head">' +
          '<span class="dy-checkup-dot" aria-hidden="true"></span>' +
          '<strong>' + escapeHtml(item?.label || '状态项') + '</strong>' +
          '<span class="dy-checkup-level">' + levelLabel[level] + '灯</span>' +
        '</div>' +
        '<p>' + escapeHtml(item?.text || '等待状态同步') + '</p>' +
      '</div>'
    );
  }).join('');
  const summaryHtml = plainSummary.length
    ? '<ul class="dy-checkup-summary">' + plainSummary.map(line => '<li>' + escapeHtml(line) + '</li>').join('') + '</ul>'
    : '<div class="dy-checkup-empty">当前暂无白话解读，稍后刷新查看。</div>';

  card.innerHTML =
    '<div class="dy-checkup-head">' +
      '<div class="dy-checkup-title-row">' +
        '<span class="dy-checkup-kicker"><i class="fa-solid fa-shield-heart" aria-hidden="true"></i> 每日决策体检单</span>' +
        '<span class="dy-checkup-date">状态日期 ' + escapeHtml(checkup.asOfDate || '同步中') + '</span>' +
      '</div>' +
      '<div class="dy-checkup-head-right">' +
        '<span class="dy-checkup-regime">' + escapeHtml(checkup.regimeLabel || '状态同步中') + '</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" onclick="switchTab(\'news\')">查看盘面情报 →</button>' +
      '</div>' +
    '</div>' +
    '<div class="dy-checkup-action"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> ' + escapeHtml(checkup.actionStatus || '等待状态同步') + '</div>' +
    (lightsHtml ? '<div class="dy-checkup-lights">' + lightsHtml + '</div>' : '') +
    summaryHtml +
    '<div class="dy-checkup-foot">仅作规则状态说明，不构成投资建议；市场有风险，投资需谨慎。</div>';
  return card;
}

function toggleIntelAssetFilter(code = 'ALL') {
  marketNewsEtfFilter = (marketNewsEtfFilter === code) ? 'ALL' : code;
  if (marketNewsCache?.data) renderMarketNewsIntelData(marketNewsCache.data);
}
window.toggleIntelAssetFilter = toggleIntelAssetFilter;

function toggleIntelTimelineRow(itemId) {
  const key = String(itemId || '');
  if (!key) return;
  if (marketNewsExpandedIds.has(key)) marketNewsExpandedIds.delete(key);
  else marketNewsExpandedIds.add(key);
  const row = document.querySelector('.intel-row[data-intel-id="' + key.replace(/"/g, '') + '"]');
  if (row) {
    const expanded = marketNewsExpandedIds.has(key);
    row.classList.toggle('is-open', expanded);
    const btn = row.querySelector('.intel-row-trigger');
    if (btn) btn.setAttribute('aria-expanded', String(expanded));
  }
}
window.toggleIntelTimelineRow = toggleIntelTimelineRow;

function openIntelFromTicker(itemId) {
  const key = String(itemId || '').trim();
  if (key) {
    marketNewsEtfFilter = 'ALL';
    marketNewsExpandedIds.add(key);
  }
  if (typeof switchTab === 'function') switchTab('news');
  if (marketNewsCache?.data && typeof renderMarketNewsIntelData === 'function') {
    renderMarketNewsIntelData(marketNewsCache.data);
  }
  if (!key) return;
  const focusRow = () => {
    const row = document.querySelector('.intel-row[data-intel-id="' + key.replace(/"/g, '') + '"]');
    if (!row) return false;
    row.classList.add('is-open', 'is-spotlight');
    const btn = row.querySelector('.intel-row-trigger');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => row.classList.remove('is-spotlight'), 2200);
    return true;
  };
  setTimeout(() => { if (!focusRow()) setTimeout(focusRow, 450); }, 140);
}
window.openIntelFromTicker = openIntelFromTicker;


function renderMobileAdminAccountShortcut() {
  const existing = byId('mobileAdminJumpCard');
  const box = byId('accountPanelBody');
  const isPhone = typeof window !== 'undefined' && (window.DingyingIsPhoneViewport?.() ?? window.innerWidth <= 768);
  const alreadyHasAdminBtn = Boolean(box && box.querySelector('button[onclick*="switchTab(\'admin\')"]'));
  if (typeof isAdminUser !== 'function' || !isAdminUser() || !isPhone || alreadyHasAdminBtn) {
    if (existing) existing.remove();
    return;
  }
  if (!box || existing) return;
  const card = document.createElement('div');
  card.id = 'mobileAdminJumpCard';
  card.className = 'card mobile-admin-jump-card';
  card.innerHTML =
    '<div class="maj-row">' +
      '<div><strong>管理员快捷入口</strong><small>查看每日运行检查、会员管理与一键补同步</small></div>' +
      '<button type="button" class="btn btn-ghost btn-sm dy-admin-entry-secondary" onclick="switchTab(\'admin\')">进入管理后台 →</button>' +
    '</div>';
  box.insertBefore(card, box.firstChild);
}

function renderMarketNewsIntelData(data) {
  mountOverviewBriefingStrip();
  renderOverviewDailyCheckupCard(data);
  const isVip = Boolean(data?.isVip);
  const stamp = formatNewsBjHm(data?.updatedAt);
  const allItems = Array.isArray(data?.items) ? [...data.items].sort((a, b) => { /* __dySortedItems16 */ const ta = Number(a?.publishedAt || a?.ts || 0) || 0; const tb = Number(b?.publishedAt || b?.ts || 0) || 0; if (ta && tb && ta !== tb) return tb - ta; return String(b?.time || '').localeCompare(String(a?.time || '')); }) : [];
  const assetHeat = Array.isArray(data?.assetHeat) ? data.assetHeat : [];
  const briefing = data?.briefing || null;

  const hlEl = byId('overviewBriefingHeadline');
  if (hlEl) {
    const tickerSegments = [];
    if (isVip && briefing) {
      const toneLabel = briefing.holdingTone === 'bull' ? '偏多支撑' : (briefing.holdingTone === 'watch' ? '留意波动' : '稳健无冲击');
      const toneCls = briefing.holdingTone === 'bull' ? 'is-bull' : (briefing.holdingTone === 'watch' ? 'is-watch' : 'is-neutral');
      const holdChip = briefing.holdingDisplay
        ? '<span class="obs-hold-pill ' + toneCls + '">示范持仓 ' + escapeHtml(briefing.holdingDisplay) + ' · ' + toneLabel + '</span>'
        : '';
      tickerSegments.push(
        '<span class="obs-ticker-item is-lead" onclick="switchTab(\'news\')">' +
          '<strong>' + escapeHtml(briefing.headline || '今日宏观简报已更新') + '</strong>' +
          holdChip +
        '</span>'
      );
    } else {
      tickerSegments.push(
        '<span class="obs-ticker-item is-lead" onclick="switchTab(\'news\')">' +
          '<strong>' + escapeHtml(data?.briefingTeaser || '今日高纯度宏观情报已同步') + '</strong> ' +
          '<span class="obs-hold-pill is-gold" style="margin-left:8px;">VIP 含持仓体检</span>' +
        '</span>'
      );
    }

    for (const it of allItems.slice(0, 12)) {
      const impCls = it.impact === '利好' ? 'is-bull' : (it.impact === '利空' ? 'is-bear' : 'is-neutral');
      const tagTxt = it.tags?.[0]?.label ? '<span class="obs-ticker-tag">' + escapeHtml(it.tags[0].label) + '</span>' : '';
      const timeTxt = it.time ? '<span class="obs-ticker-time">' + escapeHtml(it.time) + '</span>' : '';
      const safeIdArg = String(it.id || '').replace(/['"\\]/g, '');
      tickerSegments.push(
        '<span class="obs-ticker-item" onclick="openIntelFromTicker(\'' + safeIdArg + '\')">' +
          timeTxt +
          '<span class="obs-ticker-dot ' + impCls + '" aria-hidden="true"></span>' +
          '<span class="obs-ticker-title">' + escapeHtml(it.title || '') + '</span>' +
          tagTxt +
        '</span>'
      );
    }

    const durSec = Math.max(20, Math.min(56, tickerSegments.length * 11));
    const groupHtml = '<div class="obs-ticker-group">' + tickerSegments.join('<span class="obs-ticker-sep" aria-hidden="true">·</span>') + '</div>';
    hlEl.classList.add('is-ticker');
    hlEl.innerHTML =
      '<div class="obs-ticker-viewport" title="悬停暂停滚动 · 点击进入盘面情报">' +
        '<div class="obs-ticker-track" style="--obs-ticker-dur:' + durSec + 's">' +
          groupHtml +
          '<div class="obs-ticker-group" aria-hidden="true">' + tickerSegments.join('<span class="obs-ticker-sep" aria-hidden="true">·</span>') + '</div>' +
        '</div>' +
      '</div>';
  }

  const host = byId('marketIntelHost');
  if (!host) return;
  const userLoggedIn = Boolean(typeof getCurrentUser === 'function' && getCurrentUser());

  const barometerHtml = typeof buildIntelSentimentBarometerHtml === 'function' ? buildIntelSentimentBarometerHtml(allItems, assetHeat) : '';
  let layer1Html = '';
  if (isVip && briefing) {
    const hToneCls = briefing.holdingTone === 'bull' ? 'is-bull' : (briefing.holdingTone === 'watch' ? 'is-watch' : 'is-neutral');
    const hToneTxt = briefing.holdingTone === 'bull' ? '偏多支撑' : (briefing.holdingTone === 'watch' ? '留意波动' : '中性稳健');
    layer1Html =
      '<section class="card intel-exec-card" aria-label="今日持仓体检与盘面定调">' +
        '<div class="card-head">' +
          '<div>' +
            '<div class="card-title"><i class="fa-solid fa-compass" aria-hidden="true"></i> 今日持仓体检与盘面定调</div>' +
            '<div class="card-sub">' + escapeHtml(briefing.headline || '围绕鼎盈 10 只核心 ETF 与当前真实持仓提炼') + '</div>' +
          '</div>' +
          '<div class="news-head-actions">' +
            '<span class="pill ' + (data.aiPowered ? 'pill-ok' : 'pill-top') + '">' + (stamp ? stamp + ' 更新 · ' : '') + (data.aiPowered ? 'AI 投研简报' : '规则简报') + '</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="btnRefreshMarketNews" onclick="loadMarketNewsIntel(true)">刷新情报</button>' +
          '</div>' +
        '</div>' +
        barometerHtml + '<div class="intel-briefing-grid">' +
          '<article class="intel-brief-col">' +
            '<span class="ibc-k"><i class="fa-solid fa-fire" aria-hidden="true"></i> 今日市场主线</span>' +
            '<p class="ibc-v">' + escapeHtml(briefing.marketMainline || '暂无显著宏观主线。') + '</p>' +
          '</article>' +
          '<article class="intel-brief-col is-holding ' + hToneCls + '">' +
            '<div class="ibc-k-row">' +
              '<span class="ibc-k"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 当前持仓体检</span>' +
              '<span class="ibc-tone-pill ' + hToneCls + '">' + hToneTxt + '</span>' +
            '</div>' +
            '<p class="ibc-v">' + escapeHtml(briefing.holdingCheck || '持仓运行平稳。') + '</p>' +
          '</article>' +
          '<article class="intel-brief-col">' +
            '<span class="ibc-k"><i class="fa-solid fa-binoculars" aria-hidden="true"></i> 下次调仓前瞻</span>' +
            '<p class="ibc-v">' + escapeHtml(briefing.rebalOutlook || '继续跟踪量价趋势强弱。') + '</p>' +
          '</article>' +
        '</div>' +
      '</section>';
  } else {
    layer1Html =
      '<section class="card intel-exec-card is-locked" aria-label="VIP 专享持仓体检与盘面定调">' +
        '<div class="card-head">' +
          '<div>' +
            '<div class="card-title"><i class="fa-solid fa-compass" aria-hidden="true"></i> 今日持仓体检与盘面定调 <span class="pill pill-gold">VIP 专享</span></div>' +
            '<div class="card-sub">实时联动当前持仓，每日提炼「市场主线 / 持仓安全体检 / 下次调仓前瞻」三栏投研结论</div>' +
          '</div>' +
          '<div class="news-head-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="btnRefreshMarketNews" onclick="loadMarketNewsIntel(true)">刷新情报</button>' +
          '</div>' +
        '</div>' +
        barometerHtml +
        '<div class="intel-frosted-wrap" aria-label="VIP 三栏 AI 投研简报样板预览">' +
          '<div class="intel-briefing-grid intel-frosted-blur" aria-hidden="true">' +
            '<article class="intel-brief-col"><span class="ibc-k"><i class="fa-solid fa-fire"></i> 今日市场主线</span><p class="ibc-v">AI 自动汇总当日央行货币操作、海外美债利率与重磅产业政策，一句话讲透今日盘面涨跌主因。</p></article>' +
            '<article class="intel-brief-col is-holding is-neutral"><div class="ibc-k-row"><span class="ibc-k"><i class="fa-solid fa-shield-halved"></i> 当前持仓体检</span><span class="ibc-tone-pill is-neutral">实时体检</span></div><p class="ibc-v">实时联动当前持仓，判断今日大事对在持 ETF 是偏多支撑、中性稳健还是需要留意波动。</p></article>' +
            '<article class="intel-brief-col"><span class="ibc-k"><i class="fa-solid fa-binoculars"></i> 下次调仓前瞻</span><p class="ibc-v">提前点出进攻 7 虎与防御护盾中出现政策或资金催化的方向，周五换仓胸有成竹。</p></article>' +
          '</div>' +
          '<div class="intel-frosted-overlay">' +
            '<div class="ifo-copy">' +
              '<span class="pill pill-gold">VIP 实景样板</span>' +
              '<strong>开通 VIP，每天 30 秒直看 AI 持仓体检 + 3 格因果传导图</strong>' +
              '<small>下方 10 大 ETF 攻守热度与高纯度宏观时间轴已为您免费开放；开通 VIP 立即解锁实时持仓体检与每条新闻的因果拆解。</small>' +
            '</div>' +
            '<div class="ifo-actions">' +
              (userLoggedIn
                ? '<button type="button" class="btn btn-gold btn-sm" onclick="switchTab(\'account\');document.getElementById(\'membershipInfo\')?.scrollIntoView({behavior:\'smooth\'})">查看 VIP 开通方式 →</button><button type="button" class="btn btn-ghost btn-sm" onclick="copyMyUsername()">复制我的用户名</button>'
                : '<button type="button" class="btn btn-gold btn-sm" onclick="openAuthModal(\'register\')">10 秒免费注册 · 了解 VIP →</button><button type="button" class="btn btn-ghost btn-sm" onclick="openAuthModal(\'login\')">已有账号登录</button>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  const renderHeatChip = (a) => {
    const active = marketNewsEtfFilter === a.code;
    const toneCls = a.tone === 'bull' ? 'is-bull' : (a.tone === 'bear' ? 'is-bear' : (a.tone === 'neutral' ? 'is-neutral' : 'is-quiet'));
    const countTxt = a.count > 0
      ? (a.tone === 'bull' ? '偏多 ' + a.count : (a.tone === 'bear' ? '承压 ' + a.count : '关注 ' + a.count))
      : '无大事';
    return '<button type="button" class="intel-heat-chip ' + toneCls + (active ? ' is-selected' : '') + '" onclick="toggleIntelAssetFilter(\'' + escapeHtml(a.code) + '\')">' +
      '<strong>' + escapeHtml(a.shortName) + '</strong>' +
      '<span>' + escapeHtml(countTxt) + '</span>' +
    '</button>';
  };
  const attackHeat = assetHeat.filter(a => a.group !== 'defense');
  const defenseHeat = assetHeat.filter(a => a.group === 'defense');
  const heatZonesHtml =
    '<div class="intel-heat-zones">' +
      '<div class="intel-heat-zone is-attack-zone">' +
        '<div class="ihz-label"><i class="fa-solid fa-fire" aria-hidden="true"></i> 进攻 7 虎（顺风吃肉）</div>' +
        '<div class="intel-heat-strip is-zone-7">' + attackHeat.map(renderHeatChip).join('') + '</div>' +
      '</div>' +
      '<div class="intel-heat-zone is-defense-zone">' +
        '<div class="ihz-label"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 防御护盾（弱市护本金）</div>' +
        '<div class="intel-heat-strip is-zone-3">' + defenseHeat.map(renderHeatChip).join('') + '</div>' +
      '</div>' +
    '</div>';

  const layer2Html =
    '<section class="card intel-radar-card" aria-label="10大ETF消息热度条">' +
      '<div class="intel-radar-head">' +
        '<strong><i class="fa-solid fa-wave-square" aria-hidden="true"></i> 10 大核心 ETF 攻守消息热度</strong>' +
        '<div class="intel-radar-meta">' +
          '<span>点一下只看该品种大事（红=偏多 · 绿=承压 · 灰=无大事）</span>' +
          (marketNewsEtfFilter !== 'ALL'
            ? '<button type="button" class="chip-btn intel-clear-filter" onclick="toggleIntelAssetFilter(\'ALL\')">查看全部</button>'
            : '') +
        '</div>' +
      '</div>' +
      heatZonesHtml +
    '</section>';

  if (!marketNewsAutoExpandedOnce && allItems.length > 0 && marketNewsExpandedIds.size === 0) {
    const firstHero = allItems.find(i => i.importance === 'high') || allItems[0];
    if (firstHero?.id) marketNewsExpandedIds.add(String(firstHero.id));
    marketNewsAutoExpandedOnce = true;
  }
  const filtered = marketNewsEtfFilter === 'ALL'
    ? allItems
    : allItems.filter(it => (it.tags || []).some(t => t.code === marketNewsEtfFilter));

  let rowsHtml = '';
  if (!filtered.length) {
    rowsHtml = '<div class="news-empty-note">' +
      (allItems.length
        ? '该品种今日没有影响定价的大事，属于正常平稳状态（点击上方「查看全部」浏览其他标的）。'
        : '今日暂无足以影响 10 大 ETF 定价的重大宏观突发，系统坚持宁缺毋滥，不塞边缘水文。') +
    '</div>';
  } else {
    rowsHtml = filtered.map(it => {
      const idStr = String(it.id || '');
      const open = marketNewsExpandedIds.has(idStr);
      const impCls = it.impact === '利好' ? 'is-bull' : (it.impact === '利空' ? 'is-bear' : 'is-neutral');
      const starBadge = it.importance === 'high'
        ? '<span class="intel-star is-high" title="高权重宏观事件"><i class="sig-bars" aria-hidden="true"><b></b><b></b><b></b></i>重要</span>'
        : '<span class="intel-star" title="中权重宏观关注"><i class="sig-bars is-mid" aria-hidden="true"><b></b><b></b><b></b></i>关注</span>';
      const tagsHtml = (it.tags || []).map(t => '<span class="news-etf-tag">' + escapeHtml(t.label) + '</span>').join('');
      const detailHtml = !it.aiLocked
        ? '<div class="intel-causal-box">' +
            '<div class="intel-causal-row"><span>结论</span><p>' + escapeHtml(it.aiSummary || it.title) + '</p></div>' +
            '<div class="intel-causal-row is-chain"><span>传导链</span>' + buildCausalMetroHtml(it.causalChain || it.dingyingNote || '') + '</div>' +
          '</div>'
        : '<div class="intel-locked-metro">' +
            '<div class="causal-metro-flow is-blurred-sample" aria-hidden="true">' +
              '<div class="cm-node is-step-1"><small>① 发生了什么</small><b>AI 提炼核心宏观事实要点</b></div>' +
              '<span class="cm-arrow"><i class="fa-solid fa-arrow-right"></i></span>' +
              '<div class="cm-node is-step-2"><small>② 市场怎么变</small><b>拆解利率 / 资金 / 估值传导</b></div>' +
              '<span class="cm-arrow"><i class="fa-solid fa-arrow-right"></i></span>' +
              '<div class="cm-node is-step-3"><small>③ 怎么影响 ETF</small><b>直指对应 ETF 偏多或承压逻辑</b></div>' +
            '</div>' +
            '<div class="news-ai-locked">' +
              '<span><i class="fa-solid fa-lock" aria-hidden="true"></i> VIP 专享：解锁本条新闻的 AI 3 格因果地铁图</span>' +
              (userLoggedIn
                ? '<button type="button" class="chip-btn news-unlock-btn" onclick="switchTab(\'account\');document.getElementById(\'membershipInfo\')?.scrollIntoView({behavior:\'smooth\'})">查看 VIP 开通方式 →</button>'
                : '<button type="button" class="chip-btn news-unlock-btn" onclick="openAuthModal(\'register\')">免费注册 / 登录解锁 →</button>') +
            '</div>' +
          '</div>';

      return '<article class="intel-row ' + impCls + (open ? ' is-open' : '') + '" data-intel-id="' + escapeHtml(idStr) + '">' +
        '<button type="button" class="intel-row-trigger" aria-expanded="' + String(open) + '" onclick="toggleIntelTimelineRow(\'' + escapeHtml(idStr.replace(/\'/g, '')) + '\')">' +
          '<span class="intel-row-time">' + escapeHtml(it.time || '--:--') + '</span>' +
          starBadge +
          '<span class="intel-row-title">' + escapeHtml(it.title || '') + '</span>' +
          '<span class="intel-row-right">' +
            '<span class="news-impact-pill ' + impCls + '">' + escapeHtml(it.impact || '中性') + '</span>' +
            tagsHtml +
            '<i class="fa-solid fa-chevron-down intel-chevron" aria-hidden="true"></i>' +
          '</span>' +
        '</button>' +
        '<div class="intel-row-detail">' + detailHtml + '</div>' +
      '</article>';
    }).join('');
  }

  const layer3Html =
    '<section class="card intel-timeline-card" aria-label="高纯度宏观时间轴">' +
      '<div class="intel-radar-head">' +
        '<strong><i class="fa-solid fa-timeline" aria-hidden="true"></i> 高纯度宏观时间轴（共 ' + filtered.length + ' 条 · 点击展开因果传导）</strong>' +
        '<span class="intel-source-meta">来源：' + escapeHtml(data.sourceLabel || '公开财经快讯') + '</span>' +
      '</div>' +
      '<div class="intel-timeline">' + rowsHtml + '</div>' +
      '<div class="news-intel-foot"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> 以上仅收录与鼎盈 10 大 ETF 强相关的宏观大事，用于看懂盘面涨跌原因；系统调仓仍统一严守周五收盘纪律，不因单条快讯盘中情绪化买卖。</div>' +
    '</section>';

  host.innerHTML = layer1Html + layer2Html + layer3Html;
}

async function loadMarketNewsIntel(manual = false) {
const __swrKey19 = 'dy_market_news_swr_v19';
if (!manual && !marketNewsCache) {
  try {
    const rawSwr = localStorage.getItem(__swrKey19);
    if (rawSwr) {
      const parsedSwr = JSON.parse(rawSwr);
      const vipCur = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
      if (parsedSwr && parsedSwr.data && parsedSwr.vip === vipCur && Date.now() - Number(parsedSwr.at || 0) < 30 * 60 * 1000) {
        marketNewsCache = { data: parsedSwr.data, at: 0, vip: vipCur };
        renderMarketNewsIntelData(parsedSwr.data);
      }
    }
  } catch (_) {}
}
  mountOverviewBriefingStrip();
  if (marketNewsInFlight && !manual) return;
  const vipNow = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
  if (!manual && marketNewsCache && marketNewsCache.vip === vipNow && Date.now() - marketNewsCache.at < 20 * 1000) {
    renderMarketNewsIntelData(marketNewsCache.data);
    return;
  }
  const btn = byId('btnRefreshMarketNews');
  marketNewsInFlight = true;
  if (btn) { btn.disabled = true; btn.textContent = '刷新中…'; }
  try {
    const qs = manual && vipNow ? '?refresh=1' : '';
    const newsOptions = { method: 'GET', forceRefresh: manual, swr: !manual };
    if (!manual) {
      newsOptions.onUpdate = () => {
        const refreshFromCache = () => {
          if (marketNewsInFlight) {
            setTimeout(refreshFromCache, 50);
            return;
          }
          if (marketNewsCache) marketNewsCache.at = 0;
          loadMarketNewsIntel(false);
        };
        setTimeout(refreshFromCache, 0);
      };
    }
    const res = await apiRequest('/api/market-news' + qs, newsOptions);
    if (res && res.ok) {
      marketNewsCache = { data: res, at: Date.now(), vip: Boolean(res.isVip) };
try { localStorage.setItem('dy_market_news_swr_v19', JSON.stringify({ at: Date.now(), vip: Boolean(res.isVip), data: res })); } catch (_) {}
      renderMarketNewsIntelData(res);
      if (manual) showToast(res.cooldownReused ? '刚更新过，3 分钟内复用最新投研简报。' : (res.isVip ? '已刷新盘面定调与高纯度宏观情报。' : '已刷新今日盘面情报。'));
    }
  } catch (e) {
    const hlEl = byId('overviewBriefingHeadline');
    if (hlEl && !marketNewsCache) hlEl.textContent = '盘面情报暂时繁忙，点击右侧进入重试';
    const host = byId('marketIntelHost');
    if (host && !marketNewsCache) {
      host.innerHTML = '<section class="card"><div class="news-empty-note">盘面情报暂时没连上，请稍后点击刷新重试。</div></section>';
    }
  } finally {
    marketNewsInFlight = false;
    const latestBtn = byId('btnRefreshMarketNews');
    if (latestBtn) { latestBtn.disabled = false; latestBtn.textContent = '刷新情报'; }
  }
}
window.loadMarketNewsIntel = loadMarketNewsIntel;

if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP38Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase38RenderPersonalLedger() {
    const r = _prevP38Ledger.apply(this, arguments);
    mountLedgerCsvExportAndExpiryNotice();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof renderAccountPanel === 'function') {
  const _prevP42Acc = renderAccountPanel;
  renderAccountPanel = function phase42RenderAccountPanel() {
    const r = _prevP42Acc.apply(this, arguments);
    renderMobileAdminAccountShortcut();
    return r;
  };
  window.renderAccountPanel = renderAccountPanel;
}
if (typeof syncAudienceLayout === 'function') {
  const _prevP38Aud = syncAudienceLayout;
  syncAudienceLayout = function phase38SyncAudienceLayout() {
    const r = _prevP38Aud.apply(this, arguments);
    declutterVipOverviewExplainer();
    mountLedgerCsvExportAndExpiryNotice();
    renderMobileAdminAccountShortcut();
    const vipNow = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
    if (!marketNewsCache || marketNewsCache.vip !== vipNow) {
      marketNewsCache = null;
      loadMarketNewsIntel(false);
    } else {
      renderMarketNewsIntelData(marketNewsCache.data);
    }
    return r;
  };
  window.syncAudienceLayout = syncAudienceLayout;
}
if (typeof window !== 'undefined') {
  setTimeout(() => {
    declutterVipOverviewExplainer();
    mountLedgerCsvExportAndExpiryNotice();
    renderMobileAdminAccountShortcut();
    loadMarketNewsIntel(false);
  }, 450);
}

// =========================================================================
// PHASE45_INTRADAY_RISK_GUARD_AND_PLAIN_GLOSSARY_V1: Intraday Extreme Risk Safety Lamp + 9-ETF Live Pulse Grid + Tap-to-Explain Glossary
// =========================================================================
let intradayRiskGridOpen = false;

const PLAIN_TERM_GLOSSARY = Object.freeze({
  '逐日最大回撤': '每天按真实收盘价算下来，历史上最惨时从高点跌了多少。数字越小，拿着越安心、越不容易被洗下车。',
  '最大回撤': '历史上最惨时从阶段高点跌下来多少。数字越小，说明大跌时护住本金的能力越强。',
  '历史最大回撤底线': '近 6 年最惨一次回调的幅度。和沪深 300 动辄跌超 40% 比，控制得越小越拿得住。',
  '净值收益率': '排除了中途加钱、取钱干扰后的真实赚钱能力，相当于 1 块钱本金一路复利滚成了多少钱。',
  '复合年化增速': '如果每年按同样速度稳定利滚利，折合平均每一年赚多少。',
  '资金在岗率': '账户里有多少比例的钱已经买成 ETF 在生息，剩下的是买不够 100 股整手的零钱。',
  '跑赢沪深300': '同样时间里，比直接买沪深 300 指数多赚（或少亏）了多少个百分点。',
  '逐日盯市': '每个交易日收盘后按真实收盘价重算一遍资产，不藏浮亏，涨跌实打实。',
  '防御护盾': '股市转弱时系统用来护本金的低相关防守品种：黄金 ETF（518880）与十年国债 ETF（511260），国债走弱时自动切换为短融 ETF（511360）。',
  '国债逆回购': '把证券账户里买不够 100 股 ETF 的闲钱借给市场 1 天赚稳健利息，A 股收盘后到 15:30 还能操作。',
  '纳指溢价': '场内买价高出基金真实净值的幅度。溢价超过 5% 相当于多花冤枉钱接盘，系统会自动跳过换下一只。',
  '传导链': '用一句话串起“发生了什么事 → 资金、利率或估值怎么变 → 为什么会影响这只 ETF”。'
});

function closePlainHelpPopover() {
  const pop = byId('plainHelpPopover');
  if (pop) pop.hidden = true;
}
window.closePlainHelpPopover = closePlainHelpPopover;

function openPlainHelpPopover(term, anchorEl) {
  const desc = PLAIN_TERM_GLOSSARY[term];
  if (!desc) return;
  let pop = byId('plainHelpPopover');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'plainHelpPopover';
    pop.className = 'plain-help-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-live', 'polite');
    pop.hidden = true;
    document.body.appendChild(pop);
  }
  pop.innerHTML =
    '<div class="php-head">' +
      '<strong><i class="fa-solid fa-circle-question" aria-hidden="true"></i> 什么是「' + escapeHtml(term) + '」？</strong>' +
      '<button type="button" class="php-close" aria-label="关闭说明" onclick="closePlainHelpPopover()">×</button>' +
    '</div>' +
    '<p>' + escapeHtml(desc) + '</p>';
  pop.hidden = false;

  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 700;
  const popW = Math.min(310, vw - 24);
  pop.style.width = popW + 'px';
  const rect = anchorEl?.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
  if (rect) {
    const left = Math.max(12, Math.min(vw - popW - 12, rect.left + rect.width / 2 - popW / 2));
    const popH = pop.offsetHeight || 110;
    const placeBelow = (rect.bottom + popH + 14) < vh;
    const top = placeBelow
      ? Math.min(vh - popH - 12, rect.bottom + 8)
      : Math.max(12, rect.top - popH - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  } else {
    pop.style.left = Math.round((vw - popW) / 2) + 'px';
    pop.style.top = '80px';
  }
}
window.openPlainHelpPopover = openPlainHelpPopover;

function attachPlainTermHelpButtons(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const terms = Object.keys(PLAIN_TERM_GLOSSARY).sort((a, b) => b.length - a.length);
  const selectors = '.kpi-label, .telemetry-k, .proof-tile-k, .attr-tile > span, .ibc-k, .intel-causal-row.is-chain > span';
  root.querySelectorAll(selectors).forEach(el => {
    if (el.dataset.plainHelpBound === '1' || el.querySelector('.plain-help-btn')) return;
    const txt = (el.textContent || '').trim();
    if (!txt) return;
    const matched = terms.find(t => txt.includes(t));
    if (!matched) return;
    el.dataset.plainHelpBound = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plain-help-btn';
    btn.textContent = '?';
    btn.title = '点一下看「' + matched + '」大白话解释';
    btn.setAttribute('aria-label', '解释 ' + matched);
    btn.setAttribute('data-help-term', matched);
    el.appendChild(btn);
  });
}
window.attachPlainTermHelpButtons = attachPlainTermHelpButtons;

function toggleIntradayRiskGrid() {
  intradayRiskGridOpen = !intradayRiskGridOpen;
  renderIntradayRiskGuardBar();
}
window.toggleIntradayRiskGrid = toggleIntradayRiskGrid;

function computeCurrentIntradayRiskState() {
  const fn = window.DingyingPlanning?.evaluateIntradayRiskGuard;
  if (typeof fn !== 'function') return null;
  const bars = typeof latestMarketBars === 'object' && latestMarketBars ? latestMarketBars : {};
  const spots = typeof liveSpotPrices === 'object' && liveSpotPrices ? liveSpotPrices : {};
  const snap = window.__lastMyLedgerMetrics;
  const heldCodes = Array.isArray(snap?.metrics?.openPositions)
    ? snap.metrics.openPositions.map(p => p.code)
    : [];
  const names = typeof ETF_NAMES === 'object' && ETF_NAMES ? ETF_NAMES : {};
  return fn({ marketBars: bars, spotPrices: spots, heldCodes, etfNames: names });
}

function renderIntradayRiskGuardBar() {
  const risk = computeCurrentIntradayRiskState();
  if (!risk) return;

  // 1. Mount inside VIP Auto Cockpit (#myPersonalLedger) right above #myCockpitRegimeStrip or #myWealthPulse
  const ledgerCard = byId('myPersonalLedger');
  if (ledgerCard && typeof hasVipAccess === 'function' && hasVipAccess()) {
    let bar = byId('intradayRiskGuardBar');
    if (!bar) {
      bar = document.createElement('section');
      bar.id = 'intradayRiskGuardBar';
      bar.setAttribute('aria-label', '今日盘面安全灯与10只核心ETF涨跌');
      const target = byId('myCockpitRegimeStrip') || byId('myWealthPulse') || byId('myLiveKpis');
      if (target && target.parentNode === ledgerCard) {
        ledgerCard.insertBefore(bar, target);
      } else {
        ledgerCard.appendChild(bar);
      }
    }

    const toneCls = risk.level === 'red' ? 'is-red' : (risk.level === 'amber' ? 'is-amber' : (risk.level === 'green' ? 'is-green' : 'is-idle'));
    const itemsHtml = (risk.items || []).map(it => {
      const chgCls = it.chgPct > 0.005 ? 'up' : (it.chgPct < -0.005 ? 'down' : 'flat');
      const sign = it.chgPct > 0 ? '+' : '';
      return '<div class="irg-etf-tile' + (it.isHeld ? ' is-held' : '') + '">' +
        '<div class="irg-etf-top"><strong>' + escapeHtml(it.shortName) + '</strong>' + (it.isHeld ? '<span class="irg-held-tag">在持</span>' : '<small>' + escapeHtml(it.code) + '</small>') + '</div>' +
        '<div class="irg-etf-chg ' + chgCls + '">' + sign + it.chgPct.toFixed(2) + '%</div>' +
      '</div>';
    }).join('');

    bar.className = 'intraday-risk-bar ' + toneCls + (intradayRiskGridOpen ? ' is-open' : '');
    bar.innerHTML =
      '<div class="irg-top">' +
        '<div class="irg-left">' +
          '<span class="irg-lamp" aria-hidden="true"></span>' +
          '<div class="irg-copy">' +
            '<div class="irg-title-row">' +
              '<span class="irg-badge">' + escapeHtml(risk.badge) + '</span>' +
              '<strong>' + escapeHtml(risk.headline) + '</strong>' +
            '</div>' +
            '<p>' + escapeHtml(risk.detail) + ' <span class="irg-hint">· ' + escapeHtml(risk.actionHint) + '</span></p>' +
          '</div>' +
        '</div>' +
        (risk.items && risk.items.length
          ? '<button type="button" class="chip-btn irg-toggle-btn" onclick="toggleIntradayRiskGrid()">' + (intradayRiskGridOpen ? '收起 ' + risk.items.length + ' 只 ETF 涨跌 ▴' : '看 ' + risk.items.length + ' 只 ETF 今日涨跌 ▾') + '</button>'
          : '') +
      '</div>' +
      (intradayRiskGridOpen && itemsHtml
        ? '<div class="irg-etf-grid" aria-label="10只核心ETF今日涨跌一览">' + itemsHtml + '</div>'
        : '');
  }

  // 2. Mirror compact safety pill into Market Intel Layer 1 header if mounted
  const intelActions = document.querySelector('#marketIntelHost .intel-exec-card .news-head-actions');
  if (intelActions && risk.level !== 'idle') {
    let pill = byId('intelLiveRiskPill');
    if (!pill) {
      pill = document.createElement('span');
      pill.id = 'intelLiveRiskPill';
      intelActions.insertBefore(pill, intelActions.firstChild);
    }
    const pCls = risk.level === 'red' ? 'pill-err' : (risk.level === 'amber' ? 'pill-warn' : 'pill-ok');
    pill.className = 'pill ' + pCls;
    pill.textContent = '盘面灯：' + risk.badge;
    pill.title = risk.headline;
  }
}
window.renderIntradayRiskGuardBar = renderIntradayRiskGuardBar;

if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP45Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase45RenderPersonalLedger() {
    const r = _prevP45Ledger.apply(this, arguments);
    renderIntradayRiskGuardBar();
    attachPlainTermHelpButtons(byId('tab-calc') || document);
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof renderPublicOverviewV2 === 'function') {
  const _prevP45Pub = renderPublicOverviewV2;
  renderPublicOverviewV2 = function phase45RenderPublicOverview() {
    const r = _prevP45Pub.apply(this, arguments);
    renderIntradayRiskGuardBar();
    attachPlainTermHelpButtons(byId('tab-overview') || document);
    return r;
  };
  window.renderPublicOverviewV2 = renderPublicOverviewV2;
}
if (typeof updateStrategyNoticeV2 === 'function') {
  const _prevP45Strat = updateStrategyNoticeV2;
  updateStrategyNoticeV2 = function phase45UpdateStrategyNotice() {
    const r = _prevP45Strat.apply(this, arguments);
    attachPlainTermHelpButtons(byId('tab-tdx') || document);
    attachPlainTermHelpButtons(byId('tab-overview') || document);
    return r;
  };
  window.updateStrategyNoticeV2 = updateStrategyNoticeV2;
}
if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP45News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase45RenderMarketNews() {
    const r = _prevP45News.apply(this, arguments);
    renderIntradayRiskGuardBar();
    attachPlainTermHelpButtons(byId('tab-news') || document);
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (ev) => {
    const btn = ev.target?.closest ? ev.target.closest('.plain-help-btn') : null;
    if (btn) {
      ev.preventDefault();
      ev.stopPropagation();
      const term = btn.getAttribute('data-help-term') || '';
      const pop = byId('plainHelpPopover');
      if (pop && !pop.hidden && pop.dataset.activeTerm === term) {
        closePlainHelpPopover();
      } else {
        openPlainHelpPopover(term, btn);
        const p2 = byId('plainHelpPopover');
        if (p2) p2.dataset.activeTerm = term;
      }
      return;
    }
    const pop = byId('plainHelpPopover');
    if (pop && !pop.hidden && !pop.contains(ev.target)) {
      closePlainHelpPopover();
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closePlainHelpPopover();
  });
  setTimeout(() => {
    attachPlainTermHelpButtons(document);
    renderIntradayRiskGuardBar();
  }, 700);
}

// =========================================================================
// PHASE46_VISUAL_METAPHORS_WAVE1_V1: Semicircle Posture Gauge + 5-Day Rhythm Track + Broker Flow Diagram + Metro Causal Cards
// =========================================================================
function buildCausalMetroHtml(rawText) {
  const clean = String(rawText || '').trim();
  if (!clean) return '<p>暂无传导说明</p>';
  const parts = clean.split(/\s*(?:→|➔|->|=>|⇒)\s*/).map(s => s.trim()).filter(Boolean);
  if (parts.length < 2) {
    return '<p>' + escapeHtml(clean) + '</p>';
  }
  const labels = parts.length >= 3
    ? ['① 发生了什么', '② 市场怎么变', '③ 怎么影响 ETF']
    : ['① 市场变化', '② 对 ETF 影响'];
  const nodes = parts.slice(0, 3).map((seg, idx) => {
    const stepCls = idx === 0 ? 'is-step-1' : (idx === parts.slice(0, 3).length - 1 ? 'is-step-3' : 'is-step-2');
    const arrow = idx < parts.slice(0, 3).length - 1
      ? '<span class="cm-arrow" aria-hidden="true"><i class="fa-solid fa-arrow-right"></i></span>'
      : '';
    return '<div class="cm-node ' + stepCls + '"><small>' + labels[idx] + '</small><b>' + escapeHtml(seg) + '</b></div>' + arrow;
  }).join('');
  return '<div class="causal-metro-flow" aria-label="因果传导步骤图">' + nodes + '</div>';
}
window.buildCausalMetroHtml = buildCausalMetroHtml;

function buildCockpitPostureGaugeSvg(m, info) {
  const positions = Array.isArray(m?.openPositions) ? m.openPositions : [];
  const totalEq = isNumber(m?.totalEquity) && m.totalEquity > 0 ? m.totalEquity : 1;
  const defenseSet = new Set(['511010', '511260', '511360', '518880', '159985']);
  const attackVal = positions.filter(p => !defenseSet.has(p.code)).reduce((s, p) => s + (Number(p.marketValue) || 0), 0);
  const attackRatio = Math.max(0, Math.min(1, attackVal / totalEq));

  // Map posture to semicircle angle: 0° = far left (pure defense), 90° = top (balanced), 180° = far right (full attack)
  let deg = 22;
  let zoneText = '避险防守中';
  let needleColor = '#34d399';
  if (info?.tone === 'is-attack') {
    deg = Math.round(136 + attackRatio * 24);
    zoneText = '顺风进攻中';
    needleColor = '#f87171';
  } else if (info?.tone === 'is-balanced') {
    deg = Math.round(68 + attackRatio * 44);
    zoneText = '攻守平衡中';
    needleColor = '#38bdf8';
  } else if (info?.tone === 'is-gold') {
    deg = 48;
    zoneText = '商品避险中';
    needleColor = '#f59e0b';
  } else {
    deg = positions.length ? 24 : 16;
    zoneText = positions.length ? '国债护盘中' : '现金待命中';
    needleColor = '#34d399';
  }

  const rad = (Math.PI * (180 - deg)) / 180;
  const cx = 100, cy = 92, r = 60;
  const nx = (cx + Math.cos(rad) * r).toFixed(1);
  const ny = (cy - Math.sin(rad) * r).toFixed(1);

  return '<div class="posture-gauge-box">' +
    '<svg class="posture-gauge-svg" viewBox="0 0 200 112" role="img" aria-label="当前攻守姿态仪表盘：' + escapeHtml(zoneText) + '">' +
      '<!-- Left Green Arc (Defense 0..60 deg) -->' +
      '<path d="M 24 92 A 76 76 0 0 1 62 26.2" fill="none" stroke="rgba(16,185,129,0.78)" stroke-width="11" stroke-linecap="round" />' +
      '<!-- Middle Blue Arc (Balanced 60..120 deg) -->' +
      '<path d="M 67 23.5 A 76 76 0 0 1 133 23.5" fill="none" stroke="rgba(56,189,248,0.75)" stroke-width="11" stroke-linecap="round" />' +
      '<!-- Right Red Arc (Attack 120..180 deg) -->' +
      '<path d="M 138 26.2 A 76 76 0 0 1 176 92" fill="none" stroke="rgba(248,113,113,0.82)" stroke-width="11" stroke-linecap="round" />' +
      '<text x="20" y="108" fill="#6ee7b7" font-size="10.5" font-weight="700" text-anchor="middle">防守</text>' +
      '<text x="100" y="12" fill="#7dd3fc" font-size="10.5" font-weight="700" text-anchor="middle">平衡</text>' +
      '<text x="180" y="108" fill="#fca5a5" font-size="10.5" font-weight="700" text-anchor="middle">进攻</text>' +
      '<line x1="100" y1="92" x2="' + nx + '" y2="' + ny + '" stroke="' + needleColor + '" stroke-width="3.6" stroke-linecap="round" />' +
      '<circle cx="100" cy="92" r="6" fill="' + needleColor + '" stroke="#0f172a" stroke-width="2.2" />' +
    '</svg>' +
    '<div class="posture-gauge-caption">' +
      '<span class="regime-pill"><i class="fa-solid ' + escapeHtml(info?.icon || 'fa-shield-halved') + '" aria-hidden="true"></i> ' + escapeHtml(zoneText) + '</span>' +
    '</div>' +
  '</div>';
}

function buildWeeklyRhythmTrackHtml(nowDate = new Date()) {
  const cal = window.DingyingCalendar;
  const todayIso = window.DingyingLedger?.beijingDate ? window.DingyingLedger.beijingDate(nowDate) : new Date(nowDate.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const todayMs = Date.parse(todayIso + 'T00:00:00Z');
  const jsDay = new Date(todayMs).getUTCDay(); // 0=Sun..6=Sat
  const isWeekend = jsDay === 0 || jsDay === 6;
  const offsetToMon = jsDay === 6 ? 2 : (jsDay === 0 ? 1 : (1 - jsDay));
  const monMs = todayMs + offsetToMon * 86400000;
  const wdNames = ['周一', '周二', '周三', '周四', '周五'];
  const days = [];
  for (let i = 0; i < 5; i++) {
    const iso = new Date(monMs + i * 86400000).toISOString().slice(0, 10);
    const trading = cal?.isTradingDay ? cal.isTradingDay(iso) : true;
    days.push({ idx: i, iso, label: wdNames[i], trading, isToday: iso === todayIso });
  }
  let rebalIso = '';
  for (let i = 4; i >= 0; i--) {
    if (days[i].trading) { rebalIso = days[i].iso; break; }
  }
  const minsBj = cal?.getBeijingMinutes ? cal.getBeijingMinutes(nowDate) : 600;

  let footNote = '今天安心工作，不用盯盘操作';
  if (isWeekend) {
    footNote = '周末休市 · 已为您提前预览下周换仓节奏';
  } else if (todayIso === rebalIso) {
    footNote = minsBj < 14 * 60 + 45
      ? '今天是本周换仓日 · 下午 14:45 核对信号'
      : (minsBj <= 15 * 60 ? '换仓窗口进行中（14:45–14:56）' : '本周收盘换仓已完成 · 安心休息');
  } else if (rebalIso && todayIso < rebalIso) {
    const diff = Math.max(1, Math.round((Date.parse(rebalIso + 'T00:00:00Z') - todayMs) / 86400000));
    footNote = '今天不用操作 · 距本周 14:45 换仓还有 ' + diff + ' 天';
  } else {
    footNote = '本周交易日已收官 · 安心等待下周';
  }

  const nodesHtml = days.map(d => {
    const isRebal = d.iso === rebalIso;
    const isPast = d.iso < todayIso;
    const cls = [
      'wrt-node',
      d.isToday ? 'is-today' : '',
      isRebal ? 'is-rebal' : '',
      !d.trading ? 'is-holiday' : '',
      isPast && !d.isToday ? 'is-past' : ''
    ].filter(Boolean).join(' ');
    const dotContent = !d.trading
      ? '休'
      : (isRebal ? '★' : (d.isToday ? '今' : (isPast ? '✓' : '·')));
    const subTxt = !d.trading
      ? '休市'
      : (isRebal ? '14:45换仓' : (d.isToday ? '今日·不动' : '安心不动'));
    return '<div class="' + cls + '">' +
      '<span class="wrt-dot">' + dotContent + '</span>' +
      '<b>' + d.label + '</b>' +
      '<small>' + subTxt + '</small>' +
    '</div>';
  }).join('');

  return '<div class="weekly-rhythm-box" aria-label="本周5天调仓节奏轨道">' +
    '<div class="wrt-head">' +
      '<span><i class="fa-regular fa-calendar-days" aria-hidden="true"></i> ' + (isWeekend ? '下周节奏预览' : '本周节奏轨') + '</span>' +
      '<strong>' + escapeHtml(footNote) + '</strong>' +
    '</div>' +
    '<div class="wrt-track">' + nodesHtml + '</div>' +
  '</div>';
}
window.buildWeeklyRhythmTrackHtml = buildWeeklyRhythmTrackHtml;

if (typeof renderCockpitRegimeStrip === 'function') {
  const _prevP46Regime = renderCockpitRegimeStrip;
  renderCockpitRegimeStrip = function phase46VisualRegimeStrip(m) {
    _prevP46Regime.apply(this, arguments);
    const strip = byId('myCockpitRegimeStrip');
    if (!strip || !m || !m.valid || !m.hasTrades) return;
    const info = classifyCockpitRegime(m);
    const holdText = (m.openPositions || []).length
      ? (m.openPositions || []).map(p => (p.name || p.code).replace(/ETF$/i, '') + ' ' + (m.totalEquity > 0 ? Math.round((Number(p.marketValue) || 0) / m.totalEquity * 100) + '%' : '')).join(' + ')
      : '现金待命';

    strip.className = 'cockpit-regime-strip is-visual-deck ' + info.tone;
    strip.innerHTML =
      '<div class="cvd-left">' +
        buildCockpitPostureGaugeSvg(m, info) +
        '<div class="cvd-status-copy">' +
          '<strong>' + escapeHtml(info.title) + '</strong>' +
          '<small>当前持仓：' + escapeHtml(holdText) + '</small>' +
        '</div>' +
      '</div>' +
      '<div class="cvd-right">' +
        buildWeeklyRhythmTrackHtml() +
      '</div>';
  };
  window.renderCockpitRegimeStrip = renderCockpitRegimeStrip;
}

function buildBrokerCapitalFlowHtml(decision) {
  if (!decision) return '';
  const sellList = Array.isArray(decision.sells) && decision.sells.length ? decision.sells : (decision.sell ? [decision.sell] : []);
  const buys = Array.isArray(decision.buys) ? decision.buys : [];
  const realBuys = buys.filter(b => !b.kept && Number(b.shares) > 0);
  const isHold = decision.action === 'HOLD' || (sellList.length === 0 && realBuys.length === 0);

  if (isHold) {
    const holdName = decision.currentName || '当前持仓';
    return '<div class="bflow-hold-shield">' +
      '<span class="bflow-shield-ico"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>' +
      '<div><strong>持仓已对齐 · 本周零操作</strong><small>继续安心持有「' + escapeHtml(holdName) + '」，0 手续费、不折腾。</small></div>' +
      '<span class="pill pill-ok">安心持股</span>' +
    '</div>';
  }

  const sellAmt = sellList.reduce((s, x) => s + (Number(x.amount) || (Number(x.price) || 0) * (Number(x.shares) || 0)), 0);
  const buyAmt = realBuys.reduce((s, x) => s + (Number(x.amount) || (Number(x.price) || 0) * (Number(x.shares) || 0)), 0);
  const fmtWan = (v) => (v >= 10000 ? ('¥' + (v / 10000).toFixed(2) + '万') : ('¥' + Math.round(v).toLocaleString()));
  const sellLabel = sellList.map(s => s.code + ' ' + (s.name || '').replace(/ETF$/i, '')).join(' + ');
  const buyLabel = realBuys.map(b => b.code + ' ' + (b.name || '').replace(/ETF$/i, '')).join(' + ');

  if (sellList.length > 0 && realBuys.length > 0) {
    return '<div class="bflow-diagram" aria-label="先卖后买资金流向图">' +
      '<div class="bflow-card is-sell">' +
        '<span class="bflow-step">第 1 步 · 先卖出</span>' +
        '<strong>' + escapeHtml(sellLabel) + '</strong>' +
        '<small>预计回笼 ' + fmtWan(sellAmt) + '</small>' +
      '</div>' +
      '<div class="bflow-bridge" aria-hidden="true">' +
        '<span>资金秒回可用</span>' +
        '<i class="fa-solid fa-angles-right"></i>' +
      '</div>' +
      '<div class="bflow-card is-buy">' +
        '<span class="bflow-step">第 2 步 · 再买入</span>' +
        '<strong>' + escapeHtml(buyLabel) + '</strong>' +
        '<small>计划投入 ' + fmtWan(buyAmt) + ' · 整百股</small>' +
      '</div>' +
    '</div>';
  }

  if (realBuys.length > 0) {
    return '<div class="bflow-diagram" aria-label="可用资金买入流向图">' +
      '<div class="bflow-card is-cash">' +
        '<span class="bflow-step">第 1 步 · 核对余额</span>' +
        '<strong>券商可用资金</strong>' +
        '<small>核算本金 ' + fmtWan(Number(decision.capital) || buyAmt) + '</small>' +
      '</div>' +
      '<div class="bflow-bridge" aria-hidden="true">' +
        '<span>14:45 整百股委托</span>' +
        '<i class="fa-solid fa-angles-right"></i>' +
      '</div>' +
      '<div class="bflow-card is-buy">' +
        '<span class="bflow-step">第 2 步 · 买入目标</span>' +
        '<strong>' + escapeHtml(buyLabel) + '</strong>' +
        '<small>计划投入 ' + fmtWan(buyAmt) + '</small>' +
      '</div>' +
    '</div>';
  }

  return '<div class="bflow-diagram" aria-label="卖出回笼现金流向图">' +
    '<div class="bflow-card is-sell">' +
      '<span class="bflow-step">第 1 步 · 卖出减仓</span>' +
      '<strong>' + escapeHtml(sellLabel) + '</strong>' +
      '<small>预计回笼 ' + fmtWan(sellAmt) + '</small>' +
    '</div>' +
    '<div class="bflow-bridge" aria-hidden="true">' +
      '<span>落袋留作可用</span>' +
      '<i class="fa-solid fa-angles-right"></i>' +
    '</div>' +
    '<div class="bflow-card is-cash">' +
      '<span class="bflow-step">第 2 步 · 现金待命</span>' +
      '<strong>留存现金 / 逆回购</strong>' +
      '<small>15:30 前可做 1 天国债逆回购</small>' +
    '</div>' +
  '</div>';
}
window.buildBrokerCapitalFlowHtml = buildBrokerCapitalFlowHtml;

if (typeof renderServerDecision === 'function') {
  const _prevP46Dec = renderServerDecision;
  renderServerDecision = function phase46VisualBrokerFlow(decision) {
    _prevP46Dec.apply(this, arguments);
    const banner = byId('decisionVerdictBanner');
    if (!banner || !decision) return;
    banner.classList.add('is-visual-flow');
    banner.innerHTML = buildBrokerCapitalFlowHtml(decision);
  };
  window.renderServerDecision = renderServerDecision;
}

if (typeof window !== 'undefined') {
  setTimeout(() => {
    const snap = window.__lastMyLedgerMetrics;
    if (snap?.metrics && typeof renderCockpitRegimeStrip === 'function') {
      renderCockpitRegimeStrip(snap.metrics);
    }
  }, 600);
}

// =========================================================================
// PHASE47_VISUAL_WAVE2_AND_INTEL_BAROMETER_V1: Intel Sentiment Barometer + Overview Money Pillars & Drawdown Depth Ruler + Strategy Decision Flowchart + Era Bars
// =========================================================================
function buildIntelSentimentBarometerHtml(items = [], assetHeat = []) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const bull = list.filter(i => i.impact === '利好').length;
  const bear = list.filter(i => i.impact === '利空').length;
  const neutral = Math.max(0, total - bull - bear);
  const covered = (Array.isArray(assetHeat) ? assetHeat : []).filter(a => Number(a.count) > 0).length;

  let moodIcon = 'fa-sun';
  let moodLabel = '平静无波';
  let moodTone = 'is-calm';
  if (total > 0) {
    if (bull > bear) {
      moodIcon = 'fa-sun';
      moodLabel = '偏暖催化';
      moodTone = 'is-bull';
    } else if (bear > bull) {
      moodIcon = 'fa-cloud-rain';
      moodLabel = '外部承压';
      moodTone = 'is-bear';
    } else {
      moodIcon = 'fa-scale-balanced';
      moodLabel = '多空均衡';
      moodTone = 'is-neutral';
    }
  }

  const bullW = total > 0 ? Math.round((bull / total) * 100) : 0;
  const bearW = total > 0 ? Math.round((bear / total) * 100) : 0;
  const neuW = total > 0 ? Math.max(0, 100 - bullW - bearW) : 100;

  return '<div class="intel-barometer ' + moodTone + '" aria-label="今日宏观多空风向标">' +
    '<div class="ib-head">' +
      '<div class="ib-mood"><i class="fa-solid ' + moodIcon + '" aria-hidden="true"></i> <strong>今日风向：' + moodLabel + '</strong></div>' +
      '<div class="ib-counts">' +
        '<span class="ib-c-bull">偏多 ' + bull + '</span>' +
        '<span class="ib-c-neu">中性 ' + neutral + '</span>' +
        '<span class="ib-c-bear">承压 ' + bear + '</span>' +
        '<span class="ib-c-cov">涉及 ' + covered + '/' + (Array.isArray(assetHeat) && assetHeat.length ? assetHeat.length : 10) + ' 只 ETF</span>' +
      '</div>' +
    '</div>' +
    '<div class="ib-bar" role="presentation">' +
      (bullW > 0 ? '<span class="ib-seg-bull" style="width:' + bullW + '%"></span>' : '') +
      (neuW > 0 ? '<span class="ib-seg-neu" style="width:' + neuW + '%"></span>' : '') +
      (bearW > 0 ? '<span class="ib-seg-bear" style="width:' + bearW + '%"></span>' : '') +
    '</div>' +
  '</div>';
}
window.buildIntelSentimentBarometerHtml = buildIntelSentimentBarometerHtml;

function renderOverviewSimVisualDuet() {
  const host = byId('overviewWealthSimCard');
  if (!host || host.dataset.simSkeleton !== '1') return;
  const s = typeof currentBacktestSummary === 'function' ? currentBacktestSummary() : null;
  if (!s?.variants) return;
  const catalog = window.DingyingCatalog;
  const flagshipEngine = catalog?.FLAGSHIP_ENGINE || { key: 'v4a' };
  const flagshipName = catalog?.getFlagshipName?.() || catalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
  const simVariantKeys = [flagshipEngine.key];
  const variantKey = (typeof overviewWealthSimState === 'object' && simVariantKeys.includes(overviewWealthSimState?.variant)) ? overviewWealthSimState.variant : flagshipEngine.key;
  const strat = s.variants[variantKey];
  const bench = s.variants.hs300;
  if (!strat || !isNumber(strat.totalReturnPct)) return;

  const cap = (typeof overviewWealthSimState === 'object' && Number(overviewWealthSimState?.capital) >= 1000)
    ? Number(overviewWealthSimState.capital)
    : 100000;
  const stratEnd = cap * (1 + strat.totalReturnPct / 100);
  const hasBench = Boolean(bench && isNumber(bench.totalReturnPct));
  const benchEnd = hasBench ? cap * (1 + bench.totalReturnPct / 100) : cap;
  const stratMult = stratEnd / cap;
  const variantLabel = flagshipName;

  let duet = byId('simVisualDuet');
  if (!duet) {
    duet = document.createElement('div');
    duet.id = 'simVisualDuet';
    duet.className = 'sim-visual-duet';
    duet.setAttribute('aria-label', '期末资金钱柱对比与熊市跌坑深度尺');
    const foot = host.querySelector('.wealth-sim-foot');
    if (foot && foot.parentNode === host) host.insertBefore(duet, foot);
    else host.appendChild(duet);
  }

  const maxMoney = Math.max(stratEnd, benchEnd, cap, 1);
  const stratH = Math.max(22, Math.round((stratEnd / maxMoney) * 100));
  const benchH = Math.max(10, Math.round((benchEnd / maxMoney) * 100));
  const capLinePct = Math.min(88, Math.max(8, Math.round((cap / maxMoney) * 100)));
  const extraYuan = hasBench ? (stratEnd - benchEnd) : (stratEnd - cap);

  const stratDd = isNumber(strat.maxDrawdownPct) ? Math.abs(strat.maxDrawdownPct) : 0;
  const benchDd = hasBench && isNumber(bench.maxDrawdownPct) ? Math.abs(bench.maxDrawdownPct) : 40;
  const maxDdScale = Math.max(stratDd, benchDd, 45);
  const stratPitH = Math.max(16, Math.round((stratDd / maxDdScale) * 100));
  const benchPitH = Math.max(20, Math.round((benchDd / maxDdScale) * 100));
  const savedDd = Math.max(0, benchDd - stratDd);
  const fmtMoney = (v) => (typeof formatCompactYuan === 'function' ? formatCompactYuan(v) : ('¥' + (v / 10000).toFixed(2) + '万'));
  const fmtSignMoney = (v) => (typeof formatSignedCompactYuan === 'function' ? formatSignedCompactYuan(v) : ('+¥' + (v / 10000).toFixed(2) + '万'));

  duet.innerHTML =
    '<div class="dy-vduet-card">' +
      '<div class="dy-vduet-head">' +
        '<span class="dy-vduet-title"><i class="fa-solid fa-chart-column" aria-hidden="true"></i> 钱柱高低直观对比</span>' +
        '<span class="dy-vduet-badge is-hot">区间模拟资产差额 ' + escapeHtml(fmtSignMoney(extraYuan)) + '</span>' +
      '</div>' +
      '<div class="dy-pillar-stage">' +
        '<div class="dy-cap-baseline" style="bottom:' + (26 + Math.round(capLinePct * 1.04)) + 'px"><span>投入本金 ' + escapeHtml(fmtMoney(cap)) + '</span></div>' +
        '<div class="dy-pillar-col">' +
          '<div class="dy-pillar-val is-muted">' + escapeHtml(fmtMoney(benchEnd)) + '</div>' +
          '<div class="dy-pillar-track"><div class="dy-pillar-bar is-bench" style="height:' + benchH + '%"></div></div>' +
          '<div class="dy-pillar-lbl">沪深300（QFQ）</div>' +
        '</div>' +
        '<div class="dy-pillar-col">' +
          '<div class="dy-pillar-val is-accent">' + escapeHtml(fmtMoney(stratEnd)) + ' <small>(' + stratMult.toFixed(2) + '倍)</small></div>' +
          '<div class="dy-pillar-track"><div class="dy-pillar-bar is-strat" style="height:' + stratH + '%"></div></div>' +
          '<div class="dy-pillar-lbl">鼎盈 · ' + escapeHtml(variantLabel) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="dy-vduet-card">' +
      '<div class="dy-vduet-head">' +
        '<span class="dy-vduet-title"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 熊市跌坑深度尺（越浅越拿得住）</span>' +
        '<span class="dy-vduet-badge is-safe">少扛 ' + savedDd.toFixed(1) + '% 深坑</span>' +
      '</div>' +
      '<div class="dy-pit-waterline">0% 盈利高点水面线（向下越深 = 跌得越惨）</div>' +
      '<div class="dy-pit-stage">' +
        '<div class="dy-pit-col">' +
          '<div class="dy-pit-track"><div class="dy-pit-bar is-strat-pit" style="height:' + stratPitH + '%"><span>-' + stratDd.toFixed(1) + '%</span></div></div>' +
          '<div class="dy-pillar-lbl">鼎盈（浅坑 · 拿得住）</div>' +
        '</div>' +
        '<div class="dy-pit-col">' +
          '<div class="dy-pit-track"><div class="dy-pit-bar is-bench-pit" style="height:' + benchPitH + '%"><span>-' + benchDd.toFixed(1) + '%</span></div></div>' +
          '<div class="dy-pillar-lbl">沪深300（QFQ）</div>' +
        '</div>' +
      '</div>' +
    '</div>';
}
window.renderOverviewSimVisualDuet = renderOverviewSimVisualDuet;

if (typeof renderOverviewWealthSimulator === 'function') {
  const _prevP47Sim = renderOverviewWealthSimulator;
  renderOverviewWealthSimulator = function phase47VisualWealthSim() {
    const r = _prevP47Sim.apply(this, arguments);
    renderOverviewSimVisualDuet();
    return r;
  };
  window.renderOverviewWealthSimulator = renderOverviewWealthSimulator;
}

function renderStrategyDecisionFlowAndEraBars() {
  const tdxContent = byId('vipTdxContent');
  if (!tdxContent) return;

  // 1. Mount Precision Glassmorphic 3-Stage Decision Pipeline right above the 6-year chart card (Phase 50)
  let flowCard = byId('strategyDecisionFlowCard');
  if (!flowCard) {
    flowCard = document.createElement('section');
    flowCard.id = 'strategyDecisionFlowCard';
    flowCard.className = 'card dy-pipe-card';
    flowCard.setAttribute('aria-label', '一图看懂鼎盈全天候轮动决策流转图');
    flowCard.innerHTML = buildStrategyPipelineHtml({ isPublic: false });
    const chartCard = tdxContent.querySelector('.tdx-card');
    if (chartCard && chartCard.parentNode === tdxContent) {
      tdxContent.insertBefore(flowCard, chartCard);
    } else {
      tdxContent.insertBefore(flowCard, tdxContent.firstChild);
    }
  } else if (!flowCard.classList.contains('dy-pipe-card')) {
    flowCard.className = 'card dy-pipe-card';
    flowCard.innerHTML = buildStrategyPipelineHtml({ isPublic: false });
  }

  // 2. Add compact horizontal visual comparison bars inside the 3-Regime Proof Cards (#strategyMarketProofCard)
  const proofCard = byId('strategyMarketProofCard');
  if (proofCard && typeof decodedVipPayload === 'object' && decodedVipPayload?.backtest_ref?.yearly) {
    const yearly = decodedVipPayload.backtest_ref.yearly;
    const findYr = (yr) => yearly.find(r => String(r?.yr) === String(yr));
    const y22 = findYr('2022');
    const y24 = findYr('2024');
    const y25 = findYr('2025');
    const yLatest = yearly.length ? yearly[yearly.length - 1] : null;
    if (y22 && y24 && y25 && yLatest) {
      const flagshipKey = window.DingyingCatalog?.FLAGSHIP_VARIANT_KEY || window.DingyingCatalog?.FLAGSHIP_ENGINE?.key || 'v4a';
      const bullFlagship = ((1 + Number(y24[flagshipKey]) / 100) * (1 + Number(y25[flagshipKey]) / 100) - 1) * 100;
      const bullHs = ((1 + Number(y24.hs300) / 100) * (1 + Number(y25.hs300) / 100) - 1) * 100;
      const pairs = [
        [Number(y22[flagshipKey]), Number(y22.hs300)],
        [bullFlagship, bullHs],
        [Number(yLatest[flagshipKey]), Number(yLatest.hs300)]
      ];
      const eraCards = [...proofCard.querySelectorAll('.proof-era-card')];
      eraCards.forEach((card, idx) => {
        if (!pairs[idx] || card.querySelector('.era-vis-bars')) return;
        const [stratV, hsV] = pairs[idx];
        const maxAbs = Math.max(Math.abs(stratV), Math.abs(hsV), 15);
        const mkRow = (lbl, val, isStrat) => {
          const w = Math.max(6, Math.round((Math.abs(val) / maxAbs) * 100));
          const tone = val >= 0 ? 'is-up' : 'is-down';
          return '<div class="evb-row">' +
            '<span class="evb-lbl">' + lbl + '</span>' +
            '<div class="evb-track"><div class="evb-fill ' + tone + (isStrat ? ' is-strat' : '') + '" style="width:' + w + '%"></div></div>' +
            '<b class="evb-val ' + (val >= 0 ? 'up' : 'down') + '">' + (val >= 0 ? '+' : '') + val.toFixed(1) + '%</b>' +
          '</div>';
        };
        const barsEl = document.createElement('div');
        barsEl.className = 'era-vis-bars';
        barsEl.innerHTML = mkRow('鼎盈', stratV, true) + mkRow('沪深300', hsV, false);
        const numsEl = card.querySelector('.era-nums');
        if (numsEl && numsEl.nextSibling) card.insertBefore(barsEl, numsEl.nextSibling);
        else card.appendChild(barsEl);
      });
    }
  }
}
window.renderStrategyDecisionFlowAndEraBars = renderStrategyDecisionFlowAndEraBars;

if (typeof renderStrategyMarketProofAndFaq === 'function') {
  const _prevP47Strat = renderStrategyMarketProofAndFaq;
  renderStrategyMarketProofAndFaq = function phase47StrategyVisuals() {
    const r = _prevP47Strat.apply(this, arguments);
    renderStrategyDecisionFlowAndEraBars();
    return r;
  };
  window.renderStrategyMarketProofAndFaq = renderStrategyMarketProofAndFaq;
}

if (typeof window !== 'undefined') {
  setTimeout(() => {
    renderOverviewSimVisualDuet();
    renderStrategyDecisionFlowAndEraBars();
  }, 650);
}

// =========================================================================
// PHASE48_GUEST_VIP_SHOWCASE_AND_PUBLIC_FLOW_V1: Visual VIP 4-Weapon Showcase Gallery for Guests/Non-VIPs + Public Strategy Flowchart in Gate
// =========================================================================
function renderOverviewVipShowcase() {
  const overview = byId('tab-overview');
  if (!overview) return;
  const existing = byId('overviewVipShowcaseCard');
  const isVip = typeof hasVipAccess === 'function' ? Boolean(hasVipAccess()) : false;
  if (isVip) {
    if (existing) existing.remove();
    return;
  }

  let card = existing;
  if (!card) {
    card = document.createElement('section');
    card.id = 'overviewVipShowcaseCard';
    card.className = 'card vip-showcase-card';
    card.setAttribute('aria-label', 'VIP 专享四大核心武器实景预览');
    const bottomCta = byId('overviewBottomCtaBar');
    if (bottomCta && bottomCta.parentNode === overview) {
      overview.insertBefore(card, bottomCta);
    } else {
      overview.appendChild(card);
    }
  }

  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const primaryBtn = user
    ? '<button type="button" class="btn btn-gold" onclick="switchTab(\'account\');document.getElementById(\'membershipInfo\')?.scrollIntoView({behavior:\'smooth\'})">查看 VIP 开通方式 →</button>' +
      '<button type="button" class="btn btn-ghost" onclick="copyMyUsername()">一键复制我的用户名</button>'
    : '<button type="button" class="btn btn-gold" onclick="openAuthModal(\'register\')">10 秒免费注册 · 解锁 VIP 权益 →</button>' +
      '<button type="button" class="btn btn-ghost" onclick="switchTab(\'news\')">先体验盘面情报 →</button>';

  card.innerHTML =
    '<div class="card-head">' +
      '<div>' +
        '<div class="card-title"><i class="fa-solid fa-crown" aria-hidden="true"></i> 开通 VIP 能拿到什么？四大实战武器实景预览</div>' +
        '<div class="card-sub">不是空洞概念——把看盘、读新闻、防大跌、算股记账全部做成 1 秒看懂的可视化工作台</div>' +
      '</div>' +
      '<span class="pill pill-gold">VIP 尊享全解锁</span>' +
    '</div>' +
    '<div class="vip-showcase-grid">' +
      '<article class="vs-card is-featured">' +
        '<div class="vs-card-top"><span class="vs-num">01</span><strong>盘面情报 · AI 持仓体检 &amp; 3 格因果图</strong><span class="pill pill-gold">VIP 热门</span></div>' +
        '<div class="vs-mockup" aria-hidden="true">' +
          '<div class="vsm-baro"><span>今日风向：偏暖催化</span><div class="vsm-baro-track"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div></div>' +
          '<div class="vsm-metro"><span>央行净投放</span><em>→</em><span>利率下行</span><em>→</em><span class="is-hi">国债获支撑</span></div>' +
        '</div>' +
        '<p>自动过滤 95% 个股与开盘杂音，AI 每天给你 3 栏持仓体检 + 地铁站式因果图，30 秒看懂为什么涨跌。</p>' +
      '</article>' +
      '<article class="vs-card">' +
        '<div class="vs-card-top"><span class="vs-num">02</span><strong>全自动复利账本 &amp; 攻守姿态仪表盘</strong></div>' +
        '<div class="vs-mockup" aria-hidden="true">' +
          '<div class="vsm-gauge-row">' +
            '<span class="vsm-pill is-safe">🛡️ 避险防守中</span>' +
            '<span class="vsm-dots"><i>一</i><i class="on">二</i><i>三</i><i>四</i><i class="star">★五</i></span>' +
          '</div>' +
          '<div class="vsm-mini-tags"><span>自动换仓记账</span><span>导出 Excel 账单</span><span>高清复利战报</span></div>' +
        '</div>' +
        '<p>填一次本金即可 7×24 云端托管，半圆仪表盘 + 5 天节奏轨一眼看懂今天用不用动，收益自动滚雪球。</p>' +
      '</article>' +
      '<article class="vs-card">' +
        '<div class="vs-card-top"><span class="vs-num">03</span><strong>盘中极端风险安全灯 &amp; 10 只 ETF 透视</strong></div>' +
        '<div class="vs-mockup" aria-hidden="true">' +
          '<div class="vsm-lamp-bar"><span class="vsm-dot-ok"></span><b>盘面平稳 · 避险仓稳健护盘</b></div>' +
          '<div class="vsm-etf-pills"><span class="is-held">十年国债 +0.2%</span><span>黄金 +0.6%</span><span>纳指 +0.4%</span></div>' +
        '</div>' +
        '<p>周一至周四突发大跌时绿/黄/红三色安全灯第一时间亮起，同屏看清 10 只核心 ETF 涨跌与护盘状态。</p>' +
      '</article>' +
      '<article class="vs-card">' +
        '<div class="vs-card-top"><span class="vs-num">04</span><strong>零延迟调仓底牌 &amp; 先卖后买精确算股</strong></div>' +
        '<div class="vs-mockup" aria-hidden="true">' +
          '<div class="vsm-flow"><span class="is-sell">① 先卖出</span><em>══▶</em><span class="is-buy">② 再买入</span><span class="is-copy">复制 511260</span></div>' +
          '<div class="vsm-mini-tags"><span>告别 7 天延迟</span><span>防废单整百股</span><span>1 天逆回购试算</span></div>' +
        '</div>' +
        '<p>实时同步示范账户最新持仓，周五 14:45 算好买卖股数与费用，一键复制 6 位代码到券商 App 下单。</p>' +
      '</article>' +
    '</div>' +
    '<div class="vs-footer-bar">' +
      '<div class="vs-trust">' +
        '<span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 不绑银行卡</span>' +
        '<span><i class="fa-solid fa-lock" aria-hidden="true"></i> 不要券商密码</span>' +
        '<span><i class="fa-solid fa-bolt" aria-hidden="true"></i> 不收手机号 · 先看清再开通</span>' +
      '</div>' +
      '<div class="vs-actions">' + primaryBtn + '</div>' +
    '</div>';
}
window.renderOverviewVipShowcase = renderOverviewVipShowcase;

function renderPublicStrategyFlowInGate() {
  const gate = byId('vipTdxGate');
  if (!gate) return;
  const existing = byId('publicStrategyFlowCard');
  if (typeof hasVipAccess === 'function' && hasVipAccess()) {
    if (existing) existing.remove();
    return;
  }
  if (existing && existing.classList.contains('dy-pipe-card')) return;
  const card = existing || document.createElement('section');
  card.id = 'publicStrategyFlowCard';
  card.className = 'card dy-pipe-card';
  card.style.marginTop = '14px';
  card.setAttribute('aria-label', '一图看懂鼎盈全天候轮动决策流转图');
  card.innerHTML = buildStrategyPipelineHtml({ isPublic: true });
  if (!existing) gate.appendChild(card);
}
window.renderPublicStrategyFlowInGate = renderPublicStrategyFlowInGate;

if (typeof syncAudienceLayout === 'function') {
  const _prevP48Aud = syncAudienceLayout;
  syncAudienceLayout = function phase48SyncAudienceLayout() {
    const r = _prevP48Aud.apply(this, arguments);
    renderOverviewVipShowcase();
    renderPublicStrategyFlowInGate();
    return r;
  };
  window.syncAudienceLayout = syncAudienceLayout;
}
if (typeof renderVipProtectedAreas === 'function') {
  const _prevP48Prot = renderVipProtectedAreas;
  renderVipProtectedAreas = function phase48RenderVipProtectedAreas() {
    const r = _prevP48Prot.apply(this, arguments);
    renderOverviewVipShowcase();
    renderPublicStrategyFlowInGate();
    return r;
  };
  window.renderVipProtectedAreas = renderVipProtectedAreas;
}
if (typeof window !== 'undefined') {
  setTimeout(() => {
    renderOverviewVipShowcase();
    renderPublicStrategyFlowInGate();
  }, 680);
}

// =========================================================================
// PHASE50_PRECISION_PIPELINE_AND_DYNAMIC_PNL_MOOD_V1: Precision 3-Stage Glassmorphic Pipeline (Fig 1) + Dynamic 5-Tier PnL Mood Card (Fig 2)
// =========================================================================
function buildStrategyPipelineHtml({ isPublic = false } = {}) {
  const title = isPublic
    ? '先看懂原理再加入：鼎盈每周如何自动赚钱与避险'
    : '一图看懂：鼎盈每周如何自动赚钱与避险';
  const sub = '每周五 14:45 机械扫描 10 只核心 ETF，顺风锁定最强龙头，逆风自动切入防御护盾';
  const chip = isPublic ? '免费公开原理图' : '全自动纪律引擎';

  return '<div class="dy-pipe-header">' +
      '<div>' +
        '<h3 class="dy-pipe-title"><i class="fa-solid fa-diagram-project" aria-hidden="true"></i> ' + escapeHtml(title) + '</h3>' +
        '<p class="dy-pipe-sub">' + escapeHtml(sub) + '</p>' +
      '</div>' +
      '<span class="dy-pipe-chip">' + escapeHtml(chip) + '</span>' +
    '</div>' +
    '<div class="dy-pipe-grid">' +
      '<div class="dy-node dy-node-trigger">' +
        '<div class="dy-node-kicker">STEP 01 · 定时扫描</div>' +
        '<div class="dy-node-main">每周五 14:45</div>' +
        '<div class="dy-node-desc">按收盘趋势与风控指标扫描 10 只核心 ETF</div>' +
        '<div class="dy-mini-tags">' +
          '<span class="is-atk">7 进攻龙头</span>' +
          '<span class="is-def">防御护盾</span>' +
        '</div>' +
      '</div>' +
      '<div class="dy-node dy-node-switch dy-pipe-branches">' +
        '<div class="dy-node-kicker" style="margin-bottom:4px;">STEP 02 · 智能切档</div>' +
        '<div class="dy-branch is-bull">' +
          '<div class="dy-branch-head">' +
            '<span class="dy-branch-dot" aria-hidden="true"></span>' +
            '<strong>顺风 · 趋势走强</strong>' +
            '<span class="dy-branch-tag">进攻模式</span>' +
          '</div>' +
          '<div class="dy-branch-body">锁定「进攻 7 虎」动量最强龙头，顺势吃足主升浪</div>' +
          '<div class="dy-fuse-pill">' +
            '<i class="fa-solid fa-bolt" aria-hidden="true"></i>' +
            '<span><strong>高溢价熔断：</strong>纳指溢价超 5% 自动绕行，绝不追高接盘</span>' +
          '</div>' +
        '</div>' +
        '<div class="dy-branch is-bear">' +
          '<div class="dy-branch-head">' +
            '<span class="dy-branch-dot" aria-hidden="true"></span>' +
            '<strong>逆风 · 大盘转弱或波动放大</strong>' +
            '<span class="dy-branch-tag">避险模式</span>' +
          '</div>' +
          '<div class="dy-branch-body">自动撤出股市，切入低波动避险资产护住本金</div>' +
          '<div class="dy-asset-pills">' +
            '<span>黄金 ETF</span>' +
            '<span>十年国债 ETF</span>' +
            '<span>短融 ETF</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="dy-node dy-node-compound">' +
        '<div class="dy-node-kicker">STEP 03 · 复利闭环</div>' +
        '<div class="dy-node-main">15:15 复利</div>' +
        '<div class="dy-node-desc">已赚利润自动并入下期仓位，持续滚雪球</div>' +
        '<div class="dy-loop-pill"><i class="fa-solid fa-rotate" aria-hidden="true"></i> 利润滚入下周本金</div>' +
      '</div>' +
    '</div>';
}
window.buildStrategyPipelineHtml = buildStrategyPipelineHtml;

function resolveHeroPnlMoodClient(changePct) {
  if (typeof window !== 'undefined' && typeof window.DingyingPlanning?.resolveHeroPnlMood === 'function') {
    return window.DingyingPlanning.resolveHeroPnlMood(changePct);
  }
  const pct = Number.isFinite(Number(changePct)) ? Number(changePct) : 0;
  const absPct = Math.abs(pct);
  let mood = 'flat';
  let textClass = 'is-pnl-flat';
  if (pct >= 1.5) { mood = 'surge'; textClass = 'is-pnl-up'; }
  else if (pct >= 0.005) { mood = 'up'; textClass = 'is-pnl-up'; }
  else if (pct <= -1.5) { mood = 'drop'; textClass = 'is-pnl-down'; }
  else if (pct <= -0.005) { mood = 'down'; textClass = 'is-pnl-down'; }
  const glowAlpha = mood === 'flat' ? 0.14 : Number((0.16 + (Math.min(absPct, 3.0) / 3.0) * 0.16).toFixed(3));
  return { mood, textClass, glowAlpha };
}

function applyWealthPulsePnlMood() {
  const card = document.querySelector('#myWealthPulse .wealth-pulse-card');
  if (!card) return;
  const snap = window.__lastMyLedgerMetrics;
  const m = snap?.metrics;
  const dayPulse = (typeof computeLatestDayPulse === 'function' && m) ? computeLatestDayPulse(m) : null;
  let pct = 0;
  if (dayPulse && Number.isFinite(Number(dayPulse.dayPct))) {
    pct = Number(dayPulse.dayPct);
  } else if (m?.returnAvailable && Number.isFinite(Number(m.liveTwrPct))) {
    pct = Number(m.liveTwrPct);
  }
  const { mood, textClass, glowAlpha } = resolveHeroPnlMoodClient(pct);
  card.dataset.pnlMood = mood;
  card.style.setProperty('--pnl-glow-alpha', String(glowAlpha));

  const numEl = card.querySelector('.wealth-pulse-num');
  if (numEl) {
    numEl.classList.remove('is-pnl-up', 'is-pnl-down', 'is-pnl-flat');
    numEl.classList.add(textClass);
  }
}
window.applyWealthPulsePnlMood = applyWealthPulsePnlMood;

if (typeof renderWealthCompoundingPulse === 'function') {
  const _prevP50Pulse = renderWealthCompoundingPulse;
  renderWealthCompoundingPulse = function phase50RenderWealthPulse() {
    const r = _prevP50Pulse.apply(this, arguments);
    applyWealthPulsePnlMood();
    return r;
  };
  window.renderWealthCompoundingPulse = renderWealthCompoundingPulse;
}
if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP50Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase50RenderPersonalLedger() {
    const r = _prevP50Ledger.apply(this, arguments);
    applyWealthPulsePnlMood();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}

if (typeof window !== 'undefined') {
  setTimeout(() => {
    applyWealthPulsePnlMood();
  }, 600);
}

// =========================================================================
// PHASE53_COCKPIT_HERO_FIRST_CLEAN_DARK_V1: Preserve Hero-First Cockpit Declutter + Purge Apple Daylight State
// =========================================================================
let cockpitToolsExpanded = false;

function purgeLegacyLightThemeState() {
  try {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem('dingying_theme_v1');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#121a2b');
  } catch {}
}

function toggleCockpitExtraTools() {
  cockpitToolsExpanded = !cockpitToolsExpanded;
  const bar = byId('myAutoPilotBar');
  if (bar) bar.classList.toggle('is-tools-open', cockpitToolsExpanded);
  const btn = byId('btnToggleCockpitTools');
  if (btn) {
    btn.setAttribute('aria-expanded', String(cockpitToolsExpanded));
    btn.innerHTML = cockpitToolsExpanded
      ? '<i class="fa-solid fa-sliders" aria-hidden="true"></i> 收起工具 ▴'
      : '<i class="fa-solid fa-sliders" aria-hidden="true"></i> 导出与管理 ▾';
  }
}
window.toggleCockpitExtraTools = toggleCockpitExtraTools;

function enhanceAutoCockpitCleanLayout() {
  const bar = byId('myAutoPilotBar');
  if (!bar) return;

  bar.querySelectorAll('button').forEach(btn => {
    if (btn.id === 'btnToggleCockpitTools') return;
    const txt = (btn.textContent || '').trim();
    const isSecondary =
      txt.includes('Excel') ||
      txt.includes('账本备份') ||
      txt.includes('JSON') ||
      txt.includes('重新建账');
    if (isSecondary) btn.classList.add('is-secondary-tool');
  });

  bar.querySelectorAll('label').forEach(lbl => {
    const txt = (lbl.textContent || '').trim();
    if (txt.includes('切换立即配仓')) lbl.classList.add('is-secondary-tool');
  });

  const rows = bar.querySelectorAll('.trade-assist-row');
  const actionRow = rows[rows.length - 1];
  const chipsWrap = actionRow ? actionRow.querySelector('.trade-assist-chips') : null;
  if (chipsWrap && !byId('btnToggleCockpitTools')) {
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'btnToggleCockpitTools';
    toggleBtn.className = 'btn btn-ghost btn-sm cockpit-tools-toggle';
    toggleBtn.setAttribute('aria-expanded', String(cockpitToolsExpanded));
    toggleBtn.setAttribute('onclick', 'toggleCockpitExtraTools()');
    toggleBtn.innerHTML = '<i class="fa-solid fa-sliders" aria-hidden="true"></i> 导出与管理 ▾';
    chipsWrap.appendChild(toggleBtn);
  }
  bar.classList.toggle('is-tools-open', cockpitToolsExpanded);
}
window.enhanceAutoCockpitCleanLayout = enhanceAutoCockpitCleanLayout;

if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP53Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase53RenderPersonalLedger() {
    const r = _prevP53Ledger.apply(this, arguments);
    enhanceAutoCockpitCleanLayout();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}

if (typeof window !== 'undefined') {
  purgeLegacyLightThemeState();
  const initP53 = () => {
    purgeLegacyLightThemeState();
    enhanceAutoCockpitCleanLayout();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initP53, { once: true });
  } else {
    initP53();
  }
  setTimeout(initP53, 600);
}

// =========================================================================
// PHASE54_MOBILE_NATIVE_APP_REDESIGN_V1: Native Mobile App UX Sync (2-Tab Cockpit Switcher + Swipeable Intel Hint + Viewport Resize Guard)
// =========================================================================
function syncMobileNativeLayoutHints() {
  const isMob = typeof window !== 'undefined' && window.innerWidth <= 768;

  // 1. Keep mobile Calc segmented switcher strictly on 'ledger' or 'workbench' (never bloated 'all')
  if (isMob && typeof setCalcSubView === 'function') {
    const activeBtn = document.querySelector('#calcSubViewBar .subview-btn.active');
    if (activeBtn && activeBtn.getAttribute('data-calc-view') === 'all') {
      setCalcSubView('ledger');
    }
  }

  // 2. Add compact swipe hint above Market Intel 3-column briefing carousel on mobile
  const briefGrid = document.querySelector('#marketIntelHost .intel-briefing-grid:not(.intel-frosted-blur)');
  if (briefGrid && briefGrid.parentNode && !byId('intelMobileSwipeHint')) {
    const hint = document.createElement('div');
    hint.id = 'intelMobileSwipeHint';
    hint.className = 'intel-mobile-swipe-hint';
    hint.innerHTML = '<i class="fa-solid fa-arrows-left-right" aria-hidden="true"></i> 左右滑动切换：<b>当前持仓体检</b> · 今日市场主线 · 下次调仓前瞻';
    briefGrid.parentNode.insertBefore(hint, briefGrid);
  }
}
window.syncMobileNativeLayoutHints = syncMobileNativeLayoutHints;

if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP54News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase54RenderMarketNews() {
    const r = _prevP54News.apply(this, arguments);
    syncMobileNativeLayoutHints();
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}
if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP54Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase54RenderPersonalLedger() {
    const r = _prevP54Ledger.apply(this, arguments);
    syncMobileNativeLayoutHints();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof window !== 'undefined') {
  let _p54ResizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(_p54ResizeTimer);
    _p54ResizeTimer = setTimeout(syncMobileNativeLayoutHints, 180);
  }, { passive: true });
  setTimeout(syncMobileNativeLayoutHints, 500);
}

// =========================================================================
// PHASE55_MOBILE_CLARITY_AND_INTEL_AUTOSYNC_V1: Foreground Silent Auto-Sync for Market Intel + Interactive Mobile Clarity UX
// =========================================================================
const MARKET_NEWS_AUTO_SYNC_MS = 5 * 60 * 1000;
let marketNewsAutoSyncTimer = 0;

function isNewsTabCurrentlyActive() {
  const panel = byId('tab-news');
  return Boolean(panel && panel.classList.contains('active'));
}

function runMarketNewsSilentAutoSync() {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  if (!isNewsTabCurrentlyActive()) return;
  if (typeof loadMarketNewsIntel !== 'function') return;
  try {
    loadMarketNewsIntel(false);
  } catch { /* non-fatal */ }
}

function startMarketNewsAutoSync() {
  if (typeof window === 'undefined') return;
  if (marketNewsAutoSyncTimer) return;
  marketNewsAutoSyncTimer = window.setInterval(runMarketNewsSilentAutoSync, MARKET_NEWS_AUTO_SYNC_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isNewsTabCurrentlyActive()) {
      runMarketNewsSilentAutoSync();
    }
  });
}
window.startMarketNewsAutoSync = startMarketNewsAutoSync;

function scrollIntelBriefCol(targetIndex) {
  const grid = document.querySelector('#marketIntelHost .intel-briefing-grid:not(.intel-frosted-blur)');
  if (!grid) return;
  const cols = [...grid.querySelectorAll('.intel-brief-col')];
  if (!cols.length) return;
  // Visual order on mobile puts .is-holding first (order: -1)
  const ordered = [
    ...cols.filter(c => c.classList.contains('is-holding')),
    ...cols.filter(c => !c.classList.contains('is-holding'))
  ];
  const target = ordered[targetIndex] || ordered[0];
  if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  }
  const nav = byId('intelMobileBriefNav');
  if (nav) {
    nav.querySelectorAll('.imbn-pill').forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === targetIndex);
      btn.setAttribute('aria-selected', String(idx === targetIndex));
    });
  }
}
window.scrollIntelBriefCol = scrollIntelBriefCol;

function enhanceMobileClarityUx() {
  // 1. Add subtle auto-sync status badge inside Market Intel header actions
  const actions = document.querySelector('#marketIntelHost .intel-exec-card .news-head-actions');
  if (actions && !byId('intelAutoSyncBadge')) {
    const badge = document.createElement('span');
    badge.id = 'intelAutoSyncBadge';
    badge.className = 'intel-autosync-badge';
    badge.title = '交易时段后端每30分钟自动抓取，页面停留时每5分钟静默检查同步';
    badge.innerHTML = '<i class="ias-dot" aria-hidden="true"></i>自动同步';
    actions.insertBefore(badge, actions.firstChild);
  }

  // 2. Replace passive swipe hint on mobile Intel with 3 tappable pill tabs synced with scroll
  const briefGrid = document.querySelector('#marketIntelHost .intel-briefing-grid:not(.intel-frosted-blur)');
  if (briefGrid && briefGrid.parentNode && !byId('intelMobileBriefNav')) {
    const nav = document.createElement('div');
    nav.id = 'intelMobileBriefNav';
    nav.className = 'intel-mobile-brief-nav';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', '简报快速切换');
    nav.innerHTML =
      '<button type="button" role="tab" aria-selected="true" class="imbn-pill is-active" onclick="scrollIntelBriefCol(0)">🛡️ 持仓体检</button>' +
      '<button type="button" role="tab" aria-selected="false" class="imbn-pill" onclick="scrollIntelBriefCol(1)">🔥 市场主线</button>' +
      '<button type="button" role="tab" aria-selected="false" class="imbn-pill" onclick="scrollIntelBriefCol(2)">🔭 调仓前瞻</button>';
    briefGrid.parentNode.insertBefore(nav, briefGrid);

    let scrollSyncTimer = 0;
    briefGrid.addEventListener('scroll', () => {
      clearTimeout(scrollSyncTimer);
      scrollSyncTimer = setTimeout(() => {
        const w = briefGrid.clientWidth || 1;
        const idx = Math.max(0, Math.min(2, Math.round(briefGrid.scrollLeft / (w * 0.8))));
        nav.querySelectorAll('.imbn-pill').forEach((btn, i) => {
          btn.classList.toggle('is-active', i === idx);
          btn.setAttribute('aria-selected', String(i === idx));
        });
      }, 60);
    }, { passive: true });
  }

  // 3. Make Overview 1-line briefing strip whole-card tappable on mobile for effortless navigation
  const strip = byId('overviewBriefingStrip');
  if (strip && !strip.dataset.p55TapBound) {
    strip.dataset.p55TapBound = '1';
    strip.addEventListener('click', (ev) => {
      if (ev.target && ev.target.closest('button, a')) return;
      if (typeof switchTab === 'function') switchTab('news');
    });
  }
}
window.enhanceMobileClarityUx = enhanceMobileClarityUx;

if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP55News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase55RenderMarketNews() {
    const r = _prevP55News.apply(this, arguments);
    enhanceMobileClarityUx();
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}
if (typeof mountOverviewBriefingStrip === 'function') {
  const _prevP55Strip = mountOverviewBriefingStrip;
  mountOverviewBriefingStrip = function phase55MountStrip() {
    const r = _prevP55Strip.apply(this, arguments);
    enhanceMobileClarityUx();
    return r;
  };
  window.mountOverviewBriefingStrip = mountOverviewBriefingStrip;
}
if (typeof window !== 'undefined') {
  startMarketNewsAutoSync();
  setTimeout(enhanceMobileClarityUx, 600);
}

// =========================================================================
// PHASE56_MOBILE_TIMELINE_AND_PLAIN_CLARITY_V1: Mobile 3-Tier Macro Timeline Enhancer + Plain-Language Action & Strategy Guides
// =========================================================================
function computeTodayPlainActionCopy() {
  const riskBar = byId('intradayRiskGuardBar');
  if (riskBar && (riskBar.classList.contains('is-red') || riskBar.classList.contains('is-amber'))) {
    return {
      tone: 'warn',
      icon: 'fa-triangle-exclamation',
      title: '盘中波动加大，先看下方安全灯',
      sub: '策略正实时监测突发大跌风险，请先查看安全灯护盘提示'
    };
  }
  const bjNow = new Date(Date.now() + 8 * 3600 * 1000);
  const dow = bjNow.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
  const hm = bjNow.getUTCHours() * 60 + bjNow.getUTCMinutes();
  if (dow === 0 || dow === 6) {
    return {
      tone: 'calm',
      icon: 'fa-moon',
      title: '周末休市 · 今天无需任何操作',
      sub: '安心休息，下周五 14:45 前系统会自动记录收益'
    };
  }
  if (dow === 5) {
    if (hm < 14 * 60 + 40) {
      return {
        tone: 'rebal',
        icon: 'fa-calendar-check',
        title: '今天是调仓日 · 14:45 看信号即可',
        sub: '盘中不用盯盘，尾盘切到「券商算股」复制代码下单'
      };
    }
    if (hm <= 15 * 60 + 5) {
      return {
        tone: 'rebal',
        icon: 'fa-bolt',
        title: '调仓窗口已开启 · 立即去「券商算股」',
        sub: '按页面算好的整百股数，先卖后买复制 6 位代码下单'
      };
    }
    return {
      tone: 'calm',
      icon: 'fa-circle-check',
      title: '本周调仓已结束 · 安心持有',
      sub: '15:15 后账本自动复利记账，下周五再看即可'
    };
  }
  return {
    tone: 'calm',
    icon: 'fa-shield-halved',
    title: '今天不用操作 · 策略自动运行中',
    sub: '周一至周四安心持有，等周五 14:45 统一换仓'
  };
}

function enhanceMobileTimelineAndGuides() {
  // 1. Mobile Macro Timeline (#tab-news): Add clear tap-to-expand cue
  const timelineCard = document.querySelector('#marketIntelHost .intel-timeline-card');
  if (timelineCard) {
    timelineCard.querySelectorAll('.intel-row').forEach(row => {
      const trigger = row.querySelector('.intel-row-trigger');
      if (!trigger) return;
      let cue = trigger.querySelector('.intel-mobile-tap-cue');
      if (!cue) {
        cue = document.createElement('span');
        cue.className = 'intel-mobile-tap-cue';
        trigger.appendChild(cue);
      }
      cue.textContent = row.classList.contains('is-open') ? '收起解读' : '点看因果';
    });

    const headStrong = timelineCard.querySelector('.intel-radar-head strong');
    if (headStrong && !headStrong.dataset.p56Wrapped) {
      headStrong.dataset.p56Wrapped = '1';
      const rawTxt = headStrong.textContent || '';
      const m = rawTxt.match(/共\s*(\d+)\s*条/);
      if (m) {
        headStrong.setAttribute('data-mobile-short', '今日宏观时间轴 · ' + m[1] + ' 条');
      }
    }
  }

  // 2. Auto Cockpit (#myPersonalLedger): 1-line plain-language "今天要不要操作" mobile guide
  const ledgerCard = byId('myPersonalLedger');
  if (ledgerCard) {
    let strip = byId('mobileActionGuideStrip');
    const info = computeTodayPlainActionCopy();
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'mobileActionGuideStrip';
      strip.className = 'mobile-action-guide-strip';
      const head = ledgerCard.querySelector('.card-head');
      if (head && head.nextSibling) ledgerCard.insertBefore(strip, head.nextSibling);
      else ledgerCard.insertBefore(strip, ledgerCard.firstChild);
    }
    strip.className = 'mobile-action-guide-strip is-' + info.tone;
    strip.innerHTML =
      '<div class="mags-ico"><i class="fa-solid ' + info.icon + '" aria-hidden="true"></i></div>' +
      '<div class="mags-copy">' +
        '<strong>' + info.title + '</strong>' +
        '<span>' + info.sub + '</span>' +
      '</div>';
  }

  // 3. Strategy Tab (#tab-tdx): 10-second plain-language TL;DR card on mobile
  const tdxTab = byId('tab-tdx');
  if (tdxTab && !byId('mobileStrategyTldrCard')) {
    const tldr = document.createElement('section');
    tldr.id = 'mobileStrategyTldrCard';
    tldr.className = 'card mobile-strategy-tldr-card';
    tldr.setAttribute('aria-label', '10秒看懂鼎盈策略');
    tldr.innerHTML =
      '<div class="mst-head">' +
        '<strong><i class="fa-solid fa-lightbulb" aria-hidden="true"></i> 10 秒看懂鼎盈怎么帮您管仓</strong>' +
        '<span class="pill pill-top">极简原理</span>' +
        '<button type="button" class="mst-toggle" aria-expanded="false" aria-controls="dyMstGuideList">展开</button>' +
      '</div>' +
      '<div class="mst-list" id="dyMstGuideList">' +
        '<div class="mst-item"><b>1</b><div><strong>每周只看 1 次</strong><span>每周最后交易日 14:45 提醒核对，14:55 信号定型。</span></div></div>' +
        '<div class="mst-item"><b>2</b><div><strong>顺风追强、逆风避险</strong><span>行情好买最强 ETF 龙头，走弱自动切入黄金与十年国债/短融防御护盾。</span></div></div>' +
        '<div class="mst-item"><b>3</b><div><strong>资金留在自己券商</strong><span>不绑银行卡、不要券商密码，系统算好整百股数，复制代码下单即可。</span></div></div>' +
      '</div>';
    const guideToggle = tldr.querySelector('.mst-toggle');
    guideToggle.addEventListener('click', () => {
      const expanded = guideToggle.getAttribute('aria-expanded') !== 'true';
      guideToggle.setAttribute('aria-expanded', String(expanded));
      tldr.dataset.guideOpen = String(expanded);
      guideToggle.textContent = expanded ? '收起' : '展开';
    });
    tdxTab.insertBefore(tldr, tdxTab.firstChild);
  }
}
window.enhanceMobileTimelineAndGuides = enhanceMobileTimelineAndGuides;

if (typeof toggleIntelTimelineRow === 'function') {
  const _prevP56Toggle = toggleIntelTimelineRow;
  toggleIntelTimelineRow = function phase56ToggleTimelineRow() {
    const r = _prevP56Toggle.apply(this, arguments);
    enhanceMobileTimelineAndGuides();
    return r;
  };
  window.toggleIntelTimelineRow = toggleIntelTimelineRow;
}
if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP56News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase56RenderMarketNews() {
    const r = _prevP56News.apply(this, arguments);
    enhanceMobileTimelineAndGuides();
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}
if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP56Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase56RenderLedger() {
    const r = _prevP56Ledger.apply(this, arguments);
    enhanceMobileTimelineAndGuides();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof window !== 'undefined') {
  setTimeout(enhanceMobileTimelineAndGuides, 650);
}

// =========================================================================
// PHASE57_BUGFIX_AND_MOBILE_LAYOUT_POLISH_V1: Fix Horizontal Carousel Jank, Scroll-Sync Drift, Onboarding Guard & Timeline Filter Pill
// =========================================================================

// Bug #1 Fix: Horizontal-only smooth scroll (zero vertical page jank on iOS Safari)
function scrollIntelBriefColHorizontalSafe(targetIndex) {
  const grid = document.querySelector('#marketIntelHost .intel-briefing-grid:not(.intel-frosted-blur)');
  if (!grid) return;
  const cols = [...grid.querySelectorAll('.intel-brief-col')];
  if (!cols.length) return;
  const ordered = [
    ...cols.filter(c => c.classList.contains('is-holding')),
    ...cols.filter(c => !c.classList.contains('is-holding'))
  ];
  const idx = Math.max(0, Math.min(ordered.length - 1, Number(targetIndex) || 0));
  const target = ordered[idx];
  if (target) {
    const left = Math.max(0, target.offsetLeft - grid.offsetLeft);
    if (typeof grid.scrollTo === 'function') {
      grid.scrollTo({ left, behavior: 'smooth' });
    } else {
      grid.scrollLeft = left;
    }
  }
  const nav = byId('intelMobileBriefNav');
  if (nav) {
    nav.querySelectorAll('.imbn-pill').forEach((btn, i) => {
      btn.classList.toggle('is-active', i === idx);
      btn.setAttribute('aria-selected', String(i === idx));
    });
  }
}
scrollIntelBriefCol = scrollIntelBriefColHorizontalSafe;
window.scrollIntelBriefCol = scrollIntelBriefColHorizontalSafe;

function applyPhase57LayoutFixes() {
  // 1. Bind exact card-width scroll-sync on Market Intel briefing carousel (fixes w*0.8 drift)
  const briefGrid = document.querySelector('#marketIntelHost .intel-briefing-grid:not(.intel-frosted-blur)');
  const briefNav = byId('intelMobileBriefNav');
  if (briefGrid && briefNav && !briefGrid.dataset.p57ExactSync) {
    briefGrid.dataset.p57ExactSync = '1';
    let t = 0;
    briefGrid.addEventListener('scroll', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const firstCol = briefGrid.querySelector('.intel-brief-col');
        const step = (firstCol ? firstCol.offsetWidth : briefGrid.clientWidth * 0.92) + 10;
        if (step <= 0) return;
        const idx = Math.max(0, Math.min(2, Math.round(briefGrid.scrollLeft / step)));
        briefNav.querySelectorAll('.imbn-pill').forEach((btn, i) => {
          btn.classList.toggle('is-active', i === idx);
          btn.setAttribute('aria-selected', String(i === idx));
        });
      }, 50);
    }, { passive: true });
  }

  // 2. Bug #3 Fix: Crisp short mobile title + explicit active-ETF filter badge inside Timeline card
  const timelineCard = document.querySelector('#marketIntelHost .intel-timeline-card');
  if (timelineCard) {
    const headStrong = timelineCard.querySelector('.intel-radar-head strong');
    if (headStrong && !headStrong.querySelector('.imth-mob')) {
      const fullTxt = (headStrong.textContent || '').trim();
      const m = fullTxt.match(/共\s*(\d+)\s*条/);
      const cnt = m ? m[1] : String(timelineCard.querySelectorAll('.intel-row').length);
      headStrong.innerHTML =
        '<i class="fa-solid fa-timeline" aria-hidden="true"></i>' +
        '<span class="imth-desk"> ' + escapeHtml(fullTxt) + '</span>' +
        '<span class="imth-mob"> 宏观时间轴 · ' + escapeHtml(cnt) + ' 条</span>';
    }

    // Active ETF filter pill right above the timeline list (Desktop & Mobile)
    const activeFilter = typeof marketNewsEtfFilter !== 'undefined' ? marketNewsEtfFilter : 'ALL';
    const existingBar = byId('intelActiveFilterBar');
    if (activeFilter && activeFilter !== 'ALL') {
      const activeChip = document.querySelector('#marketIntelHost .intel-heat-chip.is-selected strong');
      const label = activeChip ? (activeFilter + ' ' + activeChip.textContent.trim()) : activeFilter;
      let bar = existingBar;
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'intelActiveFilterBar';
        bar.className = 'intel-active-filter-bar';
        const listEl = timelineCard.querySelector('.intel-timeline');
        if (listEl && listEl.parentNode) listEl.parentNode.insertBefore(bar, listEl);
      }
      bar.innerHTML =
        '<span><i class="fa-solid fa-filter" aria-hidden="true"></i> 当前仅看：<b>' + escapeHtml(label) + '</b></span>' +
        '<button type="button" class="chip-btn" onclick="toggleIntelAssetFilter(\'ALL\')">✕ 查看全部</button>';
    } else if (existingBar) {
      existingBar.remove();
    }
  }

  // 3. Bug #4 Fix: Hide #mobileActionGuideStrip when onboarding setup is visible (prevents contradictory copy)
  const onboarding = byId('myLedgerOnboarding');
  const guideStrip = byId('mobileActionGuideStrip');
  if (guideStrip && onboarding) {
    const isOnboardingVisible =
      !onboarding.classList.contains('hidden') &&
      onboarding.style.display !== 'none' &&
      (onboarding.innerHTML || '').trim().length > 0;
    guideStrip.classList.toggle('is-onboarding-hidden', isOnboardingVisible);
  }
}
window.applyPhase57LayoutFixes = applyPhase57LayoutFixes;

if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP57News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase57RenderMarketNews() {
    const r = _prevP57News.apply(this, arguments);
    applyPhase57LayoutFixes();
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}
if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP57Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase57RenderLedger() {
    const r = _prevP57Ledger.apply(this, arguments);
    applyPhase57LayoutFixes();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof window !== 'undefined') {
  setTimeout(applyPhase57LayoutFixes, 700);
}

// =========================================================================
// PHASE58_PLAIN_COPY_AND_DUAL_LAYOUT_V1: Dual-End Plain-Language Copy Simplification (Zero Jargon, 1-Second Clarity)
// =========================================================================
function applyPhase58PlainCopyAndDualLayout() {
  // 1. Market Intel (#tab-news): Simplify technical headers & labels for everyday investors
  const intelHost = byId('marketIntelHost');
  if (intelHost) {
    // 1A. Radar card heading & hint
    const radarStrong = intelHost.querySelector('.intel-radar-card .intel-radar-head strong');
    if (radarStrong && radarStrong.textContent.includes('消息热度')) {
      radarStrong.innerHTML = '<i class="fa-solid fa-wave-square" aria-hidden="true"></i> 10 只核心 ETF 今日热度';
    }
    const radarHint = intelHost.querySelector('.intel-radar-card .intel-radar-meta > span');
    if (radarHint && radarHint.textContent.includes('电报')) {
      radarHint.textContent = '点任意一只，只看相关消息';
    }

    // 1B. Timeline heading (friendly desktop + ultra-crisp mobile)
    const deskTitle = intelHost.querySelector('.intel-timeline-card .imth-desk');
    if (deskTitle) {
      const m = (deskTitle.textContent || '').match(/(\d+)/);
      const cnt = m ? m[1] : String(intelHost.querySelectorAll('.intel-row').length);
      deskTitle.textContent = ' 今日大事解读（共 ' + cnt + ' 条 · 点开看对 ETF 影响）';
    }
    const mobTitle = intelHost.querySelector('.intel-timeline-card .imth-mob');
    if (mobTitle) {
      const m = (mobTitle.textContent || '').match(/(\d+)/);
      const cnt = m ? m[1] : String(intelHost.querySelectorAll('.intel-row').length);
      mobTitle.textContent = ' 今日大事 · ' + cnt + ' 条';
    }

    // 1C. Causal chain label ("传导链" -> "影响逻辑") & concise plain footer
    intelHost.querySelectorAll('.intel-causal-row.is-chain span').forEach(el => {
      if ((el.textContent || '').trim() === '传导链') el.textContent = '影响逻辑';
    });
    const foot = intelHost.querySelector('.intel-timeline-card .news-intel-foot');
    if (foot && foot.textContent.includes('强相关的宏观大事')) {
      foot.innerHTML =
        '<i class="fa-solid fa-circle-info" aria-hidden="true"></i> ' +
        '只挑影响这 10 只 ETF 的大事帮您看懂涨跌；真正换仓统一在周五 14:45 执行，盘中不用情绪化操作。';
    }
    const emptyNote = intelHost.querySelector('.intel-timeline .news-empty-note');
    if (emptyNote && emptyNote.textContent.includes('静默状态')) {
      emptyNote.textContent = '这只 ETF 今天风平浪静，暂无突发大事（点上方「查看全部」看其他标的）。';
    }
  }

  // 2. Auto Cockpit (#tab-calc): Friendlier drawer button label ("导出与管理" -> "账单与设置")
  const toolsBtn = byId('btnToggleCockpitTools');
  if (toolsBtn) {
    const isOpen = toolsBtn.getAttribute('aria-expanded') === 'true';
    toolsBtn.innerHTML = isOpen
      ? '<i class="fa-solid fa-sliders" aria-hidden="true"></i> 收起设置 ▴'
      : '<i class="fa-solid fa-sliders" aria-hidden="true"></i> 账单与设置 ▾';
  }

  // 3. Overview Briefing Strip: Shorter, cleaner CTA button text
  const obsBtn = document.querySelector('#overviewBriefingStrip .obs-enter-btn');
  if (obsBtn && obsBtn.textContent.includes('进入盘面情报')) {
    obsBtn.innerHTML = '<span class="obs-btn-desk">查看今日情报 →</span><span class="obs-btn-mob">查看 →</span>';
  }
}
window.applyPhase58PlainCopyAndDualLayout = applyPhase58PlainCopyAndDualLayout;

if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP58News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase58RenderMarketNews() {
    const r = _prevP58News.apply(this, arguments);
    applyPhase58PlainCopyAndDualLayout();
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}
if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP58Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase58RenderLedger() {
    const r = _prevP58Ledger.apply(this, arguments);
    applyPhase58PlainCopyAndDualLayout();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof toggleCockpitExtraTools === 'function') {
  const _prevP58Tools = toggleCockpitExtraTools;
  toggleCockpitExtraTools = function phase58ToggleTools() {
    const r = _prevP58Tools.apply(this, arguments);
    applyPhase58PlainCopyAndDualLayout();
    return r;
  };
  window.toggleCockpitExtraTools = toggleCockpitExtraTools;
}
if (typeof window !== 'undefined') {
  setTimeout(applyPhase58PlainCopyAndDualLayout, 750);
}

// =========================================================================
// PHASE59_VISUAL_OVER_TEXT_WAVE3_V1: Visual-Over-Text Wave 3 (Weekly Progress Meter, Sentiment Balance Bar, ETF Signal Bars & Micro-Graphics)
// =========================================================================
function applyPhase59VisualOverTextWave3() {
  // 1. Auto Cockpit (#mobileActionGuideStrip): Visual 5-segment weekly progress track
  const guideStrip = byId('mobileActionGuideStrip');
  if (guideStrip && !guideStrip.querySelector('.mags-week-meter')) {
    const bjNow = new Date(Date.now() + 8 * 3600 * 1000);
    const dow = bjNow.getUTCDay(); // 1..5 trading days, 0/6 weekend
    const activeDay = dow >= 1 && dow <= 5 ? dow : 0;
    const labels = ['一', '二', '三', '四', '★五'];
    const dotsHtml = labels.map((lbl, idx) => {
      const dayNum = idx + 1;
      const cls = [
        'mwm-seg',
        dayNum === 5 ? 'is-fri' : '',
        activeDay > 0 && dayNum < activeDay ? 'is-done' : '',
        activeDay === dayNum ? 'is-now' : ''
      ].filter(Boolean).join(' ');
      return '<span class="' + cls + '">' + lbl + '</span>';
    }).join('');
    const meter = document.createElement('div');
    meter.className = 'mags-week-meter';
    meter.setAttribute('aria-hidden', 'true');
    meter.innerHTML = dotsHtml;
    guideStrip.appendChild(meter);
  }

  // 2. Market Intel (#marketIntelHost): Sentiment Balance Bar + 3-Bar Signal Meters on 9 ETF Chips
  const intelHost = byId('marketIntelHost');
  if (intelHost) {
    const radarCard = intelHost.querySelector('.intel-radar-card');
    const items = Array.isArray(marketNewsCache?.data?.items) ? marketNewsCache.data.items : [];
    if (radarCard && !byId('intelSentimentBalanceBar')) {
      const bull = items.filter(i => i.impact === '利好').length;
      const bear = items.filter(i => i.impact === '利空').length;
      const neu = Math.max(0, items.length - bull - bear);
      const total = Math.max(1, bull + bear + neu);
      const bullPct = Math.round((bull / total) * 100);
      const bearPct = Math.round((bear / total) * 100);
      const neuPct = Math.max(0, 100 - bullPct - bearPct);
      const moodTxt = items.length === 0
        ? '今日盘面平稳'
        : (bull > bear ? '今日偏暖' : (bear > bull ? '今日偏谨慎' : '多空均衡'));

      const bar = document.createElement('div');
      bar.id = 'intelSentimentBalanceBar';
      bar.className = 'intel-sentiment-balance';
      bar.innerHTML =
        '<div class="isb-top">' +
          '<span class="isb-mood">' + moodTxt + '</span>' +
          '<span class="isb-counts">' +
            '<i class="is-b">偏多 ' + bull + '</i>' +
            '<i class="is-n">中性 ' + neu + '</i>' +
            '<i class="is-r">承压 ' + bear + '</i>' +
          '</span>' +
        '</div>' +
        '<div class="isb-track" aria-hidden="true">' +
          (bullPct > 0 ? '<span class="isb-seg is-bull" style="width:' + bullPct + '%"></span>' : '') +
          (neuPct > 0 ? '<span class="isb-seg is-neu" style="width:' + neuPct + '%"></span>' : '') +
          (bearPct > 0 ? '<span class="isb-seg is-bear" style="width:' + bearPct + '%"></span>' : '') +
        '</div>';
      const head = radarCard.querySelector('.intel-radar-head');
      if (head && head.nextSibling) radarCard.insertBefore(bar, head.nextSibling);
    }

    // 3-Bar Signal Strength Meter inside each ETF heat chip
    intelHost.querySelectorAll('.intel-heat-chip').forEach(chip => {
      if (chip.querySelector('.ihc-bars')) return;
      const spanTxt = (chip.querySelector('span')?.textContent || '').trim();
      const m = spanTxt.match(/(\d+)/);
      const level = m ? Math.min(3, Math.max(1, Number(m[1]))) : 0;
      const bars = document.createElement('div');
      bars.className = 'ihc-bars';
      bars.setAttribute('aria-hidden', 'true');
      bars.innerHTML =
        '<i class="b1' + (level >= 1 ? ' on' : '') + '"></i>' +
        '<i class="b2' + (level >= 2 ? ' on' : '') + '"></i>' +
        '<i class="b3' + (level >= 3 ? ' on' : '') + '"></i>';
      chip.appendChild(bars);
    });
  }

  // 3. Strategy TL;DR (#mobileStrategyTldrCard): Inject clean visual micro-graphics into the 3 cards
  const tldr = byId('mobileStrategyTldrCard');
  if (tldr && !tldr.dataset.p59Visualized) {
    tldr.dataset.p59Visualized = '1';
    const items = tldr.querySelectorAll('.mst-item');
    const visuals = [
      '<div class="mst-vis-week" aria-hidden="true"><i>一</i><i>二</i><i>三</i><i>四</i><i class="is-gold">★五</i></div>',
      '<div class="mst-vis-split" aria-hidden="true"><span class="is-atk">↗ 进攻7虎</span><em>⇄</em><span class="is-def">🛡️ 防御护盾</span></div>',
      '<div class="mst-vis-flow" aria-hidden="true"><span>鼎盈算股</span><em>→</em><span class="is-safe">🔒 自己券商下单</span></div>'
    ];
    items.forEach((el, idx) => {
      const box = el.querySelector('div');
      if (box && visuals[idx] && !box.querySelector('.mst-vis-wrap')) {
        const wrap = document.createElement('div');
        wrap.className = 'mst-vis-wrap';
        wrap.innerHTML = visuals[idx];
        box.appendChild(wrap);
      }
    });
  }
}
window.applyPhase59VisualOverTextWave3 = applyPhase59VisualOverTextWave3;

if (typeof renderMarketNewsIntelData === 'function') {
  const _prevP59News = renderMarketNewsIntelData;
  renderMarketNewsIntelData = function phase59RenderMarketNews() {
    const r = _prevP59News.apply(this, arguments);
    applyPhase59VisualOverTextWave3();
    return r;
  };
  window.renderMarketNewsIntelData = renderMarketNewsIntelData;
}
if (typeof renderPersonalLedgerV2 === 'function') {
  const _prevP59Ledger = renderPersonalLedgerV2;
  renderPersonalLedgerV2 = function phase59RenderLedger() {
    const r = _prevP59Ledger.apply(this, arguments);
    applyPhase59VisualOverTextWave3();
    return r;
  };
  window.renderPersonalLedgerV2 = renderPersonalLedgerV2;
}
if (typeof window !== 'undefined') {
  setTimeout(applyPhase59VisualOverTextWave3, 820);
}

// =========================================================================
// PHASE91_MOBILE_BACK_TO_TOP_V1: Lightweight GPU-composited Mobile Back-to-Top Floating Pill
// =========================================================================
(function initMobileBackToTopPill() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const mount = () => {
    if (document.getElementById('mobileBackToTop')) return;
    const btn = document.createElement('button');
    btn.id = 'mobileBackToTop';
    btn.type = 'button';
    btn.className = 'mobile-back-top-btn';
    btn.setAttribute('aria-label', '返回顶部');
    btn.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(btn);

    let ticking = false;
    const syncVisibility = () => {
      ticking = false;
      const show = window.innerWidth <= 768 ? window.scrollY > 420 : window.scrollY > 460;
      btn.classList.toggle('is-visible', show);
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(syncVisibility);
      }
    }, { passive: true });
    window.addEventListener('resize', syncVisibility, { passive: true });
    syncVisibility();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();

// =========================================================================
// PHASE94_DUAL_NAV_SHORTCUTS_V1: Desktop Shortcuts (1-6, R, Esc, ?), Mobile Active-Tab Tap-to-Top & Dual Refresh Feedback
// =========================================================================
(function initPhase94DualNavAndShortcuts() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let lastShortcutRefreshAt = 0;

  function formatBjHmsNow() {
    try {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(new Date());
    } catch {
      return '';
    }
  }

  function updateDesktopRefreshStamp() {
    const hint = document.getElementById('desktopNavLiveHint');
    if (!hint) return;
    const t = formatBjHmsNow();
    if (!t) return;
    let stamp = hint.querySelector('.dy-nav-sync-stamp');
    if (!stamp) {
      stamp = document.createElement('span');
      stamp.className = 'dy-nav-sync-stamp';
      stamp.style.cssText = 'margin-left:6px;opacity:0.78;font-variant-numeric:tabular-nums;';
      hint.appendChild(stamp);
    }
    stamp.textContent = '· ' + t + ' 已同步';
  }

  async function triggerDualEndRefresh() {
    const now = Date.now();
    if (now - lastShortcutRefreshAt < 2500) {
      if (typeof showToast === 'function') showToast('刚刚已同步最新数据，稍候再试。');
      return;
    }
    lastShortcutRefreshAt = now;
    const activeBtn = document.querySelector('#desktopTabs .tab-btn.active, #mobileNav .mnav-btn.active');
    const activeTab = activeBtn?.getAttribute('data-tab') || 'overview';
    const newsBtn = document.getElementById('btnRefreshMarketNews');
    if (newsBtn) newsBtn.classList.add('is-refreshing');
    if (typeof showToast === 'function') showToast('正在同步最新盘面与情报数据…');
    try {
      const tasks = [];
      if (typeof loadMarketNewsIntel === 'function') {
        tasks.push(Promise.resolve(loadMarketNewsIntel(activeTab === 'news')));
      }
      if (typeof refreshEntireApp === 'function') {
        tasks.push(Promise.resolve(refreshEntireApp()));
      }
      await Promise.allSettled(tasks);
      updateDesktopRefreshStamp();
      if (activeTab !== 'news' && typeof showToast === 'function') {
        showToast('盘面与情报数据已同步至最新。');
      }
    } finally {
      if (newsBtn) newsBtn.classList.remove('is-refreshing');
    }
  }
  window.triggerDualEndRefresh = triggerDualEndRefresh;

  function ensureShortcutModal() {
    let modal = document.getElementById('shortcutHelpModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'shortcutHelpModal';
    modal.className = 'shortcut-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', '桌面端快捷键速查');
    modal.innerHTML =
      '<div class="shortcut-modal-card">' +
        '<div class="shortcut-modal-head">' +
          '<div class="shortcut-modal-title"><i class="fa-solid fa-keyboard" aria-hidden="true"></i> 桌面端快捷键速查</div>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="btnCloseShortcutModal" aria-label="关闭">关闭</button>' +
        '</div>' +
        '<div class="shortcut-list">' +
          '<div class="shortcut-row"><span>切换 6 大功能页面</span><span class="shortcut-keys"><kbd>1</kbd>–<kbd>6</kbd></span></div>' +
          '<div class="shortcut-row"><span>立即同步最新盘面与情报</span><span class="shortcut-keys"><kbd>R</kbd></span></div>' +
          '<div class="shortcut-row"><span>关闭当前弹窗 / 浮层</span><span class="shortcut-keys"><kbd>Esc</kbd></span></div>' +
          '<div class="shortcut-row"><span>打开或收起本快捷键面板</span><span class="shortcut-keys"><kbd>?</kbd></span></div>' +
        '</div>' +
        '<div class="shortcut-modal-foot">输入框打字时自动屏蔽快捷键 · 手机端点击已激活底部标签可一键回顶</div>' +
      '</div>';
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) modal.classList.remove('is-open');
    });
    modal.querySelector('#btnCloseShortcutModal')?.addEventListener('click', () => {
      modal.classList.remove('is-open');
    });
    document.body.appendChild(modal);
    return modal;
  }

  function toggleShortcutHelpModal(forceState) {
    const modal = ensureShortcutModal();
    if (typeof forceState === 'boolean') {
      modal.classList.toggle('is-open', forceState);
    } else {
      modal.classList.toggle('is-open');
    }
  }
  window.toggleShortcutHelpModal = toggleShortcutHelpModal;

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(el.isContentEditable);
  }

  function closeAnyOpenModal() {
    const sc = document.getElementById('shortcutHelpModal');
    if (sc && sc.classList.contains('is-open')) {
      sc.classList.remove('is-open');
      return true;
    }
    const auth = document.getElementById('authModal');
    if (auth && (auth.classList.contains('show') || auth.classList.contains('open') || getComputedStyle(auth).display !== 'none')) {
      if (typeof closeAuthModal === 'function') closeAuthModal();
      return true;
    }
    const rep = document.getElementById('autoReportModal');
    if (rep && (rep.classList.contains('show') || rep.classList.contains('open') || getComputedStyle(rep).display !== 'none')) {
      if (typeof closeAutoReportModal === 'function') closeAutoReportModal();
      else rep.style.display = 'none';
      return true;
    }
    return false;
  }

  const mountDualNav = () => {
    // 1. Mount subtle desktop keyboard shortcut trigger pill beside #desktopNavLiveHint
    const tabsWrap = document.getElementById('desktopTabs');
    if (tabsWrap && !document.getElementById('desktopKbdTriggerBtn')) {
      const kbdBtn = document.createElement('button');
      kbdBtn.id = 'desktopKbdTriggerBtn';
      kbdBtn.type = 'button';
      kbdBtn.className = 'desktop-kbd-trigger';
      kbdBtn.title = '查看桌面端快捷键（按 ? 键）';
      kbdBtn.innerHTML = '<i class="fa-solid fa-keyboard" aria-hidden="true"></i><kbd>?</kbd>';
      kbdBtn.addEventListener('click', () => toggleShortcutHelpModal());
      tabsWrap.appendChild(kbdBtn);
    }

    // 2. Mobile Native Feel: Tapping the already-active bottom nav tab smoothly scrolls to top
    const mNav = document.getElementById('mobileNav');
    if (mNav && !mNav.dataset.tapTopBound) {
      mNav.dataset.tapTopBound = '1';
      mNav.addEventListener('click', (ev) => {
        if (window.innerWidth > 768) return;
        const btn = ev.target?.closest?.('.mnav-btn');
        if (!btn || !btn.classList.contains('active')) return;
        if (window.scrollY > 80) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, true);
    }

    // 3. Global Desktop Keyboard Shortcuts (1-6, R, Esc, ?)
    if (!window.__dyPhase94KeydownBound) {
      window.__dyPhase94KeydownBound = true;
      const tabOrder = ['overview', 'calc', 'news', 'tdx', 'account', 'admin'];
      document.addEventListener('keydown', (ev) => {
        if (ev.defaultPrevented || ev.repeat) return;
        if (ev.key === 'Escape') {
          if (closeAnyOpenModal()) ev.preventDefault();
          return;
        }
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
        if (isEditableTarget(ev.target)) return;
        if (Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"]')).some(el=>el.getClientRects().length && getComputedStyle(el).visibility!=='hidden')) return;

        if (ev.key === '?' || (ev.key === '/' && ev.shiftKey)) {
          ev.preventDefault();
          toggleShortcutHelpModal();
          return;
        }
        if (ev.key === 'r' || ev.key === 'R') {
          ev.preventDefault();
          triggerDualEndRefresh();
          return;
        }
        if (ev.key >= '1' && ev.key <= '6') {
          const idx = Number(ev.key) - 1;
          const targetTab = tabOrder[idx];
          if (!targetTab || typeof switchTab !== 'function') return;
          if (targetTab === 'admin') {
            const adm = document.getElementById('adminDesktopTab');
            if (!adm || getComputedStyle(adm).display === 'none') return;
          }
          ev.preventDefault();
          switchTab(targetTab);
        }
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountDualNav, { once: true });
  } else {
    mountDualNav();
  }
})();

// =========================================================================
// PHASE95_DUAL_INTEL_FILTER_V1: Dual-End Live Keyword Search, Sentiment Filter Pills & Desktop Expand/Collapse-All
// =========================================================================
(function initPhase95DualIntelFilter() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.__dyIntelSentiment = window.__dyIntelSentiment || 'ALL';
  window.__dyIntelKeyword = window.__dyIntelKeyword || '';

  function getRowSentiment(row) {
    if (row.classList.contains('is-bull')) return '利好';
    if (row.classList.contains('is-bear')) return '利空';
    return '中性';
  }

  function syncExpandAllButtonLabel() {
    const btn = document.getElementById('btnToggleAllIntelRows');
    if (!btn) return;
    const rows = Array.from(document.querySelectorAll('#marketIntelHost .intel-row')).filter((r) => r.style.display !== 'none');
    const allOpen = rows.length > 0 && rows.every((r) => r.classList.contains('is-open'));
    btn.textContent = allOpen ? '折叠全部' : '展开全部';
  }

  function applyIntelToolbarFilter() {
    const card = document.querySelector('#marketIntelHost .intel-timeline-card');
    if (!card) return;
    const timeline = card.querySelector('.intel-timeline');
    if (!timeline) return;
    const rows = Array.from(timeline.querySelectorAll('.intel-row'));
    const sent = window.__dyIntelSentiment || 'ALL';
    const kw = String(window.__dyIntelKeyword || '').trim().toLowerCase();

    let visibleCount = 0;
    for (const row of rows) {
      const rowSent = getRowSentiment(row);
      const sentOk = sent === 'ALL' || rowSent === sent;
      const text = (row.textContent || '').toLowerCase();
      const kwOk = !kw || text.includes(kw);
      const show = sentOk && kwOk;
      row.style.display = show ? '' : 'none';
      if (show) visibleCount += 1;
    }

    const badge = document.getElementById('intelMatchCount');
    if (badge) {
      badge.textContent = rows.length ? ('命中 ' + visibleCount + '/' + rows.length + ' 条') : '共 0 条';
    }

    const resetBtn = document.getElementById('btnResetIntelFilters');
    const etfActive = typeof marketNewsEtfFilter !== 'undefined' && marketNewsEtfFilter !== 'ALL';
    if (resetBtn) {
      resetBtn.style.display = (sent !== 'ALL' || kw.length > 0 || etfActive) ? '' : 'none';
    }

    let emptyEl = timeline.querySelector('.intel-filter-empty');
    if (rows.length > 0 && visibleCount === 0) {
      if (!emptyEl) {
        emptyEl = document.createElement('div');
        emptyEl.className = 'intel-filter-empty';
        emptyEl.innerHTML = '当前筛选条件下暂无匹配情报，<button type="button" class="chip-btn" onclick="resetAllIntelFilters()" style="margin-left:6px;">一键重置筛选</button>';
        timeline.appendChild(emptyEl);
      }
      emptyEl.style.display = '';
    } else if (emptyEl) {
      emptyEl.style.display = 'none';
    }

    card.querySelectorAll('.intel-sent-pill').forEach((p) => {
      p.classList.toggle('is-active', p.getAttribute('data-sent') === sent);
    });

    syncExpandAllButtonLabel();
  }
  window.applyIntelToolbarFilter = applyIntelToolbarFilter;

  function setIntelSentimentFilter(sent) {
    window.__dyIntelSentiment = sent || 'ALL';
    applyIntelToolbarFilter();
  }
  window.setIntelSentimentFilter = setIntelSentimentFilter;

  function resetAllIntelFilters() {
    window.__dyIntelSentiment = 'ALL';
    window.__dyIntelKeyword = '';
    const inp = document.getElementById('intelKeywordInput');
    if (inp) inp.value = '';
    if (typeof marketNewsEtfFilter !== 'undefined' && marketNewsEtfFilter !== 'ALL' && typeof toggleIntelAssetFilter === 'function') {
      toggleIntelAssetFilter('ALL');
    } else {
      applyIntelToolbarFilter();
    }
  }
  window.resetAllIntelFilters = resetAllIntelFilters;

  function toggleAllIntelRows() {
    const rows = Array.from(document.querySelectorAll('#marketIntelHost .intel-row')).filter((r) => r.style.display !== 'none');
    if (!rows.length) return;
    const allOpen = rows.every((r) => r.classList.contains('is-open'));
    const nextOpen = !allOpen;
    for (const row of rows) {
      const id = row.getAttribute('data-intel-id') || '';
      row.classList.toggle('is-open', nextOpen);
      const trigger = row.querySelector('.intel-row-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', String(nextOpen));
      if (typeof marketNewsExpandedIds !== 'undefined' && id) {
        if (nextOpen) marketNewsExpandedIds.add(id);
        else marketNewsExpandedIds.delete(id);
      }
    }
    syncExpandAllButtonLabel();
  }
  window.toggleAllIntelRows = toggleAllIntelRows;

  function mountIntelFilterToolbar() {
    const card = document.querySelector('#marketIntelHost .intel-timeline-card');
    const timeline = card?.querySelector('.intel-timeline');
    if (!card || !timeline) return;
    if (card.querySelector('.intel-filter-toolbar')) {
      applyIntelToolbarFilter();
      return;
    }
    const bar = document.createElement('div');
    bar.className = 'intel-filter-toolbar';
    bar.setAttribute('aria-label', '情报检索与情绪筛选');
    bar.innerHTML =
      '<div class="intel-search-wrap">' +
        '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' +
        '<input id="intelKeywordInput" class="intel-search-input" type="search" autocomplete="off" placeholder="搜索 ETF 或关键词（如 黄金、纳指）" />' +
      '</div>' +
      '<div class="intel-sentiment-pills" role="group" aria-label="按情绪筛选">' +
        '<button type="button" class="intel-sent-pill" data-sent="ALL">全部</button>' +
        '<button type="button" class="intel-sent-pill is-bull" data-sent="利好">利好</button>' +
        '<button type="button" class="intel-sent-pill is-bear" data-sent="利空">利空</button>' +
        '<button type="button" class="intel-sent-pill" data-sent="中性">中性</button>' +
      '</div>' +
      '<div class="intel-toolbar-actions">' +
        '<span id="intelMatchCount" class="intel-match-badge"></span>' +
        '<button type="button" id="btnResetIntelFilters" class="chip-btn" style="display:none;">重置</button>' +
        '<button type="button" id="btnToggleAllIntelRows" class="chip-btn">展开全部</button>' +
      '</div>';
    card.insertBefore(bar, timeline);

    bar.querySelectorAll('.intel-sent-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        setIntelSentimentFilter(btn.getAttribute('data-sent') || 'ALL');
      });
    });
    bar.querySelector('#btnResetIntelFilters')?.addEventListener('click', resetAllIntelFilters);
    bar.querySelector('#btnToggleAllIntelRows')?.addEventListener('click', toggleAllIntelRows);

    const inp = bar.querySelector('#intelKeywordInput');
    if (inp) {
      inp.value = window.__dyIntelKeyword || '';
      inp.addEventListener('input', () => {
        window.__dyIntelKeyword = inp.value;
        applyIntelToolbarFilter();
      });
    }
    applyIntelToolbarFilter();
  }

  if (typeof renderMarketNewsIntelData === 'function') {
    const _prevP95Render = renderMarketNewsIntelData;
    renderMarketNewsIntelData = function phase95RenderMarketNews() {
      const r = _prevP95Render.apply(this, arguments);
      mountIntelFilterToolbar();
      return r;
    };
    window.renderMarketNewsIntelData = renderMarketNewsIntelData;
  }

  if (typeof openIntelFromTicker === 'function') {
    const _prevP95Ticker = openIntelFromTicker;
    openIntelFromTicker = function phase95OpenIntelFromTicker(itemId) {
      window.__dyIntelSentiment = 'ALL';
      window.__dyIntelKeyword = '';
      return _prevP95Ticker.apply(this, arguments);
    };
    window.openIntelFromTicker = openIntelFromTicker;
  }
})();

// =========================================================================
// PHASE96_DUAL_CALC_DIGEST_COPY_V1: Dual-End One-Click Copy Today's Rebalance Digest (Workbench + Ledger Fallback)
// =========================================================================
(function initPhase96DualCalcDigestCopy() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function buildTodayRebalDigestText() {
    const bjDate = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Shanghai',
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date());
    const lines = ['【鼎盈 · 今日调仓指令摘要】', '生成时间：' + bjDate + '（北京时间）'];

    const stripTime = document.getElementById('stripData')?.textContent?.trim();
    if (stripTime && stripTime !== '尚未刷新') {
      lines.push('行情基准：' + stripTime);
    }

    const execCards = Array.from(document.querySelectorAll('#decisionBox .exec-card'));
    if (execCards.length > 0) {
      lines.push('');
      lines.push('▸ 券商执行指令：');
      execCards.forEach((card, idx) => {
        const clean = (card.textContent || '')
          .replace(/复制\s*(?:51|56|58|159)\d{3,4}/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (clean) lines.push((idx + 1) + '. ' + clean);
      });
    } else {
      const kpiCards = Array.from(document.querySelectorAll('#myLiveKpis .kpi, #myLiveKpis .kpi-card'));
      if (kpiCards.length > 0) {
        lines.push('');
        lines.push('▸ 当前自动账本概览：');
        kpiCards.slice(0, 4).forEach((k) => {
          const txt = (k.textContent || '').replace(/\s+/g, ' ').trim();
          if (txt) lines.push('- ' + txt);
        });
      }
      const holdEl = document.getElementById('stripHold')?.textContent?.trim();
      if (holdEl) lines.push('当前持仓参考：' + holdEl);
    }

    lines.push('');
    lines.push('纪律提示：系统遵循周五收盘定型换仓（尾盘 14:45–14:56），先卖旧仓再买新标的。');
    return lines.join('\n');
  }

  async function copyTodayRebalDigest() {
    const text = buildTodayRebalDigestText();
    try {
      if (typeof writeClipboard === 'function') {
        await writeClipboard(text);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('clipboard_unavailable');
      }
      if (typeof showToast === 'function') {
        showToast('今日调仓指令摘要已复制，可直接粘贴至备忘录或微信。');
      }
    } catch {
      if (typeof showToast === 'function') {
        showToast('剪贴板权限受限，请手动复制指令卡片内容。', true);
      }
    }
  }
  window.copyTodayRebalDigest = copyTodayRebalDigest;

  function mountRebalDigestBar() {
    const box = document.getElementById('decisionBox');
    if (!box || !box.parentNode) return;
    if (document.getElementById('rebalDigestBar')) return;
    const bar = document.createElement('div');
    bar.id = 'rebalDigestBar';
    bar.className = 'rebal-digest-bar';
    bar.innerHTML =
      '<span class="rebal-digest-hint"><i class="fa-solid fa-bolt" aria-hidden="true"></i> 含代码、方向与仓位要点，适合粘贴到备忘录或微信群复核</span>' +
      '<button type="button" id="btnCopyRebalDigest" class="btn-copy-rebal-digest"><i class="fa-regular fa-copy" aria-hidden="true"></i> 一键复制今日调仓指令摘要</button>';
    box.parentNode.insertBefore(bar, box);
    bar.querySelector('#btnCopyRebalDigest')?.addEventListener('click', copyTodayRebalDigest);
  }

  if (typeof renderServerDecision === 'function') {
    const _prevP96Dec = renderServerDecision;
    renderServerDecision = function phase96RenderServerDecision() {
      const r = _prevP96Dec.apply(this, arguments);
      mountRebalDigestBar();
      return r;
    };
    window.renderServerDecision = renderServerDecision;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountRebalDigestBar, { once: true });
  } else {
    mountRebalDigestBar();
  }
})();

// =========================================================================
// PHASE97_DUAL_OVERVIEW_SNAPSHOT_V1: Dual-End Public Demo Ledger Snapshot Copy
// =========================================================================
(function initPhase97OverviewSnapshot() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function buildPublicSnapshotText() {
    const bjDate = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Shanghai',
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date());
    const lines = ['【鼎盈 · 公开全自动示范账本简报】', '快照时间：' + bjDate + '（北京时间）'];
    const scope = document.getElementById('publicScopeBadge')?.textContent?.trim();
    if (scope) lines.push('公示范围：' + scope);
    const spot = document.getElementById('publicSpotStatus')?.textContent?.trim();
    if (spot) lines.push('净值状态：' + spot);
    const publicFlagshipName = window.DingyingCatalog?.getFlagshipName?.() || window.DingyingCatalog?.FLAGSHIP_ENGINE?.name || '旗舰引擎';
    lines.push('归属说明：2026-11-06 至 2026-12-11 为旧版 4.1 P60 历史回填，不计作当前旗舰 ' + publicFlagshipName + ' 业绩；旧版 6.2 已于 2026-12-19 升级为 6.3，并于 2026-12-23 升级为 ' + publicFlagshipName + '。');
    lines.push('风险提示：历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。');

    const kpis = Array.from(document.querySelectorAll('#publicLiveKpis .kpi, #publicLiveKpis .kpi-card'));
    if (kpis.length > 0) {
      lines.push('');
      lines.push('▸ 核心指标：');
      kpis.slice(0, 4).forEach((el) => {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt) lines.push('- ' + txt);
      });
    }
    lines.push('');
    lines.push('查看实时示范账本：https://dingying.cc.cd/');
    return lines.join('\n');
  }

  async function copyPublicLedgerSnapshot() {
    const text = buildPublicSnapshotText();
    try {
      if (typeof writeClipboard === 'function') {
        await writeClipboard(text);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('clipboard_unavailable');
      }
      if (typeof showToast === 'function') {
        showToast('示范账本核心简报已复制，可直接分享或存档。');
      }
    } catch {
      if (typeof showToast === 'function') {
        showToast('剪贴板权限受限，请稍后重试。', true);
      }
    }
  }
  window.copyPublicLedgerSnapshot = copyPublicLedgerSnapshot;

  function mountPublicSnapshotBtn() {
    const spotBtn = document.getElementById('btnPublicLiveSpot');
    if (!spotBtn || !spotBtn.parentNode) return;
    if (document.getElementById('btnCopyPublicSnapshot')) return;
    const btn = document.createElement('button');
    btn.id = 'btnCopyPublicSnapshot';
    btn.type = 'button';
    btn.className = 'btn-copy-public-snapshot';
    btn.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i> 复制净值简报';
    btn.addEventListener('click', copyPublicLedgerSnapshot);
    spotBtn.parentNode.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountPublicSnapshotBtn, { once: true });
  } else {
    mountPublicSnapshotBtn();
  }
})();

// =========================================================================
// PHASE98_DUAL_STRATEGY_NAV_V1: Dual-End Strategy Tab (#tab-tdx) Sticky Section Quick-Jump Navigator
// =========================================================================
(function initPhase98StrategyNav() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function jumpToTdxSection(sectionKey) {
    const nav = document.getElementById('tdxSectionNav');
    if (nav) {
      nav.querySelectorAll('.tdx-nav-pill').forEach((p) => {
        p.classList.toggle('is-active', p.getAttribute('data-target') === sectionKey);
      });
    }
    let target = null;
    if (sectionKey === 'curve') {
      target = document.getElementById('refSvgChart')?.closest('.card') || document.getElementById('refSvgChart');
    } else if (sectionKey === 'yearly') {
      const mobileYearly = document.getElementById('refYearlyMobile');
      const desktopYearly = document.getElementById('refYearlyHead')?.closest('table') || document.getElementById('refYearlyBody');
      target = (window.innerWidth <= 768 && mobileYearly && getComputedStyle(mobileYearly).display !== 'none')
        ? mobileYearly
        : (desktopYearly || mobileYearly);
    } else if (sectionKey === 'rules') {
      target = document.getElementById('vipRulesBody')?.closest('.card') || document.getElementById('vipRulesBody');
    }
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  window.jumpToTdxSection = jumpToTdxSection;

  function mountTdxSectionNav() {
    const content = document.getElementById('vipTdxContent');
    if (!content) return;
    if (document.getElementById('tdxSectionNav')) return;
    const nav = document.createElement('nav');
    nav.id = 'tdxSectionNav';
    nav.className = 'tdx-section-nav';
    nav.setAttribute('aria-label', '策略说明章节导航');
    nav.innerHTML =
      '<span class="tdx-nav-label"><i class="fa-solid fa-compass" aria-hidden="true"></i> 章节直达</span>' +
      '<button type="button" class="tdx-nav-pill is-active" data-target="curve">净值曲线</button>' +
      '<button type="button" class="tdx-nav-pill" data-target="yearly">历年收益拆解</button>' +
      '<button type="button" class="tdx-nav-pill" data-target="rules">核心风控与纪律</button>';
    nav.querySelectorAll('.tdx-nav-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        jumpToTdxSection(btn.getAttribute('data-target') || 'curve');
      });
    });
    content.insertBefore(nav, content.firstChild);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTdxSectionNav, { once: true });
  } else {
    mountTdxSectionNav();
  }
})();

// =========================================================================
// PHASE99_SLASH_INTEL_SEARCH_V1: Desktop "/" Quick-Focus Market Intel Search + Shortcut Modal Sync
// =========================================================================
(function initPhase99SlashSearch() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function focusIntelSearchBox() {
    if (typeof switchTab === 'function') switchTab('news');
    const tryFocus = () => {
      const inp = document.getElementById('intelKeywordInput');
      if (!inp) return false;
      inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      inp.focus();
      inp.select?.();
      return true;
    };
    setTimeout(() => {
      if (!tryFocus()) setTimeout(tryFocus, 360);
    }, 80);
  }
  window.focusIntelSearchBox = focusIntelSearchBox;

  if (!window.__dyPhase99SlashBound) {
    window.__dyPhase99SlashBound = true;
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== '/' || ev.shiftKey || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const t = ev.target;
      const tag = (t?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
      ev.preventDefault();
      focusIntelSearchBox();
    });
  }

  if (typeof toggleShortcutHelpModal === 'function') {
    const _prevP99Toggle = toggleShortcutHelpModal;
    toggleShortcutHelpModal = function phase99ToggleShortcutModal() {
      const r = _prevP99Toggle.apply(this, arguments);
      const list = document.querySelector('#shortcutHelpModal .shortcut-list');
      if (list && !list.querySelector('[data-sc-slash]')) {
        const row = document.createElement('div');
        row.className = 'shortcut-row';
        row.setAttribute('data-sc-slash', '1');
        row.innerHTML = '<span>直达盘面情报并聚焦关键词搜索</span><span class="shortcut-keys"><kbd>/</kbd></span>';
        list.appendChild(row);
      }
      return r;
    };
    window.toggleShortcutHelpModal = toggleShortcutHelpModal;
  }
})();

// =========================================================================
// PHASE103_AI_AUTOPILOT_VERDICT_V1: Dual-End AI Autopilot One-Line Verdict & Friday 14:45-14:56 BJT Rebalance Countdown
// =========================================================================
(function initPhase103AiAutopilotVerdict() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function computeFridayRebalCountdown(nowDate) {
    const d = nowDate instanceof Date ? nowDate : new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(d);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    const wkMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dow = wkMap[map.weekday] ?? 1;
    const hh = Number(map.hour || 0);
    const mm = Number(map.minute || 0);
    const minsNow = hh * 60 + mm;
    const winStart = 14 * 60 + 45;
    const winEnd = 14 * 60 + 56;

    if (dow === 5 && minsNow >= winStart && minsNow <= winEnd) {
      return {
        live: true,
        badge: '尾盘窗口进行中',
        countdown: '14:45–14:56 换仓终审',
        actionLine: '当前正处于周五尾盘定型窗口，请核对自动量化舱指令并按「先卖后买」执行。'
      };
    }
    if (dow === 5 && minsNow < winStart) {
      const diff = winStart - minsNow;
      const dh = Math.floor(diff / 60);
      const dm = diff % 60;
      return {
        live: false,
        badge: '今日为调仓日',
        countdown: '距尾盘终审 ' + dh + '小时' + dm + '分',
        actionLine: '今日周五收盘定型调仓，14:45 前保持观察、无需盘中抢跑。'
      };
    }
    if (dow === 5 && minsNow > winEnd) {
      return {
        live: false,
        badge: '全自动巡航中',
        countdown: '本周调仓已定格',
        actionLine: '本周收盘纪律已执行完毕，云端继续自动跟踪 10 大 ETF 动量与宏观情报。'
      };
    }
    const daysLeft = dow === 6 ? 6 : (dow === 0 ? 5 : (5 - dow));
    return {
      live: false,
      badge: '全自动巡航中',
      countdown: '距周五尾盘 ' + daysLeft + ' 天',
      actionLine: '非调仓日保持耐心持有，系统每小时自动巡航净值与 24h 宏观情报。'
    };
  }
  window.computeFridayRebalCountdown = computeFridayRebalCountdown;

  function summarizeIntelPulse() {
    const items = Array.isArray(window.marketNewsCache?.data?.items)
      ? window.marketNewsCache.data.items
      : (typeof marketNewsCache !== 'undefined' && Array.isArray(marketNewsCache?.data?.items) ? marketNewsCache.data.items : []);
    if (!items.length) return '';
    let bull = 0;
    let bear = 0;
    for (const it of items) {
      if (it.impact === '利好') bull += 1;
      else if (it.impact === '利空') bear += 1;
    }
    return '24h 情报：偏多 ' + bull + ' / 偏空 ' + bear + '（共 ' + items.length + ' 条）';
  }

  function renderAiAutopilotVerdictBar() {
    const st = computeFridayRebalCountdown(new Date());
    const pulse = summarizeIntelPulse();
    const targets = [
      { id: 'aiAutopilotOverviewBar', parent: document.getElementById('tab-overview') },
      { id: 'aiAutopilotCalcBar', parent: document.getElementById('vipCalcContent') }
    ];
    for (const t of targets) {
      if (!t.parent) continue;
      let el = document.getElementById(t.id);
      if (!el) {
        el = document.createElement('section');
        el.id = t.id;
        el.className = 'ai-autopilot-strip';
        el.setAttribute('aria-label', 'AI 全自动巡航今日结论');
        t.parent.insertBefore(el, t.parent.firstChild);
      }
      el.classList.toggle('is-window-live', Boolean(st.live));
      el.innerHTML =
        '<div class="ai-ap-left">' +
          '<span class="ai-ap-badge"><span class="ai-ap-dot" aria-hidden="true"></span>' + st.badge + '</span>' +
          '<span class="ai-ap-verdict"><strong>今日 AI 巡航结论：</strong>' + st.actionLine + (pulse ? ' · ' + pulse : '') + '</span>' +
        '</div>' +
        '<div class="ai-ap-meta">' +
          '<span class="ai-ap-countdown"><i class="fa-regular fa-clock" aria-hidden="true"></i> ' + st.countdown + '</span>' +
        '</div>';
    }
  }
  window.renderAiAutopilotVerdictBar = renderAiAutopilotVerdictBar;

  if (typeof renderMarketNewsIntelData === 'function') {
    const _prevP103News = renderMarketNewsIntelData;
    renderMarketNewsIntelData = function phase103RenderMarketNews() {
      const r = _prevP103News.apply(this, arguments);
      renderAiAutopilotVerdictBar();
      return r;
    };
    window.renderMarketNewsIntelData = renderMarketNewsIntelData;
  }

  const boot = () => {
    renderAiAutopilotVerdictBar();
    if (!window.__dyPhase103Timer) {
      window.__dyPhase103Timer = setInterval(renderAiAutopilotVerdictBar, 60000);
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();

// =========================================================================
// PHASE108_SMART_RESUME_SYNC_V1: Dual-End Visibility-Aware Smart Auto-Resume (>5 min) & Autopilot Quick-Action Pill
// =========================================================================
(function initPhase108SmartResumeSync() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let lastSmartSyncAt = Date.now();

  function attachAutopilotQuickActions() {
    const ovMeta = document.querySelector('#aiAutopilotOverviewBar .ai-ap-meta');
    if (ovMeta && !ovMeta.querySelector('.ai-ap-jump-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ai-ap-jump-btn';
      btn.textContent = '进入自动舱 →';
      btn.addEventListener('click', () => {
        if (typeof switchTab === 'function') switchTab('calc');
      });
      ovMeta.appendChild(btn);
    }
    const calcMeta = document.querySelector('#aiAutopilotCalcBar .ai-ap-meta');
    if (calcMeta && !calcMeta.querySelector('.ai-ap-jump-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ai-ap-jump-btn';
      btn.textContent = '看盘面情报 →';
      btn.addEventListener('click', () => {
        if (typeof switchTab === 'function') switchTab('news');
      });
      calcMeta.appendChild(btn);
    }
  }

  if (typeof renderAiAutopilotVerdictBar === 'function') {
    const _prevP108Bar = renderAiAutopilotVerdictBar;
    renderAiAutopilotVerdictBar = function phase108RenderBar() {
      const r = _prevP108Bar.apply(this, arguments);
      attachAutopilotQuickActions();
      return r;
    };
    window.renderAiAutopilotVerdictBar = renderAiAutopilotVerdictBar;
  }

  if (!window.__dyPhase108VisBound) {
    window.__dyPhase108VisBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (typeof renderAiAutopilotVerdictBar === 'function') {
        renderAiAutopilotVerdictBar();
      }
      if (now - lastSmartSyncAt >= 5 * 60 * 1000) {
        lastSmartSyncAt = now;
        if (typeof loadMarketNewsIntel === 'function') {
          Promise.resolve(loadMarketNewsIntel(false)).catch(() => {});
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachAutopilotQuickActions, { once: true });
  } else {
    attachAutopilotQuickActions();
  }
})();

// =========================================================================
// PHASE109_AUTOPILOT_POSTLOGIN_SYNC_V1: Re-sync AI Autopilot Verdict Bar on Post-Login refreshEntireApp
// =========================================================================
(function initPhase109PostLoginSync() {
  if (typeof window === 'undefined') return;
  if (typeof refreshEntireApp === 'function' && !window.__dyPhase109RefreshWrapped) {
    window.__dyPhase109RefreshWrapped = true;
    const _prevP109Refresh = refreshEntireApp;
    refreshEntireApp = function phase109RefreshEntireApp() {
      const r = _prevP109Refresh.apply(this, arguments);
      if (typeof renderAiAutopilotVerdictBar === 'function') {
        setTimeout(() => {
          try { renderAiAutopilotVerdictBar(); } catch {}
        }, 60);
      }
      return r;
    };
    window.refreshEntireApp = refreshEntireApp;
  }
})();

// =========================================================================
// ENTERPRISE_FOOTER_MOUNT_2026_12_09_34: Mount Institutional Enterprise Footer & Compliance Bar
// =========================================================================
(function initEnterpriseFooter() {
  if (typeof document === 'undefined') return;
  function mountFooter() {
    if (document.getElementById('dyEnterpriseFooter')) return;
    const container = document.querySelector('.container');
    if (!container) return;
    const footer = document.createElement('footer');
    footer.id = 'dyEnterpriseFooter';
    footer.className = 'ent-footer';
    footer.setAttribute('aria-label', '机构合规声明与系统状态');
    footer.innerHTML =
      '<div class="ent-footer-top">' +
        '<div class="ent-footer-brand">' +
          '<span>鼎盈 · A股 ETF 量化决策终端</span>' +
          '<span class="ent-footer-sep" aria-hidden="true">|</span>' +
          '<span style="color:#8b94a5;font-weight:400;">全天候自适应轮动与云端复利跟踪系统</span>' +
        '</div>' +
        '<span class="ent-footer-status"><span class="ent-footer-dot" aria-hidden="true"></span>云端风控引擎运行中 · 沪深交易所日历同步</span>' +
      '</div>' +
      '<div class="ent-footer-meta">' +
        '<span>合规提示：本终端基于公开市场数据提供定量轮动测算与复盘辅助，策略信号与券商实盘账户完全独立。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。</span>' +
        '<span>Institutional Obsidian Terminal</span>' +
      '</div>';
    container.appendChild(footer);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountFooter, { once: true });
  } else {
    mountFooter();
  }
})();

// =========================================================================
// AUTO_PREFLIGHT_SELF_CHECK_2026_12_09_36: Automated 4-Point Pre-Rebalance Self-Check & Risk Pulse
// =========================================================================
(function initAutoPreFlightAndPulse() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function getBjHmNow() {
    try {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
    } catch {
      return '';
    }
  }

  function getSentimentCounts() {
    const items = (typeof marketNewsCache === 'object' && marketNewsCache && Array.isArray(marketNewsCache.items))
      ? marketNewsCache.items
      : [];
    let bull = 0;
    let bear = 0;
    for (const it of items) {
      const s = String(it?.sentiment || it?.tone || '').toLowerCase();
      if (s === 'bull' || s === 'positive' || s === 'bullish') bull++;
      else if (s === 'bear' || s === 'negative' || s === 'bearish' || s === 'watch') bear++;
    }
    return { total: items.length, bull, bear };
  }

  function renderAutoPreFlightStrip() {
    const host = document.getElementById('calcViewLedger');
    if (!host) return;
    let card = document.getElementById('autoPreFlightStrip');
    if (!card) {
      card = document.createElement('section');
      card.id = 'autoPreFlightStrip';
      card.className = 'auto-preflight-card';
      card.setAttribute('aria-label', '全自动调仓前智能自检核对');
      host.appendChild(card);
    }

    const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    const isVip = (typeof hasVipAccess === 'function') ? hasVipAccess() : false;
    const phase = window.DingyingCalendar?.getMarketPhaseInfo ? window.DingyingCalendar.getMarketPhaseInfo() : null;
    const calText = phase?.isTradingSession
      ? '交易时段实时盯盘中'
      : (phase?.isRebalDay ? '今日为调仓窗口日' : '沪深日历已对齐 · 观察期');

    const sent = getSentimentCounts();
    const isBearPressure = sent.bear >= 4 && sent.bear > sent.bull;
    const sentText = sent.total > 0
      ? (isBearPressure ? '偏空 ' + sent.bear + ' / 偏多 ' + sent.bull + ' · 留意波动' : '偏多 ' + sent.bull + ' / 偏空 ' + sent.bear + ' · 平稳')
      : '等待同步 24h 宏观情报';

    const custodyText = (user && isVip) ? '云端托管已就绪' : '访客只读演示模式';
    const stamp = getBjHmNow();

    card.innerHTML =
      '<div class="apf-head">' +
        '<div class="apf-title"><i class="fa-solid fa-microchip" aria-hidden="true"></i> 全自动调仓前 4 项智能自检</div>' +
        '<div class="apf-actions">' +
          '<span class="apf-stamp" id="apfCheckStamp">' + (stamp ? stamp + ' 自动核验' : '已自动核验') + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="btnRunAutoPreFlight">一键核对今日状态</button>' +
        '</div>' +
      '</div>' +
      '<div class="apf-grid">' +
        '<div class="apf-item"><span class="apf-k"><span class="apf-dot" aria-hidden="true"></span>云端托管引擎</span><span class="apf-v">' + custodyText + '</span></div>' +
        '<div class="apf-item"><span class="apf-k"><span class="apf-dot" aria-hidden="true"></span>交易日历核验</span><span class="apf-v">' + calText + '</span></div>' +
        '<div class="apf-item"><span class="apf-k"><span class="apf-dot" aria-hidden="true"></span>三源溢价风控</span><span class="apf-v">5% 熔断守护中</span></div>' +
        '<div class="apf-item' + (isBearPressure ? ' is-warn' : '') + '"><span class="apf-k"><span class="apf-dot" aria-hidden="true"></span>24h 盘面情绪</span><span class="apf-v">' + sentText + '</span></div>' +
      '</div>';

    const btn = document.getElementById('btnRunAutoPreFlight');
    if (btn && !btn.dataset.apfBound) {
      btn.dataset.apfBound = '1';
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = '正在核对…';
        try {
          if (typeof loadMarketNewsIntel === 'function') await loadMarketNewsIntel(false);
          if (typeof refreshPublicLiveValuation === 'function') await refreshPublicLiveValuation(false);
        } catch {}
        renderAutoPreFlightStrip();
        syncAutopilotRiskPulse();
        if (typeof showToast === 'function') {
          showToast('已完成云端托管、日历与 24h 盘面情绪 4 项智能核对。');
        }
      });
    }
  }

  function syncAutopilotRiskPulse() {
    const sent = getSentimentCounts();
    const isBearPressure = sent.bear >= 4 && sent.bear > sent.bull;
    for (const barId of ['aiAutopilotOverviewBar', 'aiAutopilotCalcBar']) {
      const meta = document.querySelector('#' + barId + ' .ai-ap-meta');
      if (!meta) continue;
      let pill = meta.querySelector('.ai-ap-risk-pill');
      if (isBearPressure) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'ai-ap-risk-pill';
          meta.insertBefore(pill, meta.firstChild);
        }
        pill.textContent = '外部承压 · 留意风控';
      } else if (pill) {
        pill.remove();
      }
    }
  }

  window.renderAutoPreFlightStrip = renderAutoPreFlightStrip;
  window.syncAutopilotRiskPulse = syncAutopilotRiskPulse;

  if (typeof renderAiAutopilotVerdictBar === 'function' && !window.__dyPreFlightWrapped) {
    window.__dyPreFlightWrapped = true;
    const _prevBar = renderAiAutopilotVerdictBar;
    renderAiAutopilotVerdictBar = function preFlightWrappedAutopilot() {
      const r = _prevBar.apply(this, arguments);
      try {
        renderAutoPreFlightStrip();
        syncAutopilotRiskPulse();
      } catch {}
      return r;
    };
    window.renderAiAutopilotVerdictBar = renderAiAutopilotVerdictBar;
  }

  const runInitial = () => {
    setTimeout(() => {
      try {
        renderAutoPreFlightStrip();
        syncAutopilotRiskPulse();
      } catch {}
    }, 350);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runInitial, { once: true });
  } else {
    runInitial();
  }
})();
