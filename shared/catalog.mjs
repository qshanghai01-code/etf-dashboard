export const RELEASE_VERSION = 'live';
export const DEFAULT_PRESET = 'auto';
export const STRATEGY_PRESETS = Object.freeze({
  auto: { id: 'auto', label: '智能自动（推荐）', mode: 'v4_auto', pool: 'AUTO', detail: '按资金体量自动匹配最优方案（≥3.5万稳健分仓 / <3.5万集中进攻）' },
  v4v: { id: 'v4v', label: '风控版', mode: 'v4_volctrl', pool: 'G6', detail: '动态控仓 + 黄金/豆粕/十年国债避险三宝 · 精选 7 大核心宽基/港股/跨境 ETF' },
  v4: { id: 'v4', label: '标准版', mode: 'v4_flagship', pool: 'G6', detail: '顺势集中持仓 + 弱市黄金/豆粕/十年国债避险三宝 · 精选 7 大核心 ETF' },
  v4m: { id: 'v4m', label: '医药增强版', mode: 'v4_flagship', pool: 'G7M', detail: '在 7 大核心 ETF 基础上纳入医药行业轮动' },
  v4a: { id: 'v4a', label: 'AI 广度自适应版', mode: 'v4_adaptive', pool: 'G8A', detail: 'DY-Alpha 5.0 活引擎 (DY5_LIVING_V1) 五态市场研判 + 三类静态专家动态路由 · 8 大跨市场+能源化工增强池 + 三宝危机护盾' }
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
export const VARIANT_LABELS = { v4: '标准版', v4a: 'AI 广度自适应版', v4m: '医药增强版', v4v: '风控版', hs300: '沪深300基准' };
export function resolvePreset(mode, pool) {
  return Object.values(STRATEGY_PRESETS).find(p => p.mode === mode && p.pool === pool) || {
    id: 'custom',
    label: '自定义方案',
    mode,
    pool,
    detail: `${MODE_LABELS[mode] || mode} · ${POOL_LABELS[pool] || pool}`
  };
}
