import { validateLedger, isIsoDate } from './ledger.mjs';

export function selectLedgerEvents(ledger, filters = {}) {
  const source = Array.isArray(ledger?.events) ? ledger.events : [];
  const query = typeof filters.query === 'string' ? filters.query.trim().toLowerCase() : '';
  const type = filters.type || 'ALL', from = filters.from || '', to = filters.to || '';
  const pageSize = [10,20,50].includes(Number(filters.pageSize)) ? Number(filters.pageSize) : 20;
  const invalid = (from && !isIsoDate(from)) || (to && !isIsoDate(to)) || (from && to && from > to);
  if (invalid) return { error:'日期范围无效，请核对起止日期。', total:source.length, matched:0, page:1, pages:1, pageSize, events:[] };
  const filtered = source.filter(ev => (type === 'ALL' || ev.type === type) && (!from || ev.date >= from) && (!to || ev.date <= to) && (!query || `${ev.code || ''} ${ev.name || ''} ${ev.note || ''} ${ev.id}`.toLowerCase().includes(query)))
    .slice().sort((a,b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const wanted = Number(filters.page), page = Math.min(pages, Math.max(1, Number.isInteger(wanted) ? wanted : 1));
  return { error:'', total:source.length, matched:filtered.length, page, pages, pageSize, events:filtered.slice((page - 1) * pageSize, page * pageSize) };
}

export function createLedgerEdit(ledger, id, values) {
  const old = ledger?.events?.find(ev => ev.id === id);
  if (!old) return { ok:false, issues:['原记录不存在，请刷新账本后重试。'] };
  if (!['BUY','SELL','DEPOSIT','WITHDRAW'].includes(values.type)) return { ok:false, issues:['编辑流水时不能改为重设初始本金。'] };
  const row = { id:old.id, ts:old.ts, date:values.date, type:values.type, fee:0 };
  if (values.type === 'BUY' || values.type === 'SELL') Object.assign(row, { code:values.code, name:values.name, price:Number(values.price), shares:Number(values.shares), fee:Number(values.fee) });
  else row.amount = Number(values.shares);
  if (values.note) row.note = String(values.note);
  const draft = { ...ledger, events:ledger.events.map(ev => ev.id === id ? row : { ...ev }) };
  const result = validateLedger(draft);
  if (!result.ok) return result;
  return { ...result, before:{ ...old }, after:result.ledger.events.find(ev => ev.id === id) };
}
