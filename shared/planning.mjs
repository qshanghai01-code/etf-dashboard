import { isIsoDate, beijingDate } from './ledger.mjs';
import {
  isTradingDay,
  latestTradingDayOnOrBefore,
  nextTradingDayAfter,
  getBeijingMinutes,
  hasVerifiedCalendar,
  weekLastTradingDay
} from './calendar.mjs';

export const PLAN_TTL_MS = 5 * 60 * 1000;

// Plan expiry: during an active trading session the plan lives 5 minutes.
// Outside sessions it is extended to just after the next session open
// (09:32 on a trading day, 13:02 after the lunch break), never shorter
// than now + 5 minutes, and never more than 7 days out.
export function computePlanExpiresAt(now, today, minutes, tradingToday, activeSession) {
  if (activeSession === true) return now + PLAN_TTL_MS;
  const minExpiry = now + PLAN_TTL_MS;
  if (tradingToday && minutes < 570) {
    return Math.max(minExpiry, Date.parse(today + 'T01:32:00Z'));
  }
  if (tradingToday && minutes > 690 && minutes < 780) {
    return Math.max(minExpiry, Date.parse(today + 'T05:02:00Z'));
  }
  const nextDay = nextTradingDayAfter(today);
  return Math.max(minExpiry, Math.min(Date.parse(nextDay + 'T01:32:00Z'), now + 7 * 86400000));
}

export function affordableOrder(budget, limitPrice, commissionRate, minCommission, lotSize = 100) {
  if (![budget, limitPrice, commissionRate, minCommission].every(Number.isFinite) || budget < 0 || limitPrice <= 0 || commissionRate < 0 || minCommission < 0) throw new Error('金额、价格或佣金参数无效。');
  const roundedPrice = Math.round(limitPrice * 1000) / 1000;
  if (roundedPrice <= 0 || !Number.isSafeInteger(lotSize) || lotSize < 1 || budget > 1e9) throw new Error('价格精度、手数单位或预算超出支持范围。');
  let shares = Math.floor(Math.max(0, budget - minCommission) / (roundedPrice * lotSize * (1 + commissionRate))) * lotSize;
  const cost = qty => {
    const amount = Math.round(qty * roundedPrice * 100) / 100;
    const fee = qty > 0 ? Math.ceil(Math.max(amount * commissionRate, minCommission) * 100) / 100 : 0;
    return { shares: qty, limitPrice: roundedPrice, amount, fee, total: Math.round((amount + fee) * 100) / 100 };
  };
  while (shares > 0 && cost(shares).total > budget) shares -= lotSize;
  while (cost(shares + lotSize).total <= budget) shares += lotSize;
  return cost(shares);
}

