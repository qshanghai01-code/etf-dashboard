export const DEFAULT_TRADING_STATE = Object.freeze({ capital:100000, poolType:'AUTO', stratMode:'v4_auto', curHold:'NONE', commRate:0.00015, minComm:5, skipQdii:false });
const holds = ['NONE','510300','159915','588000','510880','518880','513100','512010','510500','512480','511260', '511360', '511010', '513180', '159985', '159981'];

export function parseTradingPreferences(raw) {
  const state = { ...DEFAULT_TRADING_STATE }, issues = [];
  if (raw === null || raw === undefined) return { state, recovered:false, issues };
  let saved;
  try { saved = JSON.parse(raw); } catch { return { state, recovered:true, issues:['计划设置格式损坏，已在本次会话恢复默认参数。'] }; }
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return { state, recovered:true, issues:['计划设置不是有效对象，已在本次会话恢复默认参数。'] };
  const numeric = [['capital','总资产',1000,1e8],['commRate','佣金率',0,0.01],['minComm','最低佣金',0,1000]];
  for (const [key,label,min,max] of numeric) {
    if (!(key in saved)) continue;
    const value = typeof saved[key] === 'number' || (typeof saved[key] === 'string' && saved[key].trim() !== '') ? Number(saved[key]) : NaN;
    if (!Number.isFinite(value) || value < min || value > max) issues.push(`${label}无效，已恢复默认值。`);
    else state[key] = value;
  }
  // 已下架的旧变体仍可能留在老用户的 localStorage 中；下拉框已无对应选项，
  // 原样回填会变成空值并被服务端拒绝，因此已知旧值直接平滑迁移到当前默认。
  const legacyValues = {
    poolType: { G6: DEFAULT_TRADING_STATE.poolType, G7M: DEFAULT_TRADING_STATE.poolType },
    stratMode: { raw_ma30: 'v4_basic', v4_flagship: DEFAULT_TRADING_STATE.stratMode, v4_volctrl: DEFAULT_TRADING_STATE.stratMode }
  };
  const choices = { poolType:['AUTO','G8A','A7'], stratMode:['v4_auto','v4_adaptive','v4_basic'], curHold:holds };
  const labels = { poolType:'候选范围', stratMode:'评分引擎', curHold:'主要持仓' };
  for (const [key,allowed] of Object.entries(choices)) {
    if (!(key in saved)) continue;
    const raw = saved[key], legacy = legacyValues[key];
    // 仅字符串才查旧值映射：损坏配置里的对象/数组若参与属性键转换会抛错或被误迁移。
    const value = typeof raw === 'string' && legacy && Object.hasOwn(legacy, raw) ? legacy[raw] : raw;
    if (allowed.includes(value)) state[key] = value;
    else issues.push(`${labels[key]}无效，已恢复默认值。`);
  }
  if ('skipQdii' in saved) {
    if (typeof saved.skipQdii === 'boolean') state.skipQdii = saved.skipQdii;
    else issues.push('纳指排除选项无效，已恢复默认值。');
  }
  return { state, recovered:issues.length > 0, issues };
}
