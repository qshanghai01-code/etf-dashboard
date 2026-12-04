export const LEDGER_TYPES = ['BUY', 'SELL', 'DEPOSIT', 'WITHDRAW'];
const cents = value => Math.round(Number(value) * 100);
const finite = value => typeof value === 'number' && Number.isFinite(value);

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
}

export function beijingDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = type => parts.find(p => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function validateLedger(input, { today = beijingDate(), maxEvents = 2000 } = {}) {
  const fail = message => ({ ok: false, issues: [message], ledger: null });
  if (!input || typeof input !== 'object' || !Array.isArray(input.events)) return fail('账本格式无效，请导入完整账本文件。');
  if (!finite(input.initialCapital) || input.initialCapital <= 0 || input.initialCapital > 1e9) return fail('初始本金必须为有效正数，且不超过 10 亿元。');
  if (!isIsoDate(input.startDate) || input.startDate > today) return fail('起算日期无效或晚于今天。');
  if (input.events.length > maxEvents) return fail(`单本账本最多支持 ${maxEvents} 条流水，请先导出归档。`);
  const ids = new Set(), events = [];
  for (let i = 0; i < input.events.length; i++) {
    const ev = input.events[i], prefix = `第 ${i + 1} 条流水：`;
    if (!ev || !LEDGER_TYPES.includes(ev.type)) return fail(prefix + '流水类型无效。');
    if (typeof ev.id !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(ev.id) || ids.has(ev.id)) return fail(prefix + '记录编号无效或重复。');
    ids.add(ev.id);
    if (!isIsoDate(ev.date) || ev.date < input.startDate || ev.date > today) return fail(prefix + '日期应在账本起算日与今天之间。');
    const fee = ev.fee === undefined ? 0 : ev.fee;
    if (!finite(fee) || fee < 0 || fee > 1e6) return fail(prefix + '手续费无效。');
    const row = { id: ev.id, ts: finite(ev.ts) && ev.ts >= 0 ? ev.ts : 0, date: ev.date, type: ev.type, fee: cents(fee) / 100 };
    if (ev.note !== undefined) {
      if (typeof ev.note !== 'string' || ev.note.length > 200) return fail(prefix + '备注须为不超过 200 字的文字。');
      if (ev.note.trim()) row.note = ev.note.trim();
    }
    if (ev.type === 'BUY' || ev.type === 'SELL') {
      if (typeof ev.code !== 'string' || !/^\d{6}$/.test(ev.code)) return fail(prefix + 'ETF 代码应为 6 位数字。');
      if (!finite(ev.price) || ev.price <= 0 || ev.price > 1e6 || !Number.isSafeInteger(ev.shares) || ev.shares <= 0 || ev.shares > 1e9) return fail(prefix + '成交价应为正数，股数应为正整数。');
      if (!Number.isSafeInteger(cents(ev.price * ev.shares))) return fail(prefix + '成交金额超出支持范围。');
      Object.assign(row, { code: ev.code, name: String(ev.name || ev.code).slice(0, 24), price: ev.price, shares: ev.shares });
    } else {
      if (!finite(ev.amount) || ev.amount <= 0 || ev.amount > 1e9) return fail(prefix + '资金变动金额无效。');
      if (row.fee !== 0) return fail(prefix + '出入金记录不接受交易手续费，请核对券商回报。');
      row.amount = cents(ev.amount) / 100;
    }
    events.push(row);
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts);
  let cash = cents(input.initialCapital);
  const positions = new Map();
  for (const ev of events) {
    if (ev.type === 'BUY') {
      const cost = cents(ev.price * ev.shares) + cents(ev.fee);
      if (cost > cash) return fail(`${ev.date} 买入 ${ev.code} 后现金不足；请先补录入金或核对数量与费用。`);
      cash -= cost;
      positions.set(ev.code, (positions.get(ev.code) || 0) + ev.shares);
    } else if (ev.type === 'SELL') {
      const held = positions.get(ev.code) || 0;
      if (ev.shares > held) return fail(`${ev.date} 卖出 ${ev.code} ${ev.shares} 股，但当时仅有 ${held} 股；请先补齐买入记录。`);
      cash += cents(ev.price * ev.shares) - cents(ev.fee);
      positions.set(ev.code, held - ev.shares);
    } else if (ev.type === 'DEPOSIT') cash += cents(ev.amount);
    else cash -= cents(ev.amount);
    if (cash < 0) return fail(`${ev.date} ${ev.type === 'WITHDRAW' ? '出金超过可用现金' : '手续费超过可用现金'}，记录未保存。`);
    if (!Number.isSafeInteger(cash)) return fail('账本金额超出支持范围。');
  }
  return { ok: true, issues: [], ledger: { initialCapital: cents(input.initialCapital) / 100, startDate: input.startDate, events } };
}

// Shared by the browser and Worker. Unknown historical valuation is never
// silently substituted into a precise time-weighted return.
export function computeLedgerMetrics(input, spotMap = {}, options = {}) {
  const checked = validateLedger(input, options);
  if (!checked.ok) return { valid: false, issues: checked.issues, hasTrades: false };
  const ledger = checked.ledger, events = ledger.events;
  const delayed = options.valuationMode === 'delayed';
  const allowDelayedQuotes = delayed && options.cutoffQuoted === true;
  let cash = cents(ledger.initialCapital), netInvested = cash, units = ledger.initialCapital;
  let realizedPnl = 0, winCount = 0, uncertainFlow = false, lastKnownNav = 1;
  const positions = new Map(), closedTrades = [], points = [];
  const equityAtLastTrade = () => cash / 100 + [...positions.values()].reduce((sum, p) => sum + p.shares * p.lastPrice, 0);
  if (events.length) points.push({ date: ledger.startDate, nav: 1, equity: ledger.initialCapital });
  for (const ev of events) {
    if (ev.type === 'DEPOSIT' || ev.type === 'WITHDRAW') {
      if ([...positions.values()].some(p => p.shares > 0)) uncertainFlow = true;
      const equity = equityAtLastTrade(), nav = units > 0 ? equity / units : lastKnownNav;
      if (!uncertainFlow && nav > 0) lastKnownNav = nav;
      const delta = (ev.type === 'DEPOSIT' ? 1 : -1) * cents(ev.amount);
      cash += delta;
      netInvested += delta;
      if (!uncertainFlow) {
        units = Math.max(0, units + delta / 100 / (nav > 0 ? nav : 1));
        if (cash === 0 && ![...positions.values()].some(p => p.shares > 0)) units = 0;
      }
    } else if (ev.type === 'BUY') {
      const cost = cents(ev.price * ev.shares) + cents(ev.fee);
      cash -= cost;
      const p = positions.get(ev.code) || { code: ev.code, name: ev.name, shares: 0, costCents: 0, lastPrice: ev.price };
      p.shares += ev.shares; p.costCents += cost; p.lastPrice = ev.price;
      positions.set(ev.code, p);
    } else {
      const p = positions.get(ev.code), basis = p.costCents * ev.shares / p.shares;
      const proceeds = cents(ev.price * ev.shares) - cents(ev.fee), pnl = (proceeds - basis) / 100;
      cash += proceeds;
      p.shares -= ev.shares; p.costCents -= basis; p.lastPrice = ev.price;
      if (!p.shares) p.costCents = 0;
      realizedPnl += pnl;
      if (pnl > 0) winCount++;
      closedTrades.push({ date: ev.date, code: ev.code, name: ev.name, sellPrice: ev.price, shares: ev.shares, proceeds: proceeds / 100, costBasis: basis / 100, pnl, retPct: basis > 0 ? pnl * 10000 / basis : 0, fullyClosed: p.shares === 0 });
    }
    const equity = equityAtLastTrade();
    if (!uncertainFlow) {
      if (units > 0) lastKnownNav = equity / units;
      points.push({ date: ev.date, nav: lastKnownNav, equity });
    }
  }
  let marketValue = 0, openCostTotal = 0;
  const missingPrices = [], openPositions = [];
  for (const p of positions.values()) {
    if (!p.shares) continue;
    const quote = Number(spotMap[p.code]);
    const quoted = (!delayed || allowDelayedQuotes) && Number.isFinite(quote) && quote > 0;
    if (!quoted) missingPrices.push(p.code);
    const price = quoted ? quote : p.lastPrice, market = price * p.shares, cost = p.costCents / 100;
    marketValue += market; openCostTotal += cost;
    const hideDelayedDetail = delayed && !quoted;
    openPositions.push({ code: p.code, name: p.name, shares: p.shares, avgCost: cost / p.shares, curPrice: hideDelayedDetail ? null : price, marketValue: hideDelayedDetail ? null : market, unrealizedPnl: hideDelayedDetail ? null : market - cost, unrealizedPct: hideDelayedDetail ? null : (market / cost - 1) * 100, estimated: !quoted });
  }
  const valuationBlocked = delayed && openPositions.length > 0 && (!allowDelayedQuotes || missingPrices.length > 0);
  const totalEquity = valuationBlocked ? null : cash / 100 + marketValue;
  const totalPnl = totalEquity === null ? null : totalEquity - netInvested / 100;
  const returnAvailable = !uncertainFlow && !valuationBlocked;
  const liveNav = returnAvailable ? (units > 0 ? totalEquity / units : lastKnownNav) : null;
  if (returnAvailable && events.length) points.push({ date: options.asOf || beijingDate(), nav: liveNav, equity: totalEquity });
  let peak = 0, maxDD = 0;
  if (returnAvailable) for (const p of points) { peak = Math.max(peak, p.nav); if (peak > 0) maxDD = Math.max(maxDD, (peak - p.nav) / peak); }
  const returnUnavailableReason = valuationBlocked ? '公开流水延迟七天，缺少同一截止日的持仓估值，不计算当前收益。' : uncertainFlow ? '持仓期间发生出入金，缺少资金变动时估值，暂不计算净值收益率。' : '';
  return {
    valid: true, issues: [], hasTrades: events.some(ev => ev.type === 'BUY' || ev.type === 'SELL'),
    initialCapital: ledger.initialCapital, netInvested: netInvested / 100, cash: cash / 100,
    marketValue: valuationBlocked ? null : marketValue, totalEquity, totalPnl, realizedPnl,
    unrealizedPnl: valuationBlocked ? null : marketValue - openCostTotal,
    liveTwrPct: returnAvailable ? (liveNav - 1) * 100 : null,
    simpleRoiPct: totalPnl !== null && netInvested > 0 ? totalPnl / (netInvested / 100) * 100 : null,
    liveNav, maxDDPct: returnAvailable ? maxDD * 100 : null, drawdownMethod: 'event-points',
    closedCount: closedTrades.length, winCount, winRatePct: closedTrades.length ? winCount / closedTrades.length * 100 : null,
    openPositions, closedTrades, navPoints: returnAvailable ? points : [], eventsCount: events.length,
    returnAvailable, returnUnavailableReason, valuationBlocked, estimated: missingPrices.length > 0 && !delayed,
    missingPrices, asOf: options.asOf || beijingDate(), valuationMode: delayed ? 'delayed' : missingPrices.length ? 'last-trade-fallback' : 'quoted'
  };
}
