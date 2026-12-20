/**
 * 鼎盈决策系统 · 管理后台可观测性与周五 14:45 主动提醒模块 (Pure ES Module)
 * Release: 2026-12-11.14
 * Design: Single responsive layout powered by assets/tokens.css (zero mobile-shell double wrapping)
 */

export const ADMIN_OBS_MODULE_VERSION = '2026-12-20.3';

const CHANNEL_TYPE_LABELS = {
  wecom: '企业微信',
  feishu: '飞书',
  dingtalk: '钉钉',
  bark: 'Bark (iOS)',
  webhook: '通用 JSON Webhook'
};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getApiBase() {
  const cfg = (typeof window !== 'undefined' && window.DINGYING_CONFIG) || {};
  return String(cfg.apiBase || 'https://api.dingying.ccwu.cc').replace(/\/+$/, '');
}

function getAuthToken() {
  if (typeof window === 'undefined') return null;
  const hexRe = /^[a-f0-9]{64}$/i;
  const keys = ['etf_auth_token', 'dingying_token', 'dy_auth_token', 'auth_token', 'token', 'session_token'];
  for (const store of [window.localStorage, window.sessionStorage]) {
    if (!store) continue;
    for (const k of keys) {
      try {
        const v = store.getItem(k);
        if (v && hexRe.test(v.trim())) return v.trim();
      } catch (_) {}
    }
    try {
      for (let i = 0; i < store.length; i++) {
        const raw = store.getItem(store.key(i));
        if (!raw) continue;
        const t = raw.trim();
        if (hexRe.test(t)) return t;
        if (t.startsWith('{') && t.length < 4096 && t.includes('token')) {
          try {
            const obj = JSON.parse(t);
            if (obj && typeof obj.token === 'string' && hexRe.test(obj.token.trim())) return obj.token.trim();
          } catch (_) {}
        }
      }
    } catch (_) {}
  }
  return null;
}

