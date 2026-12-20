export const CORE10_EQUAL_CODES = Object.freeze([
  '510300',
  '159915',
  '588000',
  '510880',
  '513100',
  '513180',
  '159981',
  '511260',
  '518880',
  '159985'
]);

function barDate(bar) {
  return Array.isArray(bar) ? String(bar[0] || '') : String(bar?.date || '');
}

function barClose(bar) {
  const value = Array.isArray(bar) ? Number(bar[4]) : Number(bar?.close ?? bar?.rawClose);
  return Number.isFinite(value) && value > 0 ? value : NaN;
}

function dailyFactorsOf(factorEntry) {
  if (!factorEntry || typeof factorEntry !== 'object') return {};
  return factorEntry.dailyFactor && typeof factorEntry.dailyFactor === 'object'
    ? factorEntry.dailyFactor
    : factorEntry;
}

export function buildQfqCloseMap(rawBars, factorEntry = null) {
  const rows = Array.isArray(rawBars) ? rawBars.slice() : [];
  rows.sort((a, b) => barDate(a).localeCompare(barDate(b)));
  const factors = dailyFactorsOf(factorEntry);
  const factorDates = Object.keys(factors).sort();
  let factorIndex = 0;
  let carryFactor = NaN;
  const map = new Map();
  for (const bar of rows) {
    const date = barDate(bar);
    const close = barClose(bar);
    if (!date || !Number.isFinite(close)) continue;
    while (factorIndex < factorDates.length && factorDates[factorIndex] <= date) {
      const nextFactor = Number(factors[factorDates[factorIndex]]);
      if (Number.isFinite(nextFactor) && nextFactor > 0) carryFactor = nextFactor;
      factorIndex += 1;
    }
    if (!Number.isFinite(carryFactor) && factorIndex < factorDates.length) {
      const firstFactor = Number(factors[factorDates[factorIndex]]);
      if (Number.isFinite(firstFactor) && firstFactor > 0) carryFactor = firstFactor;
    }
    const factor = Number.isFinite(carryFactor) && carryFactor > 0 ? carryFactor : 1;
    map.set(date, Number((close * factor).toFixed(6)));
  }
  return map;
}

export function buildAdjustedCloseMaps(rawBarsByCode = {}, factorsRoot = {}) {
  const factors = factorsRoot?.factors && typeof factorsRoot.factors === 'object'
    ? factorsRoot.factors
    : factorsRoot;
  const out = {};
  for (const [code, rows] of Object.entries(rawBarsByCode || {})) {
    out[code] = buildQfqCloseMap(rows, factors?.[code]);
  }
  return out;
}

export function buildCloseMapFromAdjustedBars(bars = []) {
  const map = new Map();
  const rows = Array.isArray(bars) ? bars.slice() : [];
  rows.sort((a, b) => barDate(a).localeCompare(barDate(b)));
  for (const bar of rows) {
    const date = barDate(bar);
    const close = barClose(bar);
    if (date && Number.isFinite(close)) map.set(date, close);
  }
  return map;
}

export function buildBenchmarkCurve(dates, closeMap, baseValue = 100000) {
  if (!Array.isArray(dates) || !dates.length) return [];
  const firstClose = Number(closeMap?.get(dates[0]));
  const base = firstClose > 0 ? firstClose : null;
  if (!base) return dates.map(() => Number(baseValue.toFixed(2)));
  let lastClose = base;
  return dates.map((date, index) => {
    const close = Number(closeMap?.get(date));
    if (index === 0) lastClose = base;
    else if (close > 0) lastClose = close;
    return Number(((lastClose / base) * baseValue).toFixed(2));
  });
}

function isMonthEndTradingDate(dates, index) {
  if (index === dates.length - 1) return true;
  return String(dates[index + 1] || '').slice(0, 7) !== String(dates[index] || '').slice(0, 7);
}

function markClose(closeMap, date) {
  const value = Number(closeMap?.get(date));
  return Number.isFinite(value) && value > 0 ? value : NaN;
}

function targetEqualWeights(closeMapsByCode, date, { availableOnly = false } = {}) {
  const availableCodes = CORE10_EQUAL_CODES.filter(code => Number.isFinite(markClose(closeMapsByCode?.[code], date)));
  const unit = availableOnly
    ? (availableCodes.length ? 1 / availableCodes.length : 0)
    : 1 / CORE10_EQUAL_CODES.length;
  const weights = {};
  for (const code of CORE10_EQUAL_CODES) {
    const close = markClose(closeMapsByCode?.[code], date);
    weights[code] = Number.isFinite(close) ? unit : 0;
  }
  return weights;
}

