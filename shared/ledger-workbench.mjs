import { validateLedger, isIsoDate } from './ledger.mjs';

export function selectLedgerEvents(ledger, filters = {}) {
  const f = filters && typeof filters === 'object' ? filters : {};
  const source = Array.isArray(ledger?.events) ? ledger.events.filter(ev => ev && typeof ev === 'object') : [];
  const query = typeof f.query === 'string' ? f.query.trim().toLowerCase() : '';
  const type = f.type || 'ALL', from = f.from || '', to = f.to || '';
  const pageSize = [10, 20, 50].includes(Number(f.pageSize)) ? Number(f.pageSize) : 20;
  const invalid = (from && !isIsoDate(from)) || (to && !isIsoDate(to)) || (from && to && from > to);
  if (invalid) return { error: '日期范围无效，请核对起止日期。', total: source.length, matched: 0, page: 1, pages: 1, pageSize, events: [] };
  const filtered = source
    .filter(ev => (type === 'ALL' || ev.type === type) && (!from || String(ev.date || '') >= from) && (!to || String(ev.date || '') <= to) && (!query || `${ev.code || ''} ${ev.name || ''} ${ev.note || ''} ${ev.id || ''}`.toLowerCase().includes(query)))
    .slice()
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (Number(b.ts) || 0) - (Number(a.ts) || 0));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const wanted = Number(f.page), page = Math.min(pages, Math.max(1, Number.isInteger(wanted) ? wanted : 1));
  return { error: '', total: source.length, matched: filtered.length, page, pages, pageSize, events: filtered.slice((page - 1) * pageSize, page * pageSize) };
}

export function createLedgerEdit(ledger, id, values) {
  const old = Array.isArray(ledger?.events) ? ledger.events.find(ev => ev && ev.id === id) : null;
  if (!old) return { ok: false, issues: ['原记录不存在，请刷新账本后重试。'] };
  if (!values || typeof values !== 'object') return { ok: false, issues: ['编辑参数无效，请重试。'] };
  if (!['BUY', 'SELL', 'DEPOSIT', 'WITHDRAW'].includes(values.type)) return { ok: false, issues: ['编辑流水时不能改为重设初始本金。'] };
  const row = { id: old.id, ts: old.ts, date: values.date, type: values.type, fee: 0 };
  if (values.type === 'BUY' || values.type === 'SELL') {
    const feeVal = values.fee === undefined || values.fee === null || values.fee === '' ? 0 : Number(values.fee);
    Object.assign(row, { code: values.code, name: values.name, price: Number(values.price), shares: Number(values.shares), fee: feeVal });
  } else {
    const rawAmt = values.shares !== undefined && values.shares !== null && values.shares !== '' ? values.shares : values.amount;
    row.amount = Number(rawAmt);
  }
  const note = values.note != null ? String(values.note).trim() : '';
  if (note) row.note = note;
  const draft = { ...ledger, events: ledger.events.map(ev => ev && ev.id === id ? row : { ...ev }) };
  const result = validateLedger(draft);
  if (!result.ok) return result;
  return { ...result, before: { ...old }, after: result.ledger.events.find(ev => ev.id === id) };
}
