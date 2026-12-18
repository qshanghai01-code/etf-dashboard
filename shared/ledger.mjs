export const LEDGER_TYPES = ['BUY', 'SELL', 'DEPOSIT', 'WITHDRAW'];
const cents = value => Math.round(Number(value) * 100);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const round2 = value => {
  const r = Math.round(Number(value) * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
};

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
}

export function beijingDate(now = new Date()) {
  const dt = now instanceof Date ? now : new Date(now);
  const safeDt = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(safeDt);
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

function normalizeDatePriceSeries(raw) {
  if (!raw) return null;
  const byDate = new Map();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (Array.isArray(item) && isIsoDate(item[0]) && Number(item[1]) > 0) {
        byDate.set(item[0], Number(item[1]));
      } else if (item && isIsoDate(item.date) && Number(item.close) > 0) {
        byDate.set(item.date, Number(item.close));
      }
    }
  } else if (typeof raw === 'object') {
    for (const [d, val] of Object.entries(raw)) {
      const px = Number(val);
      if (isIsoDate(d) && Number.isFinite(px) && px > 0) byDate.set(d, px);
    }
  }
  if (!byDate.size) return null;
  const arr = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, close]) => ({ date, close }));
  return { byDate, arr };
}

function lookupPriceOnOrBefore(series, targetDate, maxGapDays = 25) {
  if (!series || !series.arr.length || !isIsoDate(targetDate)) return null;
  const exact = series.byDate.get(targetDate);
  if (exact !== undefined) return exact;
  const arr = series.arr;
  let lo = 0, hi = arr.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid].date <= targetDate) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (found < 0) return null;
  const gapDays = (Date.parse(targetDate + 'T00:00:00Z') - Date.parse(arr[found].date + 'T00:00:00Z')) / 86400000;
  return gapDays >= 0 && gapDays <= maxGapDays ? arr[found].close : null;
}

function buildMonthlyReturns(points, events, initialCapital = null) {
  if (!Array.isArray(points) || points.length < 2) return [];
  const tradesByYm = new Map();
  for (const ev of (events || [])) {
    if ((ev.type === 'BUY' || ev.type === 'SELL') && typeof ev.date === 'string') {
      const ym = ev.date.slice(0, 7);
      tradesByYm.set(ym, (tradesByYm.get(ym) || 0) + 1);
    }
  }
  const months = new Map();
  let prevPt = null;
  for (const pt of points) {
    if (!pt || typeof pt.date !== 'string' || !finite(pt.nav)) continue;
    const ym = pt.date.slice(0, 7);
    let bucket = months.get(ym);
    if (!bucket) {
      bucket = {
        ym,
        startNav: prevPt ? prevPt.nav : 1,
        endNav: pt.nav,
        startBenchNav: prevPt && finite(prevPt.benchNav) ? prevPt.benchNav : (finite(pt.benchNav) ? pt.benchNav : null),
        endBenchNav: finite(pt.benchNav) ? pt.benchNav : null,
        pnlYuan: 0
      };
      months.set(ym, bucket);
    }
    if (prevPt && prevPt.nav > 0 && finite(prevPt.equity)) {
      bucket.pnlYuan += prevPt.equity * (pt.nav / prevPt.nav - 1);
    } else if (!prevPt && finite(initialCapital) && initialCapital > 0) {
      bucket.pnlYuan += initialCapital * (pt.nav - 1);
    }
    bucket.endNav = pt.nav;
    if (finite(pt.benchNav)) {
      if (bucket.startBenchNav === null) bucket.startBenchNav = pt.benchNav;
      bucket.endBenchNav = pt.benchNav;
    }
    prevPt = pt;
  }
  return [...months.values()].map(b => {
    const retPct = b.startNav > 0 ? round2((b.endNav / b.startNav - 1) * 100) : 0;
    const benchPct = (b.startBenchNav > 0 && b.endBenchNav > 0) ? (b.endBenchNav / b.startBenchNav - 1) * 100 : null;
    const alphaPct = benchPct !== null ? round2(retPct - benchPct) : null;
    return {
      ym: b.ym,
      retPct,
      pnlYuan: round2(b.pnlYuan),
      alphaPct,
      trades: tradesByYm.get(b.ym) || 0
    };
  });
}