function advanceWeights(weights, closeMapsByCode, prevDate, date) {
  let portfolioReturn = 0;
  const drifted = {};
  for (const [code, weight] of Object.entries(weights || {})) {
    if (!(weight > 0)) continue;
    const prevClose = markClose(closeMapsByCode?.[code], prevDate);
    const curClose = markClose(closeMapsByCode?.[code], date);
    const ratio = Number.isFinite(prevClose) && Number.isFinite(curClose) ? curClose / prevClose : 1;
    portfolioReturn += weight * (ratio - 1);
    drifted[code] = weight * ratio;
  }
  const denominator = Object.values(drifted).reduce((sum, value) => sum + value, 0);
  const nextWeights = {};
  if (denominator > 1e-12) {
    for (const [code, value] of Object.entries(drifted)) {
      if (value > 1e-12) nextWeights[code] = value / denominator;
    }
  }
  return { portfolioReturn, nextWeights };
}

export function buildCore10EqualWeightCurve(dates, closeMapsByCode, baseValue = 100000) {
  if (!Array.isArray(dates) || !dates.length) return [];
  let equity = Number(baseValue);
  let weights = {};
  const curve = [];
  for (let index = 0; index < dates.length; index++) {
    const date = dates[index];
    if (index > 0) {
      const advanced = advanceWeights(weights, closeMapsByCode, dates[index - 1], date);
      equity *= 1 + advanced.portfolioReturn;
      weights = advanced.nextWeights;
    }
    if (index === 0) {
      weights = targetEqualWeights(closeMapsByCode, date);
    } else if (isMonthEndTradingDate(dates, index)) {
      weights = targetEqualWeights(closeMapsByCode, date, { availableOnly: true });
    }
    curve.push(Number(equity.toFixed(2)));
  }
  return curve;
}

function findMonthEndAnchorIndex(dates, newDates) {
  const lastIndex = dates.length - 1;
  if (String(newDates[0] || '').slice(0, 7) !== String(dates[lastIndex] || '').slice(0, 7)) {
    return lastIndex;
  }
  for (let index = lastIndex - 1; index >= 0; index--) {
    if (String(dates[index + 1] || '').slice(0, 7) !== String(dates[index] || '').slice(0, 7)) {
      return index;
    }
  }
  return 0;
}

export function extendBenchmarkCurveFromCloseMap(existingCurve, existingDates, newDates, closeMap, { code = '510300', fallbackByDate = {} } = {}) {
  if (!Array.isArray(existingCurve) || !existingCurve.length || !Array.isArray(existingDates) || !existingDates.length) return [];
  if (!Array.isArray(newDates) || !newDates.length) return [];
  const out = [];
  let prevDate = existingDates.at(-1);
  let lastValue = Number(existingCurve.at(-1));
  for (const date of newDates) {
    const prevClose = markClose(closeMap, prevDate) || Number(fallbackByDate?.[prevDate]);
    const curClose = markClose(closeMap, date) || Number(fallbackByDate?.[date]);
    if (prevClose > 0 && curClose > 0) lastValue *= curClose / prevClose;
    out.push(Number(lastValue.toFixed(2)));
    prevDate = date;
  }
  return out;
}

export function extendCore10EqualWeightCurve(existingCurve, existingDates, newDates, closeMapsByCode) {
  if (!Array.isArray(existingCurve) || !Array.isArray(existingDates) || existingCurve.length !== existingDates.length || !existingDates.length) {
    return [];
  }
  if (!Array.isArray(newDates) || !newDates.length) return [];
  const anchorIndex = findMonthEndAnchorIndex(existingDates, newDates);
  const anchorDate = existingDates[anchorIndex];
  const anchorValue = Number(existingCurve[anchorIndex]);
  if (!(anchorValue > 0)) return [];
  const combinedDates = existingDates.slice(anchorIndex).concat(newDates);
  let weights = targetEqualWeights(closeMapsByCode, anchorDate, { availableOnly: anchorIndex > 0 });
  let relativeEquity = 1;
  const rebuilt = [];
  for (let index = 1; index < combinedDates.length; index++) {
    const date = combinedDates[index];
    const advanced = advanceWeights(weights, closeMapsByCode, combinedDates[index - 1], date);
    relativeEquity *= 1 + advanced.portfolioReturn;
    weights = advanced.nextWeights;
    if (isMonthEndTradingDate(combinedDates, index)) {
      weights = targetEqualWeights(closeMapsByCode, date, { availableOnly: true });
    }
    rebuilt.push(Number((anchorValue * relativeEquity).toFixed(2)));
  }
  return rebuilt.slice(-newDates.length);
}

export function enrichBacktestBenchmarks(ref, { rawBarsByCode, factors, adjustedBarsByCode } = {}) {
  if (!ref || !Array.isArray(ref.dates) || !ref.dates.length) return ref;
  const closeMapsByCode = adjustedBarsByCode
    ? Object.fromEntries(Object.entries(adjustedBarsByCode).map(([code, bars]) => [code, buildCloseMapFromAdjustedBars(bars)]))
    : buildAdjustedCloseMaps(rawBarsByCode || {}, factors || {});
  return {
    ...ref,
    hs300: buildBenchmarkCurve(ref.dates, closeMapsByCode['510300'], 100000),
    core10Equal: buildCore10EqualWeightCurve(ref.dates, closeMapsByCode, 100000)
  };
}
