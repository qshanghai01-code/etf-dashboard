// First-screen context, source-aware account hints and audience-specific ordering.
let summaryDecision = null, marketFetchInFlight = false, accountDifferenceAcknowledged = '';

function setMarketBusy(busy) {
  marketFetchInFlight=busy;
  document.querySelectorAll('[data-market-refresh]').forEach(button=>{button.disabled=busy;button.setAttribute('aria-busy',String(busy));if(button.dataset.summaryRefresh==='true')button.textContent=busy?'正在更新…':'刷新行情';});
}
function planSummaryMarkup(decision,message) {
  const preset=window.DingyingCatalog.resolvePreset(byId('stratMode').value,byId('poolType').value);
  const summary=decision?.summary,ready=!!(summary&&summary.expiresAt>Date.now());
  const headline=ready?decision.headline:'先核对数据，再查看当前参考';
  const state=ready?'观察参考已生成':preferencesNeedReview?'参数待确认':marketFetchInFlight?'行情更新中':'待核对';
  const explanation=ready?'当前为观察参考，不是已确认的周收盘计划。':message||'刷新行情，并核对账户总资产、持仓与费用。';
  const inputCapital=Number(byId('capital').value),select=byId('curHold');
  const currentHold=select.options[select.selectedIndex]?.textContent||'待核对';
  return `<div class="summary-heading"><div><span class="summary-kicker">当前工作台 · ${escapeHtml(preset.label)}</span><h2>${escapeHtml(headline)}</h2><p>${escapeHtml(explanation)}</p></div><span class="pill ${ready?'pill-top':'pill-warn'}">${state}</span></div><div class="summary-facts"><div><span>行情时点</span><strong>${ready?escapeHtml(formatBjTime(decision.context.marketAsOf)):'尚未通过核对'}</strong></div><div><span>计划输入总资产</span><strong>${moneyText(inputCapital)}</strong></div><div><span>计划输入持仓</span><strong>${escapeHtml(currentHold)}</strong></div></div><div class="summary-actions"><button class="btn btn-primary" data-market-refresh data-summary-refresh="true" onclick="fetchLiveMarketData(false)" ${marketFetchInFlight?'disabled':''}>${marketFetchInFlight?'正在更新…':'刷新行情'}</button><button class="btn btn-ghost" data-copy-plan onclick="copyOrderMemo()" ${ready&&summary.copyable?'':'disabled'}>复制参考摘要</button><button class="btn summary-link" onclick="jumpToCalcStep(event,3)">查看价格、数量和核对说明 ↓</button></div><div class="summary-footnote">${ready?`有效至 ${escapeHtml(formatBjTime(summary.expiresAt))}；修改参数后立即失效。`:'未就绪时不复制旧参考，也不记录模拟成交。'}</div>`;
}
function renderPlanSummary(decision = null,message = '') {
  const box=byId('planSummary');if(!box||!window.DingyingCatalog)return;
  summaryDecision=decision;
  box.innerHTML=planSummaryMarkup(decision,message);
  box.classList.toggle('is-ready',!!decision?.summary);
  refreshAccountConsistency();
}
function accountDifferenceState() {
  if(!hasVipAccess())return null;
  const ledger=loadMyLiveLedger(),m=computeLivePortfolioMetrics(ledger,liveSpotPrices);
  if(!m.valid||!m.hasTrades)return null;
  const codes=m.openPositions.map(p=>p.code),input=byId('curHold').value,capital=Number(byId('capital').value);
  const holdingMismatch=codes.length>1||(codes.length===1?input!==codes[0]:input!=='NONE');
  const capitalMismatch=isNumber(m.totalEquity)&&Number.isFinite(capital)&&Math.abs(capital-m.totalEquity)>1;
  if(!holdingMismatch&&!capitalMismatch)return null;
  const signature=JSON.stringify([getMyLedgerKey(),planInputs(),safeStorageGet(getMyLedgerKey()),liveSpotStamp]);
  return {m,signature,holdingMismatch,capitalMismatch,input,capital,codes};
}
function refreshAccountConsistency() {
  const box=byId('accountConsistencyNotice');if(!box)return;
  const diff=accountDifferenceState();
  if(!diff||diff.signature===accountDifferenceAcknowledged){box.hidden=true;box.innerHTML='';return;}
  const holdings=diff.m.openPositions.map(p=>`${p.code} ${p.shares.toLocaleString()} 股`).join('、')||'无持仓';
  box.hidden=false;
  box.innerHTML=`<div><strong>计划输入与本地账本不同，请核对来源</strong><p>账本记录：${escapeHtml(holdings)}；总资产估值 ${moneyText(diff.m.totalEquity)}${diff.m.estimated?'（含最近成交价）':''}。两者可能对应不同账户或不同记录时点，不会自动覆盖你的输入。</p></div><div class="account-hint-actions"><button class="btn btn-ghost btn-sm" onclick="openPersonalLedger()">查看账本</button>${diff.codes.length<=1?'<button class="btn btn-ghost btn-sm" onclick="applyLedgerAccountAfterConfirm()">核对后带入账本</button>':'<span>多持仓暂不自动带入单标的表单</span>'}<button class="btn btn-ghost btn-sm" onclick="acknowledgeAccountDifference()">本次继续手动填写</button></div>`;
}
function acknowledgeAccountDifference() { const state=accountDifferenceState();if(state)accountDifferenceAcknowledged=state.signature;refreshAccountConsistency(); }
function applyLedgerAccountAfterConfirm() {
  if(!hasVipAccess())return;
  const m=computeLivePortfolioMetrics(loadMyLiveLedger(),liveSpotPrices);
  if(!m.valid||m.openPositions.length>1||!isNumber(m.totalEquity)||m.estimated){showToast('账本尚缺完整估值或包含多持仓，本次不自动带入。请先核对记录和行情。',true);return;}
  try {
    if(m.openPositions.length)window.DingyingPlanning.inspectMarketSnapshot(latestMarketBars,m.openPositions.map(p=>p.code),latestMarketMeta);
  }catch(e){showToast('该持仓的行情时点尚未就绪，请先选择相应持仓并刷新。',true);return;}
  if(m.totalEquity<1000||m.totalEquity>1e8){showToast('账本估值超出当前计划输入范围，请手动核对。',true);return;}
  const hold=m.openPositions[0]?.code||'NONE';
  if(!confirm(`将带入本地账本的估值与持仓：\n总资产估算：${moneyText(m.totalEquity)}\n主要持仓：${hold==='NONE'?'空仓':hold}\n行情时点：${liveSpotStamp||'无持仓，无需行情估值'}\n账本未必完整，估值不等于券商可用资金；请确认是同一个账户。`))return;
  byId('capital').value=m.totalEquity.toFixed(2);byId('curHold').value=hold;accountDifferenceAcknowledged='';recalc();showToast('已带入经你确认的账本信息，请继续核对券商可用资金。');
}
function syncAudienceLayout() {
  const vip=hasVipAccess(),overview=byId('tab-overview'),teaser=byId('vipTeaserBanner'),calendar=byId('overviewCalBanner');
  if(!overview||!teaser||!calendar)return;
  document.body.classList.toggle('audience-vip',vip);
  teaser.hidden=vip;
  if(!vip)overview.insertBefore(teaser,calendar);
  const title=byId('overviewNextTitle'),primary=byId('overviewPrimaryAction'),secondary=byId('overviewSecondaryAction');
  if(title)title.textContent=vip?'先看当前参考，再核对你的账户。':'每周的计划更清楚，每笔成交有记录。';
  if(primary){primary.textContent=vip?'打开本周工作台 →':'了解会员权益与开通方式 →';primary.onclick=vip?()=>switchTab('calc'):()=>{switchTab('account');byId('membershipInfo')?.scrollIntoView({behavior:'smooth'});};}
  if(secondary){secondary.textContent=vip?'打开我的实盘账本':'查看使用说明';secondary.onclick=vip?openPersonalLedger:()=>switchTab('tdx');}
}
function updateEmptyPublicPresentation(metrics) {
  const card=byId('publicLedgerCard');if(!card)return;
  const compact=!hasVipAccess()&&metrics?.valid&&!metrics.hasTrades;
  card.classList.toggle('is-empty-public',!!compact);
}
function initWorkspaceR2() {
  initLedgerWorkbenchUi();
  document.querySelectorAll('.field').forEach(field=>{const label=field.querySelector('label'),input=field.querySelector('input:not([type=checkbox]),select');if(label&&input?.id&&!label.htmlFor)label.htmlFor=input.id;});
}