// Shared by the browser and Worker.
// Supports both legacy event-points mode and daily mark-to-market (daily-mtm) mode
// when options.dailyCloseByCode is supplied, accurately valuing mid-holding cash flows
// and aligning an optional HS300 benchmark curve.
export function computeLedgerMetrics(input, spotMap = {}, options = {}) {
  const checked = validateLedger(input, options);
  if (!checked.ok) return { valid: false, issues: checked.issues, hasTrades: false };
  const ledger = checked.ledger, events = ledger.events;
  const delayed = options.valuationMode === 'delayed';
  const allowDelayedQuotes = delayed && options.cutoffQuoted === true;
  const asOf = options.asOf || beijingDate();

  const dailyMap = new Map();
  if (options.dailyCloseByCode && typeof options.dailyCloseByCode === 'object') {
    for (const [code, raw] of Object.entries(options.dailyCloseByCode)) {
      const norm = normalizeDatePriceSeries(raw);
      if (norm) dailyMap.set(code, norm);
    }
  }
  const hasDailySeries = dailyMap.size > 0;
  const benchSeries = normalizeDatePriceSeries(options.benchmarkByDate);

  let cash = cents(ledger.initialCapital), netInvested = cash, units = ledger.initialCapital;
  let realizedPnl = 0, totalFeesCents = 0, winCount = 0, uncertainFlow = false, lastKnownNav = 1;
  // Benchmark-equivalent units to measure exact yuan excess return even across mid-holding cashflows
  let benchUnits = ledger.initialCapital, benchUnitsValid = Boolean(benchSeries);
  const positions = new Map(), closedTrades = [], points = [];

  const equityAtLastTrade = () => cash / 100 + [...positions.values()].reduce((sum, p) => sum + p.shares * p.lastPrice, 0);

  let benchBase = null;
  const attachBenchNav = date => {
    if (!benchSeries) return null;
    const val = lookupPriceOnOrBefore(benchSeries, date);
    if (val === null || val <= 0) return null;
    if (benchBase === null) benchBase = val;
    return benchBase > 0 ? val / benchBase : null;
  };

  const resolvePriceAtDate = (code, date, isFinalAsOf) => {
    if (isFinalAsOf) {
      const q = Number(spotMap[code]);
      if ((!delayed || allowDelayedQuotes) && Number.isFinite(q) && q > 0) return { price: q, verified: true };
    }
    if (hasDailySeries && (!delayed || date < asOf || allowDelayedQuotes)) {
      const hist = lookupPriceOnOrBefore(dailyMap.get(code), date);
      if (hist !== null) return { price: hist, verified: true };
    }
    return { price: null, verified: false };
  };

  const applyEvent = (ev, isFinalAsOf) => {
    if (ev.type === 'DEPOSIT' || ev.type === 'WITHDRAW') {
      const openList = [...positions.values()].filter(p => p.shares > 0);
      let equity = cash / 100;
      if (openList.length > 0) {
        if (!hasDailySeries) {
          uncertainFlow = true;
          equity = equityAtLastTrade();
        } else {
          let allValued = true;
          for (const p of openList) {
            const res = resolvePriceAtDate(p.code, ev.date, isFinalAsOf);
            if (!res.verified) { allValued = false; break; }
            equity += p.shares * res.price;
          }
          if (!allValued) {
            uncertainFlow = true;
            equity = equityAtLastTrade();
          }
        }
      }
      const nav = units > 0 ? equity / units : lastKnownNav;
      if (!uncertainFlow && nav > 0) lastKnownNav = nav;
      const delta = (ev.type === 'DEPOSIT' ? 1 : -1) * cents(ev.amount);
      cash += delta;
      netInvested += delta;
      if (!uncertainFlow) {
        units = Math.max(0, units + delta / 100 / (nav > 0 ? nav : 1));
        if (cash === 0 && ![...positions.values()].some(p => p.shares > 0)) units = 0;
      }
      if (benchUnitsValid) {
        const bn = attachBenchNav(ev.date);
        if (bn !== null && bn > 0) benchUnits = Math.max(0, benchUnits + (delta / 100) / bn);
        else benchUnitsValid = false;
      }
      return false;
    }
    if (ev.type === 'BUY') {
      const feeCents = cents(ev.fee);
      totalFeesCents += feeCents;
      const cost = cents(ev.price * ev.shares) + feeCents;
      cash -= cost;
      const p = positions.get(ev.code) || { code: ev.code, name: ev.name, shares: 0, costCents: 0, lastPrice: ev.price };
      p.shares += ev.shares; p.costCents += cost; p.lastPrice = ev.price;
      positions.set(ev.code, p);
      return true;
    }
    const feeCents = cents(ev.fee);
    totalFeesCents += feeCents;
    const p = positions.get(ev.code);
    const basis = ev.shares === p.shares ? p.costCents : Math.round(p.costCents * ev.shares / p.shares);
    const proceeds = cents(ev.price * ev.shares) - feeCents;
    const pnl = round2((proceeds - basis) / 100);
    cash += proceeds;
    p.shares -= ev.shares; p.costCents -= basis; p.lastPrice = ev.price;
    if (!p.shares) p.costCents = 0;
    realizedPnl = round2(realizedPnl + pnl);
    if (pnl > 0) winCount++;
    closedTrades.push({
      date: ev.date, code: ev.code, name: ev.name, sellPrice: ev.price, shares: ev.shares,
      proceeds: proceeds / 100, costBasis: basis / 100, pnl,
      retPct: basis > 0 ? pnl * 10000 / basis : 0, fullyClosed: p.shares === 0
    });
    return true;
  };

  if (!hasDailySeries) {
    if (events.length) {
      const b0 = attachBenchNav(ledger.startDate);
      points.push({ date: ledger.startDate, nav: 1, equity: ledger.initialCapital, ...(b0 !== null ? { benchNav: b0 } : {}) });
    }
    for (const ev of events) {
      const isTrade = applyEvent(ev, ev.date === asOf);
      const equity = equityAtLastTrade();
      if (!uncertainFlow) {
        if (units > 0) lastKnownNav = equity / units;
        const bn = attachBenchNav(ev.date);
        points.push({ date: ev.date, nav: lastKnownNav, equity, ...(bn !== null ? { benchNav: bn } : {}), ...(isTrade ? { hasTrade: true } : {}) });
      }
    }
  } else {
    const tradedCodes = new Set(events.filter(e => e.type === 'BUY' || e.type === 'SELL').map(e => e.code));
    const dateSet = new Set();
    if (events.length) {
      dateSet.add(ledger.startDate);
      for (const ev of events) dateSet.add(ev.date);
      if (asOf >= ledger.startDate) dateSet.add(asOf);
      for (const code of tradedCodes) {
        const s = dailyMap.get(code);
        if (!s) continue;
        for (const bar of s.arr) {
          if (bar.date >= ledger.startDate && bar.date <= asOf) dateSet.add(bar.date);
        }
      }
      if (benchSeries) {
        for (const bar of benchSeries.arr) {
          if (bar.date >= ledger.startDate && bar.date <= asOf) dateSet.add(bar.date);
        }
      }
    }
    const timelineDates = [...dateSet].sort();
    if (events.length && timelineDates.length === 1) {
      const b0 = attachBenchNav(ledger.startDate);
      points.push({ date: ledger.startDate, nav: 1, equity: ledger.initialCapital, ...(b0 !== null ? { benchNav: b0 } : {}) });
    }
    let evIdx = 0;
    for (let i = 0; i < timelineDates.length; i++) {
      const d = timelineDates[i];
      const isFinalDay = d === asOf && i === timelineDates.length - 1;
      let dayHadTrade = false;
      while (evIdx < events.length && events[evIdx].date === d) {
        const traded = applyEvent(events[evIdx++], isFinalDay);
        if (traded) dayHadTrade = true;
      }
      if (!uncertainFlow && events.length) {
        let dayMarket = 0;
        for (const p of positions.values()) {
          if (!p.shares) continue;
          const res = resolvePriceAtDate(p.code, d, isFinalDay);
          dayMarket += p.shares * (res.verified ? res.price : p.lastPrice);
        }
        const dayEquity = cash / 100 + dayMarket;
        if (units > 0) lastKnownNav = dayEquity / units;
        const bn = attachBenchNav(d);
        points.push({
          date: d,
          nav: lastKnownNav,
          equity: dayEquity,
          ...(bn !== null ? { benchNav: bn } : {}),
          ...(dayHadTrade ? { hasTrade: true } : {})
        });
      }
    }
    while (evIdx < events.length) applyEvent(events[evIdx++], false);
  }

  let marketValue = 0, openCostTotal = 0;
  const missingPrices = [], openPositions = [];
  let usedCloseFallback = false;
  for (const p of positions.values()) {
    if (!p.shares) continue;
    const quote = Number(spotMap[p.code]);
    const liveQuoted = (!delayed || allowDelayedQuotes) && Number.isFinite(quote) && quote > 0;
    const histClose = (!liveQuoted && !delayed && hasDailySeries) ? lookupPriceOnOrBefore(dailyMap.get(p.code), asOf) : null;
    const quoted = liveQuoted || histClose !== null;
    if (!quoted) missingPrices.push(p.code);
    if (!liveQuoted && histClose !== null) usedCloseFallback = true;
    const price = liveQuoted ? quote : (histClose !== null ? histClose : p.lastPrice);
    const market = round2(price * p.shares), cost = p.costCents / 100;
    marketValue = round2(marketValue + market); openCostTotal = round2(openCostTotal + cost);
    const hideDelayedDetail = delayed && !quoted;
    openPositions.push({
      code: p.code, name: p.name, shares: p.shares, avgCost: cost / p.shares,
      curPrice: hideDelayedDetail ? null : price,
      marketValue: hideDelayedDetail ? null : market,
      unrealizedPnl: hideDelayedDetail ? null : round2(market - cost),
      unrealizedPct: hideDelayedDetail ? null : (cost > 0 ? (market / cost - 1) * 100 : 0),
      estimated: !quoted,
      pricedByClose: !liveQuoted && histClose !== null
    });
  }

  const valuationBlocked = delayed && openPositions.length > 0 && (!allowDelayedQuotes || missingPrices.length > 0);
  const totalEquity = valuationBlocked ? null : round2(cash / 100 + marketValue);
  const totalPnl = totalEquity === null ? null : round2(totalEquity - netInvested / 100);
  const returnAvailable = !uncertainFlow && !valuationBlocked;
  const liveNav = returnAvailable ? (units > 0 ? totalEquity / units : lastKnownNav) : null;

  if (returnAvailable && events.length) {
    if (!hasDailySeries) {
      const bn = attachBenchNav(asOf);
      points.push({ date: asOf, nav: liveNav, equity: totalEquity, ...(bn !== null ? { benchNav: bn } : {}) });
    } else if (points.length) {
      const lastPt = points[points.length - 1];
      if (lastPt.date === asOf) {
        lastPt.nav = liveNav;
        lastPt.equity = totalEquity;
      } else {
        const bn = attachBenchNav(asOf);
        points.push({ date: asOf, nav: liveNav, equity: totalEquity, ...(bn !== null ? { benchNav: bn } : {}) });
      }
    }
  }

  let peak = 1, maxDD = 0;
  if (returnAvailable) {
    for (const p of points) {
      if (!finite(p?.nav) || p.nav <= 0) continue;
      peak = Math.max(peak, p.nav);
      if (peak > 0) maxDD = Math.max(maxDD, (peak - p.nav) / peak);
    }
  }

  const liveTwrPct = returnAvailable ? (liveNav - 1) * 100 : null;
  const lastBenchPt = returnAvailable && points.length ? [...points].reverse().find(p => typeof p.benchNav === 'number' && Number.isFinite(p.benchNav)) : null;
  const benchmarkReturnPct = lastBenchPt ? (lastBenchPt.benchNav - 1) * 100 : null;
  const excessReturnPct = (liveTwrPct !== null && benchmarkReturnPct !== null) ? (liveTwrPct - benchmarkReturnPct) : null;
  const unrealizedPnl = valuationBlocked ? null : round2(marketValue - openCostTotal);
  const totalFees = round2(totalFeesCents / 100);
  let excessPnlYuan = null;
  if (returnAvailable && totalEquity !== null && lastBenchPt && lastBenchPt.benchNav > 0) {
    if (benchUnitsValid) {
      excessPnlYuan = round2(totalEquity - benchUnits * lastBenchPt.benchNav);
    } else if (excessReturnPct !== null && netInvested > 0) {
      excessPnlYuan = round2((netInvested / 100) * (excessReturnPct / 100));
    }
  }
  const monthlyReturns = returnAvailable ? buildMonthlyReturns(points, events, ledger.initialCapital) : [];

  const returnUnavailableReason = valuationBlocked
    ? '公开流水延迟七天，缺少同一截止日的持仓估值，不计算当前收益。'
    : uncertainFlow
      ? '持仓期间发生出入金，缺少资金变动时估值，暂不计算净值收益率。'
      : '';

  return {
    valid: true, issues: [], hasTrades: events.some(ev => ev.type === 'BUY' || ev.type === 'SELL'),
    initialCapital: ledger.initialCapital, netInvested: netInvested / 100, cash: cash / 100,
    marketValue: valuationBlocked ? null : marketValue, totalEquity, totalPnl, realizedPnl,
    unrealizedPnl,
    totalFees,
    liveTwrPct,
    benchmarkReturnPct,
    excessReturnPct,
    excessPnlYuan,
    monthlyReturns,
    compoundingAttribution: {
      realizedPnl: round2(realizedPnl),
      unrealizedPnl: unrealizedPnl === null ? null : round2(unrealizedPnl),
      totalFees,
      excessPnlYuan
    },
    simpleRoiPct: totalPnl !== null && netInvested > 0 ? totalPnl / (netInvested / 100) * 100 : null,
    liveNav,
    maxDDPct: returnAvailable ? maxDD * 100 : null,
    drawdownMethod: hasDailySeries ? 'daily-mtm' : 'event-points',
    closedCount: closedTrades.length, winCount,
    winRatePct: closedTrades.length ? winCount / closedTrades.length * 100 : null,
    openPositions, closedTrades,
    navPoints: returnAvailable ? points : [],
    eventsCount: events.length,
    returnAvailable, returnUnavailableReason, valuationBlocked,
    estimated: missingPrices.length > 0 && !delayed,
    usedCloseFallback,
    missingPrices, asOf,
    valuationMode: delayed ? 'delayed' : missingPrices.length ? 'last-trade-fallback' : (usedCloseFallback ? 'daily-close' : 'quoted')
  };
}