function injectModuleStyles() {
  if (typeof document === 'undefined' || document.getElementById('dyAdminObsStyles')) return;
  const st = document.createElement('style');
  st.id = 'dyAdminObsStyles';
  st.textContent = `
    #dyAdminObsModule {
      margin-top: 18px;
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
      font-family: var(--dy-font-sans, sans-serif);
      color: var(--dy-text-primary, #f3f4f6);
    }
    .dy-obs-card {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 18px;
      box-shadow: var(--dy-shadow-elevated, 0 12px 32px rgba(0,0,0,0.45));
    }
    .dy-obs-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }
    .dy-obs-title {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
    }
    .dy-obs-sub {
      font-size: 12px;
      color: var(--dy-text-secondary, #9ca3af);
      margin-top: 3px;
    }
    .dy-obs-kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    .dy-obs-kpi {
      background: var(--dy-bg-elevated, #171a21);
      border: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
      border-radius: var(--dy-radius-md, 12px);
      padding: 12px;
    }
    .dy-obs-kpi-k { font-size: 11.5px; color: var(--dy-text-secondary, #9ca3af); }
    .dy-obs-kpi-v { font-size: 20px; font-weight: 800; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .dy-obs-kpi-v.is-gold { color: var(--dy-accent-gold-bright, #fbbf24); }
    .dy-obs-kpi-v.is-up { color: var(--dy-up, #f87171); }
    .dy-obs-kpi-v.is-down { color: var(--dy-down, #34d399); }
    .dy-obs-btn {
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      background: var(--dy-bg-elevated, #171a21);
      color: var(--dy-text-primary, #f3f4f6);
      border-radius: var(--dy-radius-sm, 8px);
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .dy-obs-btn-gold {
      background: linear-gradient(135deg, var(--dy-accent-gold, #f59e0b), var(--dy-accent-gold-bright, #fbbf24));
      color: var(--dy-accent-gold-text, #0b0d11);
      border-color: var(--dy-border-gold, rgba(245,158,11,0.38));
    }
    .dy-obs-btn-danger {
      border-color: rgba(248,113,113,0.4);
      color: var(--dy-up, #f87171);
    }
    .dy-obs-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 10px;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
    }
    .dy-obs-input, .dy-obs-select {
      width: 100%;
      box-sizing: border-box;
      background: var(--dy-bg-base, #0b0d11);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      color: var(--dy-text-primary, #f3f4f6);
      border-radius: var(--dy-radius-sm, 8px);
      padding: 8px 10px;
      font-size: 12.5px;
    }
    .dy-obs-table-wrap {
      overflow-x: auto;
      margin-top: 10px;
    }
    .dy-obs-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .dy-obs-table th, .dy-obs-table td {
      text-align: left;
      padding: 8px 10px;
      border-bottom: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
      white-space: nowrap;
    }
    .dy-obs-table th { color: var(--dy-text-secondary, #9ca3af); font-weight: 700; }
    .dy-obs-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: var(--dy-accent-gold-soft, rgba(245,158,11,0.14));
      color: var(--dy-accent-gold-bright, #fbbf24);
      border: 1px solid var(--dy-border-gold, rgba(245,158,11,0.38));
    }
    .dy-obs-pill.is-err {
      background: rgba(248,113,113,0.14);
      color: #fca5a5;
      border-color: rgba(248,113,113,0.36);
    }
    .dy-obs-pill.is-warn {
      background: rgba(245,158,11,0.16);
      color: #fbbf24;
      border-color: rgba(245,158,11,0.42);
    }
    .dy-obs-pill.is-ok {
      background: rgba(52,211,153,0.12);
      color: #6ee7b7;
      border-color: rgba(52,211,153,0.32);
    }
    .dy-obs-pill.is-muted {
      background: rgba(148,163,184,0.12);
      color: var(--dy-text-secondary, #9ca3af);
      border-color: rgba(148,163,184,0.24);
    }
    .dy-obs-status-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--dy-text-secondary, #9ca3af);
    }
    .dy-obs-filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 0 0 10px;
    }
    .dy-obs-filter-btn {
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      background: var(--dy-bg-elevated, #171a21);
      color: var(--dy-text-secondary, #9ca3af);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      font-variant-numeric: tabular-nums;
    }
    .dy-obs-filter-btn[aria-pressed="true"] {
      background: rgba(245,158,11,0.16);
      color: var(--dy-accent-gold-bright, #fbbf24);
      border-color: rgba(245,158,11,0.45);
    }
    .dy-obs-skel {
      height: 8px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(255,255,255,0.06) 25%, rgba(251,191,36,0.22) 50%, rgba(255,255,255,0.06) 75%);
      background-size: 200% 100%;
      animation: duSkelPulse 1.4s ease-in-out infinite;
    }
    .dy-obs-msg {
      margin-top: 8px;
      font-size: 12px;
      color: var(--dy-accent-gold-bright, #fbbf24);
      min-height: 16px;
    }
    /* Release 2026-12-18.11: Duel Arena visual hierarchy, 3-step timeline, PK strip & 2-col grid */
    #dyDuelArena {
      margin-top: 16px;
      display: grid;
      grid-template-columns: 1fr;
      gap: 14px;
      font-family: var(--dy-font-sans, sans-serif);
      color: var(--dy-text-primary, #f3f4f6);
    }
    #dyDuelArena .du-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 14px;
      padding: 16px 18px;
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
    }
    #dyDuelArena .du-head h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      letter-spacing: 0.01em;
    }
    #dyDuelArena .du-head small {
      display: block;
      margin-top: 3px;
      font-size: 12px;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-head-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    #dyDuelArena .du-fresh-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
      border: 1px solid rgba(52,211,153,0.28);
      background: rgba(52,211,153,0.10);
      color: #6ee7b7;
    }
    #dyDuelArena .du-fresh-badge.is-late {
      border-color: rgba(245,158,11,0.45);
      background: rgba(245,158,11,0.16);
      color: #fbbf24;
    }
    #dyDuelArena .du-fresh-badge.is-history {
      border-color: rgba(148,163,184,0.25);
      background: rgba(148,163,184,0.10);
      color: var(--dy-text-secondary, #cbd5e1);
    }
    #dyDuelArena .du-fresh-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      flex-shrink: 0;
    }
    #dyDuelArena .du-head [data-refresh] {
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.14));
      background: var(--dy-bg-elevated, #171a21);
      color: var(--dy-text-primary, #f3f4f6);
      border-radius: var(--dy-radius-sm, 8px);
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    #dyDuelArena .du-head [data-refresh]:hover {
      border-color: var(--dy-border-gold, rgba(245,158,11,0.45));
      color: var(--dy-accent-gold-bright, #fbbf24);
    }
    #dyDuelArena .du-switch {
      display: inline-flex;
      gap: 6px;
      padding: 4px;
      border-radius: 10px;
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.08));
      width: fit-content;
    }
    #dyDuelArena .du-switch button {
      border: 0;
      background: transparent;
      color: var(--dy-text-secondary, #9ca3af);
      padding: 6px 14px;
      border-radius: 7px;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    #dyDuelArena .du-switch button[aria-pressed="true"] {
      background: linear-gradient(135deg, var(--dy-accent-gold, #f59e0b), var(--dy-accent-gold-bright, #fbbf24));
      color: var(--dy-accent-gold-text, #0b0d11);
    }
    #dyDuelArena .du-pk-bar {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      padding: 12px 16px;
      background: linear-gradient(135deg, rgba(245,158,11,0.08), rgba(17,19,24,0.96));
      border: 1px solid var(--dy-border-gold, rgba(245,158,11,0.32));
      border-radius: var(--dy-radius-md, 12px);
      font-variant-numeric: tabular-nums;
    }
    #dyDuelArena .du-pk-item {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }
    #dyDuelArena .du-pk-k {
      font-size: 11px;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-pk-v {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #dyDuelArena .du-pk-v.is-gold { color: var(--dy-accent-gold-bright, #fbbf24); }
    #dyDuelArena .du-pk-v.is-up { color: var(--dy-up, #f87171); }
    #dyDuelArena .du-pk-v.is-down { color: var(--dy-down, #34d399); }
    #dyDuelArena .du-mini-bar {
      margin-top: 3px;
      height: 4px;
      border-radius: 999px;
      background: rgba(255,255,255,0.1);
      overflow: hidden;
    }
    #dyDuelArena .du-mini-bar > i {
      display: block;
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #f59e0b, #fbbf24);
    }
    #dyDuelArena .du-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    #dyDuelArena .du-card {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-variant-numeric: tabular-nums;
    }
    #dyDuelArena .du-card.is-leader {
      border-color: var(--dy-border-gold, rgba(245,158,11,0.45));
      box-shadow: 0 0 0 1px rgba(245,158,11,0.15) inset;
    }
    #dyDuelArena .du-card strong {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.01em;
    }
    #dyDuelArena .du-card-metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-top: 6px;
      padding-top: 10px;
      border-top: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.07));
      font-size: 12px;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-card-metrics b {
      display: block;
      margin-top: 2px;
      font-size: 13px;
      color: var(--dy-text-primary, #f3f4f6);
    }
    #dyDuelArena .du-timeline-card {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 16px 18px;
    }
    #dyDuelArena .du-tl-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }
    #dyDuelArena .du-tl-title {
      font-size: 14px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
    }
    #dyDuelArena .du-tl-progress {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--dy-accent-gold-bright, #fbbf24);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    #dyDuelArena .du-tl-progress .du-mini-bar {
      width: 88px;
      margin-top: 0;
    }
    #dyDuelArena .du-tl-steps {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    #dyDuelArena .du-tl-step {
      background: var(--dy-bg-elevated, #171a21);
      border: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.08));
      border-radius: var(--dy-radius-md, 12px);
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    #dyDuelArena .du-tl-step.is-done {
      border-color: rgba(52,211,153,0.32);
    }
    #dyDuelArena .du-tl-step.is-active {
      border-color: rgba(245,158,11,0.45);
      background: linear-gradient(180deg, rgba(245,158,11,0.09), rgba(23,26,33,0.95));
    }
    #dyDuelArena .du-tl-step-k {
      font-size: 11px;
      font-weight: 800;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-tl-step.is-done .du-tl-step-k { color: #34d399; }
    #dyDuelArena .du-tl-step.is-active .du-tl-step-k { color: #fbbf24; }
    #dyDuelArena .du-tl-step-t {
      font-size: 13px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
    }
    #dyDuelArena .du-tl-step-d {
      font-size: 11.5px;
      line-height: 1.45;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-tl-foot {
      margin-top: 10px;
      font-size: 11.5px;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-rule-note {
      margin: 0;
      font-size: 12px;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-lower-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      align-items: start;
    }
    #dyDuelArena .du-lower-col {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }
    #dyDuelArena .du-panel {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 16px 18px;
    }
    #dyDuelArena .du-panel h3 {
      margin: 0 0 10px 0;
      font-size: 14.5px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
    }
    #dyDuelArena .du-DY62 { color: var(--dy-accent-gold-bright, #fbbf24); }
    #dyDuelArena .du-R1 { color: #38bdf8; }
    #dyDuelArena .du-plot {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    #dyDuelArena .du-plot-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 14px;
      font-size: 12px;
    }
    #dyDuelArena .du-plot-legend {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      font-weight: 700;
    }
    #dyDuelArena .du-plot-legend span {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    #dyDuelArena .du-plot-readout {
      color: var(--dy-text-secondary, #9ca3af);
      font-variant-numeric: tabular-nums;
      font-size: 11.5px;
    }
    #dyDuelArena .du-plot-readout strong {
      color: var(--dy-text-primary, #f3f4f6);
      font-weight: 700;
    }
    #dyDuelArena .du-plot-body {
      position: relative;
      display: grid;
      grid-template-columns: 54px minmax(0, 1fr);
      gap: 8px;
      align-items: stretch;
    }
    #dyDuelArena .du-plot-body svg {
      width: 100%;
      height: 168px;
      display: block;
      cursor: crosshair;
      touch-action: pan-y;
    }
    #dyDuelArena .du-scale {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-size: 11px;
      color: var(--dy-text-secondary, #9ca3af);
      font-variant-numeric: tabular-nums;
      text-align: right;
      padding: 2px 0;
    }
    #dyDuelArena .du-dates {
      display: flex;
      justify-content: space-between;
      padding-left: 62px;
      font-size: 11px;
      color: var(--dy-text-secondary, #9ca3af);
      font-variant-numeric: tabular-nums;
    }
    #dyDuelArena .du-crosshair {
      stroke: rgba(251,191,36,0.55);
      stroke-width: 1.2;
      stroke-dasharray: 3 3;
      pointer-events: none;
    }
    #dyDuelArena .du-row {
      display: grid;
      grid-template-columns: 1.2fr 0.9fr 0.9fr 0.9fr;
      gap: 8px;
      padding: 7px 8px;
      border-bottom: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.06));
      font-size: 12.5px;
      font-variant-numeric: tabular-nums;
      align-items: center;
    }
    #dyDuelArena .du-row > :not(:first-child) {
      text-align: right;
    }
    #dyDuelArena .du-row.du-row-head {
      background: rgba(255,255,255,0.04);
      border-radius: 8px;
      border-bottom: 1px solid var(--dy-border-default, rgba(255,255,255,0.1));
      color: var(--dy-text-secondary, #9ca3af);
      font-size: 11.5px;
      font-weight: 700;
      padding: 6px 8px;
      margin-bottom: 2px;
    }
    #dyDuelArena .du-row:not(.du-row-head):hover {
      background: rgba(255,255,255,0.025);
    }
    #dyDuelArena .du-win-tag {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: rgba(148,163,184,0.14);
      color: #cbd5e1;
    }
    #dyDuelArena .du-win-tag.is-DY62 {
      background: rgba(245,158,11,0.16);
      color: #fbbf24;
    }
    #dyDuelArena .du-win-tag.is-R1 {
      background: rgba(56,189,248,0.16);
      color: #38bdf8;
    }
    #dyDuelArena .du-empty-box {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 14px;
      border-radius: var(--dy-radius-md, 12px);
      border: 1px dashed rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.02);
      color: var(--dy-text-secondary, #9ca3af);
      font-size: 12.5px;
      margin: 2px 0 0;
    }
    #dyDuelArena .du-gates-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px 12px;
      margin-top: 8px;
    }
    #dyDuelArena .du-check {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 9px;
      border-radius: 8px;
      background: var(--dy-bg-elevated, #171a21);
      border: 1px solid var(--dy-border-subtle, rgba(255,255,255,0.06));
      font-size: 12px;
    }
    #dyDuelArena .du-gate-badge {
      padding: 1px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
    }
    #dyDuelArena .du-gate-badge.is-pass {
      background: rgba(16,185,129,0.14);
      color: #34d399;
      border: 1px solid rgba(52,211,153,0.32);
    }
    #dyDuelArena .du-gate-badge.is-fail {
      background: rgba(148,163,184,0.12);
      color: #9ca3af;
      border: 1px solid rgba(148,163,184,0.22);
    }
    #dyDuelArena .du-progress progress {
      width: 100%;
      height: 8px;
      margin: 8px 0 10px;
      accent-color: var(--dy-accent-gold-bright, #fbbf24);
    }
    #dyDuelArena .du-state-card {
      background: var(--dy-bg-surface, #111318);
      border: 1px solid var(--dy-border-default, rgba(255,255,255,0.12));
      border-radius: var(--dy-radius-lg, 16px);
      padding: 20px 22px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    #dyDuelArena .du-state-card.is-error {
      border-color: rgba(248,113,113,0.36);
    }
    #dyDuelArena .du-state-card h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      color: var(--dy-text-primary, #f3f4f6);
    }
    #dyDuelArena .du-state-card p {
      margin: 0;
      font-size: 13px;
      color: var(--dy-text-secondary, #9ca3af);
    }
    #dyDuelArena .du-skel-bar {
      height: 8px;
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(255,255,255,0.06) 25%, rgba(251,191,36,0.22) 50%, rgba(255,255,255,0.06) 75%);
      background-size: 200% 100%;
      animation: duSkelPulse 1.4s ease-in-out infinite;
    }
    @keyframes duSkelPulse {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    #dyDuelArena .du-state-card [data-refresh] {
      align-self: flex-start;
      padding: 7px 14px;
      border-radius: 10px;
      border: 1px solid rgba(251,191,36,0.42);
      background: rgba(245,158,11,0.14);
      color: var(--dy-accent-gold-bright, #fbbf24);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }
    #dyDuelArena .du-head [data-refresh]:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    @media (max-width: 768px) {
      #dyDuelArena .du-pk-bar,
      #dyDuelArena .du-cards,
      #dyDuelArena .du-tl-steps,
      #dyDuelArena .du-lower-grid,
      #dyDuelArena .du-gates-grid {
        grid-template-columns: 1fr;
      }
    }
  `;
  document.head.appendChild(st);
}

