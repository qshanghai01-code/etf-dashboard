// Personal ledger browsing and edit drafts. No draft is saved before confirmation.
let ledgerViewState = { owner:'', query:'', type:'ALL', from:'', to:'', page:1, pageSize:20 };
let ledgerEditing = null, ledgerEditDraft = null, ledgerFilterTimer = 0;

function ensureLedgerViewOwner() {
  const owner=getMyLedgerKey();
  if (ledgerViewState.owner!==owner) {
    ledgerViewState={owner,query:'',type:'ALL',from:'',to:'',page:1,pageSize:20};
    ledgerEditing=null;ledgerEditDraft=null;
    if(byId('myTradeFormWrap')) { cancelLedgerEdit();byId('myTradeFormWrap').style.display='none'; }
  }
}
function renderLedgerWorkbench(ledger) {
  ensureLedgerViewOwner();
  const box=byId('ledgerWorkbench');if(!box)return;
  const f=ledgerViewState;
  box.innerHTML=`<div class="ledger-list-title"><div><strong>全部流水</strong><span>按日期、标的或备注查找，编辑前先核对变化</span></div><button class="btn btn-ghost btn-sm" onclick="startNewLedgerRecord()">新增记录</button></div><div class="ledger-filters"><div class="field ledger-search"><label for="ledgerSearch">标的 / 备注</label><input id="ledgerSearch" type="search" maxlength="100" placeholder="代码、名称或备注" value="${escapeHtml(f.query)}" oninput="setLedgerFilter('query',this.value)" /></div><div class="field"><label for="ledgerTypeFilter">流水类型</label><select id="ledgerTypeFilter" onchange="setLedgerFilter('type',this.value)">${[['ALL','全部类型'],['BUY','买入'],['SELL','卖出'],['DEPOSIT','入金'],['WITHDRAW','出金']].map(([v,label])=>`<option value="${v}" ${f.type===v?'selected':''}>${label}</option>`).join('')}</select></div><div class="field"><label for="ledgerFrom">起始日期</label><input id="ledgerFrom" type="date" value="${escapeHtml(f.from)}" onchange="setLedgerFilter('from',this.value)" /></div><div class="field"><label for="ledgerTo">截止日期</label><input id="ledgerTo" type="date" value="${escapeHtml(f.to)}" onchange="setLedgerFilter('to',this.value)" /></div><button class="btn btn-ghost btn-sm" onclick="clearLedgerFilters()">清除筛选</button></div><div id="ledgerFilterMessage" role="status"></div><div id="ledgerRows"></div><div class="ledger-pagination"><span id="ledgerPageInfo" aria-live="polite"></span><div><label for="ledgerPageSize">每页</label><select id="ledgerPageSize" onchange="setLedgerFilter('pageSize',this.value)">${[10,20,50].map(n=>`<option value="${n}" ${f.pageSize===n?'selected':''}>${n} 条</option>`).join('')}</select><button id="ledgerPrevPage" class="btn btn-ghost btn-sm" onclick="goLedgerPage(-1)">上一页</button><button id="ledgerNextPage" class="btn btn-ghost btn-sm" onclick="goLedgerPage(1)">下一页</button></div></div><div id="ledgerEditHistory"></div>`;
  renderLedgerRows(ledger);renderLocalEditHistory();
}
function renderLedgerRows(ledger = loadMyLiveLedger()) {
  const checked=window.DingyingLedger.validateLedger(ledger),box=byId('ledgerRows');if(!box)return;
  if(!checked.ok){box.innerHTML=ledgerErrorHtml(checked.issues);return;}
  const result=window.DingyingWorkbench.selectLedgerEvents(checked.ledger,ledgerViewState);ledgerViewState.page=result.page;
  byId('ledgerFilterMessage').innerHTML=result.error?`<div class="alert alert-warn">${escapeHtml(result.error)} 原账本 ${result.total} 条记录未改动。</div>`:'';
  const actions=ev=>`<div class="row-actions"><button class="chip-btn" data-edit-event="${escapeHtml(ev.id)}" onclick="beginLedgerEdit('${escapeHtml(ev.id)}')">编辑</button><button class="chip-btn row-delete" onclick="deleteMyLedgerEvent('${escapeHtml(ev.id)}')">删除</button></div>`;
  const rows=result.events.map(ev=>{const p=eventPresentation(ev);return `<tr><td>${escapeHtml(ev.date)}</td><td><span class="pill ${p.tone}">${escapeHtml(p.label)}</span></td><td class="trade-detail">${escapeHtml(p.detail)}${ev.note?`<small class="trade-note">${escapeHtml(ev.note)}</small>`:''}</td><td>${actions(ev)}</td></tr>`;}).join('');
  const cards=result.events.map(ev=>{const p=eventPresentation(ev);return `<article class="etf-mcard"><div class="etf-mcard-top"><strong>${escapeHtml(ev.date)} <span class="pill ${p.tone}">${escapeHtml(p.label)}</span></strong>${actions(ev)}</div><p class="trade-detail">${escapeHtml(p.detail)}</p>${ev.note?`<p class="trade-note">${escapeHtml(ev.note)}</p>`:''}</article>`;}).join('');
  const empty=result.total?'当前筛选下没有记录，可清除筛选查看全部。':'尚无流水，成交后再录入真实记录。';
  box.innerHTML=`<div class="desktop-table-wrap"><table class="left-tbl"><thead><tr><th>日期</th><th>类型</th><th>成交明细 / 备注</th><th>操作</th></tr></thead><tbody>${rows||`<tr><td colspan="4" class="muted-copy">${empty}</td></tr>`}</tbody></table></div><div class="mobile-cards-wrap">${cards||`<div class="empty-live">${empty}</div>`}</div>`;
  byId('ledgerPageInfo').textContent=`共 ${result.total} 条 · 筛选 ${result.matched} 条 · 第 ${result.page} / ${result.pages} 页`;
  byId('ledgerPrevPage').disabled=result.page<=1;byId('ledgerNextPage').disabled=result.page>=result.pages;
}
function setLedgerFilter(key,value) {
  if(!['query','type','from','to','pageSize'].includes(key))return;
  ledgerViewState[key]=key==='pageSize'?Number(value):value;ledgerViewState.page=1;
  clearTimeout(ledgerFilterTimer);ledgerFilterTimer=setTimeout(()=>renderLedgerRows(),key==='query'?120:0);
}
function clearLedgerFilters() {
  const owner=getMyLedgerKey();ledgerViewState={owner,query:'',type:'ALL',from:'',to:'',page:1,pageSize:20};renderLedgerWorkbench(loadMyLiveLedger());
}
function goLedgerPage(delta) { ledgerViewState.page+=delta;renderLedgerRows(); }
function ledgerFormValues() {
  const code=byId('myEvCode').value;
  return { type:byId('myEvType').value,date:byId('myEvDate').value,code,name:ETF_NAMES[code]||code,price:byId('myEvPrice').value,shares:byId('myEvShares').value,fee:byId('myEvFee').value,note:byId('myEvNote').value };
}
function setLedgerEditorMode() {
  const editing=!!ledgerEditing;
  byId('myTradeFormTitle').textContent=editing?'编辑实际记录 · 先预览，后保存':'录入成交或资金变动';
  byId('btnSaveMyEvent').textContent=editing?'预览本次修改':'保存此条实际成交记录';
  byId('cancelLedgerEdit').hidden=!editing;
  const initial=byId('myEvType').querySelector('option[value="INIT"]');if(initial)initial.disabled=editing;
}
function invalidateLedgerEditPreview() {
  ledgerEditDraft=null;
  const box=byId('ledgerEditReview');if(box){box.innerHTML='';box.hidden=true;}
}
function cancelLedgerEdit() {
  ledgerEditing=null;invalidateLedgerEditPreview();setLedgerEditorMode();
  byId('myEvType').value='BUY';byId('myEvDate').value=todayIsoBj();byId('myEvPrice').value='';byId('myEvShares').value='';byId('myEvFee').value='5';byId('myEvNote').value='';onMyEvTypeChange();
}
function startNewLedgerRecord() {
  if(!hasVipAccess())return;
  if(ledgerEditing&&!confirm('放弃当前未保存的编辑，改为新增记录？原记录不会改变。'))return;
  cancelLedgerEdit();byId('myTradeFormWrap').style.display='block';
  if(typeof ensureLedgerSpotPrices==='function')ensureLedgerSpotPrices(false);
  if(typeof renderLedgerTradeAssist==='function')renderLedgerTradeAssist('my',true);
  byId('myTradeFormWrap').scrollIntoView({behavior:'smooth',block:'start'});byId('myEvDate').focus({preventScroll:true});
}
function beginLedgerEdit(id) {
  if(!hasVipAccess())return;
  if(ledgerEditing&&ledgerEditing.id!==id&&!confirm('放弃当前未保存的编辑，查看另一条记录？'))return;
  const raw=safeStorageGet(getMyLedgerKey()),ledger=loadMyLiveLedger(),checked=window.DingyingLedger.validateLedger(ledger);
  if(!checked.ok){setLedgerFeedback(checked.issues[0]);return;}
  const ev=checked.ledger.events.find(row=>row.id===id);if(!ev){setLedgerFeedback('记录已变化，请刷新账本。');return;}
  ledgerEditing={id,owner:getMyLedgerKey(),baseRaw:raw,baseLedger:checked.ledger};invalidateLedgerEditPreview();
  byId('myEvType').value=ev.type;byId('myEvDate').value=ev.date;
  if(ev.code)byId('myEvCode').value=ev.code;
  byId('myEvPrice').value=ev.price??'';byId('myEvShares').value=ev.shares??ev.amount??'';byId('myEvFee').value=ev.fee??0;byId('myEvNote').value=ev.note||'';
  onMyEvTypeChange();setLedgerEditorMode();byId('myTradeFormWrap').style.display='block';
  byId('myTradeFormWrap').scrollIntoView({behavior:'smooth',block:'start'});byId('myEvDate').focus({preventScroll:true});
}
function editorStillCurrent() {
  if(!ledgerEditing || ledgerEditing.owner!==getMyLedgerKey())throw new Error('账号或编辑上下文已变化，请重新打开记录。');
  if(safeStorageGet(getMyLedgerKey())!==ledgerEditing.baseRaw)throw new Error('账本已在其他操作中更新，本次没有覆盖。请取消编辑并重新打开记录。');
}
function previewLedgerEdit() {
  try {
    editorStillCurrent();const values=ledgerFormValues();
    const result=window.DingyingWorkbench.createLedgerEdit(ledgerEditing.baseLedger,ledgerEditing.id,values);
    if(!result.ok)throw new Error(result.issues[0]);
    if(JSON.stringify(result.before)===JSON.stringify(result.after)){setLedgerFeedback('记录内容没有变化，无需保存。',true);return;}
    const beforeMetrics=computeLivePortfolioMetrics(ledgerEditing.baseLedger,liveSpotPrices),afterMetrics=computeLivePortfolioMetrics(result.ledger,liveSpotPrices);
    ledgerEditDraft={...result,signature:JSON.stringify(values),owner:getMyLedgerKey()};
    const describe=row=>{const p=eventPresentation(row);return `<strong>${escapeHtml(row.date)} · ${escapeHtml(p.label)}</strong><p>${escapeHtml(p.detail)}</p><small>备注：${escapeHtml(row.note||'无')}</small>`;};
    const box=byId('ledgerEditReview');box.hidden=false;
    box.innerHTML=`<div class="edit-review-heading"><strong>修改预览 · 尚未保存</strong><span>同日处理顺序保持不变</span></div><div class="edit-comparison"><div><label>原记录</label>${describe(result.before)}</div><div><label>修改后</label>${describe(result.after)}</div></div><div class="edit-impact"><span>账本现金：${moneyText(beforeMetrics.cash)} → ${moneyText(afterMetrics.cash)}</span><span>累计盈亏估算：${signedMoneyText(beforeMetrics.totalPnl)} → ${signedMoneyText(afterMetrics.totalPnl)}</span></div><p class="muted-copy">影响值按当前可用行情估算，不代表券商结果。请核对成交回报后确认；未确认前原账本不变。</p><div class="row-actions"><button class="btn btn-primary" id="confirmLedgerEditButton" onclick="confirmLedgerEdit()">确认保存这次修改</button><button class="btn btn-ghost" onclick="invalidateLedgerEditPreview()">返回编辑</button></div>`;
    box.scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(e){invalidateLedgerEditPreview();setLedgerFeedback(e.message);}
}
function localLedgerEditHistoryKey() { return 'dingying_r2_ledger_edits:' + (getCurrentUser()?.id || 'none'); }
function recordLocalLedgerEdit(before,after) {
  const key=localLedgerEditHistoryKey();let entries=[];
  try{const parsed=JSON.parse(safeStorageGet(key)||'[]');if(Array.isArray(parsed))entries=parsed;}catch{}
  entries.unshift({at:Date.now(),id:after.id,before,after});
  return safeStorageSet(key,JSON.stringify(entries.slice(0,20)));
}
function renderLocalEditHistory() {
  const box=byId('ledgerEditHistory');if(!box)return;
  let entries=[];try{const parsed=JSON.parse(safeStorageGet(localLedgerEditHistoryKey())||'[]');if(Array.isArray(parsed))entries=parsed.filter(x=>x&&x.before&&x.after&&Number.isFinite(x.at)).slice(0,20);}catch{}
  if(!entries.length){box.innerHTML='';return;}
  box.innerHTML=`<details class="local-edit-history"><summary>最近编辑记录（本机） · ${entries.length} 条</summary><p class="muted-copy">仅供本机核对，不是服务器审计；主账本导出不包含此操作日志。上次保存仍可通过撤销恢复。</p>${entries.map(x=>`<div><strong>${escapeHtml(formatBjTime(x.at))}</strong><p>${escapeHtml(x.before.date)} ${escapeHtml(eventPresentation(x.before).detail)} → ${escapeHtml(x.after.date)} ${escapeHtml(eventPresentation(x.after).detail)}</p></div>`).join('')}</details>`;
}
function confirmLedgerEdit() {
  if(!hasVipAccess() || !ledgerEditDraft)return;
  try {
    editorStillCurrent();const draft=ledgerEditDraft;
    if(draft.owner!==getMyLedgerKey() || draft.signature!==JSON.stringify(ledgerFormValues()))throw new Error('表单已变化，请重新预览再保存。');
    const checked=window.DingyingLedger.validateLedger(draft.ledger);if(!checked.ok)throw new Error(checked.issues[0]);
    saveMyLiveLedger(checked.ledger);
    const logged=recordLocalLedgerEdit(draft.before,draft.after);
    cancelLedgerEdit();renderMyLiveDashboard();refreshAccountConsistency();
    setLedgerFeedback(logged?'修改已保存，现金与持仓已重新核对；可撤销上次保存。':'修改已保存，但本机编辑日志写入失败，请导出备份。',logged);
  }catch(e){invalidateLedgerEditPreview();setLedgerFeedback(e.message);}
}
function submitPersonalLedgerR2() {
  if(ledgerEditing)return previewLedgerEdit();
  savePersonalEventV2();refreshAccountConsistency();
}
function initLedgerWorkbenchUi() {
  byId('myTradeFormWrap').addEventListener('input',invalidateLedgerEditPreview);
  byId('myTradeFormWrap').addEventListener('change',invalidateLedgerEditPreview);
  setLedgerEditorMode();
}
