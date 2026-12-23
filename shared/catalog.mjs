export const RELEASE_VERSION = 'live';
export const APP_RELEASE_VERSION = '2026-12-23.65';
export const DEFAULT_PRESET = 'auto';
export const STRATEGY_PRESETS = Object.freeze({
  auto: { id: 'auto', label: '智能自动（推荐）', mode: 'v4_auto', pool: 'AUTO', detail: '按资金体量自动匹配最优方案（≥3.5万稳健分仓 / <3.5万集中进攻）' },
  v4v: { id: 'v4v', label: '风控版', mode: 'v4_volctrl', pool: 'G6', detail: '动态控仓 + 黄金/豆粕/十年国债避险三宝 · 精选 7 大核心宽基/港股/跨境 ETF' },
  v4: { id: 'v4', label: '标准版', mode: 'v4_flagship', pool: 'G6', detail: '顺势集中持仓 + 弱市黄金/豆粕/十年国债避险三宝 · 精选 7 大核心 ETF' },
  v4m: { id: 'v4m', label: '医药增强版', mode: 'v4_flagship', pool: 'G7M', detail: '在 7 大核心 ETF 基础上纳入医药行业轮动' },
  v4a: { id: 'v4a', label: 'AI 广度自适应版', mode: 'v4_adaptive', pool: 'G8A', detail: 'DY-Alpha 6.4 纯机构慢档 (DY64_INST_V1) · 月频波动率管理 VAA + 逆波动 Faber MA200 + 波动率自动控仓 + 15% 换仓死区 + 黄金与十年国债/短融防御护盾' }
});
export const MODE_LABELS = {
  v4_auto: '智能自动（按体量适配）',
  v4_flagship: '顺势集中持仓',
  v4_volctrl: '动态控仓风控',
  v4_adaptive: 'AI 广度自适应（强牛满仓/弱市风控）',
  v4_basic: '基础趋势参考'
};
export const POOL_LABELS = {
  AUTO: '智能优选核心池',
  G6: '7 大核心宽基与港股/黄金/纳指',
  G8A: '8 大核心宽基与港股/黄金/纳指/能源化工',
  G7M: '7 大核心池 + 医药 ETF',
  A7: '纯境内宽基 + 黄金（不含纳指）'
};
export const VARIANT_LABELS = {
  v4: '标准版',
  v4a: 'AI 广度自适应版',
  v4m: '医药增强版',
  v4v: '风控版',
  hs300: '沪深300（510300含分红前复权）',
  core10Equal: '同池 10 核心 ETF 等权（月末再平衡）'
};
export const FLAGSHIP_VARIANT_KEY = 'v4a';
export const FLAGSHIP_ENGINE = Object.freeze({
  key: FLAGSHIP_VARIANT_KEY,
  presetId: FLAGSHIP_VARIANT_KEY,
  enginePreset: 'DY64_INST_V1',
  schema: 'dy-alpha-6.4-inst-v1',
  mode: 'v4_adaptive',
  pool: 'G8A',
  name: 'DY-Alpha 6.4',
  label: 'AI 广度自适应版',
  healthKey: 'dy64',
  epochNo: 11,
  badgeSuffix: '旗舰稳健'
});
export const FLAGSHIP_BADGE = `${FLAGSHIP_ENGINE.name}（${FLAGSHIP_ENGINE.badgeSuffix}）`;
export const FLAGSHIP_EPOCH_NO = FLAGSHIP_ENGINE.epochNo;
export const LEGACY_OVERFIT_VARIANTS = Object.freeze(['v4', 'v4v', 'v4m']);
export const PUBLIC_BACKTEST_VARIANT_KEYS = Object.freeze([FLAGSHIP_VARIANT_KEY, 'core10Equal', 'hs300']);
export function resolveFlagshipKey(summary) {
  if (summary?.variants?.[FLAGSHIP_ENGINE.key]) return FLAGSHIP_ENGINE.key;
  return (summary?.bestKey && summary?.variants?.[summary.bestKey])
    ? summary.bestKey
    : FLAGSHIP_ENGINE.key;
}
export function getFlagshipName() {
  return FLAGSHIP_ENGINE.name;
}
export function getFlagshipBadge() {
  return FLAGSHIP_BADGE;
}
export function getVariantDisplayName(key) {
  if (key === FLAGSHIP_ENGINE.key) return FLAGSHIP_ENGINE.name;
  return VARIANT_LABELS[key] || key || FLAGSHIP_ENGINE.name;
}
export function resolvePreset(mode, pool) {
  return Object.values(STRATEGY_PRESETS).find(p => p.mode === mode && p.pool === pool) || {
    id: 'custom',
    label: '自定义方案',
    mode,
    pool,
    detail: `${MODE_LABELS[mode] || mode} · ${POOL_LABELS[pool] || pool}`
  };
}