export function inspectMarketSnapshot(marketBars, codes, marketMeta = {}, now = Date.now()) {
  const nowObj = new Date(now);
  const today = beijingDate(nowObj);
  const minutes = getBeijingMinutes(nowObj);
  const calendarVerified = hasVerifiedCalendar(today);
  const tradingToday = isTradingDay(today);
  // Before 09:25 on a trading day, the latest completed market bar is still the previous trading day.
  const expectedMinDate = tradingToday && minutes >= 570
    ? today
    : latestTradingDayOnOrBefore(tradingToday ? new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10) : today);
  const maxStaleDays = calendarVerified ? 15 : 12;

  let commonDate = '', earliestQuote = Infinity;
  for (const code of codes) {
    const bars = marketBars && marketBars[code];
    if (!Array.isArray(bars) || bars.length < 30 || bars.length > 320) throw new Error(`${code} 日线不足或格式无效，请刷新行情。`);
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      if (!b || !isIsoDate(b.date) || typeof b.close !== 'number' || !Number.isFinite(b.close) || b.close <= 0 || (i && b.date <= bars[i - 1].date)) throw new Error(`${code} 日线存在无效价格、重复或倒序日期。`);
    }
    const lastDate = bars.at(-1).date;
    if (lastDate > today || Date.parse(today) - Date.parse(lastDate) > maxStaleDays * 86400000) throw new Error(`${code} 行情过期或日期异常，暂不生成参考。`);
    if (calendarVerified && lastDate < expectedMinDate) throw new Error(`${code} 行情尚未更新至最近交易日（${expectedMinDate}），请刷新行情。`);
    if (commonDate && commonDate !== lastDate) throw new Error('候选标的行情截止日不一致，暂不混用不同日期的数据。');
    commonDate = lastDate;
    const quote = marketMeta[code];
    if (!quote || quote.date !== lastDate || !Number.isFinite(quote.asOfMs) || quote.asOfMs > now + 120000 || beijingDate(new Date(quote.asOfMs)) !== lastDate) throw new Error(`${code} 缺少可核对的盘口时间，请重新刷新。`);
    earliestQuote = Math.min(earliestQuote, quote.asOfMs);
  }
  const activeSession = tradingToday && ((minutes >= 570 && minutes <= 690) || (minutes >= 780 && minutes <= 900));
  if (activeSession && (commonDate !== today || now - earliestQuote > 15 * 60000)) {
    throw new Error('常规交易时段内盘口超过 15 分钟未更新，请刷新并核对临时休市安排。');
  }
  const isFinalClose = weekLastTradingDay(commonDate) === commonDate && (commonDate < today || minutes >= 900);
  return {
    dataDate: commonDate,
    marketAsOf: earliestQuote,
    generatedAt: now,
    expiresAt: computePlanExpiresAt(now, today, minutes, tradingToday, activeSession),
    signalKind: isFinalClose ? 'weekly-close-confirmed' : 'observation',
    calendarVerified
  };
}

const INTRADAY_CORE_WATCHLIST = Object.freeze([
  { code: '510300', shortName: '沪深300', group: 'equity' },
  { code: '159915', shortName: '创业板', group: 'equity' },
  { code: '588000', shortName: '科创50', group: 'equity' },
  { code: '510880', shortName: '红利', group: 'equity' },
  { code: '513100', shortName: '纳指', group: 'equity' },
  { code: '513180', shortName: '恒生科技', group: 'equity' },
  { code: '159981', shortName: '能源化工', group: 'equity' },
  { code: '518880', shortName: '黄金', group: 'defense' },
  { code: '159985', shortName: '豆粕', group: 'defense' },
  { code: '511360', shortName: '短融', group: 'defense' },
  { code: '511260', shortName: '十年国债', group: 'defense' }
]);

