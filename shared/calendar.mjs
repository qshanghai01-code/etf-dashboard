import { isIsoDate, beijingDate } from './ledger.mjs';

// Official SSE/SZSE weekday holiday closures for 2025–2027 (weekends are always closed).
export const CN_MARKET_HOLIDAYS = new Set([
  // 2025
  '2025-01-01',
  '2025-01-28', '2025-01-29', '2025-01-30', '2025-01-31', '2025-02-03', '2025-02-04',
  '2025-04-04',
  '2025-05-01', '2025-05-02', '2025-05-05',
  '2025-06-02',
  '2025-10-01', '2025-10-02', '2025-10-03', '2025-10-06', '2025-10-07', '2025-10-08',
  // 2026 (上证公告〔2025〕45号)
  '2026-01-01', '2026-01-02',
  '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-23',
  '2026-04-06',
  '2026-05-01', '2026-05-04', '2026-05-05',
  '2026-06-19',
  '2026-09-25',
  '2026-10-01', '2026-10-02', '2026-10-05', '2026-10-06', '2026-10-07',
  // 2027 (国办发明电〔2026〕10号 — A股周末调休不交易)
  '2027-01-01',
  '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12',
  '2027-04-05',
  '2027-05-03', '2027-05-04', '2027-05-05',
  '2027-06-09',
  '2027-09-15',
  '2027-10-01', '2027-10-04', '2027-10-05', '2027-10-06', '2027-10-07'
]);

const VERIFIED_YEARS = new Set(['2025', '2026', '2027']);

