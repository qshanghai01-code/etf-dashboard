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
  return Math.min(Date.parse(nextDay + 'T01:32:00Z'), now + 7 * 86400000);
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
    if (!Array.isArray(bars) || bars.length < 30 || bars.length > 120) throw new Error(`${code} 日线不足或格式无效，请刷新行情。`);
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