let adminMountSeq = 0;
let sessionsMountSeq = 0;

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 12000) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
  try {
    const res = await fetch(url, {
      ...options,
      ...(ctrl && !options.signal ? { signal: ctrl.signal } : {})
    });
    const data = await res.json().catch(() => ({ ok: false }));
    return { ...data, status: res.status };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function apiJson(pathSuffix, options = {}) {
  const token = getAuthToken();
  if (!token) return { ok: false, status: 401, error: '未登录管理员账号' };
  if (typeof window !== 'undefined' && typeof window.apiRequest === 'function') {
    try {
      return await window.apiRequest(pathSuffix, options);
    } catch (err) {
      return { ok: false, status: Number(err && err.status) || 0, error: (err && err.message) || '请求失败' };
    }
  }
  const fallbackOptions = { ...options };
  delete fallbackOptions.forceRefresh;
  return fetchJsonWithTimeout(getApiBase() + pathSuffix, {
    ...fallbackOptions,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      ...(options.headers || {})
    }
  }, 12000);
}

function fmtTime(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return '—';
  const d = new Date(n + 8 * 3600 * 1000);
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().slice(5, 16).replace('T', ' ');
}

export async function mountAdminObservability(hostEl, opts = {}) {
  if (typeof document === 'undefined') return null;
  const host = hostEl || document.getElementById('tab-admin');
  if (!host) return null;
  if (!host.classList.contains('active')) return null;

  injectModuleStyles();
  let root = document.getElementById('dyAdminObsModule');
  if (!root) {
    root = document.createElement('section');
    root.id = 'dyAdminObsModule';
    root.setAttribute('aria-label', '系统可观测性与周五提醒通道');
    host.appendChild(root);
  }

  const token = getAuthToken();
  if (!token) {
    root.innerHTML = '';
    return root;
  }

  if (!root.innerHTML.trim()) {
    root.innerHTML = `<div class="dy-obs-card"><div class="dy-obs-head"><div><h3 class="dy-obs-title">前端可观测性大盘（近 24 小时）</h3><div class="dy-obs-sub">正在同步探活状态、客户端遥测与安全审计…</div></div></div><div class="dy-obs-skel" aria-hidden="true"></div></div>`;
  }

  const mountId = ++adminMountSeq;
  const forceRefresh = Boolean(opts && opts.forceRefresh === true);
  const [telRes, chRes, healthRes, auditRes] = await Promise.all([
    apiJson('/api/admin/telemetry?hours=24', { forceRefresh }).catch(() => ({ ok: false })),
    apiJson('/api/admin/alerts/channels', { forceRefresh }).catch(() => ({ ok: false })),
    fetchJsonWithTimeout(getApiBase() + '/api/health/deep', {}, 8000).catch(() => ({ ok: false })),
    apiJson('/api/admin/audit-logs?limit=25', { forceRefresh }).catch(() => ({ ok: false }))
  ]);
  if (mountId !== adminMountSeq) return root;

  if (!telRes.ok && !chRes.ok) {
    root.innerHTML = '';
    return root;
  }

  const counts = { js_error: 0, unhandled_rejection: 0, api_slow: 0, api_error: 0 };
  for (const row of (telRes.byKind || [])) {
    if (row && row.kind in counts) counts[row.kind] = Number(row.cnt || 0);
  }
  const recentRows = (telRes.recent || []).slice(0, 15);
  const channels = chRes.channels || [];
  const auditLogs = (auditRes && auditRes.logs) || [];
  const win = chRes.fridayWindow || { bjDate: '—', bjTime: '—', inWindow: false, rule: '严格遵循周五 14:45–14:56 收盘窗口交易，周一不补' };

  root.innerHTML = `
    <div class="dy-obs-card">
      <div class="dy-obs-head">
        <div>
          <h3 class="dy-obs-title">前端可观测性大盘（近 24 小时）</h3>
          <div class="dy-obs-sub">实时采样 JS 异常、未捕获 Promise 拒绝与 ≥1500ms 慢接口 · 纯 ES Module 双端自适应</div>
        </div>
        <button type="button" class="dy-obs-btn" data-obs-refresh>刷新数据</button>
      </div>
      <div class="dy-obs-status-row">
        <span class="dy-obs-pill ${healthRes && healthRes.status === 'healthy' ? 'is-ok' : 'is-warn'}">深度探活：${healthRes && healthRes.status === 'healthy' ? '健康' : '需关注'}</span>
        <span>D1 延迟 <strong>${healthRes && healthRes.db && healthRes.db.latencyMs != null ? esc(healthRes.db.latencyMs + 'ms') : '—'}</strong></span>
        <span>· 最新交易日 <strong>${esc((healthRes && healthRes.dataFreshness && healthRes.dataFreshness.latestTradeDate) || '—')}</strong></span>
        <span>· Worker 版本 <strong>${esc((healthRes && healthRes.appRelease) || '—')}</strong></span>
      </div>
      <div class="dy-obs-kpis">
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">JS 报错</div><div class="dy-obs-kpi-v ${counts.js_error ? 'is-up' : 'is-down'}">${counts.js_error}</div></div>
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">Promise 拒绝</div><div class="dy-obs-kpi-v ${counts.unhandled_rejection ? 'is-up' : 'is-down'}">${counts.unhandled_rejection}</div></div>
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">慢接口 (≥1.5s)</div><div class="dy-obs-kpi-v ${counts.api_slow ? 'is-gold' : 'is-down'}">${counts.api_slow}</div></div>
        <div class="dy-obs-kpi"><div class="dy-obs-kpi-k">接口 5xx / 断网</div><div class="dy-obs-kpi-v ${counts.api_error ? 'is-up' : 'is-down'}">${counts.api_error}</div></div>
      </div>
      ${recentRows.length ? `
        <div class="dy-obs-filters" role="group" aria-label="按遥测类型筛选">
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="all" aria-pressed="true">全部 (${recentRows.length})</button>
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="api_slow" aria-pressed="false">慢接口 (${recentRows.filter(r => r.kind === 'api_slow').length})</button>
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="api_error" aria-pressed="false">接口错误 (${recentRows.filter(r => r.kind === 'api_error').length})</button>
          <button type="button" class="dy-obs-filter-btn" data-obs-kind="js" aria-pressed="false">JS 异常 (${recentRows.filter(r => r.kind === 'js_error' || r.kind === 'unhandled_rejection').length})</button>
        </div>
        <div class="dy-obs-table-wrap">
          <table class="dy-obs-table">
            <thead><tr><th>北京时间</th><th>类型</th><th>接口 / 页面</th><th>耗时 / 状态</th><th>摘要</th></tr></thead>
            <tbody data-obs-tel-body>
              ${recentRows.map((r) => {
                const kCls = r.kind === 'api_slow' ? 'is-warn' : 'is-err';
                return `
                <tr data-row-kind="${esc(r.kind)}">
                  <td>${esc(fmtTime(r.created_at))}</td>
                  <td><span class="dy-obs-pill ${kCls}">${esc(r.kind)}</span></td>
                  <td>${esc(r.endpoint || r.page || '—')}</td>
                  <td>${r.duration_ms != null ? esc(r.duration_ms + 'ms') : '—'} ${r.status_code ? '(' + esc(r.status_code) + ')' : ''}</td>
                  <td>${esc((r.message || '').slice(0, 64))}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div class="dy-obs-sub">近 24 小时无异常或慢请求上报，系统运行平稳。</div>'}
    </div>

    <div class="dy-obs-card">
      <div class="dy-obs-head">
        <div>
          <h3 class="dy-obs-title">周五 14:45 收盘窗口主动提醒通道</h3>
          <div class="dy-obs-sub"><span class="dy-obs-pill ${win.inWindow ? 'is-ok' : 'is-muted'}" style="margin-right:6px;">${win.inWindow ? '当前处于 14:45–14:56 窗口内' : '当前非窗口期'}</span>北京时间 ${esc(win.bjDate)} ${esc(win.bjTime)} · ${esc(win.rule)}</div>
        </div>
        <button type="button" class="dy-obs-btn dy-obs-btn-gold" data-alert-dispatch-friday>执行周五窗口校验推送</button>
      </div>
      ${channels.length ? `
        <div class="dy-obs-table-wrap">
          <table class="dy-obs-table">
            <thead><tr><th>通道名称</th><th>类型</th><th>Webhook（脱敏）</th><th>最近推送</th><th>操作</th></tr></thead>
            <tbody>
              ${channels.map((ch) => `
                <tr>
                  <td>${esc(ch.name)}</td>
                  <td><span class="dy-obs-pill">${esc(CHANNEL_TYPE_LABELS[ch.channelType] || ch.channelType)}</span></td>
                  <td>${esc(ch.webhookMasked)}</td>
                  <td>${esc(ch.lastSentDate || '未推送')} ${ch.lastStatus ? '(' + esc(ch.lastStatus) + ')' : ''}</td>
                  <td>
                    <button type="button" class="dy-obs-btn" data-alert-test="${ch.id}">测试</button>
                    <button type="button" class="dy-obs-btn dy-obs-btn-danger" data-alert-del="${ch.id}">删除</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div class="dy-obs-sub">暂未配置提醒通道，可在下方添加企业微信 / 飞书 / 钉钉 / Bark / 通用 Webhook。</div>'}
      <form class="dy-obs-form" data-alert-add-form>
        <input class="dy-obs-input" name="name" placeholder="通道名称（如：主交易群）" required maxlength="48" />
        <select class="dy-obs-select" name="channelType">
          <option value="wecom">企业微信</option>
          <option value="feishu">飞书</option>
          <option value="dingtalk">钉钉</option>
          <option value="bark">Bark (iOS)</option>
          <option value="webhook">通用 JSON Webhook</option>
        </select>
        <input class="dy-obs-input" name="webhookUrl" type="url" placeholder="https://..." required />
        <button type="submit" class="dy-obs-btn dy-obs-btn-gold">添加通道</button>
      </form>
      <div class="dy-obs-msg" data-obs-msg></div>
    </div>

    <div class="dy-obs-card">
      <div class="dy-obs-head">
        <div>
          <h3 class="dy-obs-title">安全审计日志（不可变留痕）</h3>
          <div class="dy-obs-sub">记录会话强制下线、通知通道变更与窗口推送操作（IP 自动脱敏）</div>
        </div>
      </div>
      ${auditLogs.length ? `
        <div class="dy-obs-table-wrap">
          <table class="dy-obs-table">
            <thead><tr><th>北京时间</th><th>操作人</th><th>动作</th><th>对象</th><th>详情</th><th>来源 IP</th></tr></thead>
            <tbody>
              ${auditLogs.map((a) => `
                <tr>
                  <td>${esc(fmtTime(a.created_at))}</td>
                  <td>${esc(a.actor_name || '—')} (${esc(a.actor_role || '—')})</td>
                  <td><span class="dy-obs-pill">${esc(a.action)}</span></td>
                  <td>${esc(a.target || '—')}</td>
                  <td>${esc((a.detail || '—').slice(0, 48))}</td>
                  <td>${esc(a.ip_masked || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<div class="dy-obs-sub">暂无安全审计记录。</div>'}
    </div>
  `;

  const msgEl = root.querySelector('[data-obs-msg]');
  const setMsg = (txt) => { if (msgEl) msgEl.textContent = txt; };

  const refreshBtn = root.querySelector('[data-obs-refresh]');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = '刷新中…';
      try { await mountAdminObservability(host, { forceRefresh: true }); } finally { refreshBtn.disabled = false; refreshBtn.textContent = '刷新数据'; }
    });
  }

  const filterBtns = root.querySelectorAll('[data-obs-kind]');
  const telBody = root.querySelector('[data-obs-tel-body]');
  if (filterBtns.length && telBody) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-obs-kind') || 'all';
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        telBody.querySelectorAll('tr[data-row-kind]').forEach((tr) => {
          const rk = tr.getAttribute('data-row-kind') || '';
          const show = target === 'all' || (target === 'js' ? (rk === 'js_error' || rk === 'unhandled_rejection') : rk === target);
          tr.style.display = show ? '' : 'none';
        });
      });
    });
  }

  const dispatchBtn = root.querySelector('[data-alert-dispatch-friday]');
  if (dispatchBtn) {
    dispatchBtn.addEventListener('click', async () => {
      dispatchBtn.disabled = true;
      setMsg('正在校验北京时间周五 14:45–14:56 窗口...');
      try {
        const r = await apiJson('/api/admin/alerts/dispatch', {
          method: 'POST',
          body: JSON.stringify({ mode: 'friday_window', force: false })
        });
        if (r.skipped) setMsg('当前非周五 14:45–14:56 窗口，已按铁律跳过推送（周一不补）。');
        else if (r.ok) { setMsg('推送完成，成功通道数：' + (r.sentCount || 0)); mountAdminObservability(host, { forceRefresh: true }); }
        else setMsg(r.error || '推送失败');
      } catch (err) {
        setMsg((err && err.message) || '推送请求失败，请检查网络');
      } finally {
        dispatchBtn.disabled = false;
      }
    });
  }

  root.querySelectorAll('[data-alert-test]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-alert-test'));
      btn.disabled = true;
      setMsg('正在发送连通性测试...');
      try {
        const r = await apiJson('/api/admin/alerts/dispatch', {
          method: 'POST',
          body: JSON.stringify({ mode: 'test', channelId: id })
        });
        setMsg(r.ok ? ('测试完成，成功：' + (r.sentCount || 0)) : (r.error || '测试失败'));
        if (r.ok) mountAdminObservability(host, { forceRefresh: true });
      } catch (err) {
        setMsg((err && err.message) || '测试请求失败');
      } finally {
        btn.disabled = false;
      }
    });
  });

  root.querySelectorAll('[data-alert-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-alert-del'));
      btn.disabled = true;
      try {
        const r = await apiJson('/api/admin/alerts/channels', {
          method: 'POST',
          body: JSON.stringify({ action: 'delete', id })
        });
        if (r.ok) mountAdminObservability(host, { forceRefresh: true });
        else setMsg(r.error || '删除失败');
      } catch (err) {
        setMsg((err && err.message) || '删除请求失败');
      } finally {
        btn.disabled = false;
      }
    });
  });

  const form = root.querySelector('[data-alert-add-form]');
  if (form) {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      const fd = new FormData(form);
      setMsg('正在保存通知通道...');
      try {
        const r = await apiJson('/api/admin/alerts/channels', {
          method: 'POST',
          body: JSON.stringify({
            action: 'upsert',
            name: String(fd.get('name') || '').trim(),
            channelType: String(fd.get('channelType') || 'webhook'),
            webhookUrl: String(fd.get('webhookUrl') || '').trim(),
            enabled: true
          })
        });
        if (r.ok) mountAdminObservability(host, { forceRefresh: true });
        else setMsg(r.error || '保存失败');
      } catch (err) {
        setMsg((err && err.message) || '保存请求失败');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  return root;
}


export async function mountAccountSessionsCard(hostEl) {
  if (typeof document === 'undefined') return null;
  const host = hostEl || document.getElementById('tab-account');
  if (!host) return null;

  injectModuleStyles();
  let card = document.getElementById('dyAccountSessionsCard');
  if (!card) {
    card = document.createElement('section');
    card.id = 'dyAccountSessionsCard';
    card.className = 'dy-obs-card';
    card.style.marginTop = '16px';
    host.appendChild(card);
  }

  const token = getAuthToken();
  if (!token) {
    card.style.display = 'none';
    card.innerHTML = '';
    return card;
  }

  const mountId = ++sessionsMountSeq;
  const res = await apiJson('/api/account/sessions').catch(() => ({ ok: false }));
  if (mountId !== sessionsMountSeq) return card;
  if (!res || !res.ok) {
    card.style.display = 'none';
    return card;
  }

  const sessions = res.sessions || [];
  const otherCount = sessions.filter((s) => !s.isCurrent).length;
  card.style.display = 'block';
  card.innerHTML = `
    <div class="dy-obs-head">
      <div>
        <h3 class="dy-obs-title">账号活跃设备与会话安全</h3>
        <div class="dy-obs-sub">当前活跃会话 <strong>${sessions.length}</strong> 个 · 支持随时撤销其它设备登录态</div>
      </div>
      <button type="button" class="dy-obs-btn dy-obs-btn-danger" data-sess-revoke-others ${otherCount === 0 ? 'disabled' : ''}>一键退出其它设备 (${otherCount})</button>
    </div>
    <div class="dy-obs-table-wrap">
      <table class="dy-obs-table">
        <thead><tr><th>会话标识</th><th>状态</th><th>登录时间（北京时间）</th><th>有效期至</th><th>操作</th></tr></thead>
        <tbody>
          ${sessions.map((s) => `
            <tr>
              <td><code>${esc(s.sessionPrefix)}</code></td>
              <td>${s.isCurrent ? '<span class="dy-obs-pill">当前设备</span>' : '其它设备'}</td>
              <td>${esc(fmtTime(s.createdAt))}</td>
              <td>${esc(fmtTime(s.expiresAt))}</td>
              <td>${s.isCurrent ? '—' : `<button type="button" class="dy-obs-btn dy-obs-btn-danger" data-sess-revoke-one="${esc(s.sessionPrefix)}">下线</button>`}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div class="dy-obs-msg" data-sess-msg></div>
  `;

  const msgEl = card.querySelector('[data-sess-msg]');
  const setMsg = (t) => { if (msgEl) msgEl.textContent = t; };

  const revokeAllBtn = card.querySelector('[data-sess-revoke-others]');
  if (revokeAllBtn) {
    revokeAllBtn.addEventListener('click', async () => {
      revokeAllBtn.disabled = true;
      setMsg('正在退出其它所有设备...');
      try {
        const r = await apiJson('/api/account/sessions/revoke', {
          method: 'POST',
          body: JSON.stringify({ mode: 'others' })
        });
        if (r.ok) { setMsg('已下线 ' + (r.revoked || 0) + ' 个其它设备。'); mountAccountSessionsCard(host); }
        else setMsg(r.error || '操作失败');
      } catch (err) {
        setMsg((err && err.message) || '请求失败');
      } finally {
        revokeAllBtn.disabled = false;
      }
    });
  }

  card.querySelectorAll('[data-sess-revoke-one]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const prefix = btn.getAttribute('data-sess-revoke-one');
      btn.disabled = true;
      try {
        const r = await apiJson('/api/account/sessions/revoke', {
          method: 'POST',
          body: JSON.stringify({ mode: 'single', sessionPrefix: prefix })
        });
        if (r.ok) mountAccountSessionsCard(host);
        else setMsg(r.error || '操作失败');
      } catch (err) {
        setMsg((err && err.message) || '请求失败');
      } finally {
        btn.disabled = false;
      }
    });
  });

  return card;
}

export function initAdminObservability() {
  if (typeof window === 'undefined' || window.__DY_ADMIN_OBS_INIT__) return;
  window.__DY_ADMIN_OBS_INIT__ = true;
  initDuelArena();
  let lastAdminMountAt = 0;
  let lastSessionsMountAt = 0;
  const MOUNT_COOLDOWN_MS = 15000;
  const maybeMount = (force = false) => {
    const now = Date.now();
    const tab = document.getElementById('tab-admin');
    const obsRoot = document.getElementById('dyAdminObsModule');
    if (tab && tab.dataset.adminView === 'duel' && obsRoot) {
      obsRoot.style.display = 'none';
    }
    if (tab && tab.dataset.adminView !== 'duel' && tab.classList.contains('active')) {
      if (obsRoot) obsRoot.style.display = '';
      if (force || !obsRoot || now - lastAdminMountAt >= MOUNT_COOLDOWN_MS) {
        lastAdminMountAt = now;
        mountAdminObservability(tab);
      }
    }
    const accTab = document.getElementById('tab-account');
    if (accTab && accTab.classList.contains('active')) {
      if (force || now - lastSessionsMountAt >= MOUNT_COOLDOWN_MS) {
        lastSessionsMountAt = now;
        mountAccountSessionsCard(accTab);
      }
    }
  };
  const adminTabEl = document.getElementById('tab-admin');
  if (adminTabEl && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => maybeMount(false)).observe(adminTabEl, { attributes: true, attributeFilter: ['class', 'data-admin-view'] });
  }
  window.addEventListener('hashchange', () => setTimeout(() => maybeMount(false), 120));
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(() => maybeMount(true), 300), { once: true });
  } else {
    setTimeout(() => maybeMount(true), 300);
  }
}

// Private, read-only experiment. The session API supplies the snapshot, never browser storage.
const duelNames = { DY62: 'DY-Alpha 6.2', R1: 'R1 挑战者' };
const duelKeys = Object.keys(duelNames);
const gateNames = ['五日平均年化','最差回撤','平均卡玛','次日开盘年化','双周期年化','删单资产卡玛','高摩擦卡玛'];
const duelPct = v => (v>0?'+':'') + Number(v).toFixed(2) + '%';
const amount = n => Number(n).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

function formatDuelReadout(p) {
  const v62 = Number(p[1]), vR1 = Number(p[2]);
  const diffPct = Number.isFinite(v62) && v62 > 0 && Number.isFinite(vR1) ? ((vR1 - v62) / v62) * 100 : 0;
  return `<strong>${esc(p[0])}</strong> · 6.2 <strong>¥${amount(v62)}</strong> · R1 <strong>¥${amount(vR1)}</strong> · 相对差 <strong>${duelPct(diffPct)}</strong>`;
}

function duelGraph(points) {
  if (!Array.isArray(points) || points.length < 2) {
    return '<div class="du-empty-box"><span>●</span><span>累计满 2 个净值采样点后展示净值曲线。</span></div>';
  }
  const values=points.flatMap(p=>p.slice(1)).map(Number).filter(Number.isFinite);
  if (!values.length) return '<div class="du-empty-box"><span>●</span><span>累计满 2 个净值采样点后展示净值曲线。</span></div>';
  const lo=Math.min(...values), hi=Math.max(...values);
  const span=Math.max(hi-lo,1000);
  const bottom=(hi+lo)/2-span*0.55;
  const lines=duelKeys.map((k,i)=>{
    const coords=points.map((p,j)=>{
      const x=j*600/(points.length-1);
      const y=162-156*(p[i+1]-bottom)/(span*1.1);
      return x.toFixed(1)+','+y.toFixed(1);
    });
    return `<polyline class="du-${k}" points="${coords.join(' ')}" fill="none" stroke="currentColor" stroke-width="2.3" vector-effect="non-scaling-stroke"/>`;
  });
  return `<div class="du-plot" data-du-bottom="${bottom}" data-du-span="${span}">
    <div class="du-plot-head">
      <div class="du-plot-legend">
        <span class="du-DY62">● ${duelNames.DY62}</span>
        <span class="du-R1">● ${duelNames.R1}</span>
      </div>
      <div class="du-plot-readout" data-du-readout>最新 ${formatDuelReadout(points.at(-1))}（悬停曲线查看任意日期）</div>
    </div>
    <div class="du-plot-body">
      <div class="du-scale">${[1,0.5,0].map(t=>'<span>'+((bottom+span*1.1*t)/10000).toFixed(2)+'万</span>').join('')}</div>
      <svg viewBox="0 0 600 168" role="img" aria-label="两账户净值走势，单位元" preserveAspectRatio="none">
        <path d="M0 6H600 M0 84H600 M0 162H600" stroke="#354050" stroke-dasharray="4 5"/>
        ${lines.join('')}
        <line class="du-crosshair" data-du-line x1="0" y1="6" x2="0" y2="162" style="display:none"/>
        <circle class="du-DY62" data-du-dot0 cx="0" cy="0" r="3.6" fill="currentColor" style="display:none;pointer-events:none"/>
        <circle class="du-R1" data-du-dot1 cx="0" cy="0" r="3.6" fill="currentColor" style="display:none;pointer-events:none"/>
      </svg>
    </div>
    <div class="du-dates"><span>${esc(points[0][0])}</span><span>${esc(points.at(-1)[0])}</span></div>
  </div>`;
}

function bindDuelGraphHover(root, points) {
  if (!Array.isArray(points) || points.length < 2) return;
  const plot = root.querySelector('.du-plot');
  const svg = plot?.querySelector('svg');
  const readout = plot?.querySelector('[data-du-readout]');
  const line = svg?.querySelector('[data-du-line]');
  const dot0 = svg?.querySelector('[data-du-dot0]');
  const dot1 = svg?.querySelector('[data-du-dot1]');
  if (!plot || !svg || !readout || !line || !dot0 || !dot1) return;
  const bottom = Number(plot.dataset.duBottom);
  const span = Number(plot.dataset.duSpan);
  if (!Number.isFinite(bottom) || !Number.isFinite(span) || span <= 0) return;
  const defaultHtml = readout.innerHTML;
  const updateAt = (clientX) => {
    const rect = svg.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (points.length - 1));
    const p = points[idx];
    if (!p) return;
    const x = idx * 600 / (points.length - 1);
    const y0 = 162 - 156 * (Number(p[1]) - bottom) / (span * 1.1);
    const y1 = 162 - 156 * (Number(p[2]) - bottom) / (span * 1.1);
    line.setAttribute('x1', x.toFixed(1));
    line.setAttribute('x2', x.toFixed(1));
    line.style.display = '';
    if (Number.isFinite(y0)) { dot0.setAttribute('cx', x.toFixed(1)); dot0.setAttribute('cy', y0.toFixed(1)); dot0.style.display = ''; }
    if (Number.isFinite(y1)) { dot1.setAttribute('cx', x.toFixed(1)); dot1.setAttribute('cy', y1.toFixed(1)); dot1.style.display = ''; }
    readout.innerHTML = formatDuelReadout(p);
  };
  svg.addEventListener('pointermove', (ev) => updateAt(ev.clientX), { passive: true });
  svg.addEventListener('pointerdown', (ev) => updateAt(ev.clientX), { passive: true });
  svg.addEventListener('pointerleave', () => {
    line.style.display = 'none';
    dot0.style.display = 'none';
    dot1.style.display = 'none';
    readout.innerHTML = defaultHtml;
  }, { passive: true });
}

function duelWeights(weights) {
  const codes=[...new Set(duelKeys.flatMap(k=>Object.keys(weights[k])))].sort();
  const rows=codes.map(c=>[c,...duelKeys.map(k=>weights[k][c]||0)]);
  rows.push(['现金',...duelKeys.map(k=>Math.max(0,1-Object.values(weights[k]).reduce((a,b)=>a+b,0)))]);
  return `<div class="du-row du-row-head"><span>标的</span><span>6.2</span><span>R1</span><span>差值¹</span></div>` +
    rows.map(([code,a,b])=>`<div class="du-row"><b>${esc(code)}</b><span>${(a*100).toFixed(1)}%</span><span>${(b*100).toFixed(1)}%</span><span>${((b-a)*100).toFixed(1)}</span></div>`).join('')+
    '<small style="display:block;margin-top:6px;color:var(--dy-text-secondary,#9ca3af);">¹ R1 减去 6.2，单位为百分点</small>';
}

function duelWeeks(weeks) {
  if(!weeks.length) return '<div class="du-empty-box"><span>●</span><span>首次模拟成交后开始统计每周胜负。</span></div>';
  const tally=[0,0,0];
  const rows=weeks.map(({end,closed,returns:[a,b]})=>{
    const winner=a===b?2:a>b?0:1;
    if(closed) tally[winner]++;
    const tagCls = closed ? (winner===0?'is-DY62':(winner===1?'is-R1':'')) : '';
    const tagTxt = closed ? ['6.2','R1','平'][winner] : '进行中';
    return `<div class="du-row"><span>${esc(end)}</span><span>${duelPct(a)}</span><span>${duelPct(b)}</span><span><b class="du-win-tag ${tagCls}">${tagTxt}</b></span></div>`;
  });
  return `<p style="margin:0 0 8px;font-size:12.5px;color:var(--dy-text-secondary,#9ca3af);">6.2 胜 <strong style="color:#fbbf24;">${tally[0]}</strong> 周 · R1 胜 <strong style="color:#38bdf8;">${tally[1]}</strong> 周 · 平 ${tally[2]} 周</p>
    <div class="du-row du-row-head"><span>周末净值日</span><span>6.2</span><span>R1</span><span>胜方</span></div>
    <div class="du-weeks">${rows.join('')}</div><small style="display:block;margin-top:6px;color:var(--dy-text-secondary,#9ca3af);">按自然周收益率比较，未结束的周不计胜负。</small>`;
}

function nextFridayMdBj(nowMs = Date.now()) {
  const bj = new Date(nowMs + 8 * 3600000);
  const wd = bj.getUTCDay();
  const mins = bj.getUTCHours() * 60 + bj.getUTCMinutes();
  let addDays = (5 - wd + 7) % 7;
  if (addDays === 0 && mins > 15 * 60) addDays = 7;
  const target = new Date(Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate() + addDays));
  return target.toISOString().slice(5, 10);
}

function renderDuel(root,data,mode) {
  injectModuleStyles();
  const {snapshot:{asOf,forward,history},syncedAt}=data;
  const live=mode==='forward', view=live?forward:history;
  const gates=history.gates, n=Number(forward.executed)||0;
  const syncedMs=Number(syncedAt);
  const synced=Number.isFinite(syncedMs)&&syncedMs>0?new Date(syncedMs+8*3600000).toISOString().slice(0,16).replace('T',' '):'—';
  const late=Date.now()-Date.parse(asOf+'T15:00:00+08:00')>4*86400000;
  const a62=view.accounts.DY62, aR1=view.accounts.R1;
  const retDiff=Number(aR1.ret)-Number(a62.ret);
  const ddDiff=Number(aR1.dd)-Number(a62.dd);
  const pctProgress=Math.min(100,Math.round((Math.min(n,52)/52)*100));
  const preStart=live && !n;
  const leaderKey=preStart?null:(aR1.ret===a62.ret?null:(aR1.ret>a62.ret?'R1':'DY62'));
  const leaderText=preStart?'等待首笔成交开赛':(leaderKey==='R1'?'R1 挑战者领先':(leaderKey==='DY62'?'DY-Alpha 6.2 领先':'双引擎平局'));
  const freshBadge=live
    ? `<span class="du-fresh-badge ${late?'is-late':''}" title="最近同步：${esc(synced)}（北京时间）"><i class="du-fresh-dot"></i>日线 ${esc(asOf)}${late?' · 数据滞后':' · 最新'} · 同步 ${esc(synced.slice(5))}</span>`
    : `<span class="du-fresh-badge is-history" title="最近同步：${esc(synced)}（北京时间）"><i class="du-fresh-dot"></i>历史回测样本 · 同步 ${esc(synced.slice(5))}</span>`;

  const timelineHtml=`<div class="du-timeline-card">
    <div class="du-tl-head">
      <div class="du-tl-title">3 步前向实盘引导 · 当前 100% 现金待命</div>
    </div>
    <div class="du-tl-steps">
      <div class="du-tl-step is-done">
        <span class="du-tl-step-k">步骤 1 · 已完成</span>
        <span class="du-tl-step-t">账户就绪（各 ¥100,000）</span>
        <span class="du-tl-step-d">DY-Alpha 6.2 与 R1 挑战者双独立模拟账户本金就位，100% 现金零持仓。</span>
      </div>
      <div class="du-tl-step is-active">
        <span class="du-tl-step-k">步骤 2 · 进行中</span>
        <span class="du-tl-step-t">等待周五收盘录信号（${esc(nextFridayMdBj())}）</span>
        <span class="du-tl-step-d">于下次调仓日 15:00 收盘后同步记录双引擎目标持仓权重。</span>
      </div>
      <div class="du-tl-step">
        <span class="du-tl-step-k">步骤 3 · 待触发</span>
        <span class="du-tl-step-t">下一交易日开盘首笔成交</span>
        <span class="du-tl-step-d">按次日开盘价与单边万五摩擦模拟成交，生成净值曲线与周胜负榜单。</span>
      </div>
    </div>
    <div class="du-tl-foot">首笔成交前净值曲线暂未展开，可点击上方「历史回测」预览过往 6 年同场对抗与 7 项晋级门槛。</div>
  </div>`;

  const progressPanel=`<div class="du-panel du-progress"><h3>R1 晋级观察</h3>
    <div>已执行 <strong>${n} / 52</strong> 个周信号 · 漏记 <strong>${forward.missed}</strong> 次</div>
    <progress value="${Math.min(n,52)}" max="52" aria-label="前向模拟进度"></progress>
    <details open><summary>历史门槛通过 ${gates.filter(Boolean).length} / 7 项</summary>
      <div class="du-gates-grid">
        ${gates.map((ok,i)=>`<div class="du-check"><span>${gateNames[i]}</span><b class="du-gate-badge ${ok?'is-pass':'is-fail'}">${ok?'达标':'未达标'}</b></div>`).join('')}
      </div>
    </details>
    <small style="display:block;margin-top:8px;color:var(--dy-text-secondary,#9ca3af);">${n<52?'前向样本不足 52 周，暂不判胜。':'已进入人工复核期。'}不会自动更换生产引擎。</small>
  </div>`;

  root.innerHTML=`
    <div class="du-head">
      <div><h2>双引擎竞技场</h2><small>独立模拟账户 · 无真实下单 · 各 ¥100,000 起步 · 单边万五</small></div>
      <div class="du-head-actions">${freshBadge}<button type="button" data-refresh>刷新</button></div>
    </div>
    <div class="du-switch">${['forward','history'].map((id,i)=>`<button type="button" data-view="${id}" aria-pressed="${id===mode}">${i?'历史回测':'前向模拟'}</button>`).join('')}</div>
    <div class="du-pk-bar" aria-label="实时对抗摘要">
      <div class="du-pk-item"><span class="du-pk-k">当前战况</span><span class="du-pk-v is-gold">${esc(leaderText)}</span></div>
      <div class="du-pk-item"><span class="du-pk-k">净收益差 (R1 − 6.2)</span><span class="du-pk-v ${preStart?'':(retDiff>0?'is-up':(retDiff<0?'is-down':''))}">${preStart?'—':duelPct(retDiff)}</span></div>
      <div class="du-pk-item"><span class="du-pk-k">最大回撤差 (R1 − 6.2)</span><span class="du-pk-v">${preStart?'—':duelPct(ddDiff)}</span></div>
      <div class="du-pk-item"><span class="du-pk-k">R1 晋级观察进度</span><span class="du-pk-v">${n} / 52 周</span><span class="du-mini-bar"><i style="width:${pctProgress}%"></i></span></div>
    </div>
    <div class="du-cards">${duelKeys.map(k=>{
      const a=view.accounts[k];
      return `<div class="du-card ${leaderKey===k?'is-leader':''}"><b class="du-${k}">● ${duelNames[k]}</b>
        <strong>¥${amount(a.value)}</strong>
        <div class="du-card-metrics">
          <div>净收益<b>${duelPct(a.ret)}</b></div>
          <div>最大回撤<b>${a.dd.toFixed(2)}%</b></div>
          <div>双向换手<b>${a.turnover.toFixed(2)} 倍</b></div>
        </div></div>`;
    }).join('')}</div>
    ${preStart?timelineHtml:duelGraph(view.points)}
    <p class="du-rule-note">${live?'规则口径：周五收盘记录目标信号，下一交易日开盘按单边万五模拟成交。':'历史曲线按周五抽样，回撤按日计算；历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。'}</p>
    ${live?`<div class="du-lower-grid">
      <div class="du-lower-col">
        <div class="du-panel"><h3>当前持仓</h3>${duelWeights({DY62:forward.accounts.DY62.w,R1:forward.accounts.R1.w})}
        ${forward.pending?`<details style="margin-top:8px;"><summary>待执行目标 · 尚未成交</summary>${duelWeights(forward.pending)}</details>`:''}</div>
        <div class="du-panel"><h3>每周对抗</h3>${duelWeeks(forward.weeks)}</div>
      </div>
      <div class="du-lower-col">${progressPanel}</div>
    </div>`:`<div class="du-lower-grid"><div class="du-lower-col" style="grid-column:1/-1;">${progressPanel}</div></div>`}`;
  if (!preStart) bindDuelGraphHover(root, view.points);
}

function initDuelArena() {
  const host=document.getElementById('tab-admin');
  if(!host) return;
  let root=null, session=null, revision=0, data=null, mode='forward';
  const allowed=()=>host.dataset.adminView==='duel' && host.classList.contains('active') && window.isAdminUser?.() && window.getSessionToken?.();
  let refreshing = false;
  function clear() {
    revision++;
    refreshing=false;
    root?.remove();
    root=null;
    session=null;
    data=null;
    mode='forward';
  }
  async function refresh(forceRefresh = false) {
    if (refreshing) return;
    refreshing = true;
    const id=++revision;
    injectModuleStyles();
    const prevBtn = root.querySelector('[data-refresh]');
    if (prevBtn) { prevBtn.disabled = true; prevBtn.textContent = '同步中…'; }
    if (!data) {
      root.innerHTML='<div class="du-state-card"><h2>双引擎竞技场</h2><div class="du-skel-bar" aria-hidden="true"></div><p role="status">正在读取模拟账本与双引擎快照…</p></div>';
    }
    try {
      const response=await window.apiRequest('/api/admin/duel', { forceRefresh });
      if(id!==revision) return;
      if(allowed()!==session) return clear();
      if(!response.ok || response.snapshot?.version!==1) throw Error();
      data=response;
      renderDuel(root,data,mode);
    } catch(err) {
      if(id!==revision) return;
      if(allowed()!==session || [401,403].includes(err.status)) return clear();
      data=null;
      root.innerHTML='<div class="du-state-card is-error"><h2>双引擎竞技场</h2><p role="status">暂时无法读取模拟账本，请检查网络或稍后重试。</p><button type="button" data-refresh>重新加载</button></div>';
    } finally {
      if (id === revision) refreshing = false;
    }
  }
  function sync() {
    const token=allowed();
    if(!token) return clear();
    if(root && session===token) return;
    clear();
    session=token;
    root=document.createElement('section');
    root.id='dyDuelArena';
    root.setAttribute('aria-label','双引擎竞技场');
    const subNav=host.querySelector('#dyAdminSubNav16');
    if(subNav) subNav.after(root); else host.appendChild(root);
    root.addEventListener('click',event=>{
      const btn=event.target.closest('button');
      if(!btn) return;
      if(session!==allowed()) return clear();
      if(btn.hasAttribute('data-refresh')) return refresh(true);
      if(data && btn.dataset.view && mode!==btn.dataset.view) {
        mode=btn.dataset.view;
        renderDuel(root,data,mode);
        root.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      }
    });
    refresh();
  }
  new MutationObserver(sync).observe(host,{attributes:true,attributeFilter:['class','data-admin-view']});
  window.addEventListener('dy-auth-state-changed',sync);
  window.addEventListener('storage',sync);
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',sync);
  sync();
}
