export const RELEASE_VERSION = '2026.12.04-r4';
export const DEFAULT_PRESET = 'v4m';
export const STRATEGY_PRESETS = Object.freeze({
  v4: { id: 'v4', label: '标准版', mode: 'v4_flagship', pool: 'G6', detail: '标准评分 · 6 只候选 ETF' },
  v4m: { id: 'v4m', label: '医药增强版', mode: 'v4_flagship', pool: 'G7M', detail: '标准评分 · 7 只候选 ETF，包含医药' },
  v4v: { id: 'v4v', label: '风控版', mode: 'v4_volctrl', pool: 'G6', detail: '20% 波动率目标配置 · 6 只候选 ETF' }
});
export const MODE_LABELS = { v4_flagship: 'V4 标准评分', v4_volctrl: 'V4 风控评分', v4_basic: 'V4 基础动量' };
export const POOL_LABELS = { G6: 'G6 · 常用 6 只 ETF', G7M: 'G7M · 常用 ETF + 医药', A7: 'A7 · A 股 ETF + 黄金' };
export const VARIANT_LABELS = { v4: '标准版', v4m: '医药增强版', v4v: '风控版', hs300: '沪深300基准' };
export function resolvePreset(mode, pool) {
  return Object.values(STRATEGY_PRESETS).find(p => p.mode === mode && p.pool === pool) || { id: 'custom', label: '自定义方案', mode, pool, detail: `${MODE_LABELS[mode] || mode} · ${POOL_LABELS[pool] || pool}` };
}