// Pure intraday risk & cross-market shock pulse evaluator (zero extra API requests).
// Computes daily % changes from already-loaded bars + live spot quotes and emits
// plain-Chinese traffic-light alerts (green / amber / red) so users never sit blind Mon-Thu.
export function evaluateIntradayRiskGuard({
  marketBars = {},
  spotPrices = {},
  heldCodes = [],
  etfNames = {},
  today = beijingDate()
} = {}) {
  const heldSet = new Set(Array.isArray(heldCodes) ? heldCodes.filter(Boolean) : []);
  const defenseCodes = new Set(['511260', '511010', '511360', '518880', '159985']);
  const items = [];

  for (const meta of INTRADAY_CORE_WATCHLIST) {
    const bars = Array.isArray(marketBars?.[meta.code]) ? marketBars[meta.code] : [];
    const spot = Number(spotPrices?.[meta.code]);
    const hasSpot = Number.isFinite(spot) && spot > 0;
    let prevClose = null;
    let curPrice = null;

    if (bars.length >= 2) {
      const lastBar = bars[bars.length - 1];
      const prevBar = bars[bars.length - 2];
      const lastDate = String(lastBar?.date || '');
      const lastClose = Number(lastBar?.close);
      const prevVal = Number(prevBar?.close);
      if (hasSpot) {
        curPrice = spot;
        prevClose = (lastDate === today && Number.isFinite(prevVal) && prevVal > 0)
          ? prevVal
          : (Number.isFinite(lastClose) && lastClose > 0 ? lastClose : null);
      } else if (Number.isFinite(lastClose) && lastClose > 0 && Number.isFinite(prevVal) && prevVal > 0) {
        curPrice = lastClose;
        prevClose = prevVal;
      }
    } else if (bars.length === 1 && hasSpot) {
      const onlyClose = Number(bars[0]?.close);
      if (Number.isFinite(onlyClose) && onlyClose > 0) {
        prevClose = onlyClose;
        curPrice = spot;
      }
    }

    if (prevClose === null || curPrice === null || prevClose <= 0) continue;
    const chgPct = Math.round(((curPrice / prevClose) - 1) * 10000) / 100;
    items.push({
      code: meta.code,
      shortName: meta.shortName,
      name: etfNames?.[meta.code] || (meta.shortName + 'ETF'),
      group: meta.group,
      price: Math.round(curPrice * 1000) / 1000,
      chgPct,
      isHeld: heldSet.has(meta.code)
    });
  }

  if (items.length < 3) {
    return {
      level: 'idle',
      badge: '等待行情',
      headline: `正在同步 ${INTRADAY_CORE_WATCHLIST.length} 只核心 ETF 最新价格…`,
      detail: '价格就绪后会自动亮起绿/黄/红安全灯，告诉你今天盘面稳不稳。',
      actionHint: '稍候自动刷新',
      holdingDefenseShielded: false,
      avgChgPct: null,
      items
    };
  }

  const equityItems = items.filter(i => i.group === 'equity');
  const heldItems = items.filter(i => i.isHeld);
  const equityDrop25 = equityItems.filter(i => i.chgPct <= -2.5);
  const equityDrop15 = equityItems.filter(i => i.chgPct <= -1.5);
  const worstHeld = heldItems.length
    ? heldItems.slice().sort((a, b) => a.chgPct - b.chgPct)[0]
    : null;
  const biggestMover = items.slice().sort((a, b) => Math.abs(b.chgPct) - Math.abs(a.chgPct))[0];
  const bondItem = items.find(i => i.code === '511260');
  const avgChgPct = Math.round((items.reduce((s, i) => s + i.chgPct, 0) / items.length) * 100) / 100;
  const fmtChg = (v) => (v >= 0 ? '+' : '') + v.toFixed(2) + '%';

  const allHeldDefensive = heldSet.size > 0 && [...heldSet].every(c => defenseCodes.has(c));
  const holdingDefenseShielded = allHeldDefensive && (!worstHeld || worstHeld.chgPct > -1.2);
  const heldSummary = heldItems.length
    ? heldItems.map(h => h.shortName + ' ' + fmtChg(h.chgPct)).join('、')
    : '';

  const isHeldCrash = Boolean(worstHeld && worstHeld.chgPct <= -3.5);
  const isSystemicPanic = equityDrop25.length >= 4;
  const isStockBondShock = Boolean(bondItem && bondItem.chgPct <= -1.5 && equityDrop15.length >= 3);

  if (isHeldCrash || isSystemicPanic || isStockBondShock) {
    let headline = '盘中出现极端波动，建议重点留意';
    let detail = '';
    let actionHint = '先看清跌幅来源，避免恐慌追杀';
    if (isStockBondShock) {
      headline = '罕见股债同跌预警 · 流动性短期承压';
      detail = '权益主线普遍回落且十年国债同步走弱（' + fmtChg(bondItem.chgPct) + '），属于少见的市场短期抽血波动。';
      actionHint = '保持冷静观察尾盘企稳情况';
    } else if (isSystemicPanic && holdingDefenseShielded) {
      headline = '股市大面积急跌 · 避险仓正在稳稳护盘';
      detail = `${equityItems.length} 只股市宽基中有 ${equityDrop25.length} 只跌超 2.5%，但您当前持有的避险仓（${heldSummary || '避险三宝'}）未受重创。`;
      actionHint = '防守生效中，安心持有不用乱动';
    } else if (isHeldCrash) {
      headline = '在持品种急跌预警 · ' + worstHeld.shortName + ' ' + fmtChg(worstHeld.chgPct);
      detail = '您当前持有的 ' + worstHeld.code + ' ' + worstHeld.name + ' 今日跌幅超过 3.5%，建议留意收盘前是否跌破趋势保护线。';
      actionHint = '重点关注尾盘走势，必要时核对风控';
    } else {
      headline = '权益市场系统性普跌预警（' + equityDrop25.length + ' 只跌超 2.5%）';
      detail = '多只宽基同步大跌（领跌：' + biggestMover.shortName + ' ' + fmtChg(biggestMover.chgPct) + '），市场短期避险情绪急剧升温。';
      actionHint = '别盲目抄底，等收盘信号确认';
    }
    return {
      level: 'red',
      badge: holdingDefenseShielded ? '大跌护盘中' : '极端异动预警',
      headline,
      detail,
      actionHint,
      holdingDefenseShielded,
      avgChgPct,
      items
    };
  }

  const isHeldDip = Boolean(worstHeld && worstHeld.chgPct <= -2.0);
  const isLargeMover = Boolean(biggestMover && Math.abs(biggestMover.chgPct) >= 3.0);
  const isBroadDip = equityDrop15.length >= 3;

  if (isHeldDip || isLargeMover || isBroadDip) {
    let headline = '盘面波动偏大 · 留意但别急着乱操作';
    let detail = '';
    if (isBroadDip && holdingDefenseShielded) {
      headline = '股市偏弱震荡 · 避险仓帮你稳住本金';
      detail = '今日有 ' + equityDrop15.length + ' 只股市宽基跌超 1.5%，手里的 ' + (heldSummary || '防守仓') + ' 走势平稳。';
    } else if (isHeldDip) {
      headline = '在持品种波动偏大 · ' + worstHeld.shortName + ' ' + fmtChg(worstHeld.chgPct);
      detail = '属于正常波动放大区间，平时盘中波动不代表周趋势反转，避免追涨杀跌。';
    } else {
      headline = '板块分化加大 · ' + biggestMover.shortName + ' 今日 ' + fmtChg(biggestMover.chgPct);
      detail = (heldSummary ? '当前持仓（' + heldSummary + '）运行正常；' : '') + '单日涨跌波动属正常现象，等周五收盘统一复核强弱。';
    }
    return {
      level: 'amber',
      badge: '波动偏大',
      headline,
      detail,
      actionHint: '继续观察，不因盘中震荡情绪化交易',
      holdingDefenseShielded,
      avgChgPct,
      items
    };
  }

  return {
    level: 'green',
    badge: '盘面平稳',
    headline: '今天盘面平稳，安心工作不用操作',
    detail: `${items.length} 只核心 ETF 整体温和（均值 ${fmtChg(avgChgPct)}）${heldSummary ? '，当前持仓 ' + heldSummary + ' 运行稳健。' : '，无极端下跌或异常异动。'}`,
    actionHint: '平时不用盯盘，周五尾盘自动复核',
    holdingDefenseShielded,
    avgChgPct,
    items
  };
}