export function shiftIsoDate(isoDate, deltaDays) {
  const ms = Date.parse(isoDate + 'T00:00:00Z') + deltaDays * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function isoWeekday(isoDate) {
  return new Date(isoDate + 'T00:00:00Z').getUTCDay();
}

export function hasVerifiedCalendar(isoDate) {
  return isIsoDate(isoDate) && VERIFIED_YEARS.has(isoDate.slice(0, 4));
}

export function isTradingDay(isoDate) {
  if (!isIsoDate(isoDate)) return false;
  const wd = isoWeekday(isoDate);
  if (wd === 0 || wd === 6) return false;
  return !CN_MARKET_HOLIDAYS.has(isoDate);
}

export function latestTradingDayOnOrBefore(isoDate) {
  let cursor = isoDate;
  for (let i = 0; i < 20; i++) {
    if (isTradingDay(cursor)) return cursor;
    cursor = shiftIsoDate(cursor, -1);
  }
  return isoDate;
}

export function nextTradingDayAfter(isoDate) {
  let cursor = shiftIsoDate(isoDate, 1);
  for (let i = 0; i < 20; i++) {
    if (isTradingDay(cursor)) return cursor;
    cursor = shiftIsoDate(cursor, 1);
  }
  return cursor;
}

// Returns the last trading day of the Monday–Sunday week containing isoDate (null if whole week is holiday).
export function weekLastTradingDay(isoDate) {
  const wd = isoWeekday(isoDate); // 0=Sun, 1=Mon..6=Sat
  const offsetToMonday = wd === 0 ? -6 : 1 - wd;
  const monday = shiftIsoDate(isoDate, offsetToMonday);
  let last = null;
  for (let d = 0; d < 5; d++) {
    const day = shiftIsoDate(monday, d);
    if (isTradingDay(day)) last = day;
  }
  return last;
}

export function getBeijingMinutes(nowDate = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(nowDate);
  const part = type => Number(parts.find(p => p.type === type)?.value) || 0;
  return part('hour') * 60 + part('minute');
}

export function getMarketPhaseInfo(nowDate = new Date(), formatStamp = null) {
  const date = beijingDate(nowDate);
  const wd = isoWeekday(date);
  const mins = getBeijingMinutes(nowDate);
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const stamp = typeof formatStamp === 'function' ? formatStamp(nowDate.getTime()) : date;
  const verified = hasVerifiedCalendar(date);
  const tradingToday = isTradingDay(date);
  const lastWeekDay = weekLastTradingDay(date);
  const isRebalanceDay = tradingToday && lastWeekDay === date;
  const calTag = verified ? '已结合 2025–2027 沪深节假日安排' : '尚未内置本年度节假日表，请核对交易所公告';

  if (!tradingToday) {
    const prevTd = latestTradingDayOnOrBefore(date);
    const nextTd = nextTradingDayAfter(date);
    const reason = (wd === 0 || wd === 6) ? `${names[wd]}休市` : `${names[wd]} · 法定节假日休市`;
    return {
      cls: 'wknd',
      badge: (wd === 0 || wd === 6) ? '周末复盘' : '节假日休市',
      title: `${reason} · 复盘与记录（北京时间 ${stamp}）`,
      desc: `最近已完成交易日为 ${prevTd}，下一交易日预计 ${nextTd}（${calTag}）。休市期间展示上一交易日收盘参考，不代表开盘成交价。`,
      isTradingSession: false,
      isRebalanceDay: false,
      calendarVerified: verified
    };
  }

  const inSession = (mins >= 570 && mins <= 690) || (mins >= 780 && mins <= 900);
  if (isRebalanceDay) {
    const dayLabel = wd === 5 ? '周五换仓日' : `${names[wd]}（本周最后交易日 · 节前换仓日）`;
    if (mins >= 885 && mins <= 896) {
      return {
        cls: 'fri',
        badge: '尾盘执行窗口',
        title: `${dayLabel} · 14:45–14:56 尾盘换仓窗口（北京时间 ${stamp}）`,
        desc: `当前处于收盘集合竞价前的可执行窗口：刷新行情核对本周目标配置——若需换仓请在 14:56 前先卖出旧持仓再买入目标 ETF（14:57–15:00 进入收盘集合竞价，深市不可撤单；15:00 正式闭市）。`,
        isTradingSession: inSession,
        isRebalanceDay: true,
        calendarVerified: verified
      };
    }
    if (mins >= 897 && mins < 900) {
      return {
        cls: 'fri',
        badge: '收盘集合竞价',
        title: `${dayLabel} · 14:57–15:00 收盘集合竞价中（${stamp}）`,
        desc: `沪深市场正处于收盘集合竞价阶段（深市委托不可撤单，且卖出资金需撮合后方可用）。若尚未完成换仓，请谨慎评估流动性或留待下一交易日核对。`,
        isTradingSession: true,
        isRebalanceDay: true,
        calendarVerified: verified
      };
    }
    if (mins < 885) {
      return {
        cls: 'fri',
        badge: '换仓核对日',
        title: `${dayLabel} · 尾盘前观察（${stamp} · 建议 14:45–14:56 终审）`,
        desc: `今天是本周最后一个交易日（${calTag}）。盘中波动尚未定型，建议在 14:45–14:56 收盘前窗口再次刷新核对，避免早盘过早换仓或拖到 15:00 闭市后无法下单。`,
        isTradingSession: inSession,
        isRebalanceDay: true,
        calendarVerified: verified
      };
    }
    return {
      cls: 'fri',
      badge: '本周已收盘',
      title: `${dayLabel} · 15:00 已闭市（${stamp}）`,
      desc: `本周收盘定格已完成，场内连续交易已结束。如今日已有真实成交，请按券商成交回报录入实盘账本；未操作则仅供周末复盘与下一交易日参考。`,
      isTradingSession: false,
      isRebalanceDay: true,
      calendarVerified: verified
    };
  }

  return {
    cls: 'obs',
    badge: '观察日',
    title: `${names[wd]} · 例行观察（北京时间 ${stamp}）`,
    desc: `本周计划核对日预计为 ${lastWeekDay || '本周最后交易日'}（${calTag}）。平日盘中参考仅供观察，无需因短时波动频繁换仓。`,
    isTradingSession: inSession,
    isRebalanceDay: false,
    calendarVerified: verified
  };
}
