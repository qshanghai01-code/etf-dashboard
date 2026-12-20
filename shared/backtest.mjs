import { isIsoDate, beijingDate } from './ledger.mjs';
import { FLAGSHIP_VARIANT_KEY } from './catalog.mjs';
export const SERIES_KEYS = ['v4', 'v4m', 'v4v', 'hs300'];
export const OPTIONAL_SERIES_KEYS = ['v4a', 'core10Equal'];

export function selectTopStrategies(variants = {}, limit = 3) {
  return Object.entries(variants || {})
    .filter(([k, v]) => k !== 'hs300' && v && Number.isFinite(Number(v.totalReturnPct)))
    .sort((a, b) => Number(b[1].totalReturnPct) - Number(a[1].totalReturnPct))
    .slice(0, Math.max(1, limit))
    .map(([k]) => k);
}

const roundPct = value => {
  const r = Math.round(Number(value) * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
};

// Same calendar-year CAGR caliber as summarizeBacktest, shared by slice/range legends so
// windowed annualized leads match the overview simulator instead of 252/tradingDays row counts.
// Sub-1-year windows return null like summarizeBacktest (annualizing them is misleading).
export function windowCagrPct(values, dates, startIdx, endIdx) {
  if (!Array.isArray(values) || !Array.isArray(dates)) return null;
  if (!Number.isInteger(startIdx) || !Number.isInteger(endIdx) || startIdx < 0 || endIdx <= startIdx) return null;
  if (endIdx >= values.length || endIdx >= dates.length) return null;
  const start = Number(values[startIdx]), end = Number(values[endIdx]);
  if (!(start > 0) || !(end > 0) || !Number.isFinite(start) || !Number.isFinite(end)) return null;
  const years = (Date.parse(dates[endIdx] + 'T00:00:00Z') - Date.parse(dates[startIdx] + 'T00:00:00Z')) / (365.25 * 86400000);
  if (!(years >= 1)) return null;
  return roundPct((Math.pow(end / start, 1 / years) - 1) * 100);
}

export function windowAnnualizedLeadPp(strategyValues, benchmarkValues, dates, startIdx, endIdx) {
  const strategyCagr = windowCagrPct(strategyValues, dates, startIdx, endIdx);
  const benchmarkCagr = windowCagrPct(benchmarkValues, dates, startIdx, endIdx);
  if (strategyCagr === null || benchmarkCagr === null) return null;
  return roundPct(strategyCagr - benchmarkCagr);
}

export function deriveYearly(dates, series) {
  if (!Array.isArray(dates) || !dates.length || !series || typeof series !== 'object') return [];
  const groups = new Map();
  dates.forEach((date, index) => {
    if (typeof date === 'string' && date.length >= 4) groups.set(date.slice(0, 4), index);
  });
  const activeKeys = [
    ...SERIES_KEYS.filter(k => Array.isArray(series[k]) && series[k].length === dates.length),
    ...OPTIONAL_SERIES_KEYS.filter(k => Array.isArray(series[k]) && series[k].length === dates.length)
  ];
  let base = 0;
  return [...groups].map(([yr, end]) => {
    const row = { yr };
    for (const key of activeKeys) {
      const startVal = Number(series[key][base]);
      const endVal = Number(series[key][end]);
      row[key] = (Number.isFinite(startVal) && startVal > 0 && Number.isFinite(endVal) && endVal > 0)
        ? roundPct((endVal / startVal - 1) * 100)
        : 0;
    }
    base = end;
    return row;
  });
}

export function normalizeBacktestRef(input, { format = 'stored', verifyYearly = true, today = beijingDate() } = {}) {
  const fail = message => ({ ok: false, issues: [message], ref: null });
  if (!input || input.systemStatus !== 'stable') return fail('只接受已审核标记为 stable 的回测版本。');
  if (typeof input.systemVersion !== 'string' || !input.systemVersion.trim() || input.systemVersion.trim().length > 80) return fail('版本说明须为 1–80 个字符，超长说明不会被静默截断。');
  const dates = input.dates;
  if (!Array.isArray(dates) || dates.length < 2 || dates.length > 20000) return fail('净值序列须包含 2–20000 个日期。');
  for (let i = 0; i < dates.length; i++) {
    if (!isIsoDate(dates[i]) || dates[i] > today || (i && dates[i] <= dates[i - 1])) return fail('回测日期须真实有效、不晚于今天、严格递增且不重复。');
  }
  const source = format === 'upload' ? input.series : input;
  if (!source || typeof source !== 'object') return fail('缺少净值序列。');
  const series = {};
  for (const key of SERIES_KEYS) {
    const arr = source[key];
    if (!Array.isArray(arr) || arr.length !== dates.length || !arr.every(v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1e15)) return fail(`${key} 曲线缺失或无效；四条曲线必须与日期数量一致，净值为有限正数。`);
    series[key] = arr.slice();
  }
  for (const optKey of OPTIONAL_SERIES_KEYS) {
    const arr = source[optKey];
    if (Array.isArray(arr) && arr.length === dates.length && arr.every(v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1e15)) {
      series[optKey] = arr.slice();
    }
  }
  const yearly = deriveYearly(dates, series);
  if (verifyYearly) {
    if (!Array.isArray(input.yearly) || input.yearly.length !== yearly.length) return fail('年度表的年份范围与净值序列不一致。');
    for (let i = 0; i < yearly.length; i++) {
      const row = input.yearly[i];
      if (!row || String(row.yr) !== yearly[i].yr) return fail('年度表年份必须有序且与净值日期对应。');
      for (const key of SERIES_KEYS) {
        if (typeof row[key] !== 'number' || !Number.isFinite(row[key]) || Math.abs(row[key] - yearly[i][key]) > 0.02) {
          return fail(`${yearly[i].yr} 年 ${key} 收益与净值序列不一致，请重新计算后上传。`);
        }
      }
      for (const optKey of OPTIONAL_SERIES_KEYS) {
        if (series[optKey] && row[optKey] !== undefined) {
          if (typeof row[optKey] !== 'number' || !Number.isFinite(row[optKey]) || Math.abs(row[optKey] - yearly[i][optKey]) > 0.02) {
            return fail(`${yearly[i].yr} 年 ${optKey} 收益与净值序列不一致，请重新计算后上传。`);
          }
        }
      }
    }
  }
  const rawUpdatedAt = Number(input.updatedAt);
  const normalizedRef = {
    dates: dates.slice(),
    ...series,
    yearly,
    systemVersion: input.systemVersion.trim(),
    systemStatus: 'stable',
    updatedAt: Number.isFinite(rawUpdatedAt) && rawUpdatedAt > 0 ? rawUpdatedAt : null,
    methodology: typeof input.methodology === 'string' ? input.methodology.slice(0, 500) : ''
  };
  if (input.dyAlpha5Holdings && typeof input.dyAlpha5Holdings === 'object') {
    normalizedRef.dyAlpha5Holdings = input.dyAlpha5Holdings;
  }
  if (input.dyAlpha5State && typeof input.dyAlpha5State === 'object') {
    normalizedRef.dyAlpha5State = input.dyAlpha5State;
  }
  if (input.dyAlpha6Holdings && typeof input.dyAlpha6Holdings === 'object') {
    normalizedRef.dyAlpha6Holdings = input.dyAlpha6Holdings;
  }
  if (input.dyAlpha6State && typeof input.dyAlpha6State === 'object') {
    normalizedRef.dyAlpha6State = input.dyAlpha6State;
  }
  return { ok: true, issues: [], ref: normalizedRef };
}

export function summarizeBacktest(input) {
  const checked = normalizeBacktestRef(input);
  if (!checked.ok) return null;
  const ref = checked.ref;
  const years = (Date.parse(ref.dates.at(-1) + 'T00:00:00Z') - Date.parse(ref.dates[0] + 'T00:00:00Z')) / (365.25 * 86400000);
  const variants = {};
  const allKeys = [...SERIES_KEYS, ...OPTIONAL_SERIES_KEYS.filter(k => Array.isArray(ref[k]) && ref[k].length === ref.dates.length)];
  for (const key of allKeys) {
    const values = ref[key], ratio = values.at(-1) / values[0];
    let peak = values[0], maxDD = 0;
    for (const value of values) { peak = Math.max(peak, value); maxDD = Math.max(maxDD, 1 - value / peak); }
    variants[key] = {
      totalReturnPct: roundPct((ratio - 1) * 100),
      cagrPct: years >= 1 ? roundPct((Math.pow(ratio, 1 / years) - 1) * 100) : null,
      maxDrawdownPct: roundPct(maxDD * 100)
    };
  }
  const bestKey = FLAGSHIP_VARIANT_KEY;
  const topKeys = variants[FLAGSHIP_VARIANT_KEY] ? [FLAGSHIP_VARIANT_KEY] : [];
  return { systemVersion: ref.systemVersion, startDate: ref.dates[0], endDate: ref.dates.at(-1), updatedAt: ref.updatedAt, points: ref.dates.length, bestKey, topKeys, variants, methodology: ref.methodology };
}