// Pure 5-tier A-share intraday PnL visual mood classifier (red=up, green=down, cool-blue=flat).
// Aligns flat deadzone to displayed 0.00% (|pct| < 0.005%) so bond ETFs (+0.01% / -0.01%) visibly shift red/green,
// while exact 0.00% days (e.g. -¥7.00 / 0.00%) render cool-blue instead of staining green.
export function resolveHeroPnlMood(changePct) {
  const pct = Number.isFinite(Number(changePct)) ? Number(changePct) : 0;
  const absPct = Math.abs(pct);

  let mood = 'flat';
  let textClass = 'is-pnl-flat';
  if (pct >= 1.5) {
    mood = 'surge';
    textClass = 'is-pnl-up';
  } else if (pct >= 0.005) {
    mood = 'up';
    textClass = 'is-pnl-up';
  } else if (pct <= -1.5) {
    mood = 'drop';
    textClass = 'is-pnl-down';
  } else if (pct <= -0.005) {
    mood = 'down';
    textClass = 'is-pnl-down';
  }

  // Exact linear scaling: 0.16 at tiny move -> exactly 0.32 at >= 3.0% move; 0.14 on flat
  const glowAlpha = mood === 'flat'
    ? 0.14
    : Number((0.16 + (Math.min(absPct, 3.0) / 3.0) * 0.16).toFixed(3));

  return { mood, textClass, glowAlpha };
}
