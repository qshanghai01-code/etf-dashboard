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

// The mobile reminder follows the weekly rebalance schedule (last trading day of the week),
// in Beijing time even abroad — automatically adapting to holiday-shortened weeks (e.g. Thu 2026-12-31).
export function fridayCountdownText(now = new Date()) {
  const today = beijingDate(now);
  const mins = getBeijingMinutes(now);
  const todayWd = isoWeekday(today);
  if (todayWd === 5 && !isTradingDay(today)) return '周五休市 · 请核对安排';

  let target = weekLastTradingDay(today);
  if (!target || today > target || (today === target && mins > 14 * 60 + 56)) {
    const offsetToNextMon = todayWd === 0 ? 1 : (8 - todayWd);
    let mon = shiftIsoDate(today, offsetToNextMon);
    target = null;
    for (let w = 0; w < 4; w++) {
      const candidate = weekLastTradingDay(mon);
      if (candidate) { target = candidate; break; }
      mon = shiftIsoDate(mon, 7);
    }
  }
  if (!target || !hasVerifiedCalendar(target)) return '请核对交易日历';
  const days = Math.round((Date.parse(target + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
  if (days === 0 && mins >= 14 * 60 + 55) return '调仓窗口进行中';
  const left = days * 1440 + 14 * 60 + 55 - mins;
  const hours = Math.floor(left / 60);
  if (hours >= 24) {
    const wdLabel = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][isoWeekday(target)] || '周五';
    return `${wdLabel} 14:55 · ${Math.floor(hours / 24)}天${hours % 24}时`;
  }
  const label = days ? '明日' : '今日';
  return `${label} 14:55 · ${hours ? hours + '时' : ''}${left % 60}分`;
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

  if (!tradingToday) {
    const prevTd = latestTradingDayOnOrBefore(date);
    const nextTd = nextTradingDayAfter(date);
    const reason = (wd === 0 || wd === 6) ? `${names[wd]}休市` : `${names[wd]} · 法定节假日休市`;
    return {
      cls: 'wknd',
      badge: (wd === 0 || wd === 6) ? '周末复盘' : '节假日休市',
      title: `${reason} · 安心休息（北京时间 ${stamp}）`,
      desc: `休市期间无需盯盘（最近收盘日 ${prevTd}，下个交易日 ${nextTd}），您可以随时查看历史成绩单与持仓复盘。`,
      isTradingSession: false,
      isRebalanceDay: false,
      calendarVerified: verified
    };
  }

  const inSession = (mins >= 570 && mins <= 690) || (mins >= 780 && mins <= 900);
  if (isRebalanceDay) {
    const dayLabel = wd === 5 ? '周五调仓日' : `${names[wd]}（节前最后交易日 · 本周调仓日）`;
    if (mins >= 885 && mins <= 896) {
      return {
        cls: 'fri',
        badge: '尾盘执行窗口',
        title: `${dayLabel} · 14:45–14:56 黄金换仓时段（北京时间 ${stamp}）`,
        desc: `现在是每周最佳换仓时段！如需在券商手动跟单，请在 14:55–14:56“先卖旧持仓、再买新标的”下单打入 14:57 收盘集合竞价，15:05 同步官方收盘。`,
        isTradingSession: inSession,
        isRebalanceDay: true,
        calendarVerified: verified
      };
    }
    if (mins >= 897 && mins < 900) {
      return {
        cls: 'fri',
        badge: '收盘集合竞价',
        title: `${dayLabel} · 14:57–15:00 收盘竞价中（${stamp}）`,
        desc: `即将收盘，深市尾盘竞价期间委托不可撤单。严格遵循周五交易、周一不补，若错过 14:57 竞价请保持现状等待下周五，全自动账本将于 15:05 同步官方收盘。`,
        isTradingSession: true,
        isRebalanceDay: true,
        calendarVerified: verified
      };
    }
    if (mins < 885) {
      return {
        cls: 'fri',
        badge: '换仓核对日',
        title: `${dayLabel} · 等待尾盘定型（${stamp} · 建议 14:45–14:56 核对）`,
        desc: `今天是本周调仓日。盘中震荡无需急着动手，等下午 14:45–14:56 尾盘趋势定型后再核对最稳妥。`,
        isTradingSession: inSession,
        isRebalanceDay: true,
        calendarVerified: verified
      };
    }
    return {
      cls: 'fri',
      badge: '本周已收盘',
      title: `${dayLabel} · 本周交易已收盘（${stamp}）`,
      desc: `本周场内交易已收盘。个人全自动账本将于 15:15 自动完成调仓记账；手动跟单用户可随时复盘。`,
      isTradingSession: false,
      isRebalanceDay: true,
      calendarVerified: verified
    };
  }

  return {
    cls: 'obs',
    badge: '观察日',
    title: `${names[wd]} · 安心持股无需盯盘（北京时间 ${stamp}）`,
    desc: `平时无需操作，安心工作生活即可。本周调仓日为 ${lastWeekDay || '本周最后交易日'}，届时尾盘看一眼或交由云端自动完成。`,
    isTradingSession: inSession,
    isRebalanceDay: false,
    calendarVerified: verified
  };
}
