import * as Ledger from '../shared/ledger.mjs';
import * as Catalog from '../shared/catalog.mjs';
import * as Backtest from '../shared/backtest.mjs';
import * as Planning from '../shared/planning.mjs';
import * as Preferences from '../shared/preferences.mjs';
import * as Workbench from '../shared/ledger-workbench.mjs';
import * as Calendar from '../shared/calendar.mjs';
Object.assign(window, {
  DingyingLedger: Ledger,
  DingyingCatalog: Catalog,
  DingyingBacktest: Backtest,
  DingyingPlanning: Planning,
  DingyingPreferences: Preferences,
  DingyingWorkbench: Workbench,
  DingyingCalendar: Calendar
});
const getFlagshipName = () => window.DingyingCatalog?.FLAGSHIP_ENGINE?.name || 'DY-Alpha 6.4';
function requestPublicLedgerCached(apiBase, forceRefresh = false) {
  if (typeof window.apiRequest === 'function') {
    return window.apiRequest('/api/public-ledger' + (forceRefresh ? '?refresh=1' : ''), {
      method: 'GET',
      forceRefresh,
      swr: !forceRefresh
    });
  }
  return fetch(apiBase + '/api/public-ledger' + (forceRefresh ? '?refresh=1' : ''), {
    cache: forceRefresh ? 'no-store' : 'default'
  }).then(r => r.json());
}

// RELEASE 2026-12-09.75: Full Mobile Audit & Fixes (fix SVG chart 560px right-clipping, workbench/form/status-strip squeezing, auto-scroll wrapper for bare tables, keep 5-tab bottom bar spacious for admins)
function initRegimeMarkersR68() {
  if (typeof window === 'undefined' || window.__dyRegimeMarkersR68Init) return;
  window.__dyRegimeMarkersR68Init = true;
  window.__dyReleaseVersion = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.release) || '2026-12-23.65';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const HEDGE_CODES = new Set(['511260', '511360', '511010', '518880', '159985']);

  // Inject PWA standalone manifest & theme-color for true fullscreen mobile App launch
  if (!document.querySelector('meta[name="theme-color"]')) {
    const mt = document.createElement('meta');
    mt.name = 'theme-color';
    mt.content = '#080a0f';
    document.head.appendChild(mt);
  }
  if (!document.querySelector('link[rel="manifest"]')) {
    const manifestObj = {
      name: `鼎盈决策系统 · ${getFlagshipName()}`,
      short_name: '鼎盈决策',
      start_url: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#080a0f',
      theme_color: '#080a0f'
    };
    const ml = document.createElement('link');
    ml.rel = 'manifest';
    ml.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifestObj));
    document.head.appendChild(ml);
  }

  if (!document.getElementById('dy-r68-style')) {
    const st = document.createElement('style');
    st.id = 'dy-r68-style';
    st.textContent = `
.dy-markers-off .dy-regime-markers-r68{display:none !important}
.dy-regime-markers-r68 text{font-family:Inter,system-ui,-apple-system,sans-serif}
.dy-dd-off .dy-dd-pane-r69{display:none !important}
.dy-dd-pane-r69{margin-top:6px;padding:7px 8px 4px;border-radius:10px;background:linear-gradient(180deg,rgba(14,17,24,0.92),rgba(9,11,16,0.96));border:1px solid rgba(255,255,255,0.06);border-top:1px dashed rgba(244,63,94,0.28)}
.dy-dd-head-r69{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:11px;color:#94a3b8;margin-bottom:4px;font-variant-numeric:tabular-nums}
.dy-dd-title-r69{display:inline-flex;align-items:center;gap:6px;color:#cbd5e1;font-weight:700}
.dy-dd-dot-r69{width:7px;height:7px;border-radius:50%;background:#fb7185;box-shadow:0 0 8px rgba(251,113,133,0.65)}
.dy-dd-stats-r69{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.dy-dd-pill-r69{padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:700;background:rgba(244,63,94,0.12);border:1px solid rgba(251,113,133,0.3);color:#fda4af}
.dy-dd-pill-r69.is-ath{background:rgba(16,185,129,0.12);border-color:rgba(52,211,153,0.32);color:#6ee7b7}
.dy-dd-hover-r69{color:#f8fafc;font-weight:700}
.dy-dd-svg-r69{display:block;width:100%;height:84px;overflow:visible;cursor:crosshair}
.dy-mapp-tbl-scroll-r75{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}

/* Refactored Mobile Native Fintech App UI (<= 768px ONLY; desktop > 768px untouched) */
.dy-mapp-seg-r69,.dy-mapp-chips-r69,.dy-mapp-title-r69,.dy-mapp-home-r70,.dy-mapp-sim-fallback-r73,.dy-mapp-top-actions-r74{display:none}
@keyframes dyAppViewInR72{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@media (max-width:768px){
  *,*::before,*::after{box-sizing:border-box}
  html,body{background:#080a0f !important;overflow-x:clip !important;max-width:100vw !important;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent;overscroll-behavior-y:contain}
  body{padding-bottom:calc(90px + env(safe-area-inset-bottom)) !important;font-size:14px !important;line-height:1.5 !important}

  /* Native App Navigation Bar — zero desktop button clutter, zero clipping */
  .topbar{position:sticky !important;top:0 !important;z-index:90 !important;padding:calc(8px + env(safe-area-inset-top)) 14px 9px !important;background:rgba(8,10,15,0.92) !important;backdrop-filter:blur(22px) saturate(160%) !important;-webkit-backdrop-filter:blur(22px) saturate(160%) !important;border-bottom:1px solid rgba(255,255,255,0.07) !important;box-shadow:none !important}
  .topbar-inner{padding:0 !important;max-width:100% !important}
  .topbar-flex{display:flex !important;align-items:center !important;justify-content:space-between !important;gap:10px !important;flex-wrap:nowrap !important;min-width:0 !important;width:100% !important}
  .topbar-flex > div:first-child{min-width:0 !important;flex:1 1 auto !important;overflow:visible !important}
  .brand-lockup{display:flex !important;align-items:center !important;min-height:34px !important;gap:8px !important;min-width:0 !important}
  .brand-logo{width:28px !important;height:28px !important;flex:0 0 28px !important}
  .brand-copy{display:flex !important;align-items:center !important;gap:7px !important;min-width:0 !important;flex-wrap:nowrap !important}
  .brand-copy h1{font-size:17px !important;font-weight:800 !important;line-height:1.2 !important;letter-spacing:0.3px !important;white-space:nowrap !important;margin:0 !important;flex:0 0 auto !important;color:#f8fafc !important}
  .brand-row,.brand-copy p,.brand-sub,.topbar-subtitle,.brand-tagline,.brand-copy .subtitle{display:none !important}
  .dy-mapp-title-r69{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700;line-height:1.3;color:#fae5a5;background:rgba(229,193,88,0.13);border:1px solid rgba(229,193,88,0.28);white-space:nowrap;flex:0 0 auto}

  /* Hide bulky 5-button desktop #userBar on mobile and show compact native App pill actions */
  #userBar,.user-bar{display:none !important}
  .dy-mapp-top-actions-r74{display:flex !important;align-items:center;justify-content:flex-end;gap:6px;flex:0 0 auto}
  .dy-mapp-top-btn-r74{display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;font-size:12px;font-weight:700;line-height:1.2;white-space:nowrap;cursor:pointer;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.06);color:#e2e8f0;min-height:32px;width:auto !important;transition:transform .1s ease}
  .dy-mapp-top-btn-r74:active{transform:scale(0.94)}
  .dy-mapp-top-btn-r74.is-gold{border-color:rgba(229,193,88,0.45);background:linear-gradient(135deg,#f5d98a 0%,#e5c158 100%);color:#0b0d12}

  /* Strip desktop webpage clutter & enforce clean App viewport framing */
  .tabs-wrap,.workflow-guide,.page-intro,#tdxSectionNav,.mobile-back-top-btn,#dyEnterpriseFooter,.ent-footer,footer,.overview-hero-bento > .overview-next{display:none !important}
  .wrap,.container,main{padding:10px 12px 18px !important;max-width:100% !important;width:100% !important;overflow-x:clip !important}
  .tab-panel{width:100% !important;min-width:0 !important}
  .tab-panel.active{animation:dyAppViewInR72 .18s ease-out}

  /* iOS-style Segmented View Bar */
  .dy-mapp-seg-r69{display:flex;position:sticky;top:calc(52px + env(safe-area-inset-top));z-index:74;gap:3px;padding:3px;margin:0 0 12px;border-radius:12px;background:rgba(15,18,26,0.94);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.08);width:100%}
  .dy-mapp-seg-btn{flex:1 1 0;min-width:0;border:0;background:transparent;color:#8b9bb4;font-size:12.5px;font-weight:600;line-height:1.25;padding:8px 4px;border-radius:9px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:auto !important;transition:all .16s ease}
  .dy-mapp-seg-btn.active{background:rgba(229,193,88,0.18);color:#fae5a5;box-shadow:inset 0 0 0 1px rgba(229,193,88,0.36)}
  .dy-mapp-hidden-r69{display:none !important}

  /* Calc subview native segmented bar */
  #calcSubViewBar [data-calc-view="all"]{display:none !important}
  #calcSubViewBar{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:3px !important;padding:3px !important;margin:0 0 12px !important;border-radius:12px !important;background:rgba(15,18,26,0.94) !important;border:1px solid rgba(255,255,255,0.08) !important;position:sticky !important;top:calc(52px + env(safe-area-inset-top)) !important;z-index:74 !important;width:100% !important}
  #calcSubViewBar .subview-btn{min-width:0 !important;width:100% !important;justify-content:center !important;border-radius:9px !important;padding:8px 6px !important;font-size:12.5px !important;line-height:1.25 !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}

  /* Native Fintech App Home Screen (Brokerage-Grade Visual Hierarchy) */
  .dy-mapp-home-r70{display:flex;flex-direction:column;gap:12px;width:100%;margin-bottom:12px}
  .dy-mapp-account-hero{position:relative;overflow:hidden;padding:18px 16px 16px;border-radius:20px;background:radial-gradient(circle at 90% 10%,rgba(229,193,88,0.18),transparent 55%),linear-gradient(165deg,#141925 0%,#0b0e15 100%);border:1px solid rgba(229,193,88,0.22);box-shadow:0 12px 30px rgba(0,0,0,0.45);width:100%}
  .dy-mapp-status-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 8px;margin-bottom:12px}
  .dy-mapp-status-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;line-height:1.3;color:#6ee7b7;background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.28);white-space:nowrap}
  .dy-mapp-hero-dot{width:6px;height:6px;border-radius:50%;background:#34d399;box-shadow:0 0 8px #34d399;flex:0 0 auto}
  .dy-mapp-next-date{font-size:11.5px;line-height:1.3;color:#94a3b8;font-variant-numeric:tabular-nums;white-space:nowrap}
  .dy-mapp-big-label{font-size:12.5px;line-height:1.4;color:#94a3b8;margin-bottom:4px}
  .dy-mapp-big-val{font-size:clamp(26px,7.5vw,34px);font-weight:850;letter-spacing:-0.6px;line-height:1.15;font-variant-numeric:tabular-nums;color:#fb7185;margin-bottom:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dy-mapp-submetrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:11px 0 14px;border-top:1px solid rgba(255,255,255,0.06);border-bottom:1px solid rgba(255,255,255,0.06);margin-bottom:14px}
  .dy-mapp-submetrics > div{min-width:0}
  .dy-mapp-sm-lbl{font-size:11px;line-height:1.3;color:#64748b;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dy-mapp-sm-val{font-size:clamp(13px,3.8vw,15px);font-weight:800;line-height:1.25;color:#f1f5f9;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dy-mapp-sm-val.is-gold{color:#e5c158}
  .dy-mapp-sm-val.is-green{color:#34d399}
  .dy-mapp-cta-row{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:9px}
  .dy-mapp-btn-gold{min-width:0;width:100% !important;border:0;border-radius:13px;padding:12px 10px;font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;color:#0b0d12;background:linear-gradient(135deg,#f5d98a 0%,#e5c158 100%);cursor:pointer;box-shadow:0 6px 18px rgba(229,193,88,0.26)}
  .dy-mapp-btn-ghost{min-width:0;width:100% !important;border:1px solid rgba(255,255,255,0.14);border-radius:13px;padding:12px 8px;font-size:13px;font-weight:700;line-height:1.25;white-space:nowrap;color:#e2e8f0;background:rgba(255,255,255,0.05);cursor:pointer}

  /* 4-Icon Native App Grid */
  .dy-mapp-quickgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%}
  .dy-mapp-qtile{min-width:0;width:100% !important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:12px 4px;border-radius:16px;background:#10141e;border:1px solid rgba(255,255,255,0.06);color:#dbe4f2;font-size:11.5px;font-weight:600;line-height:1.25;white-space:nowrap;cursor:pointer;transition:transform .12s ease}
  .dy-mapp-qtile:active{transform:scale(0.94);border-color:rgba(229,193,88,0.4)}
  .dy-mapp-qico{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:16px;color:#e5c158;background:rgba(229,193,88,0.11);border:1px solid rgba(229,193,88,0.2);flex:0 0 auto}

  /* Native App List Group (iOS Settings / Brokerage List Style) */
  .dy-mapp-list-card{border-radius:16px;background:#10141e;border:1px solid rgba(255,255,255,0.06);overflow:hidden;width:100%}
  .dy-mapp-list-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 14px;border-bottom:1px solid rgba(255,255,255,0.05);cursor:pointer;min-width:0}
  .dy-mapp-list-row:last-child{border-bottom:0}
  .dy-mapp-list-row:active{background:rgba(255,255,255,0.03)}
  .dy-mapp-lr-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto}
  .dy-mapp-lr-badge{flex:0 0 auto;padding:3px 8px;border-radius:7px;font-size:11px;font-weight:700;line-height:1.25;white-space:nowrap;color:#38bdf8;background:rgba(56,189,248,0.12)}
  .dy-mapp-lr-badge.is-gold{color:#fae5a5;background:rgba(229,193,88,0.14)}
  .dy-mapp-lr-title{font-size:13px;font-weight:600;line-height:1.35;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .dy-mapp-lr-arrow{color:#64748b;font-size:15px;flex:0 0 auto}

  /* Fallback Simulator Card so 收益测算 tab always has a complete App frame */
  .dy-mapp-sim-fallback-r73{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:18px;background:#10141e;border:1px solid rgba(229,193,88,0.2);width:100%}
  .dy-mapp-sim-fallback-r73 h3{margin:0;font-size:16px;font-weight:800;color:#f8fafc;line-height:1.35}
  .dy-mapp-sim-fallback-r73 p{margin:0;font-size:13px;color:#94a3b8;line-height:1.55}

  /* Native Floating Glass Bottom Tab Bar (always 5 spacious tabs; admin uses topbar 管理 pill) */
  #adminMobileTab{display:none !important}
  .mobile-nav,#mobileNav{display:flex !important;align-items:stretch !important;gap:2px !important;position:fixed !important;left:10px !important;right:10px !important;bottom:max(8px,env(safe-area-inset-bottom)) !important;z-index:98 !important;transform:none !important;opacity:1 !important;pointer-events:auto !important;border-radius:20px !important;background:rgba(12,15,23,0.94) !important;backdrop-filter:blur(24px) saturate(180%) !important;-webkit-backdrop-filter:blur(24px) saturate(180%) !important;border:1px solid rgba(255,255,255,0.1) !important;padding:5px 6px !important;box-shadow:0 12px 32px rgba(0,0,0,0.65) !important}
  .mobile-nav .mnav-btn{flex:1 1 0 !important;min-width:0 !important;width:auto !important;position:relative;min-height:48px !important;padding:6px 2px !important;border-radius:14px !important;gap:3px !important;font-size:11px !important;letter-spacing:0 !important;line-height:1.2 !important;white-space:nowrap !important;color:#8b9bb4 !important;transition:background .16s ease,color .16s ease,transform .1s ease}
  .mobile-nav .mnav-btn .ico{font-size:16px !important;line-height:1 !important}
  .mobile-nav .mnav-btn:active{transform:scale(0.92)}
  .mobile-nav .mnav-btn.active{color:#e5c158 !important;background:rgba(229,193,88,0.14) !important;font-weight:700 !important}

  /* Replace tedious native <select> dropdowns with one-tap horizontal App chips */
  .dy-mapp-select-replaced{display:none !important}
  .dy-mapp-chips-r69{display:flex;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:6px;padding:2px 0 4px;margin-top:4px;width:100%}
  .dy-mapp-chips-r69::-webkit-scrollbar{display:none}
  .dy-mapp-chip-r69{flex:0 0 auto;width:auto !important;border:1px solid rgba(148,163,184,0.22);background:rgba(16,19,26,0.92);color:#cbd5e1;font-size:12.5px;font-weight:600;line-height:1.25;padding:7px 13px;border-radius:999px;white-space:nowrap;cursor:pointer}
  .dy-mapp-chip-r69.active{background:rgba(229,193,88,0.18);border-color:#e5c158;color:#fae5a5}

  /* Fix SVG Charts Right-Side Clipping (override legacy min-width:560px) */
  .chart-wrap{width:100% !important;max-width:100% !important;overflow:visible !important}
  .chart-wrap svg.chart-svg,.chart-wrap > svg{min-width:0 !important;width:100% !important;max-width:100% !important;height:auto !important;display:block !important}
  .legend-row{display:flex !important;flex-wrap:wrap !important;gap:6px 10px !important;align-items:center !important}
  .dy-tv-bar-r65{padding:6px 8px !important;gap:6px !important;flex-wrap:wrap !important;align-items:center !important}
  .dy-tv-bar-r65 .dy-tv-left{width:100% !important}
  .dy-tv-btns{display:flex !important;flex-wrap:nowrap !important;align-items:center !important;gap:6px !important;width:100% !important;overflow-x:auto !important;-webkit-overflow-scrolling:touch !important;scrollbar-width:none !important;padding:1px 2px 2px !important}
  .dy-tv-btns::-webkit-scrollbar{display:none !important}
  .dy-tv-btn-r65{display:inline-flex !important;align-items:center !important;justify-content:center !important;flex:0 0 auto !important;width:auto !important;height:32px !important;min-height:32px !important;padding:0 11px !important;border-radius:999px !important;font-size:12px !important;line-height:1 !important;white-space:nowrap !important;margin-left:0 !important}
  .dy-tv-hint{display:none !important}
  .dy-dd-svg-r69{height:74px}

  /* Complete Anti-Squeeze Framing Across ALL Cards, Grids, Workbench, Status Strips, Tables & Modals */
  .overview-hero-bento{display:block !important;width:100% !important;margin-bottom:12px !important}
  .calendar-banner{border-radius:14px !important;padding:10px 12px !important;font-size:12.5px !important;line-height:1.45 !important;margin-bottom:12px !important;word-break:break-word !important}
  .card{width:100% !important;min-width:0 !important;border-radius:18px !important;padding:14px !important;margin-bottom:12px !important;border-color:rgba(255,255,255,0.07) !important;overflow-x:clip !important}
  .card-head{display:flex !important;flex-direction:column !important;align-items:stretch !important;gap:10px !important;padding-bottom:10px !important;margin-bottom:12px !important}
  .card-head > div{min-width:0 !important;width:100% !important}
  .card-title{font-size:15.5px !important;line-height:1.35 !important;display:flex !important;flex-wrap:wrap !important;align-items:center !important;gap:6px !important;word-break:break-word !important}
  .card-sub{font-size:12.5px !important;line-height:1.5 !important;color:#94a3b8 !important;word-break:break-word !important}
  .grid-4,.grid-3,.auto-telemetry-grid,#publicLiveKpis,#myLiveKpis,.status-strip{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:10px !important;width:100% !important}
  .grid-2,.terminal-workbench-grid,.controls-step2,.controls-3,.controls-2,.vip-gate-grid{display:grid !important;grid-template-columns:1fr !important;gap:12px !important;width:100% !important}
  .trade-assist-row{display:flex !important;flex-direction:column !important;align-items:stretch !important;gap:8px !important}
  .field{width:100% !important;min-width:0 !important;flex:1 1 100% !important}
  .kpi,.kpi-card,.telemetry-tile,.stat-card{min-width:0 !important;padding:12px !important;border-radius:14px !important;overflow:hidden !important}
  .kpi-v,.telemetry-v,.kpi-val{font-size:clamp(16px,4.8vw,21px) !important;line-height:1.25 !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;font-variant-numeric:tabular-nums !important}
  .kpi-k,.telemetry-k,.kpi-label,.kpi-sub,.telemetry-sub{font-size:11.5px !important;line-height:1.35 !important;white-space:normal !important;word-break:break-word !important}
  .strip-val{white-space:normal !important;word-break:break-word !important;font-size:13px !important;line-height:1.35 !important}
  .etf-mcard-grid{grid-template-columns:repeat(3,minmax(0,1fr)) !important;gap:6px !important}
  .etf-mcard-grid > *{min-width:0 !important}
  .decision-wrap{padding:14px !important;border-radius:16px !important}
  .decision-headline{font-size:16px !important;line-height:1.4 !important}
  .vip-gate-card{padding:16px !important;border-radius:18px !important}
  .table-wrap,.desktop-table-wrap,.dy-mapp-tbl-scroll-r75{width:100% !important;max-width:100% !important;overflow-x:auto !important;-webkit-overflow-scrolling:touch !important}
  .card table th,.card table td{white-space:nowrap !important;font-size:12px !important;line-height:1.35 !important;padding:8px 10px !important}
  input,select,textarea{font-size:16px !important;min-height:42px !important;border-radius:12px !important;max-width:100% !important}
  .btn{min-height:38px;line-height:1.25;white-space:nowrap;font-size:13px}
  .card-head .btn,.step-actions .btn,.trade-assist-row .btn,.dy-tv-btns .btn{width:auto !important;flex:0 1 auto !important}
  .modal-card{width:calc(100vw - 24px) !important;max-width:420px !important;max-height:88dvh !important;overflow-y:auto !important;border-radius:20px !important;padding:18px 16px !important}
}
@media (max-width:360px){
  .dy-mapp-cta-row{grid-template-columns:1fr !important}
  .dy-mapp-quickgrid{grid-template-columns:repeat(2,minmax(0,1fr)) !important}
  .dy-mapp-seg-btn{font-size:11.5px !important;padding:7px 2px !important}
}
`;
    document.head.appendChild(st);
  }

  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function parseVb(svg) {
    const raw = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (raw.length === 4 && raw.every(Number.isFinite) && raw[2] > 0 && raw[3] > 0) return { x: raw[0], y: raw[1], w: raw[2], h: raw[3] };
    return { x: 0, y: 0, w: 960, h: 270 };
  }

  function getLedgerEvents(svgId) {
    try {
      if (svgId === 'publicLiveSvg') {
        const pub = typeof publicLedgerCache !== 'undefined' ? publicLedgerCache : window.publicLedgerCache;
        return Array.isArray(pub?.events) ? pub.events : [];
      }
      const fn = typeof window.loadMyLedger === 'function' ? window.loadMyLedger : null;
      const my = fn ? fn() : null;
      return Array.isArray(my?.events) ? my.events : [];
    } catch (_) {
      return [];
    }
  }

  function buildEventMap(svgId) {
    const map = new Map();
    for (const ev of getLedgerEvents(svgId)) {
      if (!ev || !ev.date || (ev.type !== 'BUY' && ev.type !== 'SELL')) continue;
      if (!map.has(ev.date)) map.set(ev.date, []);
      map.get(ev.date).push(ev);
    }
    return map;
  }

  function classifyDate(evMap, dateStr) {
    const evs = evMap.get(dateStr) || [];
    const buys = evs.filter((e) => e.type === 'BUY');
    const refEvs = buys.length ? buys : evs;
    if (!refEvs.length) return { kind: 'rebal', color: '#34d399', shortTag: '调仓', tipLine: '' };
    const hCnt = refEvs.filter((e) => HEDGE_CODES.has(String(e.code || ''))).length;
    const kind = hCnt === refEvs.length ? 'defense' : (hCnt === 0 ? 'offense' : 'mixed');
    const color = kind === 'defense' ? '#34d399' : (kind === 'offense' ? '#e5c158' : '#38bdf8');
    const names = [...new Set(refEvs.map((e) => String(e.name || e.code || '').replace(/ETF$/i, '')))].slice(0, 2).join('/');
    const prefix = kind === 'defense' ? '避险' : (kind === 'offense' ? '进攻' : '调仓');
    const tipParts = evs.slice(0, 3).map((e) => `${e.type === 'BUY' ? '买入' : '卖出'} ${esc(e.name || e.code || '')}`);
    return { kind, color, shortTag: names ? `${prefix}·${names}` : prefix, tipLine: tipParts.join(' · ') };
  }

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = text;
    return el;
  }

  // --- PART 1: Underwater Drawdown Sub-Chart ---
  function renderUnderwaterDrawdownR69(svg) {
    if (!svg || !svg.id) return;
    const reg = window.__dyChartSeriesR67 && window.__dyChartSeriesR67[svg.id];
    if (!reg || !Array.isArray(reg.dates) || !Array.isArray(reg.navs) || reg.navs.length < 2) return;
    const wrap = svg.closest('.chart-wrap') || svg.parentElement;
    if (!wrap) return;

    const n = reg.navs.length;
    const sig = `${svg.id}|${n}|${reg.dates[0]}|${reg.dates[n - 1]}|${Number(reg.navs[n - 1]).toFixed(4)}`;
    let pane = wrap.querySelector(`.dy-dd-pane-r69[data-for="${svg.id}"]`);
    if (pane && pane.dataset.ddSig === sig) return;

    let peak = -Infinity, maxDd = 0, maxDdIdx = 0;
    const dds = new Array(n);
    for (let i = 0; i < n; i++) {
      const v = Number(reg.navs[i]);
      if (!Number.isFinite(v) || v <= 0) { dds[i] = 0; continue; }
      if (v > peak) peak = v;
      const dd = peak > 0 ? ((v / peak) - 1) * 100 : 0;
      dds[i] = dd;
      if (dd < maxDd) { maxDd = dd; maxDdIdx = i; }
    }
    const curDd = dds[n - 1] || 0;
    const minY = Math.min(-2, maxDd * 1.18);
    const isNarrow = (wrap.clientWidth || window.innerWidth || 960) <= 520;
    const W = isNarrow ? 460 : 960, H = isNarrow ? 94 : 88;
    const padL = isNarrow ? 50 : (reg.padL || 64), padR = isNarrow ? 14 : (reg.padR || 22), padT = 10, padB = 16;
    const fontSize = isNarrow ? 11 : 10.5;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const xAt = (i) => padL + (i / (n - 1)) * plotW;
    const yAt = (v) => padT + ((0 - v) / (0 - minY)) * plotH;

    const coords = dds.map((v, i) => [xAt(i), yAt(v)]);
    const lineD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
    const areaD = `M${padL},${padT} ` + coords.map((c) => `L${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ') + ` L${(padL + plotW).toFixed(1)},${padT} Z`;
    const gradId = `${svg.id}_dd_grad_r69`;
    const maxY = yAt(maxDd);
    const midY = yAt(minY / 2);
    const [mx, my] = coords[maxDdIdx];
    const showMidLbl = Math.abs(midY - padT) >= 15 && Math.abs(maxY - midY) >= 15;
    const showMaxLbl = Math.abs(maxY - padT) >= 15;

    if (!pane) {
      pane = document.createElement('div');
      pane.className = 'dy-dd-pane-r69';
      pane.setAttribute('data-for', svg.id);
      wrap.appendChild(pane);
    }
    pane.dataset.ddSig = sig;
    const isAth = curDd > -0.05;
    pane.innerHTML = `
      <div class="dy-dd-head-r69">
        <span class="dy-dd-title-r69"><span class="dy-dd-dot-r69"></span>动态回撤副图</span>
        <span class="dy-dd-stats-r69">
          <span class="dy-dd-hover-r69" data-dd-hover></span>
          <span class="dy-dd-pill-r69 ${isAth ? 'is-ath' : ''}">${isAth ? '创区间新高 0.00%' : `当前 ${curDd.toFixed(2)}%`}</span>
          <span class="dy-dd-pill-r69">最大 ${maxDd.toFixed(2)}% (${esc(reg.dates[maxDdIdx] || '')})</span>
        </span>
      </div>
      <svg class="dy-dd-svg-r69" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fb7185" stop-opacity="0.06" />
            <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.34" />
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="rgba(148,163,184,0.28)" stroke-width="1" />
        <line x1="${padL}" y1="${midY.toFixed(1)}" x2="${W - padR}" y2="${midY.toFixed(1)}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="${padL}" y1="${maxY.toFixed(1)}" x2="${W - padR}" y2="${maxY.toFixed(1)}" stroke="rgba(251,113,133,0.42)" stroke-dasharray="4 3" stroke-width="1" />
        <text x="${padL - 7}" y="${padT + 4}" text-anchor="end" fill="#8b9bb4" font-size="${fontSize}">0%</text>
        ${showMidLbl ? `<text x="${padL - 7}" y="${(midY + 3.5).toFixed(1)}" text-anchor="end" fill="#8b9bb4" font-size="${fontSize}">${(minY / 2).toFixed(1)}%</text>` : ''}
        ${showMaxLbl ? `<text x="${padL - 7}" y="${(maxY + 3.5).toFixed(1)}" text-anchor="end" fill="#fda4af" font-size="${fontSize}">${maxDd.toFixed(1)}%</text>` : ''}
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-linejoin="round" />
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.6" fill="#f43f5e" stroke="#0b0d12" stroke-width="1.4" />
        <line data-dd-vline x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="rgba(229,193,88,0.65)" stroke-dasharray="3 3" stroke-width="1.1" style="display:none" />
        <circle data-dd-dot cx="0" cy="0" r="3.8" fill="#e5c158" stroke="#0b0d12" stroke-width="1.4" style="display:none" />
      </svg>`;

    const ddSvg = pane.querySelector('svg.dy-dd-svg-r69');
    const vline = pane.querySelector('[data-dd-vline]');
    const dot = pane.querySelector('[data-dd-dot]');
    const hoverEl = pane.querySelector('[data-dd-hover]');

    const syncAtClientX = (clientX, refEl) => {
      const r = refEl.getBoundingClientRect();
      if (r.width < 40) return;
      const relX = ((clientX - r.left) / r.width) * W;
      const ratio = Math.min(1, Math.max(0, (relX - padL) / Math.max(plotW, 1)));
      const idx = Math.round(ratio * (n - 1));
      const [cx, cy] = coords[idx];
      if (vline) { vline.setAttribute('x1', cx.toFixed(1)); vline.setAttribute('x2', cx.toFixed(1)); vline.style.display = ''; }
      if (dot) { dot.setAttribute('cx', cx.toFixed(1)); dot.setAttribute('cy', cy.toFixed(1)); dot.style.display = ''; }
      if (hoverEl) hoverEl.textContent = `${reg.dates[idx]} · 回撤 ${dds[idx].toFixed(2)}%`;
    };
    const clearSync = () => {
      if (vline) vline.style.display = 'none';
      if (dot) dot.style.display = 'none';
      if (hoverEl) hoverEl.textContent = '';
    };

    if (ddSvg) {
      ddSvg.addEventListener('pointermove', (e) => syncAtClientX(e.clientX, ddSvg));
      ddSvg.addEventListener('pointerleave', clearSync);
    }
    if (!svg.dataset.r69SyncBound) {
      svg.dataset.r69SyncBound = '1';
      svg.addEventListener('pointermove', (e) => {
        const curPane = wrap.querySelector(`.dy-dd-pane-r69[data-for="${svg.id}"]`);
        if (curPane && typeof curPane._syncR69 === 'function') curPane._syncR69(e.clientX, svg);
      });
      svg.addEventListener('pointerleave', () => {
        const curPane = wrap.querySelector(`.dy-dd-pane-r69[data-for="${svg.id}"]`);
        if (curPane && typeof curPane._clearR69 === 'function') curPane._clearR69();
      });
    }
    pane._syncR69 = syncAtClientX;
    pane._clearR69 = clearSync;
  }

  function decorateLiveSvg(svgId, tipId, navPoints) {
    const svg = document.getElementById(svgId);
    if (!svg || !Array.isArray(navPoints) || navPoints.length < 2) return;
    const sig = `${navPoints.length}|${navPoints[0]?.date}|${navPoints[navPoints.length - 1]?.date}|${svg.dataset?.dyLog || '0'}`;
    if (svg.dataset.r68Sig !== sig || !svg.querySelector('g.dy-regime-markers-r68')) {
      svg.dataset.r68Sig = sig;
      const old = svg.querySelector('g.dy-regime-markers-r68');
      if (old) old.remove();
      const evMap = buildEventMap(svgId);
      const vb = parseVb(svg);
      const reg = window.__dyChartSeriesR67 && window.__dyChartSeriesR67[svgId];
      const plotHit = document.getElementById(`${svgId}_hit`);
      const padL = plotHit ? Number(plotHit.getAttribute('x')) : reg?.padL || 66;
      const padR = plotHit ? vb.w - padL - Number(plotHit.getAttribute('width')) : reg?.padR || 22;
      const padT = plotHit ? Number(plotHit.getAttribute('y')) : 18;
      const padB = plotHit ? vb.h - padT - Number(plotHit.getAttribute('height')) : Math.max(30, vb.h - 240);
      const plotW = Math.max(100, vb.w - padL - padR);
      const plotH = Math.max(80, vb.h - padT - padB);
      const useLog = Boolean(svg.dataset && svg.dataset.dyLog === '1');
      const toVal = (n) => useLog ? Math.log(Math.max(0.05, Number(n) || 1)) : (Number(n) - 1) * 100;
      const allVals = [0];
      for (const p of navPoints) {
        if (Number.isFinite(Number(p.nav))) allVals.push(toVal(p.nav));
        if (Number.isFinite(Number(p.benchNav))) allVals.push(toVal(p.benchNav));
      }
      let minV = Math.min(...allVals), maxV = Math.max(...allVals);
      const span = Math.max(maxV - minV, 1.2);
      minV -= span * 0.14;
      maxV += span * 0.14;
      const xAt = (i) => padL + (i / (navPoints.length - 1)) * plotW;
      const yAt = (v) => padT + ((maxV - v) / (maxV - minV)) * plotH;

      const g = svgEl('g', { class: 'dy-regime-markers-r68', 'pointer-events': 'none' });
      const placedLabels = [];
      const benchSegments = [];
      let prevBenchPoint = null;
      for (let i = 0; i < navPoints.length; i++) {
        const rawBench = navPoints[i]?.benchNav;
        const benchPoint = Number.isFinite(Number(rawBench))
          ? { x: xAt(i), y: yAt(toVal(Number(rawBench))) }
          : null;
        if (benchPoint && prevBenchPoint) benchSegments.push([prevBenchPoint, benchPoint]);
        prevBenchPoint = benchPoint;
      }
      const segmentHitsRect = (a, b, rect) => {
        const margin = 5;
        const left = rect.x - margin, right = rect.x + rect.w + margin;
        const top = rect.y - margin, bottom = rect.y + rect.h + margin;
        if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right || Math.max(a.y, b.y) < top || Math.min(a.y, b.y) > bottom) return false;
        const dx = b.x - a.x, dy = b.y - a.y;
        let t0 = 0, t1 = 1;
        const checks = [[-dx, a.x - left], [dx, right - a.x], [-dy, a.y - top], [dy, bottom - a.y]];
        for (const [p, q] of checks) {
          if (p === 0) {
            if (q < 0) return false;
          } else {
            const r = q / p;
            if (p < 0) {
              if (r > t1) return false;
              if (r > t0) t0 = r;
            } else {
              if (r < t0) return false;
              if (r < t1) t1 = r;
            }
          }
        }
        return true;
      };
      const labelH = 16;
      const minLabelY = padT + 2;
      const maxLabelY = Math.max(minLabelY, padT + plotH - labelH - 2);
      const plotRight = padL + plotW;
      const rectsOverlap = (a, b) => !(a.x + a.w + 4 <= b.x || b.x + b.w + 4 <= a.x || a.y + a.h + 4 <= b.y || b.y + b.h + 4 <= a.y);
      let lastLabelCx = -999;
      navPoints.forEach((p, i) => {
        if (!p.hasTrade && !evMap.has(p.date)) return;
        const cx = xAt(i), cy = yAt(toVal(p.nav));
        const info = classifyDate(evMap, p.date);
        g.appendChild(svgEl('line', {
          x1: cx.toFixed(1), y1: cy.toFixed(1), x2: cx.toFixed(1), y2: (padT + plotH).toFixed(1),
          stroke: info.color, 'stroke-opacity': '0.26', 'stroke-dasharray': '3 3', 'stroke-width': '1'
        }));
        g.appendChild(svgEl('circle', {
          cx: cx.toFixed(1), cy: cy.toFixed(1), r: '4.4',
          fill: info.color, stroke: '#0b0d12', 'stroke-width': '1.6'
        }));
        if (cx - lastLabelCx < 76) return;
        const txt = info.shortTag.slice(0, 10);
        const bw = Math.min(118, Math.max(48, txt.length * 8.6 + 14));
        const sides = [];
        if (cx + 14 + bw <= plotRight) sides.push('right');
        if (cx - 14 - bw >= padL) sides.push('left');
        if (!sides.length) sides.push('center');
        const verticals = [cy - labelH - 10, cy + 12, cy - labelH - 30, cy + 32, cy - labelH - 50, cy + 52];
        let chosen = null;
        for (const side of sides) {
          for (const rawY of verticals) {
            const y = Math.max(minLabelY, Math.min(maxLabelY, rawY));
            const x = side === 'right' ? cx + 14 : (side === 'left' ? cx - 14 - bw : Math.min(plotRight - bw, Math.max(padL, cx - bw / 2)));
            const rect = { x, y, w: bw, h: labelH, side };
            const hitsBenchmark = benchSegments.some(([a, b]) => segmentHitsRect(a, b, rect));
            if (!hitsBenchmark && !placedLabels.some((r) => rectsOverlap(rect, r))) { chosen = rect; break; }
          }
          if (chosen) break;
        }
        if (!chosen) return;
        lastLabelCx = cx;
        placedLabels.push(chosen);
        const bx = chosen.x, by = chosen.y;
        const bg = info.kind === 'defense' ? 'rgba(6,78,59,0.92)' : (info.kind === 'offense' ? 'rgba(66,48,14,0.94)' : 'rgba(12,74,110,0.92)');
        let lx1 = cx;
        let ly1 = chosen.side === 'center' ? (by + labelH <= cy ? by + labelH : by) : by + labelH / 2;
        if (chosen.side === 'right') lx1 = bx;
        else if (chosen.side === 'left') lx1 = bx + bw;
        g.appendChild(svgEl('line', {
          x1: lx1.toFixed(1), y1: ly1.toFixed(1), x2: cx.toFixed(1), y2: cy.toFixed(1),
          stroke: info.color, 'stroke-opacity': '0.55', 'stroke-dasharray': '2 2', 'stroke-width': '1'
        }));
        g.appendChild(svgEl('rect', {
          x: bx.toFixed(1), y: by.toFixed(1), width: bw.toFixed(1), height: String(labelH), rx: '4',
          fill: bg, stroke: info.color, 'stroke-width': '0.9'
        }));
        g.appendChild(svgEl('text', {
          x: (bx + bw / 2).toFixed(1), y: (by + 11.5).toFixed(1),
          'text-anchor': 'middle', fill: '#f8fafc', 'font-size': '9.5', 'font-weight': '700'
        }, txt));
      });
      const hit = document.getElementById(`${svgId}_hit`);
      if (hit && hit.parentNode === svg) svg.insertBefore(g, hit);
      else svg.appendChild(g);
    }

    renderUnderwaterDrawdownR69(svg);

    const tip = document.getElementById(tipId);
    if (tip && !tip.dataset.r68Bound) {
      tip.dataset.r68Bound = '1';
      const mo = new MutationObserver(() => {
        if (tip.dataset.r68Patching === '1') return;
        const m = (tip.textContent || '').match(/\b(20\d\d-\d\d-\d\d)\b/);
        if (!m) return;
        const curEvMap = buildEventMap(svgId);
        if (!curEvMap.has(m[1])) return;
        const info = classifyDate(curEvMap, m[1]);
        if (!info.tipLine || tip.innerHTML.includes('dy-r68-tip-line')) return;
        tip.dataset.r68Patching = '1';
        try {
          const line = document.createElement('div');
          line.className = 'dy-r68-tip-line';
          line.style.cssText = `font-size:11px;color:${info.color};margin:2px 0 4px;font-weight:600;`;
          line.innerHTML = `${info.kind === 'defense' ? '🛡 避险切换：' : (info.kind === 'offense' ? '⚡ 进攻调仓：' : '⚡ 自动调仓：')}${info.tipLine}`;
          if (tip.firstElementChild && tip.firstElementChild.nextSibling) {
            tip.insertBefore(line, tip.firstElementChild.nextSibling);
          } else {
            tip.appendChild(line);
          }
        } finally {
          tip.dataset.r68Patching = '0';
        }
      });
      mo.observe(tip, { childList: true, subtree: true });
    }
  }

  function decorateRefSvg() {
    const svg = document.getElementById('refChartSvg') || document.getElementById('refSvgChart');
    if (!svg) return;
    const reg = window.__dyChartSeriesR67 && window.__dyChartSeriesR67[svg.id];
    const fullRef = window.__refChartFullBacktestRef || (typeof decodedVipPayload !== 'undefined' ? decodedVipPayload?.backtest_ref : null);
    if (!reg || !Array.isArray(reg.dates) || !Array.isArray(reg.navs) || reg.navs.length < 30) return;

    const sig = `${reg.dates.length}|${reg.dates[0]}|${reg.dates[reg.dates.length - 1]}`;
    if (svg.dataset.r68Sig !== sig || !svg.querySelector('g.dy-regime-markers-r68')) {
      svg.dataset.r68Sig = sig;
      const old = svg.querySelector('g.dy-regime-markers-r68');
      if (old) old.remove();

      let hs = Array.isArray(reg.hs300) ? reg.hs300 : null;
      if (!hs && fullRef && Array.isArray(fullRef.dates) && Array.isArray(fullRef.hs300)) {
        const startIdx = fullRef.dates.indexOf(reg.dates[0]);
        if (startIdx >= 0 && startIdx + reg.dates.length <= fullRef.hs300.length) {
          hs = fullRef.hs300.slice(startIdx, startIdx + reg.dates.length);
        }
      }

      const vb = parseVb(svg);
      const padL = reg.padL || 64, padR = reg.padR || 22, padT = 22, padB = 34;
      const plotW = Math.max(100, vb.w - padL - padR);
      const n = reg.navs.length;
      const markers = [];

      if (hs && hs.length === n) {
        let peakIdx = 0, peakVal = Number(hs[0]) || 1, bestDd = 0, ddStart = 0, ddEnd = 0;
        for (let i = 1; i < n; i++) {
          const v = Number(hs[i]);
          if (!Number.isFinite(v) || v <= 0) continue;
          if (v > peakVal) { peakVal = v; peakIdx = i; }
          const dd = (v - peakVal) / peakVal;
          if (dd < bestDd) { bestDd = dd; ddStart = peakIdx; ddEnd = i; }
        }
        if (bestDd <= -0.10 && ddEnd > ddStart + 10) {
          const s0 = Number(reg.navs[ddStart]) || 1, s1 = Number(reg.navs[ddEnd]) || 1;
          const stratPct = ((s1 / s0) - 1) * 100;
          const hsPct = bestDd * 100;
          markers.push({
            idx: ddEnd, kind: 'defense',
            tag: `🛡 避险护盘 ${stratPct >= 0 ? '+' : ''}${stratPct.toFixed(0)}% (沪深${hsPct.toFixed(0)}%)`
          });
        }
      }

      const win = Math.min(60, Math.max(20, Math.floor(n / 6)));
      let bestGain = -999, bestGainEnd = -1;
      for (let i = win; i < n; i++) {
        const a = Number(reg.navs[i - win]), b = Number(reg.navs[i]);
        if (a > 0 && b > 0) {
          const g = (b / a) - 1;
          if (g > bestGain) { bestGain = g; bestGainEnd = i; }
        }
      }
      if (bestGain >= 0.12 && bestGainEnd > 0) {
        const conflict = markers.some((m) => Math.abs(m.idx - bestGainEnd) < Math.max(12, n * 0.14));
        if (!conflict) {
          markers.push({ idx: bestGainEnd, kind: 'offense', tag: `⚡ 主线进攻 +${(bestGain * 100).toFixed(0)}%` });
        }
      }

      const g = svgEl('g', { class: 'dy-regime-markers-r68', 'pointer-events': 'none' });
      markers.forEach((m, mi) => {
        const cx = padL + (m.idx / (n - 1)) * plotW;
        const color = m.kind === 'defense' ? '#34d399' : '#e5c158';
        const bg = m.kind === 'defense' ? 'rgba(6,78,59,0.88)' : 'rgba(66,48,14,0.92)';
        g.appendChild(svgEl('line', {
          x1: cx.toFixed(1), x2: cx.toFixed(1),
          y1: (padT + 20 + mi * 22).toFixed(1), y2: (vb.h - padB).toFixed(1),
          stroke: color, 'stroke-opacity': '0.45', 'stroke-dasharray': '3 3', 'stroke-width': '1.1'
        }));
        const pillW = Math.min(224, Math.max(118, m.tag.length * 7.6 + 18));
        const px = Math.min(vb.w - padR - pillW - 2, Math.max(padL + 2, cx - pillW / 2));
        const py = padT + 4 + mi * 22;
        g.appendChild(svgEl('rect', {
          x: px.toFixed(1), y: py.toFixed(1), width: pillW.toFixed(1), height: '18', rx: '5',
          fill: bg, stroke: color, 'stroke-width': '0.9'
        }));
        g.appendChild(svgEl('text', {
          x: (px + pillW / 2).toFixed(1), y: (py + 12.5).toFixed(1),
          'text-anchor': 'middle', fill: '#f8fafc', 'font-size': '10.2', 'font-weight': '700'
        }, m.tag));
      });
      svg.appendChild(g);
    }
    renderUnderwaterDrawdownR69(svg);
  }

  function mountToolbarButtons() {
    document.querySelectorAll('.dy-tv-bar-r65').forEach((bar) => {
      const btns = bar.querySelector('.dy-tv-btns');
      if (!btns) return;
      if (!bar.querySelector('[data-tv-act="markers"]')) {
        const mkBtn = document.createElement('button');
        mkBtn.type = 'button';
        mkBtn.className = 'dy-tv-btn-r65 active';
        mkBtn.setAttribute('data-tv-act', 'markers');
        mkBtn.title = '显示/隐藏调仓与攻防标注';
        mkBtn.textContent = '标注';
        mkBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wrap = bar.closest('.chart-wrap') || bar.parentElement;
          if (!wrap) return;
          const off = wrap.classList.toggle('dy-markers-off');
          mkBtn.classList.toggle('active', !off);
        });
        const logBtn = btns.querySelector('[data-tv-act="log"]');
        if (logBtn && logBtn.nextSibling) btns.insertBefore(mkBtn, logBtn.nextSibling);
        else btns.prepend(mkBtn);
      }
      if (!bar.querySelector('[data-tv-act="dd"]')) {
        const ddBtn = document.createElement('button');
        ddBtn.type = 'button';
        ddBtn.className = 'dy-tv-btn-r65 active';
        ddBtn.setAttribute('data-tv-act', 'dd');
        ddBtn.title = '显示/隐藏动态回撤副图';
        ddBtn.textContent = '回撤';
        ddBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wrap = bar.closest('.chart-wrap') || bar.parentElement;
          if (!wrap) return;
          const off = wrap.classList.toggle('dy-dd-off');
          ddBtn.classList.toggle('active', !off);
        });
        const mkBtn = btns.querySelector('[data-tv-act="markers"]');
        if (mkBtn && mkBtn.nextSibling) btns.insertBefore(ddBtn, mkBtn.nextSibling);
        else btns.prepend(ddBtn);
      }
    });
  }

  // --- PART 2: Refactored Mobile Native Fintech App UI (r75) ---
  function initMobileAppShellR69() {
    const TAB_TITLES = {
      overview: '首页',
      calc: '自动量化舱',
      news: '盘面情报',
      tdx: '策略说明',
      account: '我的',
      admin: '管理后台'
    };

    const brandCopy = document.querySelector('.brand-copy');
    let titlePill = document.getElementById('dyMobileAppTitleR69');
    if (brandCopy && !titlePill) {
      titlePill = document.createElement('span');
      titlePill.id = 'dyMobileAppTitleR69';
      titlePill.className = 'dy-mapp-title-r69';
      titlePill.textContent = '首页';
      brandCopy.appendChild(titlePill);
    }

    function syncMobileTopbarActions() {
      const topFlex = document.querySelector('.topbar-flex');
      const userBar = document.getElementById('userBar');
      if (!topFlex || !userBar) return;
      let wrap = document.getElementById('dyMobileTopActionsR74');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'dyMobileTopActionsR74';
        wrap.className = 'dy-mapp-top-actions-r74';
        topFlex.appendChild(wrap);
      }
      const txt = (userBar.textContent || '').replace(/\s+/g, ' ');
      const isLoggedIn = /退出|改密|会员管理|管理员|VIP|账号/.test(txt);
      const isAdmin = /管理员|会员管理/.test(txt) || (document.getElementById('adminDesktopTab')?.style.display !== 'none' && !!document.getElementById('adminDesktopTab'));
      const sig = `${isLoggedIn ? '1' : '0'}|${isAdmin ? '1' : '0'}`;
      if (wrap.dataset.sig === sig) return;
      wrap.dataset.sig = sig;
      if (!isLoggedIn) {
        wrap.innerHTML = `<button type="button" class="dy-mapp-top-btn-r74 is-gold" data-mtop="login"><i class="fa-solid fa-right-to-bracket"></i> 登录</button>`;
      } else if (isAdmin) {
        wrap.innerHTML = `
          <button type="button" class="dy-mapp-top-btn-r74 is-gold" data-mtop="admin"><i class="fa-solid fa-shield-halved"></i> 管理</button>
          <button type="button" class="dy-mapp-top-btn-r74" data-mtop="account"><i class="fa-solid fa-user"></i> 账号</button>`;
      } else {
        wrap.innerHTML = `<button type="button" class="dy-mapp-top-btn-r74" data-mtop="account"><i class="fa-solid fa-user"></i> 我的</button>`;
      }
      wrap.onclick = (e) => {
        const btn = e.target.closest('[data-mtop]');
        if (!btn) return;
        const act = btn.getAttribute('data-mtop');
        if (act === 'login') {
          if (typeof window.openAuthModal === 'function') window.openAuthModal('login');
          else userBar.querySelector('button')?.click();
        } else if (act === 'admin' && typeof window.switchTab === 'function') {
          window.switchTab('admin');
        } else if (act === 'account' && typeof window.switchTab === 'function') {
          window.switchTab('account');
        }
      };
    }

    function wrapOrphanTablesForMobileScroll() {
      document.querySelectorAll('.card table').forEach((tbl) => {
        const p = tbl.parentElement;
        if (!p || p.classList.contains('table-wrap') || p.classList.contains('desktop-table-wrap') || p.classList.contains('dy-mapp-tbl-scroll-r75')) return;
        const sc = document.createElement('div');
        sc.className = 'dy-mapp-tbl-scroll-r75';
        p.insertBefore(sc, tbl);
        sc.appendChild(tbl);
      });
    }

    function syncHeaderTitle() {
      const active = document.querySelector('.tab-panel.active, .tab-content.active');
      const id = active?.id?.replace(/^tab-/, '') || 'overview';
      if (titlePill) titlePill.textContent = TAB_TITLES[id] || '首页';
    }

    function selectOverviewSeg(val) {
      const ov = document.getElementById('tab-overview');
      if (!ov) return;
      const btn = ov.querySelector(`.dy-mapp-seg-r69[data-seg="overview"] [data-seg-val="${val}"]`);
      if (btn) btn.click();
    }

    function mountMobileAppHomeCard(ov) {
      let home = document.getElementById('dyMobileAppHomeR70');
      if (!home) {
        home = document.createElement('section');
        home.id = 'dyMobileAppHomeR70';
        home.className = 'dy-mapp-home-r70';
        home.innerHTML = `
          <div class="dy-mapp-account-hero">
            <div class="dy-mapp-status-row">
              <span class="dy-mapp-status-pill"><span class="dy-mapp-hero-dot"></span><span data-mh-status>云端托管运行中</span></span>
              <span class="dy-mapp-next-date" data-mh-next>周五 15:05 收盘同步</span>
            </div>
            <div class="dy-mapp-big-label">${getFlagshipName()} 近 6 年历史模拟累计收益</div>
            <div class="dy-mapp-big-val" data-mh-ret>—</div>
            <div class="dy-mapp-submetrics">
              <div>
                <div class="dy-mapp-sm-lbl">最大回撤底线</div>
                <div class="dy-mapp-sm-val is-gold" data-mh-dd>—</div>
              </div>
              <div>
                <div class="dy-mapp-sm-lbl">调仓频率</div>
                <div class="dy-mapp-sm-val">每周 1 次</div>
              </div>
              <div>
                <div class="dy-mapp-sm-lbl">弱市防线</div>
                <div class="dy-mapp-sm-val is-green">防御护盾</div>
              </div>
            </div>
            <div class="dy-mapp-cta-row">
              <button type="button" class="dy-mapp-btn-gold" data-mh-go="ledger">进入我的自动账本 →</button>
              <button type="button" class="dy-mapp-btn-ghost" data-mh-seg="live">查看公开模拟账本</button>
            </div>
          </div>

          <div class="dy-mapp-quickgrid">
            <button type="button" class="dy-mapp-qtile" data-mh-seg="live"><span class="dy-mapp-qico"><i class="fa-solid fa-chart-line"></i></span><span>公开模拟账本</span></button>
            <button type="button" class="dy-mapp-qtile" data-mh-seg="radar"><span class="dy-mapp-qico"><i class="fa-solid fa-compass"></i></span><span>AI 雷达</span></button>
            <button type="button" class="dy-mapp-qtile" data-mh-seg="sim"><span class="dy-mapp-qico"><i class="fa-solid fa-calculator"></i></span><span>收益测算</span></button>
            <button type="button" class="dy-mapp-qtile" data-mh-go="tdx"><span class="dy-mapp-qico"><i class="fa-solid fa-shield-halved"></i></span><span>牛熊成绩</span></button>
          </div>

          <div class="dy-mapp-list-card">
            <div class="dy-mapp-list-row" data-mh-seg="radar">
              <div class="dy-mapp-lr-left">
                <span class="dy-mapp-lr-badge is-gold">AI 巡航</span>
                <span class="dy-mapp-lr-title" data-mh-pulse>每小时自动巡航净值与 24h 宏观情报</span>
              </div>
              <span class="dy-mapp-lr-arrow">›</span>
            </div>
            <div class="dy-mapp-list-row" data-mh-go="news">
              <div class="dy-mapp-lr-left">
                <span class="dy-mapp-lr-badge">盘面情报</span>
                <span class="dy-mapp-lr-title" data-mh-intel>查看今日宏观与 ETF 实时情报</span>
              </div>
              <span class="dy-mapp-lr-arrow">›</span>
            </div>
            <div class="dy-mapp-list-row" data-mh-go="calc">
              <div class="dy-mapp-lr-left">
                <span class="dy-mapp-lr-badge is-gold">券商跟单</span>
                <span class="dy-mapp-lr-title">一键计算整百股数 · 资金留在自己券商</span>
              </div>
              <span class="dy-mapp-lr-arrow">›</span>
            </div>
          </div>`;
        home.addEventListener('click', (e) => {
          const go = e.target.closest('[data-mh-go]');
          if (go) {
            const dest = go.getAttribute('data-mh-go');
            if (dest === 'ledger' && typeof window.openPersonalLedger === 'function') { window.openPersonalLedger(); return; }
            if (typeof window.switchTab === 'function') { window.switchTab(dest === 'ledger' ? 'calc' : dest); return; }
          }
          const seg = e.target.closest('[data-mh-seg]');
          if (seg) selectOverviewSeg(seg.getAttribute('data-mh-seg'));
        });
        const segBar = ov.querySelector(':scope > .dy-mapp-seg-r69');
        if (segBar && segBar.nextSibling) ov.insertBefore(home, segBar.nextSibling);
        else ov.prepend(home);
      }

      const tiles = ov.querySelectorAll('#overviewAutoMatrix .telemetry-tile');
      if (tiles.length >= 4) {
        const stTxt = tiles[0]?.querySelector('.telemetry-v')?.textContent?.trim();
        const nxTxt = tiles[1]?.querySelector('.telemetry-v')?.textContent?.trim();
        const retTxt = tiles[2]?.querySelector('.telemetry-v')?.textContent?.trim();
        const ddTxt = tiles[3]?.querySelector('.telemetry-v')?.textContent?.trim();
        const elSt = home.querySelector('[data-mh-status]');
        const elNx = home.querySelector('[data-mh-next]');
        const elRet = home.querySelector('[data-mh-ret]');
        const elDd = home.querySelector('[data-mh-dd]');
        if (elSt && stTxt) elSt.textContent = stTxt;
        if (elNx && nxTxt) elNx.textContent = `下次调仓 ${nxTxt}`;
        if (elRet && retTxt) elRet.textContent = retTxt;
        if (elDd && ddTxt) elDd.textContent = ddTxt;
      }
      const apBar = document.getElementById('aiAutopilotOverviewBar');
      if (apBar) {
        const pNode = apBar.querySelector('.ai-ap-verdict') || apBar;
const pTxt = pNode.textContent.replace(/\s+/g, ' ').trim().replace(/^今日为调仓日\s*(?=今日)/, '');
        const elP = home.querySelector('[data-mh-pulse]');
        if (elP && pTxt) elP.textContent = pTxt.slice(0, 34);
      }
      const brief = document.getElementById('overviewBriefingStrip');
      if (brief) {
        const bTxt = brief.textContent.replace(/\s+/g, ' ').trim().replace(/^盘面情报\s*/, '');
        const elI = home.querySelector('[data-mh-intel]');
        if (elI && bTxt) elI.textContent = bTxt.slice(0, 36);
      }

      const hasSimNode = Array.from(ov.children).some((ch) =>
        ch.id !== 'dyMobileSimFallbackR73' &&
        (/sim|calculator|duet|cta|bottom/i.test(ch.id || '') || ch.querySelector?.('#overviewSimCard, #overviewSimDuet, #overviewBottomCtaBar'))
      );
      let simFb = document.getElementById('dyMobileSimFallbackR73');
      if (!hasSimNode) {
        if (!simFb) {
          simFb = document.createElement('div');
          simFb.id = 'dyMobileSimFallbackR73';
          simFb.className = 'dy-mapp-sim-fallback-r73';
          simFb.innerHTML = `
            <h3>复利收益与仓位测算</h3>
            <p>输入您的初始本金后，系统按真实历史周频调仓与手续费口径测算复利轨迹，并在「自动量化舱」中一键生成整百股买卖清单。</p>
            <div class="dy-mapp-cta-row">
              <button type="button" class="dy-mapp-btn-gold" data-simfb-go="calc">前往自动量化舱测算 →</button>
              <button type="button" class="dy-mapp-btn-ghost" data-simfb-go="tdx">查看 6 年牛熊年表</button>
            </div>`;
          simFb.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-simfb-go]');
            if (btn && typeof window.switchTab === 'function') window.switchTab(btn.getAttribute('data-simfb-go'));
          });
          ov.appendChild(simFb);
        }
      } else if (simFb) {
        simFb.remove();
      }
    }

    function classifyOverviewChild(el) {
      if (!el || el.classList?.contains('dy-mapp-seg-r69')) return 'keep';
      const id = el.id || '';
      const cls = el.className || '';
      if (id === 'dyMobileAppHomeR70' || id === 'vipTeaserBanner') return 'core';
      if (id === 'publicLedgerCard' || (cls.includes('grid-2') && !id)) return 'live';
      if (id === 'overviewCalBanner' || cls.includes('overview-hero-bento') || id === 'overviewRegimeBar' || id === 'overviewAutoMatrix' || id === 'aiAutopilotOverviewBar' || id === 'overviewBriefingStrip' || cls.includes('overview-regime-bar')) return 'radar';
      if (id === 'dyMobileSimFallbackR73' || /sim|calculator|duet|cta|bottom/i.test(id) || el.querySelector?.('#overviewSimCard, #overviewSimDuet, #overviewBottomCtaBar')) return 'sim';
      return 'desktopOnly';
    }

    function classifyTdxChild(el) {
      if (!el || el.classList?.contains('dy-mapp-seg-r69')) return 'keep';
      const id = el.id || '';
      const cls = el.className || '';
      if (id === 'tdxSectionNav' || cls.includes('page-intro')) return 'desktopOnly';
    if (id === 'strategyVersionNotice' || cls.includes('strategy-hero-wrap')) return 'perf';
      if (el.querySelector?.('#refChartSvg, #refSvgChart') || id.includes('refChart') || cls.includes('tdx-card')) return 'chart';
      if (/flow|pipeline|method|faq|proof|discipline|rule/i.test(id) || el.querySelector?.('#vipRulesBody, .dy-pipe-card, .methodology-drawer, .investor-faq-item')) return 'rules';
      return 'perf';
    }

    function mountSegmentedControl(container, storageKey, tabs, classifier, onSwitch) {
      if (!container) return;
      let seg = container.querySelector(`:scope > .dy-mapp-seg-r69[data-seg="${storageKey}"]`);
      if (!seg) {
        seg = document.createElement('div');
        seg.className = 'dy-mapp-seg-r69';
        seg.setAttribute('data-seg', storageKey);
        seg.setAttribute('role', 'tablist');
        seg.innerHTML = tabs.map((t, idx) =>
          `<button type="button" class="dy-mapp-seg-btn${idx === 0 ? ' active' : ''}" data-seg-val="${t.id}" role="tab">${t.label}</button>`
        ).join('');
        container.prepend(seg);
        seg.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-seg-val]');
          if (!btn) return;
          const val = btn.getAttribute('data-seg-val');
          container.dataset.mappSeg = val;
          seg.querySelectorAll('.dy-mapp-seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
          applyVisibility();
          syncHeaderTitle();
          if (typeof onSwitch === 'function') onSwitch(val);
          try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) {}
        });
      }
      function applyVisibility() {
        const isMobile = window.innerWidth <= 768;
        const activeVal = container.dataset.mappSeg || tabs[0].id;
        for (const child of Array.from(container.children)) {
          if (child === seg) continue;
          if (!isMobile) {
            child.classList.remove('dy-mapp-hidden-r69');
            continue;
          }
          const group = classifier(child);
          if (group === 'keep') continue;
          if (group === 'desktopOnly') {
            child.classList.add('dy-mapp-hidden-r69');
            continue;
          }
          child.classList.toggle('dy-mapp-hidden-r69', group !== activeVal);
        }
      }
      applyVisibility();
      container._applyMappSegR69 = applyVisibility;
    }

    function enhanceSelectsToMobileChips() {
      const targetIds = ['myAutoPresetSelect', 'strategyPreset', 'stratMode', 'poolType'];
      const isMobile = window.innerWidth <= 768;
      for (const id of targetIds) {
        const sel = document.getElementById(id);
        if (!sel || !sel.options || sel.options.length < 2 || sel.options.length > 6) continue;
        let bar = sel.nextElementSibling;
        if (!bar || !bar.classList.contains('dy-mapp-chips-r69')) {
          bar = document.createElement('div');
          bar.className = 'dy-mapp-chips-r69';
          bar.setAttribute('data-for-select', id);
          sel.insertAdjacentElement('afterend', bar);
          sel.addEventListener('change', () => renderChips(sel, bar));
        }
        sel.classList.toggle('dy-mapp-select-replaced', isMobile);
        renderChips(sel, bar);
      }
    }

    function renderChips(sel, bar) {
      const opts = Array.from(sel.options);
      const sig = opts.map((o) => `${o.value}:${o.selected ? '1' : '0'}`).join('|');
      if (bar.dataset.chipSig === sig) return;
      bar.dataset.chipSig = sig;
      bar.innerHTML = '';
      opts.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dy-mapp-chip-r69' + (opt.value === sel.value ? ' active' : '');
        b.textContent = opt.textContent.replace(/（.*?）/g, '').trim().slice(0, 14);
        b.addEventListener('click', () => {
          if (sel.value === opt.value) return;
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          renderChips(sel, bar);
        });
        bar.appendChild(b);
      });
    }

    let calcAutoSwitched = false;
    function syncMobileAppShell() {
      if (document.documentElement && document.documentElement.classList.contains('dy-app4-root')) return;
      const ov = document.getElementById('tab-overview');
      if (ov) {
        mountSegmentedControl(ov, 'overview', [
          { id: 'core', label: '首页' },
          { id: 'live', label: '公开模拟账本' },
          { id: 'radar', label: 'AI 雷达' },
          { id: 'sim', label: '收益测算' }
        ], classifyOverviewChild, (val) => {
          if (val === 'live' && typeof window.renderPublicLiveOverview === 'function') {
            setTimeout(() => { try { window.renderPublicLiveOverview(); } catch (_) {} }, 60);
          }
        });
        mountMobileAppHomeCard(ov);
        if (typeof ov._applyMappSegR69 === 'function') ov._applyMappSegR69();
      }
      const tdx = document.getElementById('vipTdxContent');
      if (tdx) {
        mountSegmentedControl(tdx, 'tdx', [
          { id: 'perf', label: '策略概览' },
          { id: 'chart', label: '牛熊曲线' },
          { id: 'rules', label: '规则说明' }
        ], classifyTdxChild, (val) => {
          if (val === 'chart' && typeof window.renderBacktestRefChart === 'function') {
            setTimeout(() => { try { window.renderBacktestRefChart(); decorateRefSvg(); } catch (_) {} }, 60);
          }
        });
      }
      if (window.innerWidth <= 768 && !calcAutoSwitched && typeof window.setCalcSubView === 'function') {
        const allBtn = document.querySelector('#calcSubViewBar [data-calc-view="all"].active');
        if (allBtn) {
          calcAutoSwitched = true;
          try { window.setCalcSubView('ledger'); } catch (_) {}
        }
      }
      enhanceSelectsToMobileChips();
      syncMobileTopbarActions();
      wrapOrphanTablesForMobileScroll();
      syncHeaderTitle();
    }

    if (typeof window.switchTab === 'function') {
      const prevSwitch = window.switchTab;
      window.switchTab = function r69SwitchTab() {
        const res = prevSwitch.apply(this, arguments);
        if (document.documentElement && document.documentElement.classList.contains('dy-app4-root')) return res;
        requestAnimationFrame(syncMobileAppShell); // Route controller owns scroll positioning.
        return res;
      };
    }
    window.addEventListener('resize', () => setTimeout(syncMobileAppShell, 120), { passive: true });
    window.__syncMobileAppShellR69 = syncMobileAppShell;
    setTimeout(syncMobileAppShell, 350);
  }

  if (typeof window.renderLiveSvgChartV2 === 'function') {
    const prevLive = window.renderLiveSvgChartV2;
    window.renderLiveSvgChartV2 = function r68RenderLiveSvgChartV2(svgId, tipId, navPoints, opts) {
      const res = prevLive.apply(this, arguments);
      try { decorateLiveSvg(svgId, tipId, navPoints); mountToolbarButtons(); } catch (_) {}
      return res;
    };
  }

  if (typeof window.renderBacktestRefChart === 'function') {
    const prevRef = window.renderBacktestRefChart;
    window.renderBacktestRefChart = function r68RenderBacktestRefChart() {
      const res = prevRef.apply(this, arguments);
      try { decorateRefSvg(); mountToolbarButtons(); } catch (_) {}
      return res;
    };
  }

  initMobileAppShellR69();

  let rafPending = 0;
  const domObs = new MutationObserver(() => {
    if (rafPending) return;
    rafPending = requestAnimationFrame(() => {
      rafPending = 0;
      mountToolbarButtons();
      if (typeof window.__syncMobileAppShellR69 === 'function') {
        try { window.__syncMobileAppShellR69(); } catch (_) {}
      }
      const refSvg = document.getElementById('refChartSvg') || document.getElementById('refSvgChart');
      if (refSvg && refSvg.childElementCount > 0) {
        try { decorateRefSvg(); } catch (_) {}
      }
      for (const id of ['publicLiveSvg', 'myLiveSvg']) {
        const reg = window.__dyLiveChartCallR67 && window.__dyLiveChartCallR67[id];
        const el = document.getElementById(id);
        if (reg && el && el.childElementCount > 0) {
          try { decorateLiveSvg(reg.svgId, reg.tipId, reg.navPoints); } catch (_) {}
        }
      }
    });
  });
  domObs.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => { mountToolbarButtons(); try { decorateRefSvg(); } catch (_) {} }, 400);
}

try {
  window.setupAccessibleUi();
  window.initWorkspaceR2();
  window.initMobileNavAutoHide();
  initRegimeMarkersR68();
  const bootEl = document.getElementById('bootStatus');
  if (bootEl) bootEl.hidden = true;
  if (typeof window.__hydrateInstantShellR50 === 'function') {
    try { window.__hydrateInstantShellR50(); } catch (_) {}
  }
  await window.initializeAuthAndApp();
  if (window.hasVipAccess() && typeof window.syncMyCloudLedger === 'function') {
    window.syncMyCloudLedger(true);
  }
  let resizeTimer = 0;
  let resizeRaf = 0;
  let lastBootstrapWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastBootstrapWidth) < 24) return;
    lastBootstrapWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeTimer = setTimeout(() => {
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (document.hidden) return;
        if (document.getElementById('tab-tdx')?.classList.contains('active')) window.renderBacktestRefChart();
        if (document.getElementById('tab-overview')?.classList.contains('active')) window.renderPublicLiveOverview();
        if (document.getElementById('tab-calc')?.classList.contains('active') && window.hasVipAccess()) window.renderMyLiveDashboard();
      });
    }, 120);
  }, { passive: true });
} catch (error) {
  const box = document.getElementById('bootStatus');
  box.textContent = '页面初始化未完成，请刷新或确认本次前端、shared 模块与 Worker 已完整部署。';
  box.className = 'alert alert-warn';
  console.error('Dingying initialization failed', error);
}

// Release 2026-12-11.19: Lazy-load admin-observability & account-sessions module on demand
let __dyAdminObsPromise2026121119 = null;
function loadAdminObservabilityLazy2026121119() {
  if (__dyAdminObsPromise2026121119) return __dyAdminObsPromise2026121119;
  __dyAdminObsPromise2026121119 = import('./admin-observability.mjs')
    .then((mod) => {
      if (mod && typeof mod.initAdminObservability === 'function') {
        mod.initAdminObservability();
      }
      return mod;
    })
    .catch(() => {
      __dyAdminObsPromise2026121119 = null;
    });
  return __dyAdminObsPromise2026121119;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const shouldLoadAdminObs = () => {
    const h = String(window.location.hash || '');
    if (h === '#admin' || h === '#account') return true;
    const adm = document.getElementById('tab-admin');
    const acc = document.getElementById('tab-account');
    return Boolean((adm && adm.classList.contains('active')) || (acc && acc.classList.contains('active')));
  };
  if (shouldLoadAdminObs()) {
    loadAdminObservabilityLazy2026121119();
  }
  window.addEventListener('hashchange', () => {
    if (shouldLoadAdminObs()) loadAdminObservabilityLazy2026121119();
  });
  if (typeof MutationObserver !== 'undefined') {
    ['tab-admin', 'tab-account'].forEach((id) => {
      const panel = document.getElementById(id);
      if (!panel) return;
      new MutationObserver(() => {
        if (shouldLoadAdminObs()) loadAdminObservabilityLazy2026121119();
      }).observe(panel, { attributes: true, attributeFilter: ['class', 'data-admin-view'] });
    });
  }
}

// Release 2026-12-11.18: Register PWA Service Worker for offline shell caching
if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.location && window.location.protocol === 'https:') {
  window.addEventListener('load', () => {
    try {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    } catch (_) {}
  });
}


// === Release 2026-12-12.5: Mobile Pro Overhaul (Binance Pro x TradingView Mobile Design System) ===
(function initMobileProOverhaul202612125() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobilePro202612125';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  /* 1. Pure Exchange Surface Palette — zero marketing glow, zero heavy drop shadows */
  html,body{background:#0B0E11 !important;color:#EAECEF !important;padding-bottom:calc(68px + env(safe-area-inset-bottom)) !important}
  .wrap,.container,main{padding:0 12px 18px !important;background:#0B0E11 !important}

  /* 2. Compact 44px Exchange Topbar */
  .topbar{padding:calc(6px + env(safe-area-inset-top)) 12px 6px !important;background:rgba(11,14,17,0.96) !important;border-bottom:1px solid #1E2329 !important;backdrop-filter:blur(16px) !important;-webkit-backdrop-filter:blur(16px) !important}
  .brand-lockup{min-height:32px !important;gap:6px !important}
  .brand-logo{width:24px !important;height:24px !important;flex:0 0 24px !important}
  .brand-copy h1{font-size:15.5px !important;font-weight:800 !important;letter-spacing:0 !important;color:#EAECEF !important}
  .dy-mapp-title-r69{padding:2px 7px !important;border-radius:4px !important;font-size:10.5px !important;font-weight:700 !important;color:#F0B90B !important;background:rgba(240,185,11,0.12) !important;border:0 !important}
  .dy-mapp-top-btn-r74{min-height:28px !important;padding:4px 10px !important;border-radius:6px !important;font-size:11.5px !important;font-weight:600 !important;background:#1E2329 !important;border:0 !important;color:#EAECEF !important}
  .dy-mapp-top-btn-r74.is-gold{background:#F0B90B !important;color:#0B0E11 !important;font-weight:700 !important}

  /* 3. Flush Binance-Style Underline Sub-Tabs (kills bulky capsule boxes & saves vertical space) */
  .dy-mapp-seg-r69,#calcSubViewBar{top:calc(44px + env(safe-area-inset-top)) !important;margin:0 -12px 10px !important;width:calc(100% + 24px) !important;padding:0 12px !important;border-radius:0 !important;background:#0B0E11 !important;border:0 !important;border-bottom:1px solid #1E2329 !important;gap:0 !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important}
  .dy-mapp-seg-btn,#calcSubViewBar .subview-btn{position:relative !important;border-radius:0 !important;background:transparent !important;box-shadow:none !important;border:0 !important;color:#848E9C !important;font-size:13px !important;font-weight:600 !important;padding:10px 4px !important}
  .dy-mapp-seg-btn.active,#calcSubViewBar .subview-btn.active{background:transparent !important;box-shadow:none !important;color:#EAECEF !important;font-weight:700 !important}
  .dy-mapp-seg-btn.active::after,#calcSubViewBar .subview-btn.active::after{content:'';position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:22px;height:2.5px;border-radius:2px;background:#F0B90B}

  /* 4. Flat Exchange-Grade Hero (no radial spotlight, no 20px bubble, no heavy shadow) */
  .dy-mapp-home-r70{gap:0 !important;margin:0 -12px 10px !important;width:calc(100% + 24px) !important}
  .dy-mapp-account-hero{padding:14px 14px 16px !important;border-radius:0 !important;background:#0B0E11 !important;border:0 !important;border-bottom:1px solid #1E2329 !important;box-shadow:none !important}
  .dy-mapp-status-row{margin-bottom:8px !important}
  .dy-mapp-status-pill{padding:2px 7px !important;border-radius:4px !important;font-size:11px !important;color:#0ECB81 !important;background:rgba(14,203,129,0.12) !important;border:0 !important}
  .dy-mapp-hero-dot{width:5px !important;height:5px !important;background:#0ECB81 !important;box-shadow:none !important}
  .dy-mapp-next-date{font-size:11px !important;color:#848E9C !important}
  .dy-mapp-big-label{font-size:12px !important;color:#848E9C !important;margin-bottom:2px !important}
  .dy-mapp-big-val{font-size:32px !important;font-weight:800 !important;letter-spacing:-0.8px !important;color:#F6465D !important;margin-bottom:10px !important}
  .dy-mapp-submetrics{padding:10px 0 12px !important;border-top:1px solid #1E2329 !important;border-bottom:0 !important;margin-bottom:10px !important}
  .dy-mapp-sm-lbl{font-size:11px !important;color:#848E9C !important}
  .dy-mapp-sm-val{font-size:14px !important;font-weight:700 !important;color:#EAECEF !important}
  .dy-mapp-sm-val.is-gold{color:#F0B90B !important}
  .dy-mapp-sm-val.is-green{color:#0ECB81 !important}
  .dy-mapp-cta-row{gap:8px !important}
  .dy-mapp-btn-gold{border-radius:8px !important;padding:10px 12px !important;font-size:13px !important;font-weight:700 !important;background:#F0B90B !important;color:#0B0E11 !important;box-shadow:none !important}
  .dy-mapp-btn-ghost{border-radius:8px !important;padding:10px 10px !important;font-size:13px !important;font-weight:600 !important;background:#1E2329 !important;border:0 !important;color:#EAECEF !important}

  /* 5. Clean Binance Flat Quick-Action Icon Row */
  .dy-mapp-quickgrid{padding:12px 10px !important;gap:4px !important;background:#0B0E11 !important;border-bottom:1px solid #1E2329 !important}
  .dy-mapp-qtile{padding:6px 2px !important;border-radius:8px !important;background:transparent !important;border:0 !important;color:#B7BDC6 !important;font-size:11px !important;font-weight:500 !important;gap:5px !important}
  .dy-mapp-qico{width:36px !important;height:36px !important;border-radius:10px !important;font-size:15px !important;color:#F0B90B !important;background:#181A20 !important;border:1px solid #2B3139 !important}

  /* 6. Binance-Style 3-Column Live Holdings List (Zero Horizontal Scroll) */
  .dy-mpro-holdings{background:#0B0E11;border-bottom:6px solid #14181F;padding:12px 14px 6px}
  .dy-mpro-h-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
  .dy-mpro-h-title{font-size:13.5px;font-weight:700;color:#EAECEF;display:flex;align-items:center;gap:6px}
  .dy-mpro-h-tag{font-size:10.5px;font-weight:600;padding:2px 6px;border-radius:4px;background:rgba(240,185,11,0.14);color:#F0B90B}
  .dy-mpro-h-date{font-size:11px;color:#848E9C;font-variant-numeric:tabular-nums}
  .dy-mpro-h-cols{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) 74px;gap:8px;padding:0 0 6px;font-size:10.5px;color:#848E9C;border-bottom:1px solid #1E2329}
  .dy-mpro-h-cols > :last-child{text-align:right}
  .dy-mpro-h-row{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) 74px;gap:8px;align-items:center;padding:11px 0;border-bottom:1px solid #181A20;cursor:pointer}
  .dy-mpro-h-row:last-child{border-bottom:0}
  .dy-mpro-h-row:active{background:#14181F}
  .dy-mpro-sym{display:flex;flex-direction:column;min-width:0}
  .dy-mpro-name{font-size:14px;font-weight:700;color:#EAECEF;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dy-mpro-code{font-size:11px;color:#848E9C;font-variant-numeric:tabular-nums;margin-top:2px}
  .dy-mpro-bar-wrap{display:flex;flex-direction:column;gap:4px;min-width:0}
  .dy-mpro-bar-track{height:4px;border-radius:2px;background:#1E2329;overflow:hidden;width:100%}
  .dy-mpro-bar-fill{height:100%;border-radius:2px;background:#F0B90B}
  .dy-mpro-bar-sub{font-size:10.5px;color:#848E9C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dy-mpro-w-pill{display:inline-flex;align-items:center;justify-content:center;width:74px;height:30px;border-radius:6px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;background:rgba(246,70,93,0.16);color:#F6465D}

  /* 7. Flat Native List Card & Edge-to-Edge Charts/Sections */
  .dy-mapp-list-card{border-radius:0 !important;background:#0B0E11 !important;border:0 !important;border-bottom:6px solid #14181F !important}
  .dy-mapp-list-row{padding:12px 14px !important;border-bottom:1px solid #181A20 !important}
  .dy-mapp-lr-badge{border-radius:4px !important;font-size:10.5px !important;padding:2px 6px !important}
  .card{border-radius:8px !important;background:#14181F !important;border:1px solid #1E2329 !important;box-shadow:none !important;padding:12px !important;margin-bottom:10px !important}
  .dy-tv-wrap{border-radius:0 !important;border-left:0 !important;border-right:0 !important;border-color:#1E2329 !important;margin-left:-12px !important;margin-right:-12px !important;width:calc(100% + 24px) !important;background:#0B0E11 !important}
  .dy-tv-bar{background:#0B0E11 !important;border-bottom:1px solid #1E2329 !important}
  .calendar-banner{border-radius:6px !important;background:#14181F !important;border:1px solid #1E2329 !important;padding:8px 10px !important;font-size:12px !important;margin-bottom:10px !important}

  /* 8. Native Flush Docked Bottom TabBar (Binance / iOS App Feel — zero floating glass bubble) */
  .mobile-nav,#mobileNav{left:0 !important;right:0 !important;bottom:0 !important;border-radius:0 !important;background:rgba(11,14,17,0.97) !important;border:0 !important;border-top:1px solid #1E2329 !important;box-shadow:none !important;padding:4px 4px calc(4px + env(safe-area-inset-bottom)) !important;gap:0 !important}
  .mobile-nav .mnav-btn{min-height:46px !important;border-radius:0 !important;background:transparent !important;color:#848E9C !important;font-size:10.5px !important;gap:2px !important;padding:4px 2px !important}
  .mobile-nav .mnav-btn .ico{font-size:17px !important}
  .mobile-nav .mnav-btn.active{background:transparent !important;color:#F0B90B !important;font-weight:700 !important}
}
`;
    document.head.appendChild(st);
  }

  const ETF_NAMES = {
    '511260': '十年国债ETF', '511360': '短融ETF', '511010': '国债ETF', '159985': '豆粕ETF', '518880': '黄金ETF',
    '510300': '沪深300ETF', '159915': '创业板ETF', '588000': '科创50ETF', '510880': '红利ETF',
    '513100': '纳指ETF', '513180': '恒生科技ETF', '159981': '能源化工ETF', '512010': '医药ETF',
    '512880': '证券ETF', '515000': '科技ETF'
  };

  async function mountMobileProHoldings() {
    if (document.documentElement && document.documentElement.classList.contains('dy-app4-root')) return;
    const home = document.getElementById('dyMobileAppHomeR70');
    if (!home) return;
    let box = document.getElementById('dyMobileProHoldings');
    if (!box) {
      box = document.createElement('div');
      box.id = 'dyMobileProHoldings';
      box.className = 'dy-mpro-holdings';
      const quick = home.querySelector('.dy-mapp-quickgrid');
      if (quick && quick.nextSibling) home.insertBefore(box, quick.nextSibling);
      else home.appendChild(box);
    }
    try {
      const apiBase = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd';
      const res = await Promise.resolve(new Response('{}', {status: 403}));
      const data = await res.json();
      const s = data && data.state;
      if (!s || !s.weights) return;
      const entries = Object.entries(s.weights)
        .filter(([, w]) => Number(w) > 0.001)
        .sort((a, b) => Number(b[1]) - Number(a[1]));
      const fmtRegimeZh = (raw) => {
        const r = String(raw || '').toUpperCase();
        if (r.includes('CRASH')) return '极端避险 · 危机护盾';
        if (r.includes('SLOW_BEAR') || r.includes('BEAR')) return '慢熊防御 · 防御护盾';
        if (r.includes('CHOP') || r.includes('FAN')) return '震荡洗盘 · 分散趋势';
        if (r.includes('BULL')) return '主升趋势 · 龙头进攻';
        if (r.includes('CROSS')) return '跨市场轮动 · 活引擎';
        return `${getFlagshipName()} 运行中`;
      };
      const regimeLabel = fmtRegimeZh(s.regime);
      const rowsHtml = entries.map(([code, w]) => {
        const pct = (Number(w) * 100).toFixed(2) + '%';
        const name = ETF_NAMES[code] || ('ETF ' + code);
        const barW = Math.max(8, Math.min(100, Number(w) * 100)).toFixed(1);
        return `<div class="dy-mpro-h-row" data-mpro-code="${code}">
          <div class="dy-mpro-sym">
            <span class="dy-mpro-name">${name}</span>
            <span class="dy-mpro-code">${code}</span>
          </div>
          <div class="dy-mpro-bar-wrap">
            <div class="dy-mpro-bar-track"><div class="dy-mpro-bar-fill" style="width:${barW}%"></div></div>
            <span class="dy-mpro-bar-sub">${getFlagshipName()} 目标仓位</span>
          </div>
          <span class="dy-mpro-w-pill">${pct}</span>
        </div>`;
      }).join('');
      box.innerHTML = `
        <div class="dy-mpro-h-head">
          <div class="dy-mpro-h-title"><span>本周实盘持仓</span><span class="dy-mpro-h-tag">${regimeLabel}</span></div>
          <span class="dy-mpro-h-date">${s.as_of_date || ''}</span>
        </div>
        <div class="dy-mpro-h-cols"><span>标的 / 代码</span><span>仓位占比</span><span>目标权重</span></div>
        ${rowsHtml}
      `;
      if (!box.dataset.boundClick) {
        box.dataset.boundClick = '1';
        box.addEventListener('click', (e) => {
          const openSwiped = box.querySelector('.dy-mpro-swipe-wrap.is-swiped');
          if (openSwiped && !e.target.closest('.dy-mpro-swipe-actions')) { openSwiped.classList.remove('is-swiped'); return; }
          const row = e.target.closest('[data-mpro-code]');
          if (!row) return;
          const code = row.getAttribute('data-mpro-code');
          if (typeof window.__dyOpenTvTerminal === 'function') {
            window.__dyOpenTvTerminal(code);
          } else if (typeof window.switchTab === 'function') {
            window.switchTab('calc');
          }
        });
      }
    } catch (_) {}
  }

  function scheduleHoldingsMount() {
    mountMobileProHoldings();
    setTimeout(mountMobileProHoldings, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleHoldingsMount);
  else scheduleHoldingsMount();
})();


// === Release 2026-12-12.6: Mobile Pro Phase 2 (Binance Trading Dock, Privacy Mask, Bottom Sheet Modals, 7x24 Timeline & Skeletons) ===
(function initMobileProPhase2_202612126() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileProP2_202612126';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@keyframes dyMproShimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
.dy-mpro-skel{background:linear-gradient(90deg,#181A20 25%,#252A33 50%,#181A20 75%);background-size:200% 100%;animation:dyMproShimmer 1.35s infinite linear;border-radius:4px}

/* Privacy Mask Mode (Binance Eye Toggle — zero DOM mutation, zero calc side-effects) */
body.dy-mpro-masked [data-mh-ret],
body.dy-mpro-masked .dy-mpro-w-pill,
body.dy-mpro-masked #capital,
body.dy-mpro-masked .summary-facts strong,
body.dy-mpro-masked .kpi-val,
body.dy-mpro-masked .ledger-kpi strong{filter:blur(7px) !important;user-select:none !important;transition:filter .15s ease}

.dy-mpro-eye-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:26px;border-radius:6px;border:0;background:#1E2329;color:#B7BDC6;font-size:12px;cursor:pointer;margin-left:6px;vertical-align:middle}
.dy-mpro-eye-btn.is-masked{color:#F0B90B;background:rgba(240,185,11,0.14)}

@media (max-width:768px){
  /* 1. Binance Quick-Amount Chips under #capital */
  .dy-mpro-cap-chips{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:8px;width:100%}
  .dy-mpro-cap-chip{height:30px;border-radius:6px;border:1px solid #2B3139;background:#181A20;color:#B7BDC6;font-size:11.5px;font-weight:600;cursor:pointer;padding:0;font-variant-numeric:tabular-nums}
  .dy-mpro-cap-chip.is-active{border-color:#F0B90B;background:rgba(240,185,11,0.14);color:#F0B90B;font-weight:700}

  /* 2. Sticky Bottom Order Bar inside Calc Workbench */
  .dy-mpro-calc-dock{position:fixed;left:0;right:0;bottom:calc(54px + env(safe-area-inset-bottom));z-index:92;display:none;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:rgba(11,14,17,0.97);border-top:1px solid #1E2329;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
  .dy-mpro-calc-dock.is-visible{display:flex}
  .dy-mpro-cd-meta{display:flex;flex-direction:column;min-width:0}
  .dy-mpro-cd-lbl{font-size:10.5px;color:#848E9C;line-height:1.2}
  .dy-mpro-cd-val{font-size:14.5px;font-weight:800;color:#EAECEF;font-variant-numeric:tabular-nums;line-height:1.3}
  .dy-mpro-cd-cta{height:38px;padding:0 16px;border-radius:8px;border:0;background:#F0B90B;color:#0B0E11;font-size:13px;font-weight:800;white-space:nowrap;cursor:pointer;flex:0 0 auto}

  /* 3. Bottom Sheet Modals (Login/Register & Dialogs slide up from bottom like Binance App) */
  .modal-backdrop,#authModal{align-items:flex-end !important;justify-content:center !important;padding:0 !important;background:rgba(0,0,0,0.7) !important}
  .modal-backdrop .modal-card,#authModal .modal-card{width:100% !important;max-width:100% !important;margin:0 !important;border-radius:16px 16px 0 0 !important;background:#14181F !important;border:0 !important;border-top:1px solid #2B3139 !important;max-height:86dvh !important;overflow-y:auto !important;padding:12px 16px calc(18px + env(safe-area-inset-bottom)) !important;box-shadow:none !important;position:relative !important}
  .modal-backdrop .modal-card::before,#authModal .modal-card::before{content:'';display:block;width:36px;height:4px;border-radius:2px;background:#3B424D;margin:0 auto 12px}

  /* 4. Binance 7x24 Compact News Timeline & Single-Row Heat Filter */
  #marketIntelHost .intel-heat-zones{display:flex !important;flex-direction:column !important;gap:6px !important;padding:8px 0 !important}
  #marketIntelHost .intel-heat-strip{display:flex !important;flex-wrap:nowrap !important;overflow-x:auto !important;-webkit-overflow-scrolling:touch !important;scrollbar-width:none !important;gap:6px !important;padding-bottom:2px !important}
  #marketIntelHost .intel-heat-strip::-webkit-scrollbar{display:none}
  #marketIntelHost .intel-heat-chip{flex:0 0 auto !important;padding:5px 9px !important;border-radius:6px !important;background:#181A20 !important;border:1px solid #2B3139 !important}
  #marketIntelHost .news-card,#marketIntelHost .intel-item{position:relative !important;margin-left:10px !important;padding:10px 10px 10px 14px !important;border-radius:0 !important;background:transparent !important;border:0 !important;border-left:1.5px solid #2B3139 !important;border-bottom:1px solid #181A20 !important;box-shadow:none !important}
  #marketIntelHost .news-card::before,#marketIntelHost .intel-item::before{content:'';position:absolute;left:-4.5px;top:15px;width:7px;height:7px;border-radius:50%;background:#F0B90B}

  /* 5. Compact Binance-Style Account Profile & Settings List */
  #accountPanelBody .grid-2{display:flex !important;flex-direction:column !important;gap:10px !important}
  #accountPanelBody .kv{padding:11px 0 !important;border-bottom:1px solid #1E2329 !important;font-size:13px !important}
  .dy-mpro-acc-list{background:#14181F;border:1px solid #1E2329;border-radius:8px;overflow:hidden;margin-top:10px}
  .dy-mpro-acc-row{display:flex;align-items:center;justify-content:space-between;padding:13px 14px;border-bottom:1px solid #1E2329;font-size:13.5px;color:#EAECEF;cursor:pointer}
  .dy-mpro-acc-row:last-child{border-bottom:0}
  .dy-mpro-acc-row:active{background:#1E2329}
  .dy-mpro-acc-sub{font-size:12px;color:#848E9C}
}
@media (min-width:769px){
  .dy-mpro-cap-chips,.dy-mpro-calc-dock,.dy-mpro-acc-list{display:none !important}
}
`;
    document.head.appendChild(st);
  }

  // A. Privacy Eye Mask Toggle
  const MASK_KEY = 'dy_mpro_privacy_mask';
  function isMasked() {
    try { return localStorage.getItem(MASK_KEY) === '1'; } catch (_) { return false; }
  }
  function applyMaskState(masked) {
    document.body.classList.toggle('dy-mpro-masked', masked);
    try { localStorage.setItem(MASK_KEY, masked ? '1' : '0'); } catch (_) {}
    document.querySelectorAll('.dy-mpro-eye-btn').forEach((b) => {
      b.classList.toggle('is-masked', masked);
      b.innerHTML = masked ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
      b.title = masked ? '取消资产脱敏' : '一键隐藏资产数字';
    });
    const stLbl = document.getElementById('dyMproMaskStatus');
    if (stLbl) stLbl.textContent = masked ? '已开启脱敏' : '已关闭';
  }
  window.__dyTogglePrivacyMask = function () { applyMaskState(!isMasked()); };

  function mountPrivacyEye() {
    const lbl = document.querySelector('#dyMobileAppHomeR70 .dy-mapp-big-label');
    if (lbl && !lbl.querySelector('#dyMproPrivacyBtn')) {
      const btn = document.createElement('button');
      btn.id = 'dyMproPrivacyBtn';
      btn.type = 'button';
      btn.className = 'dy-mpro-eye-btn';
      btn.setAttribute('aria-label', '切换资产脱敏显示');
      btn.addEventListener('click', (e) => { e.stopPropagation(); window.__dyTogglePrivacyMask(); });
      lbl.appendChild(btn);
    }
    applyMaskState(isMasked());
  }

  // B. Skeleton placeholder for Mobile Pro Holdings before fetch resolves
  function mountHoldingsSkeleton() {
    const box = document.getElementById('dyMobileProHoldings');
    if (box && !box.innerHTML.trim()) {
      box.innerHTML = `
        <div class="dy-mpro-h-head"><div class="dy-mpro-skel" style="width:130px;height:16px"></div><div class="dy-mpro-skel" style="width:68px;height:14px"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #181A20"><div class="dy-mpro-skel" style="width:110px;height:28px"></div><div class="dy-mpro-skel" style="width:74px;height:28px"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0"><div class="dy-mpro-skel" style="width:110px;height:28px"></div><div class="dy-mpro-skel" style="width:74px;height:28px"></div></div>
      `;
    }
  }

  // C. Binance Quick-Amount Chips & Sticky Calc Order Dock
  const PRESET_CAPS = [
    { label: '5万', val: 50000 },
    { label: '10万', val: 100000 },
    { label: '20万', val: 200000 },
    { label: '50万', val: 500000 },
    { label: '100万', val: 1000000 }
  ];
  function syncCalcDock() {
    const dock = document.getElementById('dyMproCalcDock');
    if (!dock) return;
    const calcPanel = document.getElementById('tab-calc') || document.querySelector('.tab-panel[data-tab="calc"]');
    const wb = document.getElementById('calcViewWorkbench');
    const vipContent = document.getElementById('vipCalcContent');
    const vipVisible = !vipContent || (vipContent.style.display !== 'none' && getComputedStyle(vipContent).display !== 'none');
    const wbVisible = !wb || (wb.style.display !== 'none' && getComputedStyle(wb).display !== 'none');
    const visible = window.innerWidth <= 768 && calcPanel && calcPanel.classList.contains('active') && vipVisible && wbVisible;
    dock.classList.toggle('is-visible', !!visible);
    const capEl = document.getElementById('capital');
    const valEl = document.getElementById('dyMproCdVal');
    if (capEl && valEl) {
      const n = Number(capEl.value || 0);
      valEl.textContent = n > 0 ? ('¥' + n.toLocaleString('zh-CN')) : '—';
    }
    document.querySelectorAll('.dy-mpro-cap-chip').forEach((c) => {
      c.classList.toggle('is-active', capEl && Number(capEl.value) === Number(c.getAttribute('data-cap')));
    });
  }

  function mountCalcEnhancements() {
    const capEl = document.getElementById('capital');
    if (capEl) {
      capEl.setAttribute('inputmode', 'decimal');
      if (!document.getElementById('dyMproCapChips')) {
        const row = document.createElement('div');
        row.id = 'dyMproCapChips';
        row.className = 'dy-mpro-cap-chips';
        row.innerHTML = PRESET_CAPS.map((p) => `<button type="button" class="dy-mpro-cap-chip" data-cap="${p.val}">${p.label}</button>`).join('');
        capEl.insertAdjacentElement('afterend', row);
        row.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-cap]');
          if (!btn) return;
          capEl.value = btn.getAttribute('data-cap');
          capEl.dispatchEvent(new Event('input', { bubbles: true }));
          if (typeof window.recalc === 'function') window.recalc(false);
          syncCalcDock();
        });
        capEl.addEventListener('input', syncCalcDock);
      }
    }
    if (!document.getElementById('dyMproCalcDock')) {
      const dock = document.createElement('div');
      dock.id = 'dyMproCalcDock';
      dock.className = 'dy-mpro-calc-dock';
      dock.innerHTML = `
        <div class="dy-mpro-cd-meta">
          <span class="dy-mpro-cd-lbl">核算本金 · 先卖后买</span>
          <span class="dy-mpro-cd-val" id="dyMproCdVal">¥100,000</span>
        </div>
        <button type="button" class="dy-mpro-cd-cta" id="dyMproCdCopy">复制下单清单</button>
      `;
      document.body.appendChild(dock);
      dock.querySelector('#dyMproCdCopy').addEventListener('click', () => {
        if (typeof window.copyOrderMemo === 'function') window.copyOrderMemo();
        else {
          const step3 = document.getElementById('calcStep3');
          if (step3) step3.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
    syncCalcDock();
  }

  // D. Binance-style Account Settings Group
  function mountAccountQuickList() {
    const acc = document.getElementById('accountPanelBody');
    if (!acc || acc.querySelector('#dyMproAccountQuick') || !acc.innerHTML.trim()) return;
    const list = document.createElement('div');
    list.id = 'dyMproAccountQuick';
    list.className = 'dy-mpro-acc-list';
    list.innerHTML = `
      <div class="dy-mpro-acc-row" data-acc-act="mask"><span><i class="fa-regular fa-eye" style="color:#F0B90B;margin-right:8px"></i>资产数字脱敏显示</span><span class="dy-mpro-acc-sub" id="dyMproMaskStatus">${isMasked() ? '已开启脱敏' : '已关闭'} ›</span></div>
      <div class="dy-mpro-acc-row" data-acc-act="ics"><span><i class="fa-regular fa-bell" style="color:#F0B90B;margin-right:8px"></i>导出每周五调仓日历提醒</span><span class="dy-mpro-acc-sub">支持 iOS/安卓 ›</span></div>
      <div class="dy-mpro-acc-row" data-acc-act="calc"><span><i class="fa-solid fa-wallet" style="color:#F0B90B;margin-right:8px"></i>我的全自动复利账本</span><span class="dy-mpro-acc-sub">前往 ›</span></div>
    `;
    acc.appendChild(list);
    list.addEventListener('click', (e) => {
      const row = e.target.closest('[data-acc-act]');
      if (!row) return;
      const act = row.getAttribute('data-acc-act');
      if (act === 'mask') window.__dyTogglePrivacyMask();
      else if (act === 'ics' && typeof window.__downloadFridayReminderIcsR53 === 'function') window.__downloadFridayReminderIcsR53();
      else if (act === 'calc') { if (typeof window.openPersonalLedger === 'function') window.openPersonalLedger(); else if (typeof window.switchTab === 'function') window.switchTab('calc'); }
    });
  }

  function runAll() {
    mountHoldingsSkeleton();
    mountPrivacyEye();
    mountCalcEnhancements();
    mountAccountQuickList();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runAll);
  else runAll();
  setTimeout(runAll, 600);
  document.addEventListener('click', () => setTimeout(syncCalcDock, 80), { passive: true });
  window.addEventListener('hashchange', () => setTimeout(runAll, 120));
})();


// === Release 2026-12-12.7: Mobile Pro Phase 3 (Pull-to-Refresh, Swipe-Left Holdings, Friday Ticker, Haptic & Toast) ===
(function initMobileProPhase3_202612127() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileProP3_202612127';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@keyframes dyMproSpin{to{transform:rotate(360deg)}}
@keyframes dyMproPulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (max-width:768px){
  /* 1. Pull-to-Refresh indicator */
  .dy-mpro-ptr{position:fixed;left:50%;top:0;transform:translate(-50%,-56px);z-index:110;display:flex;align-items:center;gap:7px;height:34px;padding:0 14px;border-radius:17px;background:#1E2329;border:1px solid #2B3139;color:#EAECEF;font-size:12px;font-weight:600;pointer-events:none;transition:transform .2s ease,opacity .2s ease;opacity:0}
  .dy-mpro-ptr.is-pulling{transition:none;opacity:1}
  .dy-mpro-ptr.is-loading{opacity:1;transform:translate(-50%,54px)}
  .dy-mpro-ptr-ico{width:14px;height:14px;border-radius:50%;border:2px solid #474D57;border-top-color:#F0B90B;flex:0 0 auto}
  .dy-mpro-ptr.is-loading .dy-mpro-ptr-ico{animation:dyMproSpin .7s linear infinite}

  /* 2. Friday Execution Countdown Ticker */
  .dy-mpro-fri-ticker{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;margin:8px 0 0;background:#14181F;border-top:1px solid #1E2329;border-bottom:1px solid #1E2329;font-size:11.5px;color:#B7BDC6;cursor:pointer}
  .dy-mpro-fri-left{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .dy-mpro-fri-dot{width:6px;height:6px;border-radius:50%;background:#F0B90B;flex:0 0 auto}
  .dy-mpro-fri-ticker.is-live .dy-mpro-fri-dot{background:#0ECB81;animation:dyMproPulse 1.1s infinite}
  .dy-mpro-fri-ticker.is-live{border-color:rgba(14,203,129,0.35);background:rgba(14,203,129,0.08);color:#EAECEF}
  .dy-mpro-fri-time{font-variant-numeric:tabular-nums;color:#F0B90B;font-weight:700;white-space:nowrap;flex:0 0 auto}

  /* 3. Swipe-Left Quick Actions on Holdings Rows */
  .dy-mpro-swipe-wrap{position:relative;overflow:hidden;border-bottom:1px solid #181A20}
  .dy-mpro-swipe-wrap:last-child{border-bottom:0}
  .dy-mpro-swipe-actions{position:absolute;top:0;right:0;bottom:0;width:116px;display:flex;align-items:stretch;z-index:1}
  .dy-mpro-swipe-btn{flex:1;border:0;font-size:12px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  .dy-mpro-swipe-btn.is-kline{background:#2B3139;color:#EAECEF}
  .dy-mpro-swipe-btn.is-calc{background:#F0B90B;color:#0B0E11}
  .dy-mpro-swipe-wrap .dy-mpro-h-row{position:relative;z-index:2;background:#0B0E11;border-bottom:0 !important;transition:transform .2s cubic-bezier(.22,1,.36,1);will-change:transform}
  .dy-mpro-swipe-wrap.is-swiped .dy-mpro-h-row{transform:translateX(-116px)}
  .dy-mpro-swipe-hint{font-size:10px;color:#5E6673;font-weight:400;margin-left:4px}

  /* 4. Binance Floating Toast */
  .dy-mpro-toast{position:fixed;left:50%;bottom:calc(74px + env(safe-area-inset-bottom));transform:translate(-50%,14px);z-index:130;padding:8px 15px;border-radius:18px;background:rgba(30,35,41,0.96);border:1px solid #2B3139;color:#EAECEF;font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .18s ease,transform .18s ease;box-shadow:0 6px 20px rgba(0,0,0,0.45)}
  .dy-mpro-toast.is-show{opacity:1;transform:translate(-50%,0)}
}
@media (min-width:769px){
  .dy-mpro-ptr,.dy-mpro-fri-ticker,.dy-mpro-swipe-actions,.dy-mpro-toast,.dy-mpro-swipe-hint{display:none !important}
}
`;
    document.head.appendChild(st);
  }

  // A. Haptic Tap & Binance Toast
  function haptic(ms) {
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 10); } catch (_) {}
  }
  let toastTimer = null;
  function showToast(msg) {
    if (window.innerWidth > 768 || !msg) return;
    let el = document.getElementById('dyMproToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'dyMproToast';
      el.className = 'dy-mpro-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 1800);
  }
  window.__dyMproToast = showToast;
  window.__dyMproHaptic = haptic;

  // Wrap privacy toggle & quick-amount chips with haptic + toast
  if (!window.__dyP3ToastWired) {
    window.__dyP3ToastWired = true;
    const origMask = window.__dyTogglePrivacyMask;
    if (typeof origMask === 'function') {
      window.__dyTogglePrivacyMask = function () {
        origMask();
        haptic(10);
        const masked = document.body.classList.contains('dy-mpro-masked');
        showToast(masked ? '已开启资产脱敏' : '已取消资产脱敏');
      };
    }
    document.addEventListener('click', (e) => {
      if (window.innerWidth > 768) return;
      const chip = e.target.closest('.dy-mpro-cap-chip');
      if (chip) {
        haptic(8);
        showToast('核算本金已设为 ' + chip.textContent.trim());
        return;
      }
      if (e.target.closest('#dyMproCdCopy')) {
        haptic(14);
        showToast('已触发复制下单清单');
      }
    }, { passive: true });
  }

  // B. Compact Friday 14:55 Signal Countdown Ticker (Beijing UTC+8)
  function getBeijingNow() {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utcMs + 8 * 3600000);
  }
  function updateFridayTicker() {
    const home = document.getElementById('dyMobileAppHomeR70');
    const holdings = document.getElementById('dyMobileProHoldings');
    if (!home) return;
    let bar = document.getElementById('dyMproFriBanner');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'dyMproFriBanner';
      bar.className = 'dy-mpro-fri-ticker';
      bar.innerHTML = '<div class="dy-mpro-fri-left"><span class="dy-mpro-fri-dot"></span><span id="dyMproFriText">周五 14:55 实时信号 · 周一不补</span></div><span class="dy-mpro-fri-time" id="dyMproFriCd">--</span>';
      if (holdings && holdings.parentNode === home) home.insertBefore(bar, holdings);
      else home.appendChild(bar);
      bar.addEventListener('click', () => {
        haptic(10);
        if (typeof window.switchTab === 'function') window.switchTab('calc');
      });
    }
    const bj = getBeijingNow();
    const dow = bj.getDay(); // 0=Sun..5=Fri
    const mins = bj.getHours() * 60 + bj.getMinutes();
    const isLiveWin = dow === 5 && mins >= 14 * 60 + 45 && mins <= 14 * 60 + 57;
    bar.classList.toggle('is-live', isLiveWin);
    const txt = document.getElementById('dyMproFriText');
    const cd = document.getElementById('dyMproFriCd');
    if (!txt || !cd) return;
    if (isLiveWin) {
      txt.textContent = '周五调仓窗口开启 · 14:55信号/14:57竞价';
      cd.textContent = '立即执行 ›';
      return;
    }
    let daysAhead = (5 - dow + 7) % 7;
    if (daysAhead === 0 && mins > 14 * 60 + 57) daysAhead = 7;
    const target = new Date(bj.getTime());
    target.setDate(target.getDate() + daysAhead);
    target.setHours(14, 55, 0, 0);
    const diffMs = Math.max(0, target.getTime() - bj.getTime());
    const d = Math.floor(diffMs / 86400000);
    const h = Math.floor((diffMs % 86400000) / 3600000);
    const m = Math.floor((diffMs % 3600000) / 60000);
    txt.textContent = '严格周五调仓 · 14:55 信号 / 周一不补';
    cd.textContent = d > 0 ? ('距窗口 ' + d + '天' + h + '时') : ('距窗口 ' + h + '时' + m + '分');
  }

  // C. Swipe-Left Quick Actions on Holdings Rows
  function enhanceHoldingsSwipe() {
    const box = document.getElementById('dyMobileProHoldings');
    if (!box) return;
    const rows = box.querySelectorAll('.dy-mpro-h-row[data-mpro-code]');
    if (!rows.length) return;
    const activeCodes = [];
    rows.forEach((row) => {
      const code = row.getAttribute('data-mpro-code');
      if (code) activeCodes.push(code);
      if (row.parentElement && row.parentElement.classList.contains('dy-mpro-swipe-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'dy-mpro-swipe-wrap';
      wrap.setAttribute('data-swipe-code', code || '');
      const acts = document.createElement('div');
      acts.className = 'dy-mpro-swipe-actions';
      acts.innerHTML = '<button type="button" class="dy-mpro-swipe-btn is-kline" data-sw-act="kline">K线</button><button type="button" class="dy-mpro-swipe-btn is-calc" data-sw-act="calc">去算股</button>';
      row.parentNode.insertBefore(wrap, row);
      wrap.appendChild(acts);
      wrap.appendChild(row);

      let sx = 0, sy = 0, tracking = false;
      row.addEventListener('touchstart', (ev) => {
        if (window.innerWidth > 768 || !ev.touches || ev.touches.length !== 1) return;
        sx = ev.touches[0].clientX;
        sy = ev.touches[0].clientY;
        tracking = true;
      }, { passive: true });
      row.addEventListener('touchend', (ev) => {
        if (!tracking || !ev.changedTouches || !ev.changedTouches.length) return;
        tracking = false;
        const dx = ev.changedTouches[0].clientX - sx;
        const dy = ev.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        if (dx < -32) {
          box.querySelectorAll('.dy-mpro-swipe-wrap.is-swiped').forEach((w) => { if (w !== wrap) w.classList.remove('is-swiped'); });
          wrap.classList.add('is-swiped');
          haptic(8);
        } else if (dx > 28) {
          wrap.classList.remove('is-swiped');
        }
      }, { passive: true });

      acts.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const btn = ev.target.closest('[data-sw-act]');
        if (!btn) return;
        haptic(10);
        wrap.classList.remove('is-swiped');
        const act = btn.getAttribute('data-sw-act');
        if (act === 'kline' && typeof window.__dyOpenTvTerminal === 'function') window.__dyOpenTvTerminal(code);
        else if (act === 'calc') { if (typeof window.openPersonalLedger === 'function') window.openPersonalLedger(); else if (typeof window.switchTab === 'function') window.switchTab('calc'); }
      });
    });
    window.__dyMproActiveCodes = activeCodes;
    const headTitle = box.querySelector('.dy-mpro-h-title');
    if (headTitle && !headTitle.querySelector('.dy-mpro-swipe-hint')) {
      const hint = document.createElement('span');
      hint.className = 'dy-mpro-swipe-hint';
      hint.textContent = '左滑操作';
      headTitle.appendChild(hint);
    }
  }

  // D. PWA Pull-to-Refresh (in-place live-state sync, zero full reload)
  function initPullToRefresh() {
    if (document.getElementById('dyMproPtr')) return;
    const ptr = document.createElement('div');
    ptr.id = 'dyMproPtr';
    ptr.className = 'dy-mpro-ptr';
    ptr.innerHTML = '<span class="dy-mpro-ptr-ico"></span><span id="dyMproPtrTxt">下拉刷新实盘数据</span>';
    document.body.appendChild(ptr);
    const txt = ptr.querySelector('#dyMproPtrTxt');

    let startX = 0, startY = 0, pulling = false, dist = 0, busy = false;
    window.addEventListener('touchstart', (e) => {
      if (busy || window.innerWidth > 768 || window.scrollY > 2) return;
      if (e.target && e.target.closest('.dy-tv-terminal,.modal-card,.dy-tv-bs-sheet,.report-modal-box,#autoReportModal,.dy-fri-modal-bg,.dy-vip-gate-bg,input,select,textarea')) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      pulling = true;
      dist = 0;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!pulling || busy) return;
      const dx = Math.abs(e.touches[0].clientX - startX);
      const dy = e.touches[0].clientY - startY;
      if (dx > Math.abs(dy) && dist === 0) { pulling = false; return; }
      if (dy <= 8) {
        if (dist > 0) { dist = 0; ptr.classList.remove('is-pulling'); ptr.style.transform = ''; }
        return;
      }
      dist = Math.min(92, dy * 0.55);
      ptr.classList.add('is-pulling');
      ptr.style.transform = 'translate(-50%,' + (dist - 36).toFixed(1) + 'px)';
      if (txt) txt.textContent = dist >= 64 ? '松手立即刷新' : '下拉刷新实盘数据';
    }, { passive: true });

    window.addEventListener('touchend', async () => {
      if (!pulling) return;
      pulling = false;
      ptr.classList.remove('is-pulling');
      ptr.style.transform = '';
      if (dist < 64 || busy) return;
      busy = true;
      haptic(14);
      ptr.classList.add('is-loading');
      if (txt) txt.textContent = '正在同步最新实盘…';
      try {
        const apiBase = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd';
        const res = await Promise.resolve(new Response('{}', {status: 403}));
        const data = await res.json();
        if (data && data.state && data.state.weights) {
          const dt = document.querySelector('#dyMobileProHoldings .dy-mpro-h-date');
          if (dt && data.state.as_of_date) dt.textContent = data.state.as_of_date;
        }
        if (typeof window.__dyMproRefreshHoldingsQuotes === 'function') await window.__dyMproRefreshHoldingsQuotes();
        if (typeof window.recalc === 'function') window.recalc(false);
        updateFridayTicker();
        showToast('已同步最新实盘与信号');
      } catch (_) {
        showToast('网络波动，请稍后重试');
      } finally {
        setTimeout(() => {
          ptr.classList.remove('is-loading');
          busy = false;
        }, 450);
      }
    }, { passive: true });
  }

  function runP3() {
    updateFridayTicker();
    enhanceHoldingsSwipe();
    initPullToRefresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runP3);
  else runP3();
  setTimeout(runP3, 1200);
  setInterval(() => { if (!document.hidden) updateFridayTicker(); }, 30000);
  const holdingsObserver = new MutationObserver(() => enhanceHoldingsSwipe());
  const tryObs = () => {
    const box = document.getElementById('dyMobileProHoldings');
    if (box) holdingsObserver.observe(box, { childList: true });
  };
  setTimeout(tryObs, 500);
  setTimeout(tryObs, 1500);
})();


// === Release 2026-12-12.9: Mobile Pro Phase 4 (Full De-Blue Binance Palette, Order-Ticket Calc Cards, 2x2 Proof Matrix, Compact VIP Gate & Smooth Tab Transition) ===
(function initMobileProPhase4_202612129() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileProP4_202612129';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@keyframes dyMproTabIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
@media (max-width:768px){
  /* 1. Full De-Blue Binance Palette — eliminate legacy blue/indigo gradients & borders */
  #publicLiveKpis .kpi:first-child{background:#14181F !important;border:1px solid #2B3139 !important;box-shadow:none !important;grid-column:1 / -1 !important}
  #publicLiveKpis .kpi:first-child .kpi-label{color:#848E9C !important}
  #publicLiveKpis .kpi:first-child .kpi-val{font-size:30px !important;font-weight:800 !important}
  .kpi{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;box-shadow:none !important;padding:11px 12px !important}
  .kpi::after{display:none !important}
  .btn-primary{background:#F0B90B !important;color:#0B0E11 !important;box-shadow:none !important;border-radius:8px !important;font-weight:800 !important}
  .btn-gold{background:#F0B90B !important;color:#0B0E11 !important;box-shadow:none !important;border-radius:8px !important;font-weight:800 !important}
  .btn-ghost{background:#1E2329 !important;border:1px solid #2B3139 !important;color:#EAECEF !important;border-radius:8px !important}
  .step-num{background:#2B3139 !important;color:#F0B90B !important;border-radius:6px !important;width:22px !important;height:22px !important;font-size:11.5px !important}

  /* 2. Binance Spot Order-Ticket Calc Workbench */
  .workflow-guide{grid-template-columns:repeat(3,minmax(0,1fr)) !important;gap:6px !important;margin:0 0 10px !important}
  .workflow-guide a{background:#14181F !important;border:1px solid #2B3139 !important;border-radius:8px !important;color:#EAECEF !important;padding:7px 6px !important;font-size:11px !important;gap:5px !important;justify-content:center !important}
  .workflow-guide .guide-num{width:18px !important;height:18px !important;flex:0 0 18px !important;font-size:10.5px !important;background:#F0B90B !important;color:#0B0E11 !important;font-weight:800 !important}
  .step-helper{background:#14181F !important;border:1px solid #1E2329 !important;border-left:2.5px solid #F0B90B !important;color:#B7BDC6 !important;font-size:11.5px !important;padding:8px 10px !important;border-radius:6px !important;margin-bottom:10px !important}
  .decision-wrap{background:#14181F !important;border:1px solid #2B3139 !important;border-left:3px solid #F0B90B !important;border-radius:8px !important;padding:12px !important}
  .decision-wrap.hold{border-left-color:#0ECB81 !important}
  .decision-wrap.safe{border-left-color:#F0B90B !important}
  .decision-headline{font-size:15.5px !important;color:#EAECEF !important;margin:4px 0 10px !important}
  .exec-flow{gap:8px !important}
  .exec-card{background:#0B0E11 !important;border:1px solid #2B3139 !important;border-left:3px solid #848E9C !important;border-radius:8px !important;padding:10px 12px !important}
  .exec-card.buy{border-left-color:#F6465D !important}
  .exec-card.sell{border-left-color:#0ECB81 !important}
  .exec-card.keep{border-left-color:#F0B90B !important}
  .exec-tag{border-radius:4px !important;font-size:10.5px !important;padding:2px 7px !important;margin-bottom:5px !important}
  .tag-buy{background:rgba(246,70,93,0.18) !important;color:#F6465D !important}
  .tag-sell{background:rgba(14,203,129,0.18) !important;color:#0ECB81 !important}
  .tag-keep{background:rgba(240,185,11,0.16) !important;color:#F0B90B !important}
  .exec-etf{display:flex !important;align-items:center !important;justify-content:space-between !important;gap:8px !important;font-size:15.5px !important;color:#EAECEF !important;margin-bottom:6px !important}
  .dy-mpro-copy-code{height:24px;padding:0 8px;border-radius:4px;border:1px solid #2B3139;background:#181A20;color:#F0B90B;font-size:11px;font-weight:700;cursor:pointer;flex:0 0 auto}
  .exec-card .kv{padding:5px 0 !important;border-bottom:1px solid #181A20 !important;font-size:12px !important}
  .exec-card .kv:last-child{border-bottom:0 !important}

  /* 3. Binance Strategy Plaza 2x2 Proof & Analytics Matrix */
  .strategy-proof-grid{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:8px !important;margin-bottom:10px !important}
  .proof-tile{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:11px 12px !important;box-shadow:none !important;display:flex !important;flex-direction:column !important;gap:3px !important}
  .proof-tile.is-accent{border-color:rgba(240,185,11,0.35) !important}
  .proof-tile-k{font-size:11px !important;color:#848E9C !important;font-weight:600 !important}
  .proof-tile-v{font-size:21px !important;font-weight:800 !important;font-variant-numeric:tabular-nums !important;line-height:1.2 !important;color:#EAECEF !important}
  .proof-tile-s{font-size:10.5px !important;color:#848E9C !important;line-height:1.35 !important}
  .methodology-drawer{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:10px 12px !important;font-size:12px !important;color:#B7BDC6 !important}

  /* 4. Compact Black-Gold VIP Gate Card (1-screen conversion) */
  .vip-gate-card{background:#14181F !important;border:1px solid rgba(240,185,11,0.35) !important;border-radius:10px !important;padding:14px !important;box-shadow:none !important}
  .vip-gate-card::before{background:#F0B90B !important;height:2px !important;border-radius:10px 10px 0 0 !important}
  .vip-gate-card h2{font-size:17px !important;margin:6px 0 6px !important;color:#EAECEF !important}
  .vip-gate-card .member-lead{font-size:12px !important;color:#848E9C !important;margin:0 0 10px !important}
  .vip-gate-card .member-benefits{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:8px !important;margin-bottom:12px !important}
  .vip-gate-card .member-benefits > div{background:#0B0E11 !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:9px !important}
  .vip-gate-card .member-benefits b{color:#F0B90B !important;font-size:11px !important}
  .vip-gate-card .member-benefits strong{display:block !important;font-size:12px !important;color:#EAECEF !important;margin:2px 0 !important}
  .vip-gate-card .member-benefits span{font-size:10.5px !important;color:#848E9C !important;line-height:1.35 !important}
  .vip-blur-box{background:#0B0E11 !important;border:1px solid #2B3139 !important;border-radius:8px !important;padding:10px !important}

  /* 5. Smooth Tab Transition & Explicit 5-col Mobile Nav Grid */
  .mobile-nav,#mobileNav{grid-template-columns:repeat(5,1fr) !important}
  .mobile-nav.admin-mode,#mobileNav.admin-mode{grid-template-columns:repeat(6,1fr) !important}
  .mobile-nav .mnav-btn .ico{transition:transform .16s cubic-bezier(.22,1,.36,1)}
  .mobile-nav .mnav-btn.active .ico{transform:scale(1.1)}
  .tab-panel.active{animation:dyMproTabIn .14s ease-out}
}
@media (min-width:769px){
  .dy-mpro-copy-code{display:none !important}
}
`;
    document.head.appendChild(st);
  }

  // Inject one-tap "复制代码" button on each .exec-card ETF header
  function enhanceExecCards() {
    if (window.innerWidth > 768) return;
    document.querySelectorAll('.exec-card .exec-etf').forEach((el) => {
      if (el.querySelector('.dy-mpro-copy-code')) return;
      const m = (el.textContent || '').match(/\b(\d{6})\b/);
      if (!m) return;
      const code = m[1];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dy-mpro-copy-code';
      btn.textContent = '复制代码';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        if (typeof window.__dyMproHaptic === 'function') window.__dyMproHaptic(10);
        if (typeof window.__dyMproToast === 'function') window.__dyMproToast('已复制代码 ' + code);
      });
      el.appendChild(btn);
    });
  }

  function startP4() {
    enhanceExecCards();
    const box = document.getElementById('decisionBox');
    if (box && !box.dataset.p4Obs) {
      box.dataset.p4Obs = '1';
      let _p4Timer19 = null; new MutationObserver(() => { clearTimeout(_p4Timer19); _p4Timer19 = setTimeout(enhanceExecCards, 60); }).observe(box, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startP4);
  else startP4();
  setTimeout(startP4, 800);
})();


// === Release 2026-12-12.10: All-Page Mobile Layout & Binance Rationality Polish ===
(function initMobileLayoutPolish_2026121210() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileLayoutPolish_2026121210';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  /* 1. Calc Tab: hide PC-only 'all' button for crisp 1x2 sub-tab & add bottom clearance for sticky order dock */
  #calcSubViewBar [data-calc-view="all"]{display:none !important}
  #calcSubViewBar{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important}
  body.dy-mpro-calc-dock-open #tab-calc{padding-bottom:calc(72px + env(safe-area-inset-bottom)) !important}

  /* 2. Account Tab: reflow 3-col VIP comparison table into Binance 2-row compact list */
  .benefits-table.is-pro-compare{display:flex !important;flex-direction:column !important;gap:0 !important;border:1px solid #1E2329 !important;border-radius:8px !important;overflow:hidden !important;background:#0B0E11 !important}
  .benefits-table.is-pro-compare > div:first-child{display:none !important}
  .benefits-table.is-pro-compare > div:not(:first-child){display:grid !important;grid-template-columns:minmax(0,1fr) auto !important;grid-template-rows:auto auto !important;gap:3px 8px !important;padding:10px 12px !important;border-bottom:1px solid #181A20 !important;align-items:center !important}
  .benefits-table.is-pro-compare > div:not(:first-child):last-child{border-bottom:0 !important}
  .benefits-table.is-pro-compare > div:not(:first-child) > span:nth-child(1){grid-column:1;grid-row:1;font-size:12.5px !important;font-weight:700 !important;color:#EAECEF !important;line-height:1.3 !important}
  .benefits-table.is-pro-compare > div:not(:first-child) > span:nth-child(3){grid-column:2;grid-row:1;font-size:11px !important;font-weight:700 !important;color:#F0B90B !important;white-space:nowrap !important;background:rgba(240,185,11,0.12);padding:2px 6px;border-radius:4px}
  .benefits-table.is-pro-compare > div:not(:first-child) > span:nth-child(2){grid-column:1 / -1;grid-row:2;font-size:11px !important;color:#848E9C !important}
  .benefits-table.is-pro-compare > div:not(:first-child) > span:nth-child(2)::before{content:'免费访客：';color:#5E6673}
  .dy-mpro-acc-list{margin:10px 0 12px !important}

  /* 3. Market Intel Tab: flatten header actions & tighten briefing grid + timeline card */
  #marketIntelHost .intel-exec-card .news-head-actions{display:flex !important;flex-wrap:nowrap !important;overflow-x:auto !important;scrollbar-width:none !important;gap:6px !important}
  #marketIntelHost .intel-exec-card .news-head-actions::-webkit-scrollbar{display:none}
  #marketIntelHost .intel-exec-card .news-head-actions .btn{width:auto !important;flex:0 0 auto !important;min-height:30px !important;padding:4px 10px !important;font-size:11.5px !important}
  #marketIntelHost .intel-briefing-grid{display:grid !important;grid-template-columns:1fr !important;gap:8px !important}
  #marketIntelHost .intel-briefing-grid > *{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:10px 12px !important;box-shadow:none !important}
  #marketIntelHost .intel-timeline-card{background:#0B0E11 !important;border:0 !important;border-top:1px solid #1E2329 !important;border-radius:0 !important;padding:10px 0 !important;box-shadow:none !important}

  /* 4. Overview Hero: remove duplicate next-rebalance date since #dyMproFriBanner shows live countdown */
  #dyMobileAppHomeR70 .dy-mapp-next-date{display:none !important}

  /* 5. Strategy Tab: compact Binance exchange rows for #refYearlyMobile */
  #refYearlyMobile > *{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:9px 11px !important;margin-bottom:6px !important;box-shadow:none !important;font-variant-numeric:tabular-nums !important}

  /* 6. Global Topbar single-row lock (prevents 360px wrap covering sticky sub-tab) & unified Grid Bottom Nav */
  .topbar-flex{flex-wrap:nowrap !important;min-height:32px !important;gap:6px !important}
  .brand-lockup{min-width:0 !important;overflow:hidden !important}
  .brand-copy{flex-wrap:nowrap !important;min-width:0 !important;overflow:hidden !important}
  .brand-copy h1{white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}
  .dy-mapp-top-actions-r74{flex:0 0 auto !important;white-space:nowrap !important}
  .mobile-nav,#mobileNav,.mobile-nav.admin-mode,#mobileNav.admin-mode{display:flex !important;width:100% !important;left:0 !important;right:0 !important;padding-left:0 !important;padding-right:0 !important}
  .mobile-nav .mnav-btn,#mobileNav .mnav-btn{flex:1 1 0 !important;min-width:0 !important;width:auto !important}
}
`;
    document.head.appendChild(st);
  }

  // Sync body class when sticky calc dock is visible so #tab-calc gets exact bottom clearance
  function syncCalcDockPadding() {
    const dock = document.getElementById('dyMproCalcDock');
    const isOpen = !!(dock && dock.classList.contains('is-visible') && window.innerWidth <= 768);
    document.body.classList.toggle('dy-mpro-calc-dock-open', isOpen);
  }

  // Move #dyMproAccountQuick right below user profile card (above long #membershipInfo table)
  function promoteAccountQuickList() {
    if (window.innerWidth > 768) return;
    const acc = document.getElementById('accountPanelBody');
    const list = document.getElementById('dyMproAccountQuick');
    const mem = document.getElementById('membershipInfo');
    if (acc && list && mem && mem.parentNode === acc && list.compareDocumentPosition(mem) & Node.DOCUMENT_POSITION_PRECEDING) {
      acc.insertBefore(list, mem);
    }
  }

  function runPolish() {
    syncCalcDockPadding();
    promoteAccountQuickList();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runPolish);
  else runPolish();
  setTimeout(runPolish, 700);
  setTimeout(runPolish, 1600);
  document.addEventListener('click', () => setTimeout(runPolish, 100), { passive: true });
})();

(function initMobileBinanceAuditFixes_2026121212() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileBinanceAuditFixes_2026121212';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  /* 1. Eliminate duplicate legacy quick-caps under #capital (unified 5-col #dyMproCapChips replaces it) */
  #calcViewWorkbench .quick-caps{display:none !important}

  /* 2. Exact 55px dock alignment above #mobileNav & lift toast above dock when open */
  .dy-mpro-calc-dock{bottom:calc(55px + env(safe-area-inset-bottom)) !important}
  body.dy-mpro-calc-dock-open .dy-mpro-toast{bottom:calc(122px + env(safe-area-inset-bottom)) !important}

  /* 3. Binance Black-Gold Bottom Sheet for #autoReportModal (zero legacy blue/slate) */
  .report-modal-backdrop,#autoReportModal{align-items:flex-end !important;justify-content:center !important;padding:0 !important;background:rgba(0,0,0,0.72) !important}
  .report-modal-box{width:100% !important;max-width:100% !important;border-radius:16px 16px 0 0 !important;background:#14181F !important;border:0 !important;border-top:1px solid #2B3139 !important;padding:12px 16px calc(18px + env(safe-area-inset-bottom)) !important;box-shadow:none !important;max-height:88dvh !important}
  .report-modal-box::before{content:'';display:block;width:36px;height:4px;border-radius:2px;background:#3B424D;margin:0 auto 12px}
  .report-card-preview{background:#0B0E11 !important;border:1px solid #2B3139 !important;border-radius:10px !important;padding:14px !important}
  .report-brand{color:#F0B90B !important}
  .report-kpi-grid > div{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important}
  .report-pos-item{background:#14181F !important;border:1px solid #1E2329 !important}

  /* 4. Final De-Blue Sweep on alerts, calendar banners, top pills & form focus rings */
  .alert-info{background:rgba(240,185,11,0.08) !important;border-color:rgba(240,185,11,0.28) !important;color:#EAECEF !important}
  .calendar-banner.wknd{background:#14181F !important;border-color:#2B3139 !important;color:#EAECEF !important}
  .pill-top{background:rgba(240,185,11,0.16) !important;color:#F0B90B !important}
  .etf-mcard.win{border-color:rgba(240,185,11,0.45) !important;background:rgba(240,185,11,0.06) !important}
  .field input:focus,.field select:focus{border-color:#F0B90B !important;box-shadow:0 0 0 2px rgba(240,185,11,0.2) !important}
}
`;
    document.head.appendChild(st);
  }

  function syncDockOrderSummary() {
    if (window.innerWidth > 768) return;
    const lbl = document.querySelector('#dyMproCalcDock .dy-mpro-cd-lbl');
    if (!lbl) return;
    const box = document.getElementById('decisionBox');
    if (!box) return;
    const buys = box.querySelectorAll('.exec-card.buy').length;
    const sells = box.querySelectorAll('.exec-card.sell').length;
    const keeps = box.querySelectorAll('.exec-card.keep').length;
    if (sells > 0 && buys > 0) {
      lbl.textContent = '先卖后买 · ' + sells + '卖 ' + buys + '买';
    } else if (buys > 0) {
      lbl.textContent = '建仓买入 · ' + buys + '笔指令';
    } else if (sells > 0) {
      lbl.textContent = '防御卖出 · ' + sells + '笔指令';
    } else if (keeps > 0) {
      lbl.textContent = '继续持有 · 无需换仓';
    } else {
      lbl.textContent = '核算本金 · 周五 14:55 执行';
    }
  }

  function bootAuditFixes() {
    syncDockOrderSummary();
    const box = document.getElementById('decisionBox');
    if (box && !box.dataset.audit12Obs) {
      box.dataset.audit12Obs = '1';
      let _dockTimer19 = null; new MutationObserver(() => { clearTimeout(_dockTimer19); _dockTimer19 = setTimeout(syncDockOrderSummary, 60); }).observe(box, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAuditFixes);
  else bootAuditFixes();
  setTimeout(bootAuditFixes, 800);
  document.addEventListener('click', () => setTimeout(syncDockOrderSummary, 120), { passive: true });
})();

(function initMobileBinanceHoldingsQuotes_2026121213() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileBinanceHoldingsQuotes_2026121213';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  .dy-mpro-h-cols{grid-template-columns:minmax(0,1.45fr) 76px 76px !important}
  .dy-mpro-h-cols > :nth-child(2){text-align:right}
  .dy-mpro-h-row{grid-template-columns:minmax(0,1.45fr) 76px 76px !important;gap:8px !important}
  .dy-mpro-sym-sub{display:flex;align-items:center;gap:6px;margin-top:2px;font-size:11px;color:#848E9C;font-variant-numeric:tabular-nums}
  .dy-mpro-sym-w{color:#F0B90B;font-weight:600}
  .dy-mpro-mini-bar{height:3px;width:44px;border-radius:2px;background:#1E2329;overflow:hidden;flex:0 0 auto}
  .dy-mpro-mini-fill{height:100%;background:#F0B90B;border-radius:2px}
  .dy-mpro-px-col{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;min-width:0}
  .dy-mpro-px{font-size:14px;font-weight:700;color:#EAECEF;font-variant-numeric:tabular-nums;line-height:1.25}
  .dy-mpro-px-sub{font-size:10px;color:#848E9C;margin-top:2px;font-variant-numeric:tabular-nums}
  .dy-mpro-chg-pill{display:inline-flex;align-items:center;justify-content:center;width:76px;height:30px;border-radius:6px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums;color:#EAECEF;background:#2B3139}
  .dy-mpro-chg-pill.is-up{background:#F6465D;color:#FFFFFF}
  .dy-mpro-chg-pill.is-down{background:#0ECB81;color:#0B0E11}
  body.dy-mpro-masked .dy-mpro-px,
  body.dy-mpro-masked .dy-mpro-chg-pill{filter:blur(7px) !important;user-select:none !important}
}
`;
    document.head.appendChild(st);
  }

  function toSecid(code) {
    return /^(5|6)/.test(code) ? ('1.' + code) : ('0.' + code);
  }

  async function fetchHoldingsQuotes(codes) {
    if (!codes || !codes.length) return {};
    const map = {};
    try {
      const liveMap = window.liveSpotPrices || {};
      codes.forEach((c) => {
        const q = liveMap[c];
        const px = Number(q && (q.price ?? q.close));
        const pct = Number(q && q.chgPct);
        if (Number.isFinite(px) && px > 0) map[String(c)] = { price: px, pct: Number.isFinite(pct) ? pct : null };
      });
      if (Object.keys(map).length >= codes.length) return map;
      const rawSwr = localStorage.getItem('dy_public_spot_swr_v1');
      if (rawSwr) {
        const parsed = JSON.parse(rawSwr);
        const qMap = (parsed && (parsed.quotes || parsed.spotPrices || parsed.data)) || {};
        codes.forEach((c) => {
          if (map[c]) return;
          const v = qMap[c];
          const px = typeof v === 'number' ? v : Number(v && (v.price ?? v.close));
          const pct = typeof v === 'object' && v ? Number(v.pct ?? v.chgPct) : NaN;
          if (Number.isFinite(px) && px > 0) map[String(c)] = { price: px, pct: Number.isFinite(pct) ? pct : null };
        });
      }
    } catch (_) {}
    return map;
  }

  function formatPx(px) {
    if (!Number.isFinite(px) || px <= 0) return '—';
    return px >= 100 ? px.toFixed(2) : px.toFixed(3);
  }

  async function hydrateHoldingsWithQuotes() {
    if (window.innerWidth > 768) return;
    const box = document.getElementById('dyMobileProHoldings');
    if (!box) return;
    const rows = Array.from(box.querySelectorAll('.dy-mpro-h-row[data-mpro-code]'));
    if (!rows.length) return;
    const codes = rows.map((r) => r.getAttribute('data-mpro-code')).filter(Boolean);
    const quotes = await fetchHoldingsQuotes(codes);

    const cols = box.querySelector('.dy-mpro-h-cols');
    if (cols && Object.keys(quotes).length > 0) {
      cols.innerHTML = '<span>标的 / 目标仓位</span><span>最新价</span><span>今日涨跌</span>';
    }

    rows.forEach((row) => {
      const code = row.getAttribute('data-mpro-code');
      const q = quotes[code];
      if (!q) return;
      const weightText = (row.querySelector('.dy-mpro-w-pill') && row.querySelector('.dy-mpro-w-pill').textContent) || row.dataset.mproWeight || '';
      if (weightText) row.dataset.mproWeight = weightText;
      const wNum = parseFloat(weightText) || 0;
      const barW = Math.max(8, Math.min(100, wNum)).toFixed(1);
      const nameEl = row.querySelector('.dy-mpro-name');
      const name = nameEl ? nameEl.textContent : ('ETF ' + code);

      const pct = q.pct;
      let pillCls = 'dy-mpro-chg-pill';
      let pillTxt = weightText || '0.00%';
      if (pct !== null) {
        if (pct > 0.005) { pillCls += ' is-up'; pillTxt = '+' + pct.toFixed(2) + '%'; }
        else if (pct < -0.005) { pillCls += ' is-down'; pillTxt = pct.toFixed(2) + '%'; }
        else { pillTxt = '0.00%'; }
      }

      row.innerHTML =
        '<div class="dy-mpro-sym">' +
          '<span class="dy-mpro-name">' + name + '</span>' +
          '<div class="dy-mpro-sym-sub">' +
            '<span>' + code + '</span>' +
            (weightText ? '<span class="dy-mpro-sym-w">目标 ' + weightText + '</span><span class="dy-mpro-mini-bar"><span class="dy-mpro-mini-fill" style="width:' + barW + '%"></span></span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="dy-mpro-px-col">' +
          '<span class="dy-mpro-px">' + formatPx(q.price) + '</span>' +
          '<span class="dy-mpro-px-sub">实时现价</span>' +
        '</div>' +
        '<span class="' + pillCls + '">' + pillTxt + '</span>';
    });
  }

  window.__dyMproRefreshHoldingsQuotes = hydrateHoldingsWithQuotes;

  function watchHoldings() {
    hydrateHoldingsWithQuotes();
    const box = document.getElementById('dyMobileProHoldings');
    if (box && !box.dataset.quotesObs) {
      box.dataset.quotesObs = '1';
      let timer = null;
      new MutationObserver(() => {
        if (box.querySelector('.dy-mpro-w-pill')) {
          clearTimeout(timer);
          timer = setTimeout(hydrateHoldingsWithQuotes, 120);
        }
      }).observe(box, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchHoldings);
  else watchHoldings();
  setTimeout(watchHoldings, 1200);
  setTimeout(watchHoldings, 2800);
})();

(function initMobileBinanceLedgerAuthPtr_2026121214() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileBinanceLedgerAuthPtr_2026121214';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  /* 1. Binance Segmented Auth Switch on Guest Account Page (collapses stacked Login+Register into 1 clean card) */
  .dy-mpro-auth-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:#14181F;border:1px solid #1E2329;border-radius:8px;padding:3px;margin:0 0 10px}
  .dy-mpro-auth-tab{height:36px;border:0;border-radius:6px;background:transparent;color:#848E9C;font-size:13px;font-weight:700;cursor:pointer;transition:all .15s ease}
  .dy-mpro-auth-tab.is-active{background:#2B3139;color:#F0B90B}
  #accountPanelBody .dy-mpro-auth-hidden{display:none !important}

  /* 2. Binance Earn / Spot Wallet Alignment for Personal Ledger (#myPersonalLedger) */
  #myPersonalLedger{background:#0B0E11 !important;border:0 !important;border-radius:0 !important;padding:12px 0 !important;box-shadow:none !important}
  #myPersonalLedger .card-head{border-bottom:1px solid #1E2329 !important;padding-bottom:10px !important;margin-bottom:10px !important}
  #myPersonalLedger .ledger-storage-note{display:flex !important;flex-wrap:wrap !important;gap:4px 10px !important;font-size:11px !important;color:#848E9C !important;background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:8px 10px !important;margin-bottom:10px !important}
  #myAutoPilotBar{background:#14181F !important;border:1px solid #2B3139 !important;border-left:3px solid #F0B90B !important;border-radius:8px !important;padding:10px 12px !important;font-size:12px !important;color:#EAECEF !important;gap:6px !important}
  #myAutoPilotBar select{background:#0B0E11 !important;border:1px solid #2B3139 !important;color:#EAECEF !important;border-radius:6px !important;min-height:32px !important;font-size:12px !important}
  #myCashFormWrap{background:#14181F !important;border:1px solid #2B3139 !important;border-radius:8px !important;padding:12px !important}
  #myLedgerOnboarding{background:#14181F !important;border:1px solid #2B3139 !important;border-radius:10px !important;padding:14px !important}
  #myLedgerOnboarding .quick-caps{display:grid !important;grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:6px !important;background:transparent !important;border:0 !important;padding:0 !important;margin-top:8px !important}
  #myLedgerOnboarding .quick-caps .chip-btn{height:30px !important;padding:0 4px !important;border-radius:6px !important;border:1px solid #2B3139 !important;background:#181A20 !important;color:#B7BDC6 !important;font-size:11.5px !important;font-weight:600 !important}
  .btn-success{background:#0ECB81 !important;color:#0B0E11 !important;box-shadow:none !important;border-radius:8px !important;font-weight:800 !important}
}
@media (min-width:769px){
  .dy-mpro-auth-tabs{display:none !important}
}
`;
    document.head.appendChild(st);
  }

  let accSyncLock = false;
  function ensureAccountProLayout() {
    if (accSyncLock || window.innerWidth > 768) return;
    const acc = document.getElementById('accountPanelBody');
    if (!acc || !acc.innerHTML.trim()) return;
    accSyncLock = true;
    try {
      // 1. Re-mount #dyMproAccountQuick if login/logout wiped #accountPanelBody
      let list = acc.querySelector('#dyMproAccountQuick');
      if (!list) {
        const masked = document.body.classList.contains('dy-mpro-masked');
        list = document.createElement('div');
        list.id = 'dyMproAccountQuick';
        list.className = 'dy-mpro-acc-list';
        list.innerHTML =
          '<div class="dy-mpro-acc-row" data-acc-act="mask"><span><i class="fa-regular fa-eye" style="color:#F0B90B;margin-right:8px"></i>资产数字脱敏显示</span><span class="dy-mpro-acc-sub" id="dyMproMaskStatus">' + (masked ? '已开启脱敏' : '已关闭') + ' ›</span></div>' +
          '<div class="dy-mpro-acc-row" data-acc-act="ics"><span><i class="fa-regular fa-bell" style="color:#F0B90B;margin-right:8px"></i>导出每周五调仓日历提醒</span><span class="dy-mpro-acc-sub">支持 iOS/安卓 ›</span></div>' +
          '<div class="dy-mpro-acc-row" data-acc-act="calc"><span><i class="fa-solid fa-wallet" style="color:#F0B90B;margin-right:8px"></i>我的全自动复利账本</span><span class="dy-mpro-acc-sub">前往 ›</span></div>';
        list.addEventListener('click', (e) => {
          const row = e.target.closest('[data-acc-act]');
          if (!row) return;
          const act = row.getAttribute('data-acc-act');
          if (act === 'mask' && typeof window.__dyTogglePrivacyMask === 'function') window.__dyTogglePrivacyMask();
          else if (act === 'ics' && typeof window.__downloadFridayReminderIcsR53 === 'function') window.__downloadFridayReminderIcsR53();
          else if (act === 'calc') { if (typeof window.openPersonalLedger === 'function') window.openPersonalLedger(); else if (typeof window.switchTab === 'function') window.switchTab('calc'); }
        });
        acc.appendChild(list);
      }
      const mem = document.getElementById('membershipInfo');
      if (mem && mem.parentNode === acc && list.compareDocumentPosition(mem) & Node.DOCUMENT_POSITION_PRECEDING) {
        acc.insertBefore(list, mem);
      }

      // 2. Guest mode: turn stacked Login + Register cards into Binance segmented switcher
      const loginFb = acc.querySelector('#pageLoginFb');
      const regFb = acc.querySelector('#pageRegFb');
      const loginCard = loginFb && loginFb.closest('.card');
      const regCard = regFb && regFb.closest('.card');
      if (loginCard && regCard && loginCard.parentNode === regCard.parentNode) {
        const grid = loginCard.parentNode;
        let tabs = acc.querySelector('#dyMproGuestAuthTabs');
        if (!tabs) {
          tabs = document.createElement('div');
          tabs.id = 'dyMproGuestAuthTabs';
          tabs.className = 'dy-mpro-auth-tabs';
          tabs.innerHTML =
            '<button type="button" class="dy-mpro-auth-tab is-active" data-auth-pane="login">登录账号</button>' +
            '<button type="button" class="dy-mpro-auth-tab" data-auth-pane="register">免费注册</button>';
          grid.parentNode.insertBefore(tabs, grid);
          const applyPane = (pane) => {
            tabs.dataset.pane = pane;
            tabs.querySelectorAll('.dy-mpro-auth-tab').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-auth-pane') === pane));
            loginCard.classList.toggle('dy-mpro-auth-hidden', pane !== 'login');
            regCard.classList.toggle('dy-mpro-auth-hidden', pane !== 'register');
          };
          tabs.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-auth-pane]');
            if (btn) applyPane(btn.getAttribute('data-auth-pane'));
          });
          applyPane('login');
        }
      }
    } finally {
      accSyncLock = false;
    }
  }

  function startAccountObserver() {
    ensureAccountProLayout();
    const acc = document.getElementById('accountPanelBody');
    if (acc && !acc.dataset.pro14Obs) {
      acc.dataset.pro14Obs = '1';
      let _accTimer19 = null; new MutationObserver(() => { clearTimeout(_accTimer19); _accTimer19 = setTimeout(ensureAccountProLayout, 60); }).observe(acc, { childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startAccountObserver);
  else startAccountObserver();
  setTimeout(startAccountObserver, 900);
  document.addEventListener('click', () => setTimeout(ensureAccountProLayout, 150), { passive: true });
})();

(function initMobileBinanceIntelRadarGeo_2026121215() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileBinanceIntelRadarGeo_2026121215';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  /* 1. Global Binance Exchange Geometry (replace puffy 18px/14px bubbles with crisp 10px/8px) */
  .card{border-radius:10px !important;background:#14181F !important;border:1px solid #1E2329 !important;box-shadow:none !important}
  .calendar-banner{border-radius:8px !important}
  input,select,textarea{border-radius:8px !important;background:#181A20 !important;border-color:#2B3139 !important;color:#EAECEF !important}
  .dy-mapp-chip-r69.active{background:rgba(240,185,11,0.16) !important;border-color:#F0B90B !important;color:#F0B90B !important}

  /* 2. Binance Data Panel Alignment for #macroRadarCard (机构资金与宏观风向) */
  #macroRadarCard,.mr-card{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:10px !important;padding:12px !important;box-shadow:none !important;margin-bottom:10px !important}
  #macroRadarCard .mr-head{display:flex !important;flex-direction:column !important;align-items:stretch !important;gap:8px !important;margin-bottom:10px !important}
  #macroRadarCard .mr-tabs{display:flex !important;flex-wrap:nowrap !important;overflow-x:auto !important;-webkit-overflow-scrolling:touch !important;scrollbar-width:none !important;gap:4px !important;border-bottom:1px solid #1E2329 !important;padding-bottom:0 !important;background:transparent !important;border-radius:0 !important}
  #macroRadarCard .mr-tabs::-webkit-scrollbar{display:none}
  #macroRadarCard .mr-tab{flex:0 0 auto !important;border:0 !important;border-bottom:2px solid transparent !important;border-radius:0 !important;background:transparent !important;color:#848E9C !important;font-size:12px !important;font-weight:600 !important;padding:7px 8px !important;white-space:nowrap !important}
  #macroRadarCard .mr-tab.is-active,#macroRadarCard .mr-tab.active{color:#EAECEF !important;border-bottom-color:#F0B90B !important;background:transparent !important;font-weight:700 !important}
  #macroRadarCard .mr-kpi-grid,#macroRadarCard .mr-sent-strip{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:8px !important}
  #macroRadarCard .mr-kpi{background:#0B0E11 !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:11px !important;min-width:0 !important}
  #macroRadarCard .mr-sent-tile{background:#0B0E11 !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:10px !important;min-width:0 !important}
  #macroRadarCard .mr-kpi.is-accent{border-color:rgba(240,185,11,0.35) !important}
  #macroRadarCard .mr-kpi-val{font-size:16px !important;font-weight:800 !important;font-variant-numeric:tabular-nums !important;line-height:1.25 !important}
  #macroRadarCard .mr-kpi-meta{font-size:10.5px !important;color:#848E9C !important;line-height:1.35 !important}
  #macroRadarCard .mr-intel-banner{background:#0B0E11 !important;border:1px solid #1E2329 !important;border-left:2.5px solid #F0B90B !important;border-radius:8px !important;padding:10px 11px !important;margin-bottom:10px !important}
  #macroRadarCard .mr-intel-signals{display:flex !important;flex-direction:column !important;gap:6px !important}

  /* 3. Binance Square-style Clickable ETF Ticker Pills on 7x24 News Items */
  .dy-mpro-news-tickers{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .dy-mpro-news-ticker{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:4px;border:1px solid rgba(240,185,11,0.32);background:rgba(240,185,11,0.1);color:#F0B90B;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer}
  .dy-mpro-news-ticker:active{background:rgba(240,185,11,0.22)}
}
@media (max-width:360px){
  /* Fix 360px narrow screen: keep Binance 4-column single-row icon grid instead of 2x2 stack */
  .dy-mapp-quickgrid{grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:2px !important;padding:10px 6px !important}
  .dy-mapp-qtile{font-size:10.5px !important;padding:4px 1px !important}
  .dy-mapp-qico{width:34px !important;height:34px !important;font-size:14px !important}
}
@media (min-width:769px){
  .dy-mpro-news-tickers{display:none !important}
}
`;
    document.head.appendChild(st);
  }

  const NEWS_ETF_MAP = {
    '511260': '十年国债ETF', '511360': '短融ETF', '511010': '国债ETF', '518880': '黄金ETF',
    '159985': '豆粕ETF', '513100': '纳指ETF', '513180': '恒生科技ETF',
    '159981': '能源化工ETF', '510300': '沪深300ETF', '159915': '创业板ETF',
    '588000': '科创50ETF', '510880': '红利ETF', '512880': '证券ETF',
    '515000': '科技ETF', '512010': '医药ETF'
  };
  const CODE_KEYS = Object.keys(NEWS_ETF_MAP);

  function enhanceNewsTickers() {
    if (window.innerWidth > 768) return;
    const host = document.getElementById('marketIntelHost');
    if (!host) return;
    host.querySelectorAll('.news-card, .intel-item').forEach((card) => {
      if (card.dataset.tickersMounted) return;
      const txt = card.textContent || '';
      const matched = CODE_KEYS.filter((c) => txt.includes(c) || txt.includes(NEWS_ETF_MAP[c].replace('ETF', '')));
      if (!matched.length) return;
      card.dataset.tickersMounted = '1';
      const wrap = document.createElement('div');
      wrap.className = 'dy-mpro-news-tickers';
      matched.slice(0, 3).forEach((code) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dy-mpro-news-ticker';
        btn.textContent = code + ' ' + NEWS_ETF_MAP[code] + ' ›';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (typeof window.__dyOpenTvTerminal === 'function') window.__dyOpenTvTerminal(code);
        });
        wrap.appendChild(btn);
      });
      card.appendChild(wrap);
    });
  }

  function startNewsEnhancer() {
    enhanceNewsTickers();
    const host = document.getElementById('marketIntelHost');
    if (host && !host.dataset.tickersObs) {
      host.dataset.tickersObs = '1';
      let _newsTimer19 = null; new MutationObserver(() => { clearTimeout(_newsTimer19); _newsTimer19 = setTimeout(enhanceNewsTickers, 60); }).observe(host, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startNewsEnhancer);
  else startNewsEnhancer();
  setTimeout(startNewsEnhancer, 1000);
})();

(function initMobileBinanceHomeCalcPolish_2026121217() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileBinanceHomeCalcPolish_2026121217';
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width:768px){
  /* 1. Home List Card: pure Binance flat list, remove legacy #38bdf8 blue badge & 16px bubble */
  .dy-mapp-list-card{background:#0B0E11 !important;border:0 !important;border-radius:0 !important;border-bottom:6px solid #14181F !important;padding:0 14px !important;box-shadow:none !important;margin:0 !important}
  .dy-mapp-list-row{padding:12px 0 !important;border-bottom:1px solid #181A20 !important;border-radius:0 !important;background:transparent !important}
  .dy-mapp-list-row:last-child{border-bottom:0 !important}
  .dy-mapp-list-row:active{background:#14181F !important}
  .dy-mapp-lr-badge{border-radius:4px !important;padding:2px 7px !important;font-size:10.5px !important;font-weight:700 !important;color:#EAECEF !important;background:#1E2329 !important;border:0 !important}
  .dy-mapp-lr-badge.is-gold{color:#F0B90B !important;background:rgba(240,185,11,0.14) !important}
  .dy-mapp-lr-title{font-size:13px !important;color:#EAECEF !important;font-weight:500 !important}
  .dy-mapp-lr-arrow{color:#5E6673 !important;font-size:16px !important}

  /* 2. Auto-Cabin Workbench: Binance Exchange surfaces for #planSummary, .status-strip & .etf-mcard */
  #planSummary,.plan-summary{background:#14181F !important;border:1px solid #1E2329 !important;border-left:2.5px solid #F0B90B !important;border-radius:8px !important;padding:10px 12px !important;box-shadow:none !important;margin-bottom:10px !important}
  .status-strip{gap:6px !important;margin-bottom:10px !important}
  .strip-pill{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:8px 10px !important;box-shadow:none !important}
  .strip-lbl{font-size:10.5px !important;color:#848E9C !important}
  .strip-val{font-size:12.5px !important;color:#EAECEF !important;font-variant-numeric:tabular-nums !important}
  .etf-mcard{background:#14181F !important;border:1px solid #1E2329 !important;border-radius:8px !important;padding:10px 11px !important;margin-bottom:8px !important;box-shadow:none !important}
  .etf-mcard-top > strong{font-size:13.5px !important;color:#EAECEF !important}
  .etf-mcard .mcell label{font-size:10.5px !important;color:#848E9C !important}
  .etf-mcard .mcell input{height:34px !important;min-height:34px !important;padding:4px 6px !important;font-size:14px !important;font-variant-numeric:tabular-nums !important;border-radius:6px !important;background:#0B0E11 !important;border:1px solid #2B3139 !important;color:#EAECEF !important}
}
`;
    document.head.appendChild(st);
  }
})();

// === Release 2026-12-12.19: Next-Gen Obsidian x Champagne Gold Mobile Surface Elevation (<=768px only) ===
(function initMobileNextGenSurface_2026121219() {
  return; /* Rolled back in 2026-12-12.25 to pre-sandbox (.18) mobile UI */
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (document.getElementById('dyMobileNextGen19Style')) return;
  const st = document.createElement('style');
  st.id = 'dyMobileNextGen19Style';
  st.textContent = `
    @media (max-width: 768px) {
      .dy-mapp-hero, .dy-mpro-hero {
        border-radius: 18px !important;
        border: 1px solid rgba(240, 185, 11, 0.22) !important;
        background: linear-gradient(155deg, #171c26 0%, #101319 64%, #17140d 100%) !important;
      }
      .dy-mapp-list-card, .exec-card, #macroRadarCard, #myPersonalLedger .card {
        border-radius: 14px !important;
        border-color: rgba(255, 255, 255, 0.07) !important;
      }
      .dy-mapp-quickbtn, .dy-mpro-hold-row, .btn-primary, .dy-mpro-copy-code {
        transition: transform 0.14s ease, filter 0.14s ease !important;
      }
      .dy-mapp-quickbtn:active, .btn-primary:active, .dy-mpro-copy-code:active {
        transform: scale(0.97) !important;
      }
      .dy-mpro-hold-px, .dy-mpro-chg-pill, .dy-mapp-hero-val, .kpi-val {
        font-variant-numeric: tabular-nums !important;
      }
    }
  `;
  (document.head || document.documentElement).appendChild(st);
})();

// === Release 2026-12-12.20: Next-Gen Obsidian x Champagne Gold Mobile UI Overhaul (<=768px only) ===
(function initMobileNextGenVisual_2026121220() {
  return; /* Rolled back in 2026-12-12.25 to pre-sandbox (.18) mobile UI */
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileNextGen20Style';
  function mountStyle() {
    let st = document.getElementById(STYLE_ID);
    if (!st) {
      st = document.createElement('style');
      st.id = STYLE_ID;
      st.textContent = `
@media (max-width: 768px) {
  /* 1. Deep Obsidian Base & Ambient Frosted Topbar */
  html, body {
    background: #080A0E !important;
    color: #F3F5F8 !important;
    padding-bottom: calc(74px + env(safe-area-inset-bottom)) !important;
    -webkit-font-smoothing: antialiased !important;
  }
  html body .wrap, html body .container, html body main {
    background: #080A0E !important;
    padding: 0 12px 20px !important;
  }
  html body .topbar {
    background: rgba(8, 10, 14, 0.86) !important;
    backdrop-filter: blur(22px) saturate(160%) !important;
    -webkit-backdrop-filter: blur(22px) saturate(160%) !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
    padding: calc(7px + env(safe-area-inset-top)) 12px 7px !important;
  }
  html body .dy-mapp-title-r69 {
    border-radius: 999px !important;
    padding: 3px 9px !important;
    font-size: 10.5px !important;
    font-weight: 700 !important;
    color: #FCD535 !important;
    background: rgba(240, 185, 11, 0.12) !important;
    border: 1px solid rgba(240, 185, 11, 0.24) !important;
  }
  html body .dy-mapp-top-btn-r74 {
    border-radius: 999px !important;
    padding: 5px 11px !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(255, 255, 255, 0.09) !important;
    color: #EAECEF !important;
    transition: transform 0.15s ease, background 0.15s ease !important;
  }
  html body .dy-mapp-top-btn-r74.is-gold {
    background: linear-gradient(135deg, #FCD535 0%, #F0B90B 100%) !important;
    border-color: rgba(252, 213, 53, 0.5) !important;
    color: #090B0F !important;
    font-weight: 800 !important;
    box-shadow: 0 4px 14px rgba(240, 185, 11, 0.28) !important;
  }

  /* 2. Frosted Pill Segmented Sub-Tabs */
  html body .dy-mapp-seg-r69,
  html body #calcSubViewBar {
    top: calc(46px + env(safe-area-inset-top)) !important;
    margin: 0 -12px 12px !important;
    width: calc(100% + 24px) !important;
    padding: 7px 12px !important;
    gap: 6px !important;
    background: rgba(8, 10, 14, 0.88) !important;
    backdrop-filter: blur(18px) !important;
    -webkit-backdrop-filter: blur(18px) !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
  }
  html body .dy-mapp-seg-btn,
  html body #calcSubViewBar .subview-btn {
    border-radius: 999px !important;
    padding: 7px 6px !important;
    font-size: 12.5px !important;
    color: #8E98A8 !important;
    background: rgba(255, 255, 255, 0.03) !important;
    border: 1px solid transparent !important;
    transition: all 0.18s ease !important;
  }
  html body .dy-mapp-seg-btn.active,
  html body #calcSubViewBar .subview-btn.active {
    background: rgba(240, 185, 11, 0.14) !important;
    border-color: rgba(240, 185, 11, 0.30) !important;
    color: #FCD535 !important;
    font-weight: 700 !important;
  }
  html body .dy-mapp-seg-btn.active::after,
  html body #calcSubViewBar .subview-btn.active::after {
    display: none !important;
  }

  /* 3. Signature Obsidian x Champagne Gold Hero Card */
  html body #dyMobileAppHomeR70.dy-mapp-home-r70,
  html body .dy-mapp-home-r70 {
    margin: 4px 0 14px !important;
    width: 100% !important;
    gap: 12px !important;
    display: flex !important;
    flex-direction: column !important;
  }
  html body .dy-mapp-account-hero {
    position: relative !important;
    overflow: hidden !important;
    padding: 18px 16px 16px !important;
    border-radius: 22px !important;
    background: linear-gradient(155deg, #191E2B 0%, #10131B 58%, #1C160C 100%) !important;
    border: 1px solid rgba(240, 185, 11, 0.26) !important;
    box-shadow: 0 16px 38px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
  }
  html body .dy-mapp-account-hero::before {
    content: '';
    position: absolute;
    top: -48px;
    right: -36px;
    width: 170px;
    height: 170px;
    background: radial-gradient(circle, rgba(240, 185, 11, 0.20) 0%, rgba(240, 185, 11, 0) 70%);
    pointer-events: none;
  }
  html body .dy-mapp-status-row {
    position: relative !important;
    z-index: 1 !important;
    margin-bottom: 12px !important;
  }
  html body .dy-mapp-status-pill {
    border-radius: 999px !important;
    padding: 4px 10px !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    color: #20DF92 !important;
    background: rgba(14, 203, 129, 0.14) !important;
    border: 1px solid rgba(14, 203, 129, 0.28) !important;
  }
  html body .dy-mapp-hero-dot {
    width: 6px !important;
    height: 6px !important;
    border-radius: 999px !important;
    background: #20DF92 !important;
    box-shadow: 0 0 8px rgba(32, 223, 146, 0.85) !important;
  }
  html body .dy-mapp-next-date {
    font-size: 11px !important;
    color: #B4BCC8 !important;
    font-variant-numeric: tabular-nums !important;
  }
  html body .dy-mapp-big-label {
    position: relative !important;
    z-index: 1 !important;
    font-size: 12px !important;
    color: #9BA4B4 !important;
    margin-bottom: 4px !important;
  }
  html body .dy-mapp-big-val {
    position: relative !important;
    z-index: 1 !important;
    font-size: 38px !important;
    line-height: 1.08 !important;
    font-weight: 800 !important;
    letter-spacing: -1.1px !important;
    color: #FF5B6E !important;
    text-shadow: 0 4px 22px rgba(246, 70, 93, 0.26) !important;
    font-variant-numeric: tabular-nums !important;
    margin-bottom: 14px !important;
  }
  html body .dy-mapp-submetrics {
    position: relative !important;
    z-index: 1 !important;
    background: rgba(8, 10, 14, 0.46) !important;
    border: 1px solid rgba(255, 255, 255, 0.07) !important;
    border-radius: 14px !important;
    padding: 11px 12px !important;
    margin-bottom: 14px !important;
  }
  html body .dy-mapp-sm-lbl {
    font-size: 10.5px !important;
    color: #8E98A8 !important;
    margin-bottom: 3px !important;
  }
  html body .dy-mapp-sm-val {
    font-size: 14px !important;
    font-weight: 700 !important;
    color: #F3F5F8 !important;
    font-variant-numeric: tabular-nums !important;
  }
  html body .dy-mapp-sm-val.is-gold { color: #FCD535 !important; }
  html body .dy-mapp-sm-val.is-green { color: #20DF92 !important; }
  html body .dy-mapp-cta-row {
    position: relative !important;
    z-index: 1 !important;
    gap: 10px !important;
  }
  html body .dy-mapp-btn-gold {
    border-radius: 13px !important;
    padding: 12px 14px !important;
    font-size: 13.5px !important;
    font-weight: 800 !important;
    background: linear-gradient(135deg, #FCD535 0%, #F0B90B 55%, #D99B06 100%) !important;
    color: #090B0F !important;
    box-shadow: 0 8px 22px rgba(240, 185, 11, 0.28) !important;
    transition: transform 0.14s ease, filter 0.14s ease !important;
  }
  html body .dy-mapp-btn-ghost {
    border-radius: 13px !important;
    padding: 12px 12px !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    background: rgba(255, 255, 255, 0.06) !important;
    border: 1px solid rgba(255, 255, 255, 0.11) !important;
    color: #F3F5F8 !important;
    transition: transform 0.14s ease, background 0.14s ease !important;
  }
  html body .dy-mapp-btn-gold:active,
  html body .dy-mapp-btn-ghost:active,
  html body .dy-mapp-qtile:active,
  html body .btn-primary:active {
    transform: scale(0.97) !important;
  }

  /* 4. Elevated 4x1 Bento Quick-Action Cards */
  html body .dy-mapp-quickgrid {
    display: grid !important;
    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
    gap: 8px !important;
    padding: 0 !important;
    background: transparent !important;
    border: 0 !important;
  }
  html body .dy-mapp-qtile {
    background: #131720 !important;
    border: 1px solid rgba(255, 255, 255, 0.07) !important;
    border-radius: 16px !important;
    padding: 12px 4px 10px !important;
    gap: 7px !important;
    color: #D5DCE6 !important;
    font-size: 11.5px !important;
    font-weight: 600 !important;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.24) !important;
    transition: transform 0.14s ease, border-color 0.14s ease !important;
  }
  html body .dy-mapp-qico {
    width: 38px !important;
    height: 38px !important;
    border-radius: 12px !important;
    font-size: 16px !important;
    background: rgba(240, 185, 11, 0.13) !important;
    border: 1px solid rgba(240, 185, 11, 0.24) !important;
    color: #FCD535 !important;
  }
  html body .dy-mapp-quickgrid .dy-mapp-qtile:nth-child(2) .dy-mapp-qico {
    background: rgba(56, 189, 248, 0.13) !important;
    border-color: rgba(56, 189, 248, 0.26) !important;
    color: #38BDF8 !important;
  }
  html body .dy-mapp-quickgrid .dy-mapp-qtile:nth-child(3) .dy-mapp-qico {
    background: rgba(14, 203, 129, 0.13) !important;
    border-color: rgba(14, 203, 129, 0.26) !important;
    color: #20DF92 !important;
  }
  html body .dy-mapp-quickgrid .dy-mapp-qtile:nth-child(4) .dy-mapp-qico {
    background: rgba(167, 139, 250, 0.13) !important;
    border-color: rgba(167, 139, 250, 0.26) !important;
    color: #A78BFA !important;
  }

  /* 5. Elevated 3-Column Live Holdings Card */
  html body #dyMobileProHoldings.dy-mpro-holdings,
  html body .dy-mpro-holdings {
    background: #131720 !important;
    border: 1px solid rgba(255, 255, 255, 0.07) !important;
    border-radius: 18px !important;
    padding: 14px 14px 8px !important;
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.30) !important;
  }
  html body .dy-mpro-h-title { font-size: 14px !important; color: #F3F5F8 !important; }
  html body .dy-mpro-h-tag {
    border-radius: 999px !important;
    padding: 2px 8px !important;
    background: rgba(240, 185, 11, 0.14) !important;
    border: 1px solid rgba(240, 185, 11, 0.24) !important;
    color: #FCD535 !important;
  }
  html body .dy-mpro-h-cols {
    border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
    color: #8E98A8 !important;
  }
  html body .dy-mpro-h-row {
    border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
    padding: 12px 2px !important;
    border-radius: 10px !important;
    transition: background 0.14s ease !important;
  }
  html body .dy-mpro-h-row:active { background: rgba(255, 255, 255, 0.04) !important; }
  html body .dy-mpro-bar-track {
    height: 5px !important;
    border-radius: 999px !important;
    background: rgba(255, 255, 255, 0.07) !important;
  }
  html body .dy-mpro-bar-fill {
    border-radius: 999px !important;
    background: linear-gradient(90deg, #F0B90B 0%, #FCD535 100%) !important;
  }
  html body .dy-mpro-w-pill {
    border-radius: 10px !important;
    height: 31px !important;
    font-weight: 800 !important;
    background: rgba(246, 70, 93, 0.16) !important;
    border: 1px solid rgba(246, 70, 93, 0.26) !important;
    color: #FF6B7D !important;
    font-variant-numeric: tabular-nums !important;
  }

  /* 6. Action List Card, Workbench & General Surfaces */
  html body .dy-mapp-list-card {
    background: #131720 !important;
    border: 1px solid rgba(255, 255, 255, 0.07) !important;
    border-radius: 18px !important;
    padding: 2px 14px !important;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.26) !important;
    margin: 0 !important;
  }
  html body .dy-mapp-list-row {
    padding: 13px 0 !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
  }
  html body .dy-mapp-lr-badge {
    border-radius: 999px !important;
    padding: 3px 8px !important;
    background: rgba(255, 255, 255, 0.07) !important;
    color: #D5DCE6 !important;
  }
  html body .dy-mapp-lr-badge.is-gold {
    background: rgba(240, 185, 11, 0.14) !important;
    color: #FCD535 !important;
    border: 1px solid rgba(240, 185, 11, 0.22) !important;
  }
  html body .card,
  html body .exec-card,
  html body #macroRadarCard {
    border-radius: 16px !important;
    background: #131720 !important;
    border: 1px solid rgba(255, 255, 255, 0.07) !important;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.25) !important;
    padding: 14px !important;
    margin-bottom: 12px !important;
  }
  html body #planSummary,
  html body .plan-summary,
  html body .strip-pill,
  html body .etf-mcard,
  html body .calendar-banner {
    background: #131720 !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 14px !important;
  }
  html body #planSummary,
  html body .plan-summary {
    border-left: 3px solid #F0B90B !important;
  }
  html body .dy-tv-wrap {
    border-radius: 16px !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    width: 100% !important;
    overflow: hidden !important;
    background: #0D1017 !important;
  }

  /* 7. Frosted-Glass Full-Width Bottom Dock (Preserves flex:1 1 0 for 5-tab & 6-tab admin modes) */
  html body .mobile-nav,
  html body #mobileNav {
    display: flex !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100% !important;
    border-radius: 0 !important;
    background: rgba(10, 12, 17, 0.88) !important;
    backdrop-filter: blur(24px) saturate(180%) !important;
    -webkit-backdrop-filter: blur(24px) saturate(180%) !important;
    border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom)) !important;
    gap: 2px !important;
  }
  html body .mobile-nav .mnav-btn,
  html body #mobileNav .mnav-btn {
    flex: 1 1 0 !important;
    min-width: 0 !important;
    min-height: 46px !important;
    border-radius: 12px !important;
    color: #8E98A8 !important;
    transition: background 0.16s ease, color 0.16s ease !important;
  }
  html body .mobile-nav .mnav-btn.active,
  html body #mobileNav .mnav-btn.active {
    background: rgba(240, 185, 11, 0.12) !important;
    color: #FCD535 !important;
    font-weight: 700 !important;
  }
}
`;
    }
    (document.head || document.documentElement).appendChild(st);
  }
  mountStyle();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountStyle);
  }
  setTimeout(mountStyle, 150);
})();

// === Release 2026-12-12.21: 1:1 Next-Gen Obsidian x Champagne Gold Mobile Home (<=768px only) ===
(function initMobileNextGenHome1to1_2026121221() {
  return; /* Rolled back in 2026-12-12.25 to pre-sandbox (.18) mobile UI */
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileNextGen21HomeStyle';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width: 768px) {
  /* Hide legacy home blocks inside #dyMobileAppHomeR70 when 1:1 Next-Gen shell is mounted */
  #dyMobileAppHomeR70.dy-ng21-active > .dy-mapp-account-hero,
  #dyMobileAppHomeR70.dy-ng21-active > .dy-mapp-quickgrid,
  #dyMobileAppHomeR70.dy-ng21-active > #dyMobileProHoldings,
  #dyMobileAppHomeR70.dy-ng21-active > .dy-mapp-list-card {
    display: none !important;
  }

  /* Compact Next-Gen Topbar polish (preserves original assets/icon.svg) */
  html body .brand-logo { width: 32px !important; height: 32px !important; flex: 0 0 32px !important; }
  html body .brand-copy h1 { font-size: 15px !important; font-weight: 800 !important; color: #FFFFFF !important; line-height: 1.15 !important; }
  html body .dy-ng21-sub { display: block; font-size: 10px; color: #9BA3B0; font-weight: 500; margin-top: 1px; letter-spacing: 0.1px; }

  /* Root Wrapper */
  .dy-ng21-root { display: flex; flex-direction: column; gap: 12px; width: 100%; }
  .dy-ng21-num { font-variant-numeric: tabular-nums; }

  /* Hero Card — exact Obsidian x Champagne Gold surface */
  .dy-ng21-hero {
    position: relative;
    overflow: hidden;
    border-radius: 20px;
    padding: 16px;
    background: linear-gradient(155deg, #191E2A 0%, #11141C 62%, #1A150D 100%);
    border: 1px solid rgba(240, 185, 11, 0.24);
    box-shadow: 0 16px 38px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .dy-ng21-hero::before {
    content: '';
    position: absolute;
    top: -42px;
    right: -30px;
    width: 170px;
    height: 170px;
    background: radial-gradient(circle, rgba(240, 185, 11, 0.18) 0%, rgba(240, 185, 11, 0) 70%);
    pointer-events: none;
  }
  .dy-ng21-hero-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; position: relative; z-index: 1; }
  .dy-ng21-hero-lbl { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: #9BA3B0; }
  .dy-ng21-eye {
    display: inline-flex; align-items: center; justify-content: center;
    width: 24px; height: 24px; border-radius: 7px; border: 0;
    background: transparent; color: #9BA3B0; cursor: pointer; padding: 0;
  }
  .dy-ng21-eye:active { background: rgba(255,255,255,0.08); }
  .dy-ng21-pill-gold {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
    color: #FCD535; background: rgba(240, 185, 11, 0.14); border: 1px solid rgba(240, 185, 11, 0.28);
    white-space: nowrap;
  }

  .dy-ng21-asset-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 8px; position: relative; z-index: 1; }
  .dy-ng21-asset-val { font-size: 30px; font-weight: 800; letter-spacing: -0.9px; color: #FFFFFF; line-height: 1.1; }
  .dy-ng21-asset-pct { font-size: 13px; font-weight: 700; }
  .dy-ng21-asset-pct.is-up { color: #F6465D; }
  .dy-ng21-asset-pct.is-dn { color: #0ECB81; }

  /* 3-Column 6Y Proof Strip */
  .dy-ng21-kpis {
    position: relative; z-index: 1;
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px; margin-top: 12px; padding: 10px 8px;
    border-radius: 13px; background: rgba(0, 0, 0, 0.34); border: 1px solid rgba(255, 255, 255, 0.06);
    text-align: center;
  }
  .dy-ng21-kpi-mid { border-left: 1px solid rgba(255,255,255,0.07); border-right: 1px solid rgba(255,255,255,0.07); }
  .dy-ng21-kpi-l { font-size: 10px; color: #9BA3B0; }
  .dy-ng21-kpi-v { font-size: 13.5px; font-weight: 800; color: #FFFFFF; margin-top: 3px; }
  .dy-ng21-kpi-v.is-gold { color: #FCD535; }
  .dy-ng21-kpi-v.is-green { color: #0ECB81; }

  /* Sparkline Area Chart */
  .dy-ng21-spark { position: relative; z-index: 1; margin-top: 12px; height: 84px; width: 100%; }
  .dy-ng21-spark svg { width: 100%; height: 100%; display: block; overflow: visible; }

  /* Dual Primary CTAs */
  .dy-ng21-ctas { position: relative; z-index: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 12px; }
  .dy-ng21-btn-gold {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    height: 40px; border-radius: 12px; border: 0; cursor: pointer;
    background: linear-gradient(135deg, #FCD535 0%, #F0B90B 60%, #D99B06 100%);
    color: #0B0E11; font-size: 12.5px; font-weight: 800;
    box-shadow: 0 6px 18px rgba(240, 185, 11, 0.25);
    transition: transform 0.14s ease;
  }
  .dy-ng21-btn-ghost {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    height: 40px; border-radius: 12px; cursor: pointer;
    background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.10);
    color: #F3F5F8; font-size: 12.5px; font-weight: 700;
    transition: transform 0.14s ease;
  }
  .dy-ng21-btn-gold:active, .dy-ng21-btn-ghost:active, .dy-ng21-qcard:active { transform: scale(0.97); }

  /* 4x1 Bento Quick Action Matrix */
  .dy-ng21-qgrid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .dy-ng21-qcard {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px;
    padding: 11px 4px; border-radius: 15px; cursor: pointer;
    background: #141820; border: 1px solid rgba(255, 255, 255, 0.07);
    color: #FFFFFF; font-size: 11px; font-weight: 600;
    transition: transform 0.14s ease, border-color 0.14s ease;
  }
  .dy-ng21-qico {
    width: 34px; height: 34px; border-radius: 11px;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .dy-ng21-qico.is-gold { background: rgba(240, 185, 11, 0.12); color: #FCD535; }
  .dy-ng21-qico.is-red { background: rgba(246, 70, 93, 0.12); color: #F6465D; }
  .dy-ng21-qico.is-green { background: rgba(14, 203, 129, 0.12); color: #0ECB81; }
  .dy-ng21-qico.is-white { background: rgba(255, 255, 255, 0.10); color: #FFFFFF; }

  /* Active Holdings Section */
  .dy-ng21-sec-head { display: flex; align-items: center; justify-content: space-between; padding: 2px 2px 0; }
  .dy-ng21-sec-title { font-size: 13px; font-weight: 800; color: #FFFFFF; }
  .dy-ng21-sec-hint { font-size: 10.5px; color: #9BA3B0; }
  .dy-ng21-hlist { display: flex; flex-direction: column; gap: 8px; }
  .dy-ng21-hwrap {
    position: relative; overflow: hidden; border-radius: 14px;
    background: #141820; border: 1px solid rgba(255, 255, 255, 0.07);
  }
  .dy-ng21-hrow {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 11px 12px; cursor: pointer; background: #141820;
    transition: transform 0.2s ease; position: relative; z-index: 2;
  }
  .dy-ng21-hwrap.is-swiped .dy-ng21-hrow { transform: translateX(-112px); }
  .dy-ng21-hleft { min-width: 0; flex: 1; }
  .dy-ng21-hname-line { display: flex; align-items: center; gap: 6px; }
  .dy-ng21-hname { font-size: 13.5px; font-weight: 800; color: #FFFFFF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dy-ng21-hcode { font-size: 10.5px; color: #6B7484; }
  .dy-ng21-hsub { font-size: 10.5px; color: #9BA3B0; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dy-ng21-hmid { text-align: right; flex-shrink: 0; }
  .dy-ng21-hpx { font-size: 13.5px; font-weight: 800; color: #FFFFFF; }
  .dy-ng21-hcost { font-size: 10.5px; color: #9BA3B0; margin-top: 2px; }
  .dy-ng21-hright { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .dy-ng21-hpill {
    min-width: 58px; text-align: center; padding: 5px 7px; border-radius: 8px;
    font-size: 11.5px; font-weight: 800;
  }
  .dy-ng21-hpill.is-up { background: rgba(246, 70, 93, 0.16); color: #F6465D; }
  .dy-ng21-hpill.is-dn { background: rgba(14, 203, 129, 0.16); color: #0ECB81; }
  .dy-ng21-hmore {
    width: 24px; height: 24px; border-radius: 7px; border: 0;
    background: rgba(255, 255, 255, 0.05); color: #9BA3B0;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0;
  }
  .dy-ng21-hactions {
    position: absolute; top: 0; right: 0; bottom: 0; width: 112px;
    display: flex; z-index: 1;
  }
  .dy-ng21-hact-k { flex: 1; border: 0; background: #F0B90B; color: #0B0E11; font-size: 11.5px; font-weight: 800; cursor: pointer; }
  .dy-ng21-hact-c { flex: 1; border: 0; background: #2B3139; color: #FFFFFF; font-size: 11.5px; font-weight: 700; cursor: pointer; }

  /* Mode A Friday Discipline Strip */
  .dy-ng21-fri {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 12px 13px; border-radius: 15px;
    background: #141820; border: 1px solid rgba(240, 185, 11, 0.22);
  }
  .dy-ng21-fri-t { font-size: 11.5px; font-weight: 800; color: #FCD535; }
  .dy-ng21-fri-d { font-size: 10.5px; color: #9BA3B0; margin-top: 2px; line-height: 1.35; }
  .dy-ng21-fri-btn {
    padding: 7px 11px; border-radius: 9px; border: 1px solid rgba(255,255,255,0.08);
    background: rgba(255,255,255,0.06); color: #FFFFFF; font-size: 11px; font-weight: 700;
    white-space: nowrap; cursor: pointer; flex-shrink: 0;
  }

  /* Privacy Mask Blur */
  body.dy-mpro-masked .dy-ng21-maskable { filter: blur(7px) !important; user-select: none !important; }
}
`;
    (document.head || document.documentElement).appendChild(st);
  }

  const ETF_MAP = {
    '511260': '十年国债ETF', '511360': '短融ETF', '511010': '国债ETF', '159985': '豆粕ETF', '518880': '黄金ETF',
    '510300': '沪深300ETF', '159915': '创业板ETF', '588000': '科创50ETF', '510880': '红利ETF',
    '513100': '纳指ETF', '513180': '恒生科技ETF', '159981': '能源化工ETF', '512010': '医药ETF',
    '512880': '证券ETF', '515000': '科技ETF'
  };

  function fmtMoney(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '¥—';
    return '¥' + n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtPct(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '—';
    return (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
  }

  function computeLedgerHoldings(ledger) {
    const initCap = Number(ledger && ledger.initialCapital) || 100000;
    let cash = initCap;
    const pos = {};
    const events = Array.isArray(ledger && ledger.events) ? ledger.events : [];
    for (const ev of events) {
      const code = String(ev.code || '').trim();
      const sh = Number(ev.shares) || 0;
      const px = Number(ev.price) || 0;
      const fee = Number(ev.fee) || 0;
      if (!code || sh <= 0 || px <= 0) continue;
      if (!pos[code]) pos[code] = { code, name: ev.name || ETF_MAP[code] || ('ETF ' + code), shares: 0, costSum: 0, last: px };
      const p = pos[code];
      p.last = px;
      if (ev.type === 'BUY') {
        p.shares += sh;
        p.costSum += sh * px + fee;
        cash -= (sh * px + fee);
      } else if (ev.type === 'SELL') {
        const avg = p.shares > 0 ? p.costSum / p.shares : px;
        const sold = Math.min(sh, p.shares);
        p.shares -= sold;
        p.costSum = Math.max(0, p.costSum - sold * avg);
        cash += (sh * px - fee);
      }
    }
    const list = Object.values(pos).filter(p => p.shares > 0).map(p => {
      const avgCost = p.shares > 0 ? p.costSum / p.shares : p.last;
      const mktVal = p.shares * p.last;
      const chg = avgCost > 0 ? ((p.last - avgCost) / avgCost) * 100 : 0;
      return { ...p, avgCost, mktVal, chg };
    }).sort((a, b) => b.mktVal - a.mktVal);
    const stockVal = list.reduce((acc, h) => acc + h.mktVal, 0);
    const total = cash + stockVal;
    const totalPct = initCap > 0 ? ((total - initCap) / initCap) * 100 : 0;
    const posRatio = total > 0 ? Math.round((stockVal / total) * 100) : 0;
    return { initCap, cash, stockVal, total, totalPct, posRatio, holdings: list };
  }

  function buildSparkSvg() {
    return `<svg viewBox="0 0 320 84" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="dyNg21SparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F0B90B" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#F0B90B" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      <path d="M0,74 C36,72 68,70 104,64 C144,57 178,48 214,35 C252,22 286,12 320,4 L320,84 L0,84 Z" fill="url(#dyNg21SparkFill)"/>
      <path d="M0,74 C36,72 68,70 104,64 C144,57 178,48 214,35 C252,22 286,12 320,4" fill="none" stroke="#FCD535" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
  }

  function enhanceTopbarSubtitle() {
    if (window.innerWidth > 768) return;
    const copy = document.querySelector('.topbar .brand-copy');
    if (copy && !copy.querySelector('.dy-ng21-sub')) {
      const sub = document.createElement('span');
      sub.className = 'dy-ng21-sub';
      sub.textContent = `${getFlagshipName()} · 纯机构慢档`;
      copy.appendChild(sub);
    }
  }

  let _lastTopCode = '159985';

  async function mountNextGenHome() {
    if (window.innerWidth > 768) return;
    injectStyle();
    enhanceTopbarSubtitle();

    const home = document.getElementById('dyMobileAppHomeR70');
    if (!home) return;
    home.classList.add('dy-ng21-active');

    let root = document.getElementById('dyNextGen21Home');
    if (!root) {
      root = document.createElement('div');
      root.id = 'dyNextGen21Home';
      root.className = 'dy-ng21-root';
      home.prepend(root);
    }

    const apiBase = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd';
    let pf = { total: 100000, totalPct: 0, posRatio: 87, holdings: [] };
    let regimeBadge = '稳健防御 · 仓位 87%';
    let ret6y = '+128.51%';
    let cagr6y = '+15.51%';
    let dd6y = '9.55%';

    try {
      const [ledRes, stRes] = await Promise.all([
        requestPublicLedgerCached(apiBase).catch(() => null),
        Promise.resolve(new Response('{}', {status: 403})).then(r => r.json()).catch(() => null)
      ]);
      if (ledRes && ledRes.ok && ledRes.ledger) {
        pf = computeLedgerHoldings(ledRes.ledger);
      }
      const st = stRes && stRes.state;
      if (st) {
        const regUp = String(st.regime || '').toUpperCase();
        const rName = (regUp.includes('CRASH') || regUp.includes('BEAR')) ? '稳健防御' : (regUp.includes('BULL') ? '强牛进攻' : '活引擎轮动');
        regimeBadge = rName + ' · 仓位 ' + pf.posRatio + '%';
        if (Number(st.equity_6y) > 100000) {
          const pct6 = ((Number(st.equity_6y) - 100000) / 100000) * 100;
          ret6y = '+' + pct6.toFixed(2) + '%';
        }
        if (pf.holdings.length === 0 && st.weights) {
          pf.holdings = Object.entries(st.weights)
            .filter(([, w]) => Number(w) > 0.001)
            .sort((a, b) => Number(b[1]) - Number(a[1]))
            .map(([code, w]) => ({
              code, name: ETF_MAP[code] || ('ETF ' + code),
              shares: 0, avgCost: 0, last: 0, mktVal: pf.total * Number(w), chg: Number(w) * 100, isWeightFallback: true
            }));
        }
      }
    } catch (_) {}

    if (pf.holdings.length > 0) _lastTopCode = pf.holdings[0].code;

    const rowsHtml = pf.holdings.map(h => {
      const isUp = h.chg >= 0;
      const subText = h.isWeightFallback
        ? '目标权重 ' + h.chg.toFixed(1) + '% · 预计 ' + fmtMoney(h.mktVal)
        : h.shares.toLocaleString('zh-CN') + ' 股 · 市值 ' + fmtMoney(h.mktVal);
      const pxHtml = h.isWeightFallback
        ? '<div class="dy-ng21-hpx dy-ng21-num">' + h.chg.toFixed(1) + '%</div><div class="dy-ng21-hcost">目标仓位</div>'
        : '<div class="dy-ng21-hpx dy-ng21-num">' + h.last.toFixed(3) + '</div><div class="dy-ng21-hcost dy-ng21-num">成本 ' + h.avgCost.toFixed(3) + '</div>';
      const pillText = h.isWeightFallback ? '持有中' : fmtPct(h.chg);
      return `<div class="dy-ng21-hwrap" data-ng21-wrap="${h.code}">
        <div class="dy-ng21-hrow" data-ng21-open="${h.code}">
          <div class="dy-ng21-hleft">
            <div class="dy-ng21-hname-line">
              <span class="dy-ng21-hname">${h.name}</span>
              <span class="dy-ng21-hcode dy-ng21-num">${h.code}</span>
            </div>
            <div class="dy-ng21-hsub dy-ng21-num dy-ng21-maskable">${subText}</div>
          </div>
          <div class="dy-ng21-hmid">${pxHtml}</div>
          <div class="dy-ng21-hright">
            <span class="dy-ng21-hpill dy-ng21-num ${isUp ? 'is-up' : 'is-dn'}">${pillText}</span>
            <button type="button" class="dy-ng21-hmore" data-ng21-swipe="${h.code}" aria-label="快捷操作">⋮</button>
          </div>
        </div>
        <div class="dy-ng21-hactions">
          <button type="button" class="dy-ng21-hact-k" data-ng21-kline="${h.code}">K线</button>
          <button type="button" class="dy-ng21-hact-c" data-ng21-copy="${h.code}">复制</button>
        </div>
      </div>`;
    }).join('');

    root.innerHTML = `
      <section class="dy-ng21-hero">
        <div class="dy-ng21-hero-top">
          <div class="dy-ng21-hero-lbl">
            <span>实盘组合总资产 (CNY)</span>
            <button type="button" class="dy-ng21-eye" data-ng21-eye aria-label="切换隐私显示">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
          <span class="dy-ng21-pill-gold">${regimeBadge}</span>
        </div>

        <div class="dy-ng21-asset-row">
          <div class="dy-ng21-asset-val dy-ng21-num dy-ng21-maskable">${fmtMoney(pf.total)}</div>
          <span class="dy-ng21-asset-pct dy-ng21-num ${pf.totalPct >= 0 ? 'is-up' : 'is-dn'}">${fmtPct(pf.totalPct)}</span>
        </div>

        <div class="dy-ng21-kpis">
          <div>
            <div class="dy-ng21-kpi-l">6年累计收益</div>
            <div class="dy-ng21-kpi-v is-gold dy-ng21-num">${ret6y}</div>
          </div>
          <div class="dy-ng21-kpi-mid">
            <div class="dy-ng21-kpi-l">复合年化</div>
            <div class="dy-ng21-kpi-v dy-ng21-num">${cagr6y}</div>
          </div>
          <div>
            <div class="dy-ng21-kpi-l">最大回撤</div>
            <div class="dy-ng21-kpi-v is-green dy-ng21-num">${dd6y}</div>
          </div>
        </div>

        <div class="dy-ng21-spark">${buildSparkSvg()}</div>

        <div class="dy-ng21-ctas">
          <button type="button" class="dy-ng21-btn-gold" data-ng21-go="ledger">进入我的自动账本 →</button>
          <button type="button" class="dy-ng21-btn-ghost" data-ng21-go="kline">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FCD535" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5v4"/><rect width="4" height="6" x="7" y="9" rx="1"/><path d="M9 15v2"/><path d="M17 3v2"/><rect width="4" height="8" x="15" y="5" rx="1"/><path d="M17 13v3"/></svg>
            <span>VIP K 线终端</span>
          </button>
        </div>
      </section>

      <section class="dy-ng21-qgrid">
        <button type="button" class="dy-ng21-qcard" data-ng21-qa="calc">
          <span class="dy-ng21-qico is-gold"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="11" y2="11"/><line x1="12" x2="12" y1="11" y2="11"/><line x1="16" x2="16" y1="11" y2="11"/><line x1="8" x2="8" y1="15" y2="15"/><line x1="12" x2="12" y1="15" y2="15"/><line x1="16" x2="16" y1="15" y2="15"/></svg></span>
          <span>算股下单</span>
        </button>
        <button type="button" class="dy-ng21-qcard" data-ng21-qa="kline">
          <span class="dy-ng21-qico is-red"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5v4"/><rect width="4" height="6" x="7" y="9" rx="1"/><path d="M9 15v2"/><path d="M17 3v2"/><rect width="4" height="8" x="15" y="5" rx="1"/><path d="M17 13v3"/></svg></span>
          <span>K线终端</span>
        </button>
        <button type="button" class="dy-ng21-qcard" data-ng21-qa="friday">
          <span class="dy-ng21-qico is-green"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg></span>
          <span>周五清单</span>
        </button>
        <button type="button" class="dy-ng21-qcard" data-ng21-qa="radar">
          <span class="dy-ng21-qico is-white"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></svg></span>
          <span>宏观雷达</span>
        </button>
      </section>

      <section>
        <div class="dy-ng21-sec-head">
          <div class="dy-ng21-sec-title">当前活跃持仓</div>
          <div class="dy-ng21-sec-hint">点行看 K 线 · 点 ⋮ 快捷操作</div>
        </div>
        <div class="dy-ng21-hlist" style="margin-top:8px;">${rowsHtml}</div>
      </section>

      <section class="dy-ng21-fri">
        <div>
          <div class="dy-ng21-fri-t">Mode A 周五收盘执行铁律</div>
          <div class="dy-ng21-fri-d">14:55 实时信号 → 14:57 集合竞价 → 15:05 同步 · 周一不补</div>
        </div>
        <button type="button" class="dy-ng21-fri-btn" data-ng21-qa="friday">核对</button>
      </section>
    `;

    if (!root.dataset.ng21Bound) {
      root.dataset.ng21Bound = '1';
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-ng21-eye]')) {
          document.body.classList.toggle('dy-mpro-masked');
          return;
        }
        const swBtn = e.target.closest('[data-ng21-swipe]');
        if (swBtn) {
          e.stopPropagation();
          const code = swBtn.getAttribute('data-ng21-swipe');
          const wrap = root.querySelector('[data-ng21-wrap="' + code + '"]');
          root.querySelectorAll('.dy-ng21-hwrap.is-swiped').forEach(el => { if (el !== wrap) el.classList.remove('is-swiped'); });
          if (wrap) wrap.classList.toggle('is-swiped');
          return;
        }
        const kAct = e.target.closest('[data-ng21-kline]');
        if (kAct) {
          e.stopPropagation();
          const code = kAct.getAttribute('data-ng21-kline');
          if (typeof window.__dyOpenTvTerminal === 'function') window.__dyOpenTvTerminal(code);
          else if (typeof window.switchTab === 'function') window.switchTab('calc');
          return;
        }
        const cAct = e.target.closest('[data-ng21-copy]');
        if (cAct) {
          e.stopPropagation();
          const code = cAct.getAttribute('data-ng21-copy');
          try { navigator.clipboard.writeText(code); } catch (_) {}
          cAct.textContent = '已复制';
          setTimeout(() => { cAct.textContent = '复制'; }, 1200);
          return;
        }
        const openRow = e.target.closest('[data-ng21-open]');
        if (openRow) {
          const code = openRow.getAttribute('data-ng21-open');
          const swiped = root.querySelector('.dy-ng21-hwrap.is-swiped');
          if (swiped) { swiped.classList.remove('is-swiped'); return; }
          if (typeof window.__dyOpenTvTerminal === 'function') window.__dyOpenTvTerminal(code);
          else if (typeof window.switchTab === 'function') window.switchTab('calc');
          return;
        }
        const go = e.target.closest('[data-ng21-go]');
        if (go) {
          const dest = go.getAttribute('data-ng21-go');
          if (dest === 'ledger') {
            if (typeof window.openPersonalLedger === 'function') window.openPersonalLedger();
            else if (typeof window.switchTab === 'function') window.switchTab('calc');
          } else if (dest === 'kline') {
            if (typeof window.__dyOpenTvTerminal === 'function') window.__dyOpenTvTerminal(_lastTopCode);
            else if (typeof window.switchTab === 'function') window.switchTab('calc');
          }
          return;
        }
        const qa = e.target.closest('[data-ng21-qa]');
        if (qa) {
          const act = qa.getAttribute('data-ng21-qa');
          if (act === 'calc' || act === 'friday') {
            if (typeof window.switchTab === 'function') window.switchTab('calc');
          } else if (act === 'kline') {
            if (typeof window.__dyOpenTvTerminal === 'function') window.__dyOpenTvTerminal(_lastTopCode);
            else if (typeof window.switchTab === 'function') window.switchTab('calc');
          } else if (act === 'radar') {
            const seg = document.querySelector('.dy-mapp-seg-r69[data-seg="overview"] [data-seg-val="radar"]');
            if (seg) seg.click();
            else if (typeof window.switchTab === 'function') window.switchTab('news');
          }
        }
      });
    }
  }

  function boot() {
    /* 2026-12-12.23: rolled back .21/.22 mobile overlays cleanly */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

// === Release 2026-12-12.22: Full 1:1 Next-Gen Mobile App Shell (Exact Approved Sandbox Port, <=768px only) ===
(function initMobileFullSandboxApp_2026121222() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const STYLE_ID = 'dyMobileFullApp22Style';
  const ROOT_ID = 'dyNextGenMobileApp22';

  const ETF_POOL = [
    { code: '159985', name: '豆粕ETF', cat: '商品避险' },
    { code: '511260', name: '十年国债ETF', cat: '利率债避险' },
    { code: '518880', name: '黄金ETF', cat: '贵金属避险' },
    { code: '511360', name: '短融ETF', cat: '现金避险' },
    { code: '511010', name: '国债ETF', cat: '利率债' },
    { code: '513100', name: '纳指ETF', cat: '海外成长' },
    { code: '513180', name: '恒生科技ETF', cat: '港股科技' },
    { code: '159915', name: '创业板ETF', cat: 'A股成长' },
    { code: '588000', name: '科创50ETF', cat: '硬科技' },
    { code: '510300', name: '沪深300ETF', cat: '核心宽基' },
    { code: '510880', name: '红利ETF', cat: '高股息' },
    { code: '159981', name: '能源化工ETF', cat: '大宗周期' },
    { code: '512010', name: '医药ETF', cat: '医药消费' },
    { code: '512880', name: '证券ETF', cat: '券商弹力' },
    { code: '515000', name: '科技ETF', cat: '科技龙头' }
  ];
  const ETF_MAP = Object.fromEntries(ETF_POOL.map(e => [e.code, e.name]));

  const ICON_SVG = {
    logo: '<svg width="32" height="32" viewBox="0 0 64 64" role="img" aria-label="鼎盈决策系统"><defs><linearGradient id="dyBg22" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#171d2b"/><stop offset="100%" stop-color="#090c12"/></linearGradient><linearGradient id="dyGold22" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#a87e22"/><stop offset="52%" stop-color="#e5c158"/><stop offset="100%" stop-color="#faecc4"/></linearGradient><linearGradient id="dyArea22" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e5c158" stop-opacity="0.28"/><stop offset="100%" stop-color="#e5c158" stop-opacity="0"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="15" fill="url(#dyBg22)" stroke="url(#dyGold22)" stroke-width="2.2"/><path d="M14 45 L24 37 L32 41 L48 21 L48 48 L14 48 Z" fill="url(#dyArea22)"/><path d="M14 44 L24 36 L32 40 L48 20" fill="none" stroke="url(#dyGold22)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M40.5 20 H48.5 V28" fill="none" stroke="#faecc4" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="44" r="2.2" fill="#e5c158"/></svg>',
    refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
    eye: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>',
    calc: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="11" y2="11"/><line x1="12" x2="12" y1="11" y2="11"/><line x1="16" x2="16" y1="11" y2="11"/><line x1="8" x2="8" y1="15" y2="15"/><line x1="12" x2="12" y1="15" y2="15"/><line x1="16" x2="16" y1="15" y2="15"/></svg>',
    candle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5v4"/><rect width="4" height="6" x="7" y="9" rx="1"/><path d="M9 15v2"/><path d="M17 3v2"/><rect width="4" height="8" x="15" y="5" rx="1"/><path d="M17 13v3"/></svg>',
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>',
    radar: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></svg>',
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>',
    cpu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/></svg>',
    line: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>',
    activity: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>'
  };

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
/* Desktop (>768px): completely hidden, zero impact on desktop UI */
#${ROOT_ID} { display: none; }

@media (max-width: 768px) {
  /* Hide legacy chrome when Next-Gen full mobile app shell is active */
  body.dy-ng22-on > .topbar,
  body.dy-ng22-on > .wrap,
  body.dy-ng22-on > .container,
  body.dy-ng22-on > main,
  body.dy-ng22-on > .mobile-nav,
  body.dy-ng22-on > #mobileNav,
  body.dy-ng22-on > .dy-mpro-calc-dock {
    display: none !important;
  }
  body.dy-ng22-on {
    background: #0B0E11 !important;
    color: #EAECEF !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow-x: hidden !important;
  }
  body.dy-ng22-on #${ROOT_ID} {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    width: 100%;
    background: #0B0E11;
    color: #EAECEF;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "SF Pro Display", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .ng22-num { font-variant-numeric: tabular-nums; }

  /* Sticky Top Bar (1:1 match to screenshot) */
  .ng22-topbar {
    position: sticky; top: 0; z-index: 60;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: calc(8px + env(safe-area-inset-top)) 14px 9px;
    background: rgba(11, 14, 17, 0.94);
    backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .ng22-brand { display: flex; align-items: center; gap: 9px; min-width: 0; }
  .ng22-brand-name-row { display: flex; align-items: center; gap: 6px; }
  .ng22-brand-title { font-size: 14px; font-weight: 800; color: #FFFFFF; line-height: 1.15; }
  .ng22-role-badge {
    padding: 1.5px 6px; border-radius: 5px; font-size: 9.5px; font-weight: 800;
    background: rgba(240, 185, 11, 0.16); color: #FCD535;
  }
  .ng22-brand-sub { font-size: 10.5px; color: #9BA3B0; margin-top: 2px; line-height: 1.1; }
  .ng22-top-actions { display: flex; align-items: center; gap: 7px; flex-shrink: 0; }
  .ng22-friday-pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 5px 10px; border-radius: 999px; cursor: pointer;
    background: rgba(240, 185, 11, 0.12); border: 1px solid rgba(240, 185, 11, 0.34);
    color: #FCD535; font-size: 11px; font-weight: 700;
  }
  .ng22-pulse-dot { width: 6px; height: 6px; border-radius: 999px; background: #F0B90B; }
  .ng22-icon-btn {
    width: 30px; height: 30px; border-radius: 999px; border: 0; cursor: pointer;
    background: rgba(255, 255, 255, 0.06); color: #9BA3B0;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .ng22-icon-btn:active { background: rgba(255, 255, 255, 0.12); color: #FFFFFF; }
  @keyframes ng22Spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .ng22-spinning svg { animation: ng22Spin 0.65s linear infinite; }

  /* Scroll Body */
  .ng22-body {
    flex: 1;
    padding: 12px 14px calc(86px + env(safe-area-inset-bottom));
    display: flex; flex-direction: column; gap: 12px;
  }
  .ng22-body.has-dock {
    padding-bottom: calc(144px + env(safe-area-inset-bottom));
  }

  /* Hero Card (1:1 match to screenshot) */
  .ng22-hero {
    position: relative; overflow: hidden; border-radius: 20px; padding: 16px;
    background: linear-gradient(155deg, #181D29 0%, #10131A 60%, #1A150D 100%);
    border: 1px solid rgba(240, 185, 11, 0.24);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .ng22-hero::before {
    content: ''; position: absolute; top: -44px; right: -30px; width: 175px; height: 175px;
    background: radial-gradient(circle, rgba(240, 185, 11, 0.19) 0%, rgba(240, 185, 11, 0) 70%);
    pointer-events: none;
  }
  .ng22-hero-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; position: relative; z-index: 1; }
  .ng22-hero-lbl { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: #9BA3B0; }
  .ng22-eye { width: 24px; height: 24px; border: 0; border-radius: 6px; background: transparent; color: #9BA3B0; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
  .ng22-pill-gold {
    padding: 3.5px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
    color: #FCD535; background: rgba(240, 185, 11, 0.14); border: 1px solid rgba(240, 185, 11, 0.28);
    white-space: nowrap;
  }
  .ng22-asset-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 8px; position: relative; z-index: 1; }
  .ng22-asset-val { font-size: 30px; font-weight: 800; letter-spacing: -0.9px; color: #FFFFFF; line-height: 1.1; }
  .ng22-asset-pct { font-size: 13px; font-weight: 700; }
  .ng22-up { color: #F6465D; }
  .ng22-dn { color: #0ECB81; }

  .ng22-kpis {
    position: relative; z-index: 1;
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px; margin-top: 12px; padding: 10px 8px; border-radius: 13px;
    background: rgba(0, 0, 0, 0.34); border: 1px solid rgba(255, 255, 255, 0.06); text-align: center;
  }
  .ng22-kpi-mid { border-left: 1px solid rgba(255,255,255,0.07); border-right: 1px solid rgba(255,255,255,0.07); }
  .ng22-kpi-l { font-size: 10px; color: #9BA3B0; }
  .ng22-kpi-v { font-size: 13.5px; font-weight: 800; color: #FFFFFF; margin-top: 3px; }
  .ng22-kpi-v.is-gold { color: #FCD535; }
  .ng22-kpi-v.is-green { color: #0ECB81; }

  .ng22-spark { position: relative; z-index: 1; margin-top: 12px; height: 84px; width: 100%; }
  .ng22-spark svg { width: 100%; height: 100%; display: block; overflow: visible; }

  .ng22-ctas { position: relative; z-index: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 12px; }
  .ng22-btn-gold {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    height: 40px; border-radius: 12px; border: 0; cursor: pointer;
    background: linear-gradient(135deg, #FCD535 0%, #F0B90B 60%, #D99B06 100%);
    color: #0B0E11; font-size: 12.5px; font-weight: 800;
    box-shadow: 0 6px 18px rgba(240, 185, 11, 0.24);
  }
  .ng22-btn-ghost {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    height: 40px; border-radius: 12px; cursor: pointer;
    background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.10);
    color: #F3F5F8; font-size: 12.5px; font-weight: 700;
  }
  .ng22-btn-gold:active, .ng22-btn-ghost:active, .ng22-qcard:active { transform: scale(0.97); }

  /* 4x1 Bento Quick Grid */
  .ng22-qgrid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .ng22-qcard {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px;
    padding: 11px 4px; border-radius: 15px; cursor: pointer;
    background: #141820; border: 1px solid rgba(255, 255, 255, 0.07);
    color: #FFFFFF; font-size: 11px; font-weight: 600;
  }
  .ng22-qico { width: 34px; height: 34px; border-radius: 11px; display: inline-flex; align-items: center; justify-content: center; }
  .ng22-qico.is-gold { background: rgba(240, 185, 11, 0.12); color: #FCD535; }
  .ng22-qico.is-red { background: rgba(246, 70, 93, 0.12); color: #F6465D; }
  .ng22-qico.is-green { background: rgba(14, 203, 129, 0.12); color: #0ECB81; }
  .ng22-qico.is-white { background: rgba(255, 255, 255, 0.10); color: #FFFFFF; }

  /* Generic Card */
  .ng22-card {
    background: #141820; border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 16px; padding: 14px;
  }

  /* Holdings Cards */
  .ng22-sec-head { display: flex; align-items: center; justify-content: space-between; padding: 2px 2px 0; }
  .ng22-sec-title { font-size: 13px; font-weight: 800; color: #FFFFFF; }
  .ng22-sec-hint { font-size: 10.5px; color: #9BA3B0; }
  .ng22-hlist { display: flex; flex-direction: column; gap: 8px; }
  .ng22-hwrap { position: relative; overflow: hidden; border-radius: 14px; background: #141820; border: 1px solid rgba(255, 255, 255, 0.07); }
  .ng22-hrow {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 11px 12px; cursor: pointer; background: #141820;
    transition: transform 0.2s ease; position: relative; z-index: 2;
  }
  .ng22-hwrap.is-swiped .ng22-hrow { transform: translateX(-112px); }
  .ng22-hleft { min-width: 0; flex: 1; }
  .ng22-hname-line { display: flex; align-items: center; gap: 6px; }
  .ng22-hname { font-size: 13.5px; font-weight: 800; color: #FFFFFF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ng22-hcode { font-size: 10.5px; color: #6B7484; }
  .ng22-hsub { font-size: 10.5px; color: #9BA3B0; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ng22-hmid { text-align: right; flex-shrink: 0; }
  .ng22-hpx { font-size: 13.5px; font-weight: 800; color: #FFFFFF; }
  .ng22-hcost { font-size: 10.5px; color: #9BA3B0; margin-top: 2px; }
  .ng22-hright { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .ng22-hpill { min-width: 58px; text-align: center; padding: 5px 7px; border-radius: 8px; font-size: 11.5px; font-weight: 800; }
  .ng22-hpill.is-up { background: rgba(246, 70, 93, 0.16); color: #F6465D; }
  .ng22-hpill.is-dn { background: rgba(14, 203, 129, 0.16); color: #0ECB81; }
  .ng22-hmore {
    width: 24px; height: 24px; border-radius: 7px; border: 0;
    background: rgba(255, 255, 255, 0.05); color: #9BA3B0;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0;
  }
  .ng22-hactions { position: absolute; top: 0; right: 0; bottom: 0; width: 112px; display: flex; z-index: 1; }
  .ng22-hact-k { flex: 1; border: 0; background: #F0B90B; color: #0B0E11; font-size: 11.5px; font-weight: 800; cursor: pointer; }
  .ng22-hact-c { flex: 1; border: 0; background: #2B3139; color: #FFFFFF; font-size: 11.5px; font-weight: 700; cursor: pointer; }

  /* Friday Discipline Card */
  .ng22-fri {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 12px 13px; border-radius: 15px;
    background: #141820; border: 1px solid rgba(240, 185, 11, 0.22);
  }
  .ng22-fri-t { font-size: 11.5px; font-weight: 800; color: #FCD535; }
  .ng22-fri-d { font-size: 10.5px; color: #9BA3B0; margin-top: 2px; line-height: 1.35; }
  .ng22-fri-btn {
    padding: 7px 11px; border-radius: 9px; border: 1px solid rgba(255,255,255,0.08);
    background: rgba(255,255,255,0.06); color: #FFFFFF; font-size: 11px; font-weight: 700;
    white-space: nowrap; cursor: pointer; flex-shrink: 0;
  }

  /* Auto-Pilot Calc Inputs & Chips */
  .ng22-input {
    width: 100%; height: 42px; padding: 0 12px; border-radius: 11px;
    background: #0B0E11; border: 1px solid rgba(255, 255, 255, 0.12);
    color: #FFFFFF; font-size: 16px; font-weight: 800; outline: none; box-sizing: border-box;
  }
  .ng22-input:focus { border-color: #F0B90B; }
  .ng22-chips { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  .ng22-chip {
    height: 30px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.09);
    background: rgba(255,255,255,0.04); color: #B7BDC6; font-size: 11px; font-weight: 700; cursor: pointer;
  }
  .ng22-chip.is-on { border-color: rgba(240,185,11,0.5); background: rgba(240,185,11,0.16); color: #FCD535; }

  /* Floating Calc Dock */
  .ng22-dock {
    position: fixed; left: 0; right: 0; bottom: calc(58px + env(safe-area-inset-bottom)); z-index: 68;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 10px 14px; background: rgba(14, 18, 25, 0.96);
    border-top: 1px solid rgba(240, 185, 11, 0.22); backdrop-filter: blur(18px);
  }

  /* Bottom Navigation Bar (Full-Width Flex, 5 or 6 tabs) */
  .ng22-bnav {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 70;
    display: flex; width: 100%;
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom)); gap: 2px;
    background: rgba(11, 14, 17, 0.94);
    backdrop-filter: blur(22px) saturate(180%); -webkit-backdrop-filter: blur(22px) saturate(180%);
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    box-sizing: border-box;
  }
  .ng22-nbtn {
    flex: 1 1 0; min-width: 0; min-height: 46px; border: 0; border-radius: 11px;
    background: transparent; color: #848E9C; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    font-size: 10.5px; font-weight: 600; padding: 4px 2px;
  }
  .ng22-nbtn.active { background: rgba(240, 185, 11, 0.12); color: #FCD535; font-weight: 700; }

  /* Friday Checklist Bottom Sheet */
  .ng22-sheet-bg {
    position: fixed; inset: 0; z-index: 160; background: rgba(0, 0, 0, 0.72);
    display: flex; align-items: flex-end; justify-content: center;
  }
  .ng22-sheet {
    width: 100%; max-height: 82dvh; overflow-y: auto;
    border-radius: 20px 20px 0 0; background: #141820;
    border-top: 1px solid rgba(240, 185, 11, 0.26);
    padding: 16px 16px calc(20px + env(safe-area-inset-bottom));
  }
  .ng22-chk-row {
    display: flex; align-items: flex-start; gap: 10px; padding: 11px 12px; border-radius: 12px;
    background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
    margin-bottom: 8px; cursor: pointer;
  }
  .ng22-chk-box {
    width: 18px; height: 18px; border-radius: 6px; border: 1.5px solid #F0B90B;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px;
    font-size: 11px; font-weight: 900; color: #0B0E11;
  }
  .ng22-chk-row.is-done .ng22-chk-box { background: #F0B90B; }

  body.dy-ng22-masked .ng22-maskable { filter: blur(7px) !important; user-select: none !important; }
}
`;
    (document.head || document.documentElement).appendChild(st);
  }

  const state = {
    tab: 'home',
    privacy: false,
    swipedCode: null,
    capital: 100000,
    searchQ: '',
    showSheet: false,
    checks: [false, false, false],
    loading: false,
    role: 'free',
    userEmail: '',
    pf: { initCap: 100000, cash: 13000, stockVal: 87000, total: 100133.94, totalPct: 0.13, posRatio: 87, holdings: [] },
    liveState: { regime: '', sub_regime: '', as_of_date: '', equity_6y: 0, weights: {} },
    health: null,
    news: []
  };

  function fmtMoney(v) {
    if (state.privacy) return '¥****.**';
    const n = Number(v);
    if (!Number.isFinite(n)) return '¥—';
    return '¥' + n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtPct(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '—';
    return (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
  }

  function detectUserRole() {
    try {
      const u = window.currentUser || window.__dyCurrentUser || null;
      if (u) {
        state.userEmail = u.email || u.username || '';
        if (u.role === 'admin' || u.isAdmin) { state.role = 'admin'; return; }
        if (u.isVip || u.vip || u.tier === 'vip' || u.tier === 'pro') { state.role = 'vip'; return; }
      }
      const badgeText = (document.querySelector('#userBadge, .dy-mapp-title-r69, #authStatusBtn')?.textContent || '').toUpperCase();
      if (badgeText.includes('ADMIN') || badgeText.includes('管理')) { state.role = 'admin'; return; }
      if (badgeText.includes('VIP') || badgeText.includes('会员')) { state.role = 'vip'; return; }
    } catch (_) {}
    state.role = 'free';
  }

  function computeLedger(ledger) {
    const initCap = Number(ledger && ledger.initialCapital) || 100000;
    let cash = initCap;
    const pos = {};
    const events = Array.isArray(ledger && ledger.events) ? ledger.events : [];
    for (const ev of events) {
      const code = String(ev.code || '').trim();
      const sh = Number(ev.shares) || 0;
      const px = Number(ev.price) || 0;
      const fee = Number(ev.fee) || 0;
      if (!code || sh <= 0 || px <= 0) continue;
      if (!pos[code]) pos[code] = { code, name: ev.name || ETF_MAP[code] || ('ETF ' + code), shares: 0, costSum: 0, last: px };
      const p = pos[code];
      p.last = px;
      if (ev.type === 'BUY') {
        p.shares += sh; p.costSum += sh * px + fee; cash -= (sh * px + fee);
      } else if (ev.type === 'SELL') {
        const avg = p.shares > 0 ? p.costSum / p.shares : px;
        const sold = Math.min(sh, p.shares);
        p.shares -= sold; p.costSum = Math.max(0, p.costSum - sold * avg); cash += (sh * px - fee);
      }
    }
    const list = Object.values(pos).filter(p => p.shares > 0).map(p => {
      const avgCost = p.shares > 0 ? p.costSum / p.shares : p.last;
      const mktVal = p.shares * p.last;
      const chg = avgCost > 0 ? ((p.last - avgCost) / avgCost) * 100 : 0;
      return { ...p, avgCost, mktVal, chg };
    }).sort((a, b) => b.mktVal - a.mktVal);
    const stockVal = list.reduce((a, h) => a + h.mktVal, 0);
    const total = cash + stockVal;
    const totalPct = initCap > 0 ? ((total - initCap) / initCap) * 100 : 0;
    const posRatio = total > 0 ? Math.round((stockVal / total) * 100) : 0;
    return { initCap, cash, stockVal, total, totalPct, posRatio, holdings: list };
  }

  async function refreshLiveData(forceRefresh = false) {
    state.loading = true;
    const btn = document.getElementById('ng22RefreshBtn');
    if (btn) btn.classList.add('ng22-spinning');
    detectUserRole();
    const apiBase = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.apiBase) || 'https://api.dingying.cc.cd';
    try {
      const [ledRes, stRes, hlRes] = await Promise.all([
        requestPublicLedgerCached(apiBase, forceRefresh).catch(() => null),
        Promise.resolve(new Response('{}', {status: 403})).then(r => r.json()).catch(() => null),
        fetch(apiBase + '/api/health', { cache: 'no-store' }).then(r => r.json()).catch(() => null)
      ]);
      if (ledRes && ledRes.ok && ledRes.ledger) state.pf = computeLedger(ledRes.ledger);
      if (stRes && stRes.ok && stRes.state) state.liveState = stRes.state;
      if (hlRes) state.health = hlRes;
      if (state.pf.holdings.length === 0 && state.liveState.weights) {
        state.pf.holdings = Object.entries(state.liveState.weights)
          .filter(([, w]) => Number(w) > 0.001)
          .sort((a, b) => Number(b[1]) - Number(a[1]))
          .map(([code, w]) => ({
            code, name: ETF_MAP[code] || ('ETF ' + code),
            shares: 0, avgCost: 0, last: 0, mktVal: state.pf.total * Number(w), chg: Number(w) * 100, isWeightFallback: true
          }));
      }
      const intelItems = Array.from(document.querySelectorAll('#marketIntelHost .intel-item, #marketIntelHost article, #marketIntelHost li'))
        .slice(0, 6)
        .map(el => el.textContent.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      if (intelItems.length) state.news = intelItems;
    } catch (_) {}
    state.loading = false;
    if (btn) btn.classList.remove('ng22-spinning');
    renderApp();
  }

  function openKline(code) {
    const target = code || (state.pf.holdings[0] && state.pf.holdings[0].code) || '159985';
    if (typeof window.__dyOpenTvTerminal === 'function') {
      window.__dyOpenTvTerminal(target);
    } else {
      state.tab = 'auto';
      renderApp();
    }
  }

  function buildSparkSvg() {
    return '<svg viewBox="0 0 320 84" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ng22SparkFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F0B90B" stop-opacity="0.34"/><stop offset="100%" stop-color="#F0B90B" stop-opacity="0.0"/></linearGradient></defs><path d="M0,74 C36,72 68,70 104,64 C144,57 178,48 214,35 C252,22 286,12 320,4 L320,84 L0,84 Z" fill="url(#ng22SparkFill)"/><path d="M0,74 C36,72 68,70 104,64 C144,57 178,48 214,35 C252,22 286,12 320,4" fill="none" stroke="#FCD535" stroke-width="2.4" stroke-linecap="round"/></svg>';
  }

  function getRet6y() {
    const eq = Number(state.liveState && state.liveState.equity_6y);
    if (Number.isFinite(eq) && eq > 100000) return '+' + (((eq - 100000) / 100000) * 100).toFixed(2) + '%';
    return '+128.51%';
  }

  function renderHome() {
    const pf = state.pf;
    const isVip = state.role === 'vip' || state.role === 'admin';
    const regUpH = String(state.liveState.regime || '').toUpperCase();
    const rName = (regUpH.includes('CRASH') || regUpH.includes('BEAR')) ? '稳健防御' : (regUpH.includes('BULL') ? '强牛进攻' : '活引擎轮动');
    const rowsHtml = pf.holdings.map(h => {
      const isSw = state.swipedCode === h.code;
      const isUp = h.chg >= 0;
      const sub = h.isWeightFallback
        ? '目标权重 ' + h.chg.toFixed(1) + '% · 预计 ' + fmtMoney(h.mktVal)
        : (state.privacy ? '**** 股' : h.shares.toLocaleString('zh-CN') + ' 股') + ' · 市值 ' + fmtMoney(h.mktVal);
      const mid = h.isWeightFallback
        ? '<div class="ng22-hpx ng22-num">' + h.chg.toFixed(1) + '%</div><div class="ng22-hcost">目标仓位</div>'
        : '<div class="ng22-hpx ng22-num">' + h.last.toFixed(3) + '</div><div class="ng22-hcost ng22-num">成本 ' + h.avgCost.toFixed(3) + '</div>';
      const pill = h.isWeightFallback ? '持有中' : fmtPct(h.chg);
      return `<div class="ng22-hwrap ${isSw ? 'is-swiped' : ''}">
        <div class="ng22-hrow" data-open-kline="${h.code}">
          <div class="ng22-hleft">
            <div class="ng22-hname-line"><span class="ng22-hname">${h.name}</span><span class="ng22-hcode ng22-num">${h.code}</span></div>
            <div class="ng22-hsub ng22-num ng22-maskable">${sub}</div>
          </div>
          <div class="ng22-hmid">${mid}</div>
          <div class="ng22-hright">
            <span class="ng22-hpill ng22-num ${isUp ? 'is-up' : 'is-dn'}">${pill}</span>
            <button type="button" class="ng22-hmore" data-swipe="${h.code}" aria-label="快捷操作">⋮</button>
          </div>
        </div>
        <div class="ng22-hactions">
          <button type="button" class="ng22-hact-k" data-act-kline="${h.code}">K线</button>
          <button type="button" class="ng22-hact-c" data-act-copy="${h.code}">复制</button>
        </div>
      </div>`;
    }).join('');

    return `
      <section class="ng22-hero">
        <div class="ng22-hero-top">
          <div class="ng22-hero-lbl">
            <span>实盘组合总资产 (CNY)</span>
            <button type="button" class="ng22-eye" data-toggle-privacy aria-label="切换隐私">${state.privacy ? ICON_SVG.eyeOff : ICON_SVG.eye}</button>
          </div>
          <span class="ng22-pill-gold">${rName} · 仓位 ${pf.posRatio}%</span>
        </div>
        <div class="ng22-asset-row">
          <div class="ng22-asset-val ng22-num ng22-maskable">${fmtMoney(pf.total)}</div>
          <span class="ng22-asset-pct ng22-num ${pf.totalPct >= 0 ? 'ng22-up' : 'ng22-dn'}">${fmtPct(pf.totalPct)}</span>
        </div>
        <div class="ng22-kpis">
          <div><div class="ng22-kpi-l">6年累计收益</div><div class="ng22-kpi-v is-gold ng22-num">${getRet6y()}</div></div>
          <div class="ng22-kpi-mid"><div class="ng22-kpi-l">复合年化</div><div class="ng22-kpi-v ng22-num">+15.51%</div></div>
          <div><div class="ng22-kpi-l">最大回撤</div><div class="ng22-kpi-v is-green ng22-num">9.55%</div></div>
        </div>
        <div class="ng22-spark">${buildSparkSvg()}</div>
        <div class="ng22-ctas">
          <button type="button" class="ng22-btn-gold" data-open-ledger>进入我的自动账本 →</button>
          <button type="button" class="ng22-btn-ghost" data-open-kline="">
            <span style="color:#FCD535;display:inline-flex">${ICON_SVG.candle}</span>
            <span>${isVip ? 'VIP K 线终端' : 'VIP K 线终端'}</span>
          </button>
        </div>
      </section>

      <section class="ng22-qgrid">
        <button type="button" class="ng22-qcard" data-nav-to="auto"><span class="ng22-qico is-gold">${ICON_SVG.calc}</span><span>算股下单</span></button>
        <button type="button" class="ng22-qcard" data-open-kline=""><span class="ng22-qico is-red">${ICON_SVG.candle}</span><span>K线终端</span></button>
        <button type="button" class="ng22-qcard" data-open-sheet><span class="ng22-qico is-green">${ICON_SVG.check}</span><span>周五清单</span></button>
        <button type="button" class="ng22-qcard" data-nav-to="intel"><span class="ng22-qico is-white">${ICON_SVG.radar}</span><span>宏观雷达</span></button>
      </section>

      <section>
        <div class="ng22-sec-head"><div class="ng22-sec-title">当前活跃持仓</div><div class="ng22-sec-hint">点行看 K 线 · 点 ⋮ 快捷操作</div></div>
        <div class="ng22-hlist" style="margin-top:8px;">${rowsHtml}</div>
      </section>

      <section class="ng22-fri">
        <div>
          <div class="ng22-fri-t">Mode A 周五收盘执行铁律</div>
          <div class="ng22-fri-d">14:55 实时信号 → 14:57 集合竞价 → 15:05 同步 · 周一不补</div>
        </div>
        <button type="button" class="ng22-fri-btn" data-open-sheet>核对</button>
      </section>
    `;
  }

  function computeOrders() {
    const weights = (state.liveState && state.liveState.weights) || {};
    const pxMap = Object.fromEntries(state.pf.holdings.map(h => [h.code, h.last]));
    const fallbackPx = { '159985': 2.203, '511260': 136.288, '518880': 5.88, '513100': 1.56, '510300': 3.98 };
    return Object.entries(weights)
      .filter(([, w]) => Number(w) > 0.001)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .map(([code, w]) => {
        const px = pxMap[code] || fallbackPx[code] || 2.0;
        const targetAmt = state.capital * Number(w);
        const shares = Math.max(0, Math.floor(targetAmt / px / 100) * 100);
        const estAmt = shares * px;
        return { code, name: ETF_MAP[code] || ('ETF ' + code), w: Number(w) * 100, px, shares, estAmt };
      });
  }

  function renderAuto() {
    const orders = computeOrders();
    const chips = [50000, 100000, 200000, 500000, 1000000];
    const orderRows = orders.map(o => `
      <div class="ng22-card" style="padding:12px;margin-top:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <span style="font-size:13.5px;font-weight:800;color:#fff;">${o.name}</span>
            <span class="ng22-num" style="font-size:11px;color:#848E9C;margin-left:6px;">${o.code}</span>
          </div>
          <span class="ng22-pill-gold ng22-num">目标 ${o.w.toFixed(1)}%</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:9px;">
          <div class="ng22-num" style="font-size:12px;color:#9BA3B0;">参考价 ${o.px.toFixed(3)} · 预计 ${fmtMoney(o.estAmt)}</div>
          <div class="ng22-num" style="font-size:15px;font-weight:800;color:#FCD535;">${o.shares.toLocaleString('zh-CN')} 股</div>
        </div>
      </div>
    `).join('');

    return `
      <section class="ng22-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div>
            <div style="font-size:13.5px;font-weight:800;color:#fff;">${getFlagshipName()} 极速算股下单台</div>
            <div style="font-size:10.5px;color:#9BA3B0;margin-top:2px;">按 100 股整数倍自动拆分 · 资金留在自己券商</div>
          </div>
          <span class="ng22-pill-gold">本周目标</span>
        </div>
        <label style="display:block;font-size:11px;color:#9BA3B0;margin-bottom:5px;">计划投入总资金 (CNY)</label>
        <input id="ng22CapInput" class="ng22-input ng22-num" type="number" inputmode="numeric" value="${state.capital}" min="10000" step="10000" />
        <div class="ng22-chips">
          ${chips.map(c => `<button type="button" class="ng22-chip ng22-num ${state.capital === c ? 'is-on' : ''}" data-cap="${c}">${c / 10000}万</button>`).join('')}
        </div>
      </section>

      <section id="ng22OrderList">${orderRows}</section>

      <button type="button" class="ng22-btn-ghost" style="width:100%;" data-open-ledger>打开我的云端个人自动账本 →</button>
    `;
  }

  function renderIntel() {
    const q = state.searchQ.trim().toLowerCase();
    const filtered = ETF_POOL.filter(e => !q || e.code.includes(q) || e.name.toLowerCase().includes(q) || e.cat.includes(q));
    const regUpI = String(state.liveState.regime || '').toUpperCase();
    const rName = regUpI.includes('CRASH') ? '极端避险 · 危机护盾' : (regUpI.includes('BEAR') ? '慢熊防御 · 防御护盾' : (regUpI.includes('BULL') ? '主升趋势 · 龙头进攻' : '活引擎轮动'));
    const newsHtml = (state.news.length ? state.news : [
      `${getFlagshipName()} 实时风控雷达在线：当前状态 ${rName}，严格执行周五 14:55 信号与 14:57 尾盘集合竞价。`,
      '弱市防线已自动切换至高流动性避险资产（黄金 / 十年国债 / 短融），过滤盘中杂波与周一追高风险。'
    ]).map((t, i) => `
      <div style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:12px;line-height:1.5;color:#D5DCE6;">
        <span style="color:#FCD535;font-weight:700;margin-right:6px;">0${i + 1}</span>${t}
      </div>
    `).join('');

    return `
      <section class="ng22-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="font-size:13.5px;font-weight:800;color:#fff;">AI 宏观状态雷达</div>
          <span class="ng22-pill-gold">${rName}</span>
        </div>
        <div style="font-size:11px;color:#9BA3B0;margin-top:6px;">最新数据日：${state.liveState.as_of_date || '实时同步'} · 子引擎：${state.liveState.sub_regime || 'CROSS_ROTATION'}</div>
        <div style="margin-top:6px;">${newsHtml}</div>
      </section>

      <section class="ng22-card">
        <div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:8px;">15 只 ETF 极速检索（点击看 K 线）</div>
        <input id="ng22SearchInput" class="ng22-input" style="height:36px;font-size:13px;font-weight:500;" type="search" placeholder="输入代码或名称，如 513100 / 黄金..." value="${state.searchQ.replace(/"/g, '&quot;')}" />
        <div id="ng22SearchList" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px;">
          ${filtered.map(e => `
            <button type="button" data-open-kline="${e.code}" style="text-align:left;padding:9px 10px;border-radius:11px;background:#0B0E11;border:1px solid rgba(255,255,255,0.08);color:#fff;cursor:pointer;">
              <div style="font-size:12.5px;font-weight:700;">${e.name}</div>
              <div class="ng22-num" style="font-size:10.5px;color:#848E9C;margin-top:2px;">${e.code} · ${e.cat}</div>
            </button>
          `).join('')}
        </div>
      </section>
    `;
  }

  function renderStrategy() {
    const years = [
      { y: '2026 YTD', ret: '+10.83%', dd: '-9.55%', tag: '波动率管理 VAA · 防御控仓' },
      { y: '2025', ret: '+41.71%', dd: '-6.66%', tag: '逆波动 VAA/Faber 慢档' },
      { y: '2024', ret: '+23.86%', dd: '-3.77%', tag: '低换手稳健跟随' },
      { y: '2023', ret: '+7.15%', dd: '-3.39%', tag: '弱市防守优先' },
      { y: '2022', ret: '-1.94%', dd: '-6.97%', tag: '熊市防守控回撤' },
      { y: '2021', ret: '+11.79%', dd: '-4.87%', tag: '慢档建仓期' }
    ];
    return `
      <section class="ng22-hero" style="padding:15px;">
        <div style="font-size:14px;font-weight:800;color:#fff;">${getFlagshipName()} · 纯机构慢档引擎</div>
        <div style="font-size:11px;color:#9BA3B0;margin-top:3px;">8 大核心池 · 月频波动率管理 VAA/Faber + 周频风控 · 15% 换仓死区</div>
        <div class="ng22-kpis">
          <div><div class="ng22-kpi-l">6年累计收益</div><div class="ng22-kpi-v is-gold ng22-num">${getRet6y()}</div></div>
          <div class="ng22-kpi-mid"><div class="ng22-kpi-l">复合年化</div><div class="ng22-kpi-v ng22-num">+15.51%</div></div>
          <div><div class="ng22-kpi-l">最大回撤</div><div class="ng22-kpi-v is-green ng22-num">9.55%</div></div>
        </div>
      </section>

      <section class="ng22-card">
        <div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:8px;">6 年牛熊穿越记录</div>
        ${years.map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
            <div><span class="ng22-num" style="font-size:13px;font-weight:800;color:#fff;">${it.y}</span><span style="font-size:11px;color:#9BA3B0;margin-left:8px;">${it.tag}</span></div>
            <div class="ng22-num" style="text-align:right;"><span style="font-size:13px;font-weight:800;color:#F6465D;">${it.ret}</span><span style="font-size:10.5px;color:#0ECB81;margin-left:7px;">回撤 ${it.dd}</span></div>
          </div>
        `).join('')}
      </section>

      <section class="ng22-fri">
        <div>
          <div class="ng22-fri-t">Mode A 周五收盘执行铁律</div>
          <div class="ng22-fri-d">14:55 实时信号 → 14:57 集合竞价 → 15:05 同步 · 周一不补</div>
        </div>
        <button type="button" class="ng22-fri-btn" data-open-sheet>核对</button>
      </section>
    `;
  }

  function renderAccount() {
    const roleLabel = state.role === 'admin' ? '管理员 (ADMIN)' : (state.role === 'vip' ? 'VIP 尊享会员' : '体验版用户');
    return `
      <section class="ng22-hero" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:15px;font-weight:800;color:#fff;">${state.userEmail || '未登录账户'}</div>
            <div style="font-size:11px;color:#9BA3B0;margin-top:3px;">当前身份：${roleLabel}</div>
          </div>
          <span class="ng22-pill-gold">${state.role.toUpperCase()}</span>
        </div>
        <div class="ng22-ctas" style="margin-top:14px;">
          <button type="button" class="ng22-btn-gold" data-open-auth>${state.userEmail ? '切换 / 管理账号' : '登录 / 开通 VIP'}</button>
          <button type="button" class="ng22-btn-ghost" data-open-ledger>我的自动账本</button>
        </div>
      </section>

      <section class="ng22-card" style="padding:4px 14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:13px 0;border-bottom:1px solid rgba(255,255,255,0.06);cursor:pointer;" data-toggle-privacy>
          <span style="font-size:13px;color:#fff;font-weight:600;">隐私模式（模糊资产金额）</span>
          <span style="font-size:12px;color:#FCD535;font-weight:700;">${state.privacy ? '已开启' : '已关闭'}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:13px 0;border-bottom:1px solid rgba(255,255,255,0.06);cursor:pointer;" data-open-sheet>
          <span style="font-size:13px;color:#fff;font-weight:600;">周五 14:55–15:05 执行核对清单</span>
          <span style="font-size:14px;color:#848E9C;">›</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:13px 0;cursor:pointer;" data-exit-nextgen>
          <span style="font-size:13px;color:#9BA3B0;font-weight:600;">临时切换至经典完整表格视图</span>
          <span style="font-size:14px;color:#848E9C;">›</span>
        </div>
      </section>
    `;
  }

  function renderAdmin() {
    const h = state.health || {};
    return `
      <section class="ng22-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="font-size:14px;font-weight:800;color:#fff;">云端运行监控</div>
          <span class="ng22-pill-gold">${h.status || 'healthy'}</span>
        </div>
        <div class="ng22-kpis" style="margin-top:12px;">
          <div><div class="ng22-kpi-l">线上版本</div><div class="ng22-kpi-v is-gold ng22-num" style="font-size:11.5px;">${h.appRelease || '2026-12-23.65'}</div></div>
          <div class="ng22-kpi-mid"><div class="ng22-kpi-l">最新交易日</div><div class="ng22-kpi-v ng22-num" style="font-size:11.5px;">${h.latestTradeDate || '实时'}</div></div>
          <div><div class="ng22-kpi-l">VIP 鉴权</div><div class="ng22-kpi-v is-green" style="font-size:11.5px;">401 正常</div></div>
        </div>
      </section>
    `;
  }

  function renderSheet() {
    if (!state.showSheet) return '';
    const steps = [
      { t: '14:55 确认实时信号', d: `核对本周 ${getFlagshipName()} 目标 ETF 与仓位权重，不提前抢跑。` },
      { t: '14:57 尾盘集合竞价下单', d: '按「自动仓」算出的 100 股整数倍委托，资金全程留在自己券商。' },
      { t: '15:05 收盘持仓同步（周一不补）', d: '收盘核对成交并记录账本；若错过周五收盘则耐心等下周五，绝不周一追单。' }
    ];
    return `<div class="ng22-sheet-bg" data-close-sheet>
      <div class="ng22-sheet" onclick="event.stopPropagation()">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <div style="font-size:15px;font-weight:800;color:#FCD535;">Mode A 周五收盘执行清单</div>
          <button type="button" data-close-sheet style="border:0;background:rgba(255,255,255,0.08);color:#fff;width:28px;height:28px;border-radius:999px;cursor:pointer;">✕</button>
        </div>
        ${steps.map((s, i) => `
          <div class="ng22-chk-row ${state.checks[i] ? 'is-done' : ''}" data-chk="${i}">
            <span class="ng22-chk-box">${state.checks[i] ? '✓' : ''}</span>
            <div>
              <div style="font-size:13px;font-weight:800;color:#fff;">${s.t}</div>
              <div style="font-size:11px;color:#9BA3B0;margin-top:3px;line-height:1.4;">${s.d}</div>
            </div>
          </div>
        `).join('')}
        <button type="button" class="ng22-btn-gold" style="width:100%;margin-top:6px;" data-close-sheet>我已核对完毕</button>
      </div>
    </div>`;
  }

  function renderApp() {
    if (window.innerWidth > 768) {
      document.body.classList.remove('dy-ng22-on');
      return;
    }
    if (document.body.dataset.ng22Classic === '1') return;

    injectStyle();
    document.body.classList.add('dy-ng22-on');
    document.body.classList.toggle('dy-ng22-masked', state.privacy);

    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement('div');
      root.id = ROOT_ID;
      document.body.prepend(root);
    }

    const navItems = [
      { id: 'home', label: '总览', icon: ICON_SVG.home },
      { id: 'auto', label: '自动仓', icon: ICON_SVG.cpu },
      { id: 'intel', label: '情报', icon: ICON_SVG.radar },
      { id: 'strategy', label: '策略', icon: ICON_SVG.line },
      { id: 'account', label: '账户', icon: ICON_SVG.user }
    ];
    if (state.role === 'admin') navItems.push({ id: 'admin', label: '监控', icon: ICON_SVG.activity });

    const roleTag = state.role === 'admin' ? 'ADMIN' : (state.role === 'vip' ? 'VIP' : 'VIP');
    let bodyHtml = '';
    if (state.tab === 'home') bodyHtml = renderHome();
    else if (state.tab === 'auto') bodyHtml = renderAuto();
    else if (state.tab === 'intel') bodyHtml = renderIntel();
    else if (state.tab === 'strategy') bodyHtml = renderStrategy();
    else if (state.tab === 'account') bodyHtml = renderAccount();
    else if (state.tab === 'admin') bodyHtml = renderAdmin();

    const orders = state.tab === 'auto' ? computeOrders() : [];
    const totalEst = orders.reduce((a, o) => a + o.estAmt, 0);
    const dockHtml = state.tab === 'auto' ? `
      <div class="ng22-dock">
        <div style="min-width:0;">
          <div style="font-size:10px;color:#9BA3B0;">本周 14:57 尾盘目标委托</div>
          <div id="ng22DockSummary" class="ng22-num" style="font-size:12.5px;font-weight:800;color:#fff;margin-top:2px;">${orders.length} 笔 ETF · 预计合计 ${fmtMoney(totalEst)}</div>
        </div>
        <button type="button" class="ng22-btn-gold" style="padding:0 14px;height:36px;white-space:nowrap;" data-open-sheet>核对下单清单</button>
      </div>
    ` : '';

    root.innerHTML = `
      <header class="ng22-topbar">
        <div class="ng22-brand">
          ${ICON_SVG.logo}
          <div style="min-width:0;">
            <div class="ng22-brand-name-row">
              <span class="ng22-brand-title">鼎盈决策</span>
              <span class="ng22-role-badge">${roleTag}</span>
            </div>
            <div class="ng22-brand-sub">${getFlagshipName()} · 纯机构慢档</div>
          </div>
        </div>
        <div class="ng22-top-actions">
          <button type="button" class="ng22-friday-pill" data-open-sheet>
            <span class="ng22-pulse-dot"></span><span>周五清单</span>
          </button>
          <button type="button" id="ng22RefreshBtn" class="ng22-icon-btn" data-refresh aria-label="刷新行情">${ICON_SVG.refresh}</button>
        </div>
      </header>
      <main class="ng22-body ${state.tab === 'auto' ? 'has-dock' : ''}">${bodyHtml}</main>
      ${dockHtml}
      <nav class="ng22-bnav">
        ${navItems.map(it => `
          <button type="button" class="ng22-nbtn ${state.tab === it.id ? 'active' : ''}" data-nav-to="${it.id}">
            ${it.icon}<span>${it.label}</span>
          </button>
        `).join('')}
      </nav>
      ${renderSheet()}
    `;

    const capInput = document.getElementById('ng22CapInput');
    if (capInput) {
      capInput.addEventListener('input', () => {
        const v = Number(capInput.value);
        if (Number.isFinite(v) && v >= 1000) {
          state.capital = v;
          const updated = computeOrders();
          const est = updated.reduce((a, o) => a + o.estAmt, 0);
          const listEl = document.getElementById('ng22OrderList');
          if (listEl) {
            listEl.innerHTML = updated.map(o => `
              <div class="ng22-card" style="padding:12px;margin-top:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div><span style="font-size:13.5px;font-weight:800;color:#fff;">${o.name}</span><span class="ng22-num" style="font-size:11px;color:#848E9C;margin-left:6px;">${o.code}</span></div>
                  <span class="ng22-pill-gold ng22-num">目标 ${o.w.toFixed(1)}%</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:9px;">
                  <div class="ng22-num" style="font-size:12px;color:#9BA3B0;">参考价 ${o.px.toFixed(3)} · 预计 ${fmtMoney(o.estAmt)}</div>
                  <div class="ng22-num" style="font-size:15px;font-weight:800;color:#FCD535;">${o.shares.toLocaleString('zh-CN')} 股</div>
                </div>
              </div>
            `).join('');
          }
          const dockSum = document.getElementById('ng22DockSummary');
          if (dockSum) dockSum.textContent = updated.length + ' 笔 ETF · 预计合计 ' + fmtMoney(est);
        }
      });
    }
    const searchInput = document.getElementById('ng22SearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.searchQ = searchInput.value;
        const q = state.searchQ.trim().toLowerCase();
        const filtered = ETF_POOL.filter(e => !q || e.code.includes(q) || e.name.toLowerCase().includes(q) || e.cat.includes(q));
        const listEl = document.getElementById('ng22SearchList');
        if (listEl) {
          listEl.innerHTML = filtered.map(e => `
            <button type="button" data-open-kline="${e.code}" style="text-align:left;padding:9px 10px;border-radius:11px;background:#0B0E11;border:1px solid rgba(255,255,255,0.08);color:#fff;cursor:pointer;">
              <div style="font-size:12.5px;font-weight:700;">${e.name}</div>
              <div class="ng22-num" style="font-size:10.5px;color:#848E9C;margin-top:2px;">${e.code} · ${e.cat}</div>
            </button>
          `).join('');
        }
      });
    }

    if (!root.dataset.ng22Bound) {
      root.dataset.ng22Bound = '1';
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-toggle-privacy]')) { state.privacy = !state.privacy; renderApp(); return; }
        if (e.target.closest('[data-refresh]')) { refreshLiveData(true); return; }
        if (e.target.closest('[data-open-sheet]')) { state.showSheet = true; renderApp(); return; }
        if (e.target.closest('[data-close-sheet]')) { state.showSheet = false; renderApp(); return; }
        const chk = e.target.closest('[data-chk]');
        if (chk) { const i = Number(chk.getAttribute('data-chk')); state.checks[i] = !state.checks[i]; renderApp(); return; }
        const sw = e.target.closest('[data-swipe]');
        if (sw) { e.stopPropagation(); const c = sw.getAttribute('data-swipe'); state.swipedCode = state.swipedCode === c ? null : c; renderApp(); return; }
        const actK = e.target.closest('[data-act-kline]');
        if (actK) { e.stopPropagation(); openKline(actK.getAttribute('data-act-kline')); return; }
        const actC = e.target.closest('[data-act-copy]');
        if (actC) {
          e.stopPropagation();
          const code = actC.getAttribute('data-act-copy');
          try { navigator.clipboard.writeText(code); } catch (_) {}
          actC.textContent = '已复制';
          setTimeout(() => { actC.textContent = '复制'; }, 1000);
          return;
        }
        const ok = e.target.closest('[data-open-kline]');
        if (ok) {
          if (state.swipedCode) { state.swipedCode = null; renderApp(); return; }
          openKline(ok.getAttribute('data-open-kline'));
          return;
        }
        const cap = e.target.closest('[data-cap]');
        if (cap) { state.capital = Number(cap.getAttribute('data-cap')) || 100000; renderApp(); return; }
        const nav = e.target.closest('[data-nav-to]');
        if (nav) { state.tab = nav.getAttribute('data-nav-to'); state.swipedCode = null; renderApp(); window.scrollTo(0, 0); return; }
        if (e.target.closest('[data-open-ledger]')) {
          if (typeof window.openPersonalLedger === 'function') window.openPersonalLedger();
          else { state.tab = 'auto'; renderApp(); }
          return;
        }
        if (e.target.closest('[data-open-auth]')) {
          if (typeof window.openAuthModal === 'function') window.openAuthModal();
          else { const btn = document.getElementById('authStatusBtn') || document.querySelector('[data-auth-open]'); if (btn) btn.click(); }
          return;
        }
        if (e.target.closest('[data-exit-nextgen]')) {
          document.body.dataset.ng22Classic = '1';
          document.body.classList.remove('dy-ng22-on');
          root.style.display = 'none';
          return;
        }
      });
    }
  }

  function start() {
    if (false && window.innerWidth <= 768) {
      renderApp();
      refreshLiveData();
    }
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) document.body.classList.remove('dy-ng22-on');
      else if (false && document.body.dataset.ng22Classic !== '1') renderApp();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

// === Release 2026-12-12.23: Clean Rollback of .21/.22 Mobile Overlays ===
(function cleanupMobileOverlay_2026121223() {
  if (typeof document === 'undefined') return;
  try {
    document.body && document.body.classList.remove('dy-ng22-on', 'dy-ng22-masked');
    const old22 = document.getElementById('dyNextGenMobileApp22');
    if (old22) old22.remove();
  } catch (_) {}
})();

// === Release 2026-12-12.25: Restore Mobile to Pre-Sandbox (.18) Version ===
(function cleanupMobilePreSandbox_2026121225() {
  if (typeof document === 'undefined') return;
  try {
    ['dyMobileNextGen19Style', 'dyMobileNextGen20Style', 'dyMobileNextGen21HomeStyle', 'dyNextGenMobileApp22'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    if (document.body) {
      document.body.classList.remove('dy-ng22-on', 'dy-ng22-masked');
    }
    const home = document.getElementById('dyMobileAppHomeR70');
    if (home) home.classList.remove('dy-ng21-active');
  } catch (_) {}
})();

// === Release 2026-12-13.5: Ultra-Clean 4-Tab Native Mobile App Shell (<=768px Only) ===
(function initMobileApp4Shell_202612135() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const MODE_KEY = 'dy_mobile_ui_mode';
  const MASK_KEY = 'dy_mpro_privacy_mask';
  const LIVE_SWR_KEY = 'dy_app4_live_swr_v1';
  const ETF_NAMES = {
    '511260': '十年国债ETF', '511360': '短融ETF', '511010': '国债ETF', '159985': '豆粕ETF', '518880': '黄金ETF',
    '510300': '沪深300ETF', '159915': '创业板ETF', '588000': '科创50ETF', '510880': '红利ETF',
    '513100': '纳指ETF', '513180': '恒生科技ETF', '159981': '能源化工ETF', '512010': '医药ETF',
    '512880': '证券ETF', '515000': '科技ETF'
  };
  const SUB_TITLES = {
    'sub-news': '盘面情报',
    'sub-tdx': '6年曲线与策略',
    'sub-sim': '复利收益试算',
    'sub-public': '公开示范账本',
    'sub-admin': '管理后台'
  };

  const state = {
    view: 'home',
    returnView: 'home',
    privacy: false,
    live: null,
    liveToken: null,
    liveCheckedAt: 0,
    liveAttemptAt: 0,
    liveAttemptToken: null,
    liveEpoch: 0,
    livePending: null,
    liveError: false,
    summary: null,
    summaryStatus: 'loading',
    summaryCheckedAt: 0,
    summaryPending: false,
    lotOpen: false,
    internalSwitch: false
  };

  try { state.privacy = localStorage.getItem(MASK_KEY) === '1'; } catch (_) {}
  try { localStorage.removeItem(LIVE_SWR_KEY); } catch (_) {}

  function currentVipToken() {
    try {
      if (!window.hasVipAccess?.()) return null;
      return window.getSessionToken?.() || null;
    } catch (_) { return null; }
  }

  function clearPrivateLive() {
    state.live = null;
    state.liveToken = null;
    state.liveCheckedAt = 0;
    state.liveError = false;
    state.liveEpoch++;
    state.livePending = null;
    try { localStorage.removeItem(LIVE_SWR_KEY); } catch (_) {}
  }

  function authorizedLiveState() {
    const token = currentVipToken();
    if (!token || state.liveToken !== token || Date.now() - state.liveCheckedAt > 60000) return null;
    return state.live;
  }

  function isMobileViewport() {
    return typeof window.DingyingIsPhoneViewport === 'function' ? window.DingyingIsPhoneViewport() : window.innerWidth <= 768;
  }
  function isClassicMode() {
    try { return localStorage.getItem(MODE_KEY) === 'classic'; } catch (_) { return false; }
  }
  function isApp4Active() {
    return isMobileViewport() && !isClassicMode();
  }
  function detectAuthState() {
    const user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
    const token = typeof window.getSessionToken === 'function' ? window.getSessionToken() : null;
    const loggedIn = !!(user && token);
    const isVip = !!(loggedIn && window.hasVipAccess?.(user));
    const isAdmin = !!(loggedIn && window.isAdminUser?.(user));
    const userLabel = loggedIn ? String(user.username || '') : '';
    return { loggedIn, isVip, isAdmin, userLabel };
  }

  function fmtRegime(raw) {
    const r = String(raw || '').toUpperCase();
    if (r.includes('CRASH')) return { label: '极端避险 · 危机护盾', tone: 'is-danger' };
    if (r.includes('SLOW_BEAR') || r.includes('BEAR')) return { label: '慢熊防御 · 防御护盾', tone: 'is-warn' };
    if (r.includes('CHOP') || r.includes('FAN')) return { label: '震荡洗盘 · 分散趋势', tone: 'is-warn' };
    if (r.includes('BULL')) return { label: '主升趋势 · 龙头进攻', tone: '' };
    if (r.includes('CROSS')) return { label: '跨市场轮动 · 活引擎', tone: '' };
    return { label: getFlagshipName(), tone: '' };
  }

  function openKline(code) {
    const live = authorizedLiveState();
    const target = code || (live && live.weights ? Object.keys(live.weights)[0] : '513100') || '513100';
    try {
      if (window.DingyingTradingViewCharts && typeof window.DingyingTradingViewCharts.openEtfKlineTerminal === 'function') {
        window.DingyingTradingViewCharts.openEtfKlineTerminal(target);
        return;
      }
      if (typeof window.__dyOpenTvTerminal === 'function') {
        window.__dyOpenTvTerminal(target);
        return;
      }
    } catch (_) {}
    navigate('trade');
  }

  function readPersonalLedgerSnapshot() {
    try {
      const kpis = document.querySelectorAll('#myLiveKpis .kpi-val, #myLiveKpis .metric-val, #myLiveKpis .kpi strong');
      if (!kpis || kpis.length < 2) return null;
      const equity = (kpis[0].textContent || '').trim();
      const ret = (kpis[1].textContent || '').trim();
      if (!equity || equity === '--' || equity === '—') return null;
      return { equity, ret };
    } catch (_) {
      return null;
    }
  }

  function readPublicLedgerSnapshot() {
    try {
      const vals = document.querySelectorAll('#publicLiveKpis .kpi-val, #publicLiveKpis .metric-val');
      if (!vals || vals.length < 2) return null;
      const ret = (vals[0].textContent || '').trim();
      const eq = (vals[1].textContent || '').trim();
      if (!ret || ret === '--' || ret === '—') return null;
      return { ret, eq };
    } catch (_) {
      return null;
    }
  }

  function ensureShellDom() {
    // 1. Minimal Top Bar Right Actions
    const topFlex = document.querySelector('.topbar-flex');
    if (topFlex) {
      let actions = document.getElementById('dyApp4TopActions');
      if (!actions) {
        actions = document.createElement('div');
        actions.id = 'dyApp4TopActions';
        topFlex.appendChild(actions);
      }
      if (!actions.dataset.a4Bound) {
        actions.dataset.a4Bound = '1';
        actions.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-a4-top]');
          if (!btn) return;
          const act = btn.getAttribute('data-a4-top');
          if (act === 'kline') openKline();
          else if (act === 'login') {
            if (typeof window.openAuthModal === 'function') window.openAuthModal('login');
            else navigate('me');
          } else if (act === 'me') navigate('me');
        });
      }
    }

    // 2. Native Sub-Page Top Bar
    let bar = document.getElementById('dyApp4SubBar');
    if (!bar) {
      bar = document.createElement('header');
      bar.id = 'dyApp4SubBar';
      bar.setAttribute('aria-label', '二级页面导航');
      bar.innerHTML = `
        <button type="button" class="dy-app4-sub-back" data-a4-back="1"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i> 返回</button>
        <div class="dy-app4-sub-title" id="dyApp4SubTitle">详情</div>
        <button type="button" class="dy-app4-sub-home" data-a4-home="1">首页</button>`;
      document.body.insertBefore(bar, document.body.firstChild);
    }
    if (!bar.dataset.a4Bound) {
      bar.dataset.a4Bound = '1';
      bar.addEventListener('click', (e) => {
        if (e.target.closest('[data-a4-back]')) goBackFromSub();
        else if (e.target.closest('[data-a4-home]')) navigate('home');
      });
    }

    // 3. Native 4-Tab Bottom Navigation
    let nav = document.getElementById('dyApp4Nav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'dyApp4Nav';
      nav.setAttribute('aria-label', '移动端主导航');
      nav.innerHTML = `
        <button type="button" class="dy-app4-tab active" data-a4-tab="home"><i class="fa-solid fa-house" aria-hidden="true"></i><span>首页</span></button>
        <button type="button" class="dy-app4-tab" data-a4-tab="trade"><i class="fa-solid fa-bolt" aria-hidden="true"></i><span>调仓</span></button>
        <button type="button" class="dy-app4-tab" data-a4-tab="ledger"><i class="fa-solid fa-wallet" aria-hidden="true"></i><span>账本</span></button>
        <button type="button" class="dy-app4-tab" data-a4-tab="me"><i class="fa-solid fa-user" aria-hidden="true"></i><span>我的</span></button>`;
      document.body.appendChild(nav);
    }
    if (!nav.dataset.a4Bound) {
      nav.dataset.a4Bound = '1';
      nav.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-a4-tab]');
        if (!btn) return;
        const t = btn.getAttribute('data-a4-tab');
        if (typeof window.__dyMproHaptic === 'function') window.__dyMproHaptic(10);
        navigate(t);
      });
    }

    // 4. Clean 3-Card Home Container inside #tab-overview
    const ov = document.getElementById('tab-overview');
    if (ov) {
      let home = document.getElementById('dyApp4Home');
      if (!home) {
        home = document.createElement('div');
        home.id = 'dyApp4Home';
        ov.prepend(home);
      }
      if (!home.dataset.a4Bound) {
        home.dataset.a4Bound = '1';
        home.addEventListener('click', (e) => {
          if (e.target.closest('[data-a4-summary-retry]')) { refreshHomeSummary(true); return; }
          if (e.target.closest('[data-a4-live-retry]')) { fetchLiveState(true); return; }
          if (e.target.closest('[data-a4-privacy]')) {
            togglePrivacy();
            return;
          }
          const kRow = e.target.closest('[data-a4-kline]');
          if (kRow) {
            openKline(kRow.getAttribute('data-a4-kline'));
            return;
          }
          const go = e.target.closest('[data-a4-go]');
          if (go) {
            navigate(go.getAttribute('data-a4-go'));
            return;
          }
        });
      }
    }

    // 5. Clean Trade Header + Collapsible Lot Calculator + Guest Ledger inside #tab-calc
    const calc = document.getElementById('tab-calc');
    if (calc) {
      if (!document.getElementById('dyApp4TradeHead')) {
        const th = document.createElement('div');
        th.id = 'dyApp4TradeHead';
        th.innerHTML = `
          <div>
            <h2>本周实盘调仓</h2>
            <p>周五 14:55 窗口核对 · 资金留在您自己券商</p>
          </div>
          <button type="button" class="dy-app4-top-btn is-gold" data-a4-refresh-trade="1"><i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i> 刷新</button>`;
        calc.prepend(th);
        th.addEventListener('click', (e) => {
          if (!e.target.closest('[data-a4-refresh-trade]')) return;
          const auth = detectAuthState();
          if (auth.isVip) {
            const btn = document.querySelector('#calcStep1 .btn-primary, #calcStep1 button');
            if (btn) btn.click();
            else if (typeof window.refreshAllQuotes === 'function') window.refreshAllQuotes();
          } else {
            navigate('me');
          }
        });
      }
      if (!document.getElementById('dyApp4GuestLedger')) {
        const gl = document.createElement('div');
        gl.id = 'dyApp4GuestLedger';
        calc.appendChild(gl);
        gl.addEventListener('click', (e) => {
          if (e.target.closest('[data-a4-login]')) {
            if (typeof window.openAuthModal === 'function') window.openAuthModal('login');
            else navigate('me');
            return;
          }
          const go = e.target.closest('[data-a4-go]');
          if (go) navigate(go.getAttribute('data-a4-go'));
        });
      }
      const lotCard = document.getElementById('dyLotCalcCardR61');
      if (lotCard && !document.getElementById('dyApp4LotToggle')) {
        const tog = document.createElement('button');
        tog.type = 'button';
        tog.id = 'dyApp4LotToggle';
        tog.setAttribute('aria-expanded', String(state.lotOpen));
        tog.setAttribute('aria-controls', 'dyLotCalcCardR61');
        tog.innerHTML = `
          <span>免费工具 · ETF 100股手数计算器<small>输入金额与现价，一键算整百股数与佣金</small></span>
          <i class="fa-solid fa-chevron-down" id="dyApp4LotChev" aria-hidden="true"></i>`;
        lotCard.parentNode.insertBefore(tog, lotCard);
        tog.addEventListener('click', () => {
          state.lotOpen = !state.lotOpen;
          tog.setAttribute('aria-expanded', String(state.lotOpen));
          lotCard.classList.toggle('is-app4-open', state.lotOpen);
          const chev = document.getElementById('dyApp4LotChev');
          if (chev) chev.className = state.lotOpen ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down';
        });
      }
    }

    // 6. Native Grouped Menu inside #tab-account
    const acc = document.getElementById('tab-account');
    if (acc && !document.getElementById('dyApp4MeMenu')) {
      const menu = document.createElement('div');
      menu.id = 'dyApp4MeMenu';
      acc.appendChild(menu);
      menu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-a4-menu]');
        if (!btn) return;
        const act = btn.getAttribute('data-a4-menu');
        if (act === 'kline') openKline();
        else if (act === 'privacy') togglePrivacy();
        else if (act === 'classic') switchToClassicMode();
        else navigate(act);
      });
    }

    // 7. Restore App Mode Floating Pill (visible only in classic mobile mode)
    if (!document.getElementById('dyApp4RestorePill')) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.id = 'dyApp4RestorePill';
      pill.innerHTML = '<i class="fa-solid fa-mobile-screen" aria-hidden="true"></i> 回到 App 极简版';
      document.body.appendChild(pill);
      pill.addEventListener('click', () => {
        try { localStorage.setItem(MODE_KEY, 'app4'); } catch (_) {}
        applyApp4Mode();
        navigate('home');
      });
    }
  }

  function togglePrivacy() {
    state.privacy = !state.privacy;
    try { localStorage.setItem(MASK_KEY, state.privacy ? '1' : '0'); } catch (_) {}
    renderHome();
    renderMeMenu();
    if (typeof window.__dyMproToast === 'function') {
      window.__dyMproToast(state.privacy ? '已隐藏核心数值' : '已显示核心数值');
    }
  }

  function switchToClassicMode() {
    try { localStorage.setItem(MODE_KEY, 'classic'); } catch (_) {}
    document.documentElement.classList.remove('dy-app4-root', 'dy-app4-ready');
    document.body.classList.remove('dy-app4-on', 'dy-app4-sub', 'dy-app4-vip');
    document.body.removeAttribute('data-app4-view');
    if (typeof window.__syncMobileAppShellR69 === 'function') {
      try { window.__syncMobileAppShellR69(); } catch (_) {}
    }
    if (typeof window.switchTab === 'function') window.switchTab('overview');
  }

  // Keep focus on the same semantic control when new data replaces its markup.
  function replaceShellMarkup(host, markup) {
    const active = document.activeElement;
    const key = host.contains(active) ? Array.from(active.attributes).filter(a=>a.name.startsWith('data-a4-')).map(a=>[a.name,a.value]) : [];
    host.innerHTML = markup;
    if (key.length) {
      const replacement = Array.from(host.querySelectorAll('button')).find(e=>key.every(([name,value])=>e.getAttribute(name)===value));
      if (replacement?.getClientRects().length) replacement.focus({preventScroll:true});
    }
  }

  function renderTopActions() {
    const box = document.getElementById('dyApp4TopActions');
    if (!box) return;
    const auth = detectAuthState();
    const sig = `${auth.loggedIn ? 1 : 0}|${auth.isVip ? 1 : 0}|${auth.isAdmin ? 1 : 0}|${auth.userLabel}`;
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    let rightBtn = `<button type="button" class="dy-app4-top-btn is-gold" data-a4-top="login"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> 登录</button>`;
    if (auth.loggedIn) {
      const lbl = auth.isAdmin ? '管理员' : (auth.isVip ? 'VIP' : (auth.userLabel.slice(0, 6) || '我的'));
      rightBtn = `<button type="button" class="dy-app4-top-btn ${auth.isVip ? 'is-vip' : ''}" data-a4-top="me"><i class="fa-solid fa-crown" aria-hidden="true"></i> ${lbl}</button>`;
    }
    replaceShellMarkup(box, `<button type="button" class="dy-app4-top-btn" data-a4-top="kline"><i class="fa-solid fa-chart-line" aria-hidden="true"></i> K线</button>${rightBtn}`);
  }

  // Public backtest display only; the historical winner is NOT a forward signal.
  function homeSummaryMetrics(summary) {
    const flagshipKey = Catalog.resolveFlagshipKey(summary);
    const metric = summary?.variants?.[flagshipKey];
    if (!metric || !Number.isFinite(metric.totalReturnPct) || !Number.isFinite(metric.maxDrawdownPct)) return null;
    const signedPct = n => Number.isFinite(n) ? (n > 0 ? '+' : '') + n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}) + '%' : '—';
    const dd = Math.abs(metric.maxDrawdownPct);
    return {total: signedPct(metric.totalReturnPct), cagr: signedPct(metric.cagrPct), mdd: signedPct(-dd),
      calmar: dd > 0 && Number.isFinite(metric.cagrPct) ? (metric.cagrPct / dd).toFixed(2) : '—',
      endDate: String(summary.endDate || '').replace(/[^0-9-]/g,''), key: String(flagshipKey || '').replace(/[^a-z0-9_]/gi,'')};
  }

  async function refreshHomeSummary(force = false) {
    const retryMs = state.summaryStatus === 'error' ? 30000 : 300000;
    if (state.summaryPending) return;
    if (navigator.onLine === false) {
      if (!state.summary && state.summaryStatus !== 'error') {
        state.summaryStatus = 'error';
        if (state.view === 'home') renderHome();
      }
      return;
    }
    if (!force && Date.now() - state.summaryCheckedAt < retryMs) return;
    state.summaryPending = true;
    state.summaryStatus = 'loading';
    if (state.view === 'home') renderHome();
    try {
      const summary = await window.getPublicSummaryV2(force);
      if (!homeSummaryMetrics(summary)) throw Error('invalid public summary');
      state.summary = summary;
      state.summaryStatus = 'ready';
    } catch (_) {
      state.summary = null;
      state.summaryStatus = 'error';
    } finally {
      state.summaryPending = false;
      state.summaryCheckedAt = Date.now();
      if (state.view === 'home') renderHome();
    }
  }

  function updateHomeCountdown() {
    const text = '每周五 14:45–14:56 尾盘换仓', chip = document.querySelector('#dyApp4Home .dy-a4-fri-chip');
    if (chip && chip.textContent !== text) chip.textContent = text;
    return text;
  }

  function renderHome() {
    const home = document.getElementById('dyApp4Home');
    if (!home) return;
    const auth = detectAuthState();
    const s = authorizedLiveState();
    const reg = fmtRegime(s && s.regime);
    const masked = state.privacy;
    const metrics = homeSummaryMetrics(state.summary);
    const totalRet = masked ? '****' : (metrics?.total || '—');
    const cagr = masked ? '***' : (metrics?.cagr || '—');
    const mdd = masked ? '***' : (metrics?.mdd || '—');
    const calmar = masked ? '***' : (metrics?.calmar || '—');
    const summaryLabel = metrics ? '截至 ' + metrics.endDate : state.summaryStatus === 'error' ? '暂不可用' : '正在加载';
    const personal = s && auth.isVip ? readPersonalLedgerSnapshot() : null;
    const personalSectionHtml = personal
      ? `<section class="dy-a4-card dy-a4-personal-ledger-card">
        <div class="dy-a4-pl-head">
          <span class="dy-a4-pl-kicker">个人模拟账本</span>
          <span class="dy-a4-pl-tag">独立于历史回测</span>
        </div>
        <button type="button" class="dy-a4-personal-chip" data-a4-go="ledger"><span>我的账本</span><b>${masked ? '****' : personal.equity}</b><span>${masked ? '' : personal.ret}</span><i class="fa-solid fa-chevron-right" style="font-size:10px;opacity:.65" aria-hidden="true"></i></button>
      </section>`
      : '';

    const entries = s && s.weights
      ? Object.entries(s.weights).filter(([, w]) => Number(w) > 0.001).sort((a, b) => Number(b[1]) - Number(a[1]))
      : [];
    const asOf = s && s.as_of_date ? String(s.as_of_date).slice(5) : '';
    const friText = updateHomeCountdown();
    const homeSig = `${state.summaryStatus}|${JSON.stringify(metrics)}|${state.liveError}|${auth.loggedIn}|${auth.isVip}|${!!s}|${reg.label}|${masked ? 1 : 0}|${personal ? personal.equity + personal.ret : ''}|${asOf}|${entries.map(([c, w]) => c + ':' + Number(w).toFixed(4)).join(',')}`;
    if (home.dataset.sig === homeSig) return;
    home.dataset.sig = homeSig;

    const holdingsHtml = !s ? `<div class="dy-a4-locked-hold"><small>${auth.isVip ? (state.liveError ? '实时信号暂不可用，请重试。' : '正在核验会员权限及同步实时持仓…') : 'VIP 会员可查看本周标的与持仓权重'}</small></div>` : entries.length
      ? entries.map(([code, w]) => {
          const pct = (Number(w) * 100).toFixed(1) + '%';
          const barW = Math.max(8, Math.min(100, Number(w) * 100)).toFixed(1);
          const name = ETF_NAMES[code] || ('ETF ' + code);
          return `<button type="button" class="dy-a4-hold-row" data-a4-kline="${code}">
            <span>
              <span class="dy-a4-hold-name">${name}</span>
              <span class="dy-a4-hold-code">${code}</span>
            </span>
            <span class="dy-a4-bar-track"><span class="dy-a4-bar-fill" style="width:${barW}%"></span></span>
            <span class="dy-a4-w-badge">${masked ? '**%' : pct}</span>
          </button>`;
        }).join('')
      : `<button type="button" class="dy-a4-hold-row" data-a4-go="trade">
          <span>
            <span class="dy-a4-hold-name">正在同步本周目标持仓…</span>
            <span class="dy-a4-hold-code">${getFlagshipName()} 纯机构慢档</span>
          </span>
          <span class="dy-a4-bar-track"><span class="dy-a4-bar-fill" style="width:0%"></span></span>
          <span class="dy-a4-w-badge">--</span>
        </button>
        <button type="button" class="dy-a4-hold-row" data-a4-go="trade">
          <span>
            <span class="dy-a4-hold-name">同步策略最新仓位权重</span>
            <span class="dy-a4-hold-code">周五收盘自动轮动</span>
          </span>
          <span class="dy-a4-bar-track"><span class="dy-a4-bar-fill" style="width:0%"></span></span>
          <span class="dy-a4-w-badge">--</span>
        </button>`;

    replaceShellMarkup(home, `
      <section class="dy-a4-card dy-a4-hero dy-a4-decision">
        <div class="dy-a4-hero-top">
          <span class="dy-a4-regime-pill ${reg.tone}"><span class="dy-a4-regime-dot"></span>${reg.label}</span>
          <button type="button" class="dy-a4-eye-btn" data-a4-privacy="1" aria-label="${masked ? '显示数值' : '隐藏数值'}">
            <i class="fa-regular ${masked ? 'fa-eye-slash' : 'fa-eye'}" aria-hidden="true"></i>
          </button>
        </div>
        <div class="dy-a4-sec-head">
          <div class="dy-a4-sec-title"><span>本周目标持仓</span>${asOf ? `<span class="dy-a4-sec-date">${asOf}</span>` : ''}</div>
          <span class="dy-a4-fri-chip">${friText}</span>
        </div>
        <div class="dy-a4-hold-list">${holdingsHtml}</div>
        ${s ? '<div class="dy-a4-hold-foot"><span>点任意标的看 VIP K 线走势</span><span>每周五收盘统一调仓</span></div>' : ''}
        ${auth.isVip && !s ? '<button type="button" class="dy-a4-cta" data-a4-live-retry="1">重新核验 / 同步</button>' : `<button type="button" class="dy-a4-cta" data-a4-go="${s ? 'trade' : 'me'}"><i class="fa-solid ${s ? 'fa-bolt' : 'fa-lock'}" aria-hidden="true"></i> ${s ? '核对本周调仓' : '登录 / 开通 VIP'}</button>`}
      </section>

      ${personalSectionHtml}

      <section class="dy-a4-card dy-a4-performance">
        <div class="dy-a4-hero-label">近 6 年历史模拟回测 · ${summaryLabel}</div>
        <div class="dy-a4-hero-val">${totalRet}</div>
        ${state.summaryStatus === 'error' ? '<button type="button" class="dy-app4-top-btn" data-a4-summary-retry="1">重试历史摘要</button>' : ''}
        <div class="dy-a4-summary-note">历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。</div>
        <div class="dy-a4-kpis">
          <div class="dy-a4-kpi"><span>年化收益</span><strong class="is-up">${cagr}</strong></div>
          <div class="dy-a4-kpi"><span>最大回撤</span><strong class="is-down">${mdd}</strong></div>
          <div class="dy-a4-kpi"><span>卡玛比率</span><strong class="is-gold">${calmar}</strong></div>
        </div>
      </section>

      <section class="dy-a4-grid2" aria-label="深度功能入口">
        <button type="button" class="dy-a4-tile" data-a4-go="sub-news">
          <span class="dy-a4-tile-ico is-blue"><i class="fa-solid fa-satellite-dish" aria-hidden="true"></i></span>
          <strong>盘面情报</strong>
          <small>宏观与 ETF 雷达</small>
        </button>
        <button type="button" class="dy-a4-tile" data-a4-go="sub-tdx">
          <span class="dy-a4-tile-ico"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>
          <strong>策略与曲线</strong>
          <small>6 年历史模拟曲线</small>
        </button>
        <button type="button" class="dy-a4-tile" data-a4-go="sub-sim">
          <span class="dy-a4-tile-ico is-red"><i class="fa-solid fa-calculator" aria-hidden="true"></i></span>
          <strong>收益试算</strong>
          <small>本金与复利模拟</small>
        </button>
        <button type="button" class="dy-a4-tile" data-a4-go="sub-public">
          <span class="dy-a4-tile-ico is-green"><i class="fa-solid fa-receipt" aria-hidden="true"></i></span>
          <strong>公开模拟账本</strong>
          <small>历史回填与模拟流水</small>
        </button>
      </section>`);
  }

  function renderGuestLedger() {
    const gl = document.getElementById('dyApp4GuestLedger');
    if (!gl) return;
    const pub = readPublicLedgerSnapshot();
    const glSig = pub ? `${pub.ret}|${pub.eq}` : 'empty';
    if (gl.dataset.sig === glSig) return;
    gl.dataset.sig = glSig;
    const pubCard = pub
      ? `<section class="dy-a4-card">
          <div class="dy-a4-sec-head" style="margin-bottom:8px;">
            <div class="dy-a4-sec-title"><span>云端公开示范账本</span></div>
            <span class="dy-a4-sec-date">延迟 7 天公示</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:12px;">
            <div><div style="font-size:11px;color:#848E9C;">公开示范模拟账本累计收益</div><div style="font-size:24px;font-weight:800;color:#F6465D;font-variant-numeric:tabular-nums;">${pub.ret}</div></div>
            <div style="text-align:right;"><div style="font-size:11px;color:#848E9C;">公开累计盈亏</div><div style="font-size:16px;font-weight:700;color:#EAECEF;font-variant-numeric:tabular-nums;">${pub.eq}</div></div>
          </div>
          <p style="margin:0 0 10px;font-size:11.5px;line-height:1.55;color:#94A3B8;">2026-11-06 至 2026-12-11 为旧版 4.1 P60 历史回填，不计作当前旗舰 DY-Alpha 6.4 业绩；旧版 6.2 已于 2026-12-19 升级为 6.3，并于 2026-12-23 升级为 DY-Alpha 6.4。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。</p>
          <button type="button" class="dy-app4-top-btn" style="width:100%;height:38px;border-radius:11px;" data-a4-go="sub-public">查看公开示范账本与流水 ›</button>
        </section>`
      : `<section class="dy-a4-card">
          <div class="dy-a4-sec-head" style="margin-bottom:8px;">
            <div class="dy-a4-sec-title"><span>云端公开示范账本</span></div>
            <span class="dy-a4-sec-date">模拟账本口径</span>
          </div>
          <p style="margin:0 0 12px;font-size:12.5px;color:#94A3B8;line-height:1.5;">查看公开模拟净值曲线与历史调仓流水。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。</p>
          <button type="button" class="dy-app4-top-btn" style="width:100%;height:38px;border-radius:11px;" data-a4-go="sub-public">查看公开示范账本与流水 ›</button>
        </section>`;

    replaceShellMarkup(gl, `
      <section class="dy-a4-guest-hero">
        <span class="dy-a4-regime-pill"><span class="dy-a4-regime-dot"></span>7×24 云端全自动复利记账</span>
        <h2>我的个人自动账本</h2>
        <p>输入本金即可按每周策略模拟跟踪持仓和复利净值，无需绑定银行卡或券商密码。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。</p>
        <ul class="dy-a4-guest-list">
          <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i> 资金追加 / 转出与净值核算</li>
          <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i> 调仓页带入持仓，计算买卖差额</li>
          <li><i class="fa-solid fa-circle-check" aria-hidden="true"></i> 多端云同步与收益战报</li>
        </ul>
        <button type="button" class="dy-a4-cta" style="margin-top:0;" data-a4-login="1">
          <i class="fa-solid fa-crown" aria-hidden="true"></i> 登录 / 开通 VIP 开启账本
        </button>
      </section>
      ${pubCard}`);
  }

  function renderMeMenu() {
    const menu = document.getElementById('dyApp4MeMenu');
    if (!menu) return;
    const auth = detectAuthState();
    const mSig = `${auth.isAdmin ? 1 : 0}|${state.privacy ? 1 : 0}`;
    if (menu.dataset.sig === mSig) return;
    menu.dataset.sig = mSig;
    const adminRow = auth.isAdmin
      ? `<button type="button" class="dy-a4-menu-row" data-a4-menu="sub-admin">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><span>管理后台</span></span>
          <span class="dy-a4-menu-right">系统运维 <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>`
      : '';
    replaceShellMarkup(menu, `
      <div class="dy-a4-menu-group">
        <div class="dy-a4-menu-title">数据与深度工具</div>
        <button type="button" class="dy-a4-menu-row" data-a4-menu="kline">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-chart-line" aria-hidden="true"></i><span>VIP K 线行情终端</span></span>
          <span class="dy-a4-menu-right">日/周 K 线 <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
        <button type="button" class="dy-a4-menu-row" data-a4-menu="sub-news">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-satellite-dish" aria-hidden="true"></i><span>盘面情报与宏观雷达</span></span>
          <span class="dy-a4-menu-right"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
        <button type="button" class="dy-a4-menu-row" data-a4-menu="sub-tdx">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-chart-line" aria-hidden="true"></i><span>6 年策略曲线与规则</span></span>
          <span class="dy-a4-menu-right"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
        <button type="button" class="dy-a4-menu-row" data-a4-menu="sub-sim">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-calculator" aria-hidden="true"></i><span>复利收益试算器</span></span>
          <span class="dy-a4-menu-right"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
        <button type="button" class="dy-a4-menu-row" data-a4-menu="sub-public">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-receipt" aria-hidden="true"></i><span>公开示范账本</span></span>
          <span class="dy-a4-menu-right"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
      </div>
      <div class="dy-a4-menu-group">
        <div class="dy-a4-menu-title">界面与偏好</div>
        <button type="button" class="dy-a4-menu-row" data-a4-menu="privacy">
          <span class="dy-a4-menu-left"><i class="fa-regular ${state.privacy ? 'fa-eye-slash' : 'fa-eye'}" aria-hidden="true"></i><span>核心数值隐私隐藏</span></span>
          <span class="dy-a4-menu-right">${state.privacy ? '已开启' : '已关闭'} <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
        ${adminRow}
        <button type="button" class="dy-a4-menu-row" data-a4-menu="classic">
          <span class="dy-a4-menu-left"><i class="fa-solid fa-table-columns" aria-hidden="true"></i><span>切换为经典网页版</span></span>
          <span class="dy-a4-menu-right">传统多栏 <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>
        </button>
      </div>`);
  }

  function ensureFinalApp4Styles() {
    const STYLE_ID = 'dyApp4FinalStyle_202612137';
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
@media (max-width: 768px), (max-width: 1100px) and (max-height: 600px) and (orientation: landscape) and (pointer: coarse) {
  /* 1. Kill 164px black bottom void (legacy html 68px + body 78px double padding) & 0.4px subpixel overflow */
  html.dy-app4-root {
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    overflow-x: clip !important;
    background: #0B0E11 !important;
    scroll-padding-bottom: 0 !important;
  }
  html.dy-app4-root body.dy-app4-on {
    width: 100% !important;
    max-width: 100% !important;
    overflow-x: clip !important;
    margin: 0 !important;
    padding-top: 0 !important;
    padding-left: 0 !important;
    padding-right: 0 !important;
    padding-bottom: calc(68px + env(safe-area-inset-bottom)) !important;
    min-height: 0 !important;
    box-sizing: border-box !important;
  }
  html.dy-app4-root body.dy-app4-on.dy-app4-sub {
    padding-bottom: calc(18px + env(safe-area-inset-bottom)) !important;
  }
  html.dy-app4-root body.dy-app4-on .container {
    width: 100% !important;
    max-width: 100% !important;
    padding: 10px max(14px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left)) !important;
    box-sizing: border-box !important;
  }
  html.dy-app4-root body.dy-app4-on #mobileNav,
  html.dy-app4-root body.dy-app4-on #mobileNav.mobile-nav,
  html.dy-app4-root body.dy-app4-on #mobileNav.admin-mode,
  html.dy-app4-root body.dy-app4-on .mobile-nav.admin-mode,
  html.dy-app4-root body.dy-app4-on footer,
  html.dy-app4-root body.dy-app4-on #dyInstitutionalFooterR59,
  html.dy-app4-root body.dy-app4-on #dyEnterpriseFooter {
    display: none !important;
  }

  /* 2. Fix bottom dock z-index (below modals!) + remove harsh touch focus ring */
  html.dy-app4-root body.dy-app4-on:not(.dy-app4-sub) #dyApp4Nav {
    z-index: 900 !important;
    left: 0 !important;
    right: 0 !important;
    width: auto !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
  html.dy-app4-root body.dy-app4-on.dy-app4-sub #dyApp4SubBar {
    z-index: 910 !important;
    background: #0B0E11 !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
  html.dy-app4-root body.dy-app4-on .intel-filter-toolbar {
    position: sticky !important;
    top: calc(50px + env(safe-area-inset-top)) !important;
    z-index: 85 !important;
    background: #0B0E11 !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    border: 1px solid rgba(255, 255, 255, 0.12) !important;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.72) !important;
  }
  html.dy-app4-root body.dy-app4-on .dy-lot-pill-r61,
  html.dy-app4-root body.dy-app4-on #dyLotCopyBtnR61 {
    min-height: 40px !important;
    padding: 6px 12px !important;
    font-size: 12.5px !important;
  }
  html.dy-app4-root body.dy-app4-on .modal-backdrop,
  html.dy-app4-root body.dy-app4-on #authModal,
  html.dy-app4-root body.dy-app4-on #autoReportModal,
  html.dy-app4-root body.dy-app4-on #dyVipKlineGateModal,
  html.dy-app4-root body.dy-app4-on #dyFridayChecklistModal {
    z-index: 1350 !important;
  }
  html.dy-app4-root body.dy-app4-on #authModal .modal-card,
  html.dy-app4-root body.dy-app4-on .modal-backdrop .modal-card {
    padding-bottom: calc(26px + env(safe-area-inset-bottom)) !important;
    max-height: min(90dvh, calc(var(--dy-auth-visible-height, 100dvh) - 8px)) !important;
  }
  html.dy-app4-root body.dy-app4-on .dy-app4-tab:focus:not(:focus-visible),
  html.dy-app4-root body.dy-app4-on .dy-app4-top-btn:focus:not(:focus-visible),
  html.dy-app4-root body.dy-app4-on .dy-a4-tile:focus:not(:focus-visible),
  html.dy-app4-root body.dy-app4-on .dy-a4-menu-row:focus:not(:focus-visible),
  html.dy-app4-root body.dy-app4-on .dy-app4-sub-back:focus:not(:focus-visible),
  html.dy-app4-root body.dy-app4-on .dy-app4-sub-home:focus:not(:focus-visible) {
    outline: none !important;
    box-shadow: none !important;
  }

  /* 3. Fit Home 3-Card Layout (incl. complete 2x2 Explore Grid) cleanly inside 390x844 above dock */
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] #dyApp4Home {
    gap: 10px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-card {
    padding: 13px 14px !important;
    border-radius: 16px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-hero-label {
    margin-top: 9px !important;
    font-size: 11.5px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-hero-val {
    font-size: 32px !important;
    margin-top: 2px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-kpis {
    margin-top: 10px !important;
    padding-top: 10px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-cta {
    margin-top: 11px !important;
    height: 41px !important;
    font-size: 14px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-sec-head {
    margin-bottom: 8px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-hold-list {
    gap: 6px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-hold-row {
    padding: 8px 11px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-hold-foot {
    margin-top: 7px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-grid2 {
    gap: 8px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-tile {
    padding: 11px 12px !important;
    gap: 5px !important;
    border-radius: 14px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-tile-ico {
    width: 30px !important;
    height: 30px !important;
    font-size: 13.5px !important;
    border-radius: 9px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-tile strong {
    font-size: 13.5px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="home"] .dy-a4-tile small {
    font-size: 11px !important;
  }

  /* 4. Fix Tab 4 Me: enforce single auth card, crisp PWA right-aligned button, compact membership card */
  html.dy-app4-root body.dy-app4-on #tab-account #accountPanelBody .card.dy-mpro-auth-hidden,
  html.dy-app4-root body.dy-app4-on #accountPanelBody .dy-mpro-auth-hidden {
    display: none !important;
  }
  html.dy-app4-root body.dy-app4-on #pwaInstallCardR58 {
    flex-wrap: nowrap !important;
    align-items: center !important;
    gap: 10px !important;
  }
  html.dy-app4-root body.dy-app4-on #pwaInstallCardR58 > div:first-child {
    flex: 1 1 auto !important;
    min-width: 0 !important;
  }
  html.dy-app4-root body.dy-app4-on #pwaInstallCardR58 button {
    flex: 0 0 auto !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="me"] #accountPanelBody > .page-intro {
    display: none !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="me"] #dyApp4MeMenu {
    margin-top: 10px !important;
    margin-bottom: 12px !important;
  }

  /* 5. Fix Tab 2 Trade & Sub-TDX: trim bloated repetitive VIP promo grid & side box on guest view */
  html.dy-app4-root body.dy-app4-on[data-app4-view="trade"] #vipCalcGate .member-benefits,
  html.dy-app4-root body.dy-app4-on[data-app4-view="trade"] #vipCalcGate .vip-gate-side,
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-tdx"] #vipTdxGate .member-benefits,
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-tdx"] #vipTdxGate .vip-gate-side {
    display: none !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="trade"] #vipCalcGate .vip-gate-card,
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-tdx"] #vipTdxGate .vip-gate-card {
    padding: 15px 14px !important;
    margin-top: 10px !important;
  }

  /* 6. Fix Sub-Page Market Intel: zero left/right clipping on #macroRadarCard + compact VIP frosted preview */
  html.dy-app4-root body.dy-app4-on #tab-news,
  html.dy-app4-root body.dy-app4-on #marketIntelHost,
  html.dy-app4-root body.dy-app4-on #macroRadarCard {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    box-sizing: border-box !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard {
    padding: 13px 12px !important;
    overflow: hidden !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard > *,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-head,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-title-wrap,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-title-wrap > div,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-controls,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-tabs,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi-grid,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-stage,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-svg-wrap,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-intel-banner {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    box-sizing: border-box !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-controls {
    display: flex !important;
    flex-direction: column !important;
    align-items: flex-start !important;
    gap: 8px !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-title,
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-sub {
    white-space: normal !important;
    overflow-wrap: anywhere !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi-grid {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi {
    padding: 11px !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi-label {
    font-size: 11px !important;
    flex-wrap: wrap !important;
    gap: 2px 4px !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi-val {
    font-size: 14.5px !important;
    gap: 4px !important;
  }
  html.dy-app4-root body.dy-app4-on #macroRadarCard .mr-kpi-delta {
    font-size: 11px !important;
  }
  html.dy-app4-root body.dy-app4-on #marketIntelHost .intel-frosted-wrap {
    max-height: 235px !important;
    overflow: hidden !important;
  }
  html.dy-app4-root body.dy-app4-on #marketIntelHost .intel-frosted-blur {
    max-height: 220px !important;
    overflow: hidden !important;
  }
  html.dy-app4-root body.dy-app4-on #marketIntelHost .intel-frosted-overlay {
    padding: 14px 12px !important;
    justify-content: center !important;
  }

  /* 7. Fix Sub-Page Public Ledger: full subtitle (no ... clamp), inline buttons, compact trade list spacing */
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-public"] #publicLedgerCard .card-sub {
    display: block !important;
    -webkit-line-clamp: unset !important;
    overflow: visible !important;
    font-size: 12px !important;
    line-height: 1.5 !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-public"] #publicLedgerCard .card-head > div:last-child {
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    gap: 8px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-public"] #publicLedgerCard .spot-status {
    flex: 1 1 100% !important;
    order: 3 !important;
    font-size: 11.5px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-public"] #tab-overview > .grid-2 > .card:first-child .card-head {
    margin-bottom: 8px !important;
    padding-bottom: 8px !important;
  }
  html.dy-app4-root body.dy-app4-on[data-app4-view="sub-public"] #publicLiveLedgerView .scope-note {
    margin: 0 0 10px !important;
    padding: 8px 10px !important;
    font-size: 11.5px !important;
  }
}
`;
    document.head.appendChild(st);
  }

  function resetScrollTop() {
    window.scrollTo({top:0,left:0,behavior:'instant'});
  }

  function enforceSingleGuestAuthCard(paneOverride) {
    if (!isApp4Active()) return;
    const acc = document.getElementById('accountPanelBody');
    if (!acc) return;
    const loginFb = acc.querySelector('#pageLoginFb');
    const regFb = acc.querySelector('#pageRegFb');
    const loginCard = loginFb && loginFb.closest('.card');
    const regCard = regFb && regFb.closest('.card');
    if (loginCard && regCard) {
      let tabs = acc.querySelector('#dyMproGuestAuthTabs');
      if (!tabs) {
        tabs = document.createElement('div');
        tabs.id = 'dyMproGuestAuthTabs';
        tabs.className = 'dy-mpro-auth-tabs';
        tabs.innerHTML =
          '<button type="button" class="dy-mpro-auth-tab is-active" data-auth-pane="login">登录账号</button>' +
          '<button type="button" class="dy-mpro-auth-tab" data-auth-pane="register">免费注册</button>';
        const grid = loginCard.parentNode;
        if (grid && grid.parentNode) grid.parentNode.insertBefore(tabs, grid);
      }
      const pane = paneOverride || tabs.dataset.a4Pane || tabs.dataset.pane || 'login';
      tabs.dataset.a4Pane = pane;
      tabs.dataset.pane = pane;
      tabs.querySelectorAll('.dy-mpro-auth-tab').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-auth-pane') === pane);
      });
      const showLogin = pane === 'login';
      loginCard.classList.toggle('dy-mpro-auth-hidden', !showLogin);
      loginCard.hidden = !showLogin;
      if (!showLogin) loginCard.style.setProperty('display', 'none', 'important');
      else loginCard.style.removeProperty('display');

      regCard.classList.toggle('dy-mpro-auth-hidden', showLogin);
      regCard.hidden = showLogin;
      if (showLogin) regCard.style.setProperty('display', 'none', 'important');
      else regCard.style.removeProperty('display');

      if (!tabs.dataset.a4Bound) {
        tabs.dataset.a4Bound = '1';
        tabs.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-auth-pane]');
          if (!btn) return;
          e.stopPropagation();
          enforceSingleGuestAuthCard(btn.getAttribute('data-auth-pane'));
        }, true);
      }
    }

    // Place native grouped menu directly below auth/account card (above long membershipInfo table)
    const menu = document.getElementById('dyApp4MeMenu');
    const mem = document.getElementById('membershipInfo');
    if (menu && mem && mem.parentNode === acc && menu.nextSibling !== mem) {
      acc.insertBefore(menu, mem);
    }
  }

  function syncBodyClasses() {
    const active = isApp4Active();
    document.documentElement.classList.toggle('dy-app4-root', active);
    document.body.classList.toggle('dy-app4-on', active);
    if (!active) {
      document.body.classList.remove('dy-app4-sub', 'dy-app4-vip');
      document.body.removeAttribute('data-app4-view');
      return;
    }
    const auth = detectAuthState();
    document.body.classList.toggle('dy-app4-vip', auth.isVip);
    const isSub = state.view.startsWith('sub-');
    document.body.classList.toggle('dy-app4-sub', isSub);
    if (document.body.getAttribute('data-app4-view') !== state.view) document.body.setAttribute('data-app4-view', state.view);

    const subTitle = document.getElementById('dyApp4SubTitle');
    if (subTitle && isSub) {
      const title = SUB_TITLES[state.view] || '详情';
      if (subTitle.textContent !== title) subTitle.textContent = title;
    }

    document.querySelectorAll('#dyApp4Nav .dy-app4-tab').forEach((btn) => {
      const selected = !isSub && btn.getAttribute('data-a4-tab') === state.view;
      btn.classList.toggle('active', selected);
      if (selected && btn.getAttribute('aria-current') !== 'page') btn.setAttribute('aria-current','page');
      else if (!selected && btn.hasAttribute('aria-current')) btn.removeAttribute('aria-current');
    });
  }

  function callOriginalSwitchTab(tabId) {
    if (typeof window.__dyApp4OrigSwitchTab === 'function') {
      state.internalSwitch = true;
      try { window.__dyApp4OrigSwitchTab(tabId, {preserveScroll:true}); } finally { state.internalSwitch = false; }
    } else if (typeof window.switchTab === 'function') {
      state.internalSwitch = true;
      try { window.switchTab(tabId, {preserveScroll:true}); } finally { state.internalSwitch = false; }
    }
  }

  const APP4_HASHES = Object.fromEntries(Object.entries(window.DingyingRoutes).map(([key,route]) => [route.mobile,key]));
  function viewFromHash() {
    return window.DingyingRoutes[window.DingyingRouteKey(window.location.hash) || 'overview'].mobile;
  }

  function navigate(targetView, opts) {
    if (!isApp4Active()) return;
    ensureFinalApp4Styles();
    ensureShellDom();
    if (!APP4_HASHES[targetView]) targetView = 'home';
    if (targetView === 'sub-admin' && !detectAuthState().isAdmin) targetView = 'home';
    const isSub = targetView.startsWith('sub-');
    const wasSub = state.view.startsWith('sub-');
    if (isSub && !wasSub) state.returnView = state.view;
    try {
      const hash = '#' + APP4_HASHES[targetView];
      const prior = window.history.state || {};
      if (opts?.fromPop) {
        if (prior.dyApp4Return && isSub) state.returnView = prior.dyApp4Return;
        if (!prior.dyTvModal && window.location.hash !== hash) window.history.replaceState({dyApp4View:targetView},'',hash);
      } else if (isSub && !wasSub) {
        window.history.replaceState({dyApp4View:state.view},'', '#' + APP4_HASHES[state.view]);
        window.history.pushState({dyApp4View:targetView,dyApp4Return:state.returnView},'',hash);
      } else if (window.location.hash !== hash) {
        window.history.replaceState({dyApp4View:targetView,...(isSub && prior.dyApp4Return ? {dyApp4Return:prior.dyApp4Return} : {})},'',hash);
      }
    } catch (_) {}
    state.view = targetView;

    if (targetView === 'home' || targetView === 'sub-sim' || targetView === 'sub-public') {
      callOriginalSwitchTab('overview');
    } else if (targetView === 'trade') {
      callOriginalSwitchTab('calc');
      if (typeof window.setCalcSubView === 'function') {
        try { window.setCalcSubView('workbench'); } catch (_) {}
      }
    } else if (targetView === 'ledger') {
      callOriginalSwitchTab('calc');
      if (typeof window.setCalcSubView === 'function') {
        try { window.setCalcSubView('ledger'); } catch (_) {}
      }
    } else if (targetView === 'me') {
      callOriginalSwitchTab('account');
    } else if (targetView === 'sub-news') {
      callOriginalSwitchTab('news');
    } else if (targetView === 'sub-tdx') {
      callOriginalSwitchTab('tdx');
    } else if (targetView === 'sub-admin') {
      callOriginalSwitchTab('admin');
    }

    syncBodyClasses();
    renderTopActions();
    if (targetView === 'home') { renderHome(); refreshHomeSummary(false); fetchLiveState(false); }
    if (targetView === 'ledger') renderGuestLedger();
    if (targetView === 'me') {
      renderMeMenu();
      enforceSingleGuestAuthCard();
    }

    resetScrollTop();

    requestAnimationFrame(() => {
      try {
        if (!isApp4Active() || state.view !== targetView) return;
        if (targetView === 'sub-tdx') {
          if (typeof window.renderBacktestRefChart === 'function') window.renderBacktestRefChart();
          if (window.DingyingTradingViewCharts && typeof window.DingyingTradingViewCharts.renderRefBacktestTv === 'function') {
            window.DingyingTradingViewCharts.renderRefBacktestTv();
          }
        } else if (targetView === 'sub-public') {
          if (typeof window.renderPublicLiveOverview === 'function') window.renderPublicLiveOverview();
        } else if (targetView === 'sub-sim') {
          if (typeof window.renderOverviewWealthSimulator === 'function') window.renderOverviewWealthSimulator();
        } else if (targetView === 'me') {
          enforceSingleGuestAuthCard();
        }
        window.dispatchEvent(new Event('resize'));
      } catch (_) {}
    });
  }

  function goBackFromSub() {
    const dest = state.returnView && !state.returnView.startsWith('sub-') ? state.returnView : 'home';
    if (state.view.startsWith('sub-') && window.history.state?.dyApp4Return) { window.history.back(); return; }
    navigate(dest, { fromPop: true });
  }

  async function fetchLiveState(force) {
    const token = currentVipToken();
    if (!token || !isApp4Active()) {
      if (state.live || state.livePending) clearPrivateLive();
      renderHome();
      return;
    }
    if (state.liveToken && state.liveToken !== token) clearPrivateLive();
    if (!force && navigator.onLine === false) return;
    if (!force && authorizedLiveState() && Date.now() - state.liveCheckedAt < 45000) return;
    if (state.livePending === token) return;
    if (!force && state.liveAttemptToken === token && Date.now() - state.liveAttemptAt < 15000) return;
    state.liveAttemptToken = token;
    state.liveAttemptAt = Date.now();
    const epoch = ++state.liveEpoch;
    state.livePending = token;
    try {
      const data = await window.apiRequest('/api/dy-alpha5/live-state', { method: 'GET' });
      if (epoch !== state.liveEpoch || token !== currentVipToken()) return;
      if (data?.ok && data.state && typeof data.state.weights === 'object') {
        state.live = data.state;
        state.liveToken = token;
        state.liveCheckedAt = Date.now();
        state.liveError = false;
      } else { clearPrivateLive(); state.liveError = true; }
    } catch (_) {
      if (epoch === state.liveEpoch) { clearPrivateLive(); state.liveError = true; }
    } finally {
      if (epoch === state.liveEpoch) state.livePending = null;
      renderHome();
    }
  }

  function onPrivateAuthChanged() {
    const token = currentVipToken();
    if (!token || (state.liveToken && state.liveToken !== token) || (state.livePending && state.livePending !== token)) clearPrivateLive();
    renderHome();
    if (token && isApp4Active()) fetchLiveState(false);
  }

  function wrapGlobalNavHooks() {
    if (typeof window.switchTab === 'function' && !window.__dyApp4OrigSwitchTab) {
      window.__dyApp4OrigSwitchTab = window.switchTab;
      window.switchTab = function dyApp4WrappedSwitchTab(id, opts) {
        if (!isApp4Active() || state.internalSwitch) {
          return window.__dyApp4OrigSwitchTab.apply(this, arguments);
        }
        const key = window.DingyingRouteKey(id);
        if (key) navigate(window.DingyingRoutes[key].mobile);
        else return window.__dyApp4OrigSwitchTab.apply(this, arguments);
      };
    }
    if (typeof window.openPersonalLedger === 'function' && !window.__dyApp4OrigOpenLedger) {
      window.__dyApp4OrigOpenLedger = window.openPersonalLedger;
      window.openPersonalLedger = function dyApp4WrappedOpenLedger() {
        if (!isApp4Active()) return window.__dyApp4OrigOpenLedger.apply(this, arguments);
        navigate('ledger');
      };
    }
  }

  function applyApp4Mode() {
    ensureFinalApp4Styles();
    ensureShellDom();
    wrapGlobalNavHooks();
    syncBodyClasses();
    if (!isApp4Active()) return;
    renderTopActions();
    renderHome();
    renderGuestLedger();
    renderMeMenu();
    enforceSingleGuestAuthCard();
  }

  function boot() {
    try { if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'; } catch (_) {}
    applyApp4Mode();
    if (isApp4Active()) refreshHomeSummary(false);
    fetchLiveState(false);
    window.addEventListener('dy-auth-state-changed', onPrivateAuthChanged);
    window.addEventListener('storage', e => { if (e.key === 'etf_dashboard_session_token_v1' || e.key === null) { clearPrivateLive(); onPrivateAuthChanged(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && isApp4Active()) { onPrivateAuthChanged(); refreshHomeSummary(false); } });
    window.addEventListener('online', () => {
      if (!isApp4Active() || document.hidden || state.view !== 'home') return;
      if (state.summaryStatus === 'error' || !state.summary) refreshHomeSummary(true);
      if (currentVipToken() && (state.liveError || !authorizedLiveState())) fetchLiveState(true);
    });
    setInterval(() => {
      if (!isApp4Active() || document.hidden) return;
      const token = currentVipToken();
      if (!token && (state.live || state.livePending)) { clearPrivateLive(); renderHome(); }
      if (state.view !== 'home') return;
      updateHomeCountdown();
      if (token) {
        if (state.live && !authorizedLiveState()) renderHome();
        fetchLiveState(false);
      }
      refreshHomeSummary(false);
    }, 1000);

    // Cold-start on a primary 4-Tab view unless URL hash explicitly requests a sub-page
    if (isApp4Active()) {
      const desired = viewFromHash();

      const prePaintedView = document.body.getAttribute('data-app4-view');
      if (prePaintedView === desired && desired === 'home') {
        state.view = 'home';
        syncBodyClasses();
        renderTopActions();
        renderHome();
        resetScrollTop();
      } else {
        navigate(desired, {fromPop:true});
      }
    }

    const syncHistoryView = () => {
      if (!isApp4Active()) return;
      const next = viewFromHash();
      if (next !== state.view) navigate(next, {fromPop:true});
    };
    window.addEventListener('popstate', syncHistoryView);
    window.addEventListener('hashchange', syncHistoryView);
    window.addEventListener('resize', () => {
      const wasOn = document.body.classList.contains('dy-app4-on');
      const shouldOn = isApp4Active();
      if (wasOn !== shouldOn) {
        const route = window.DingyingRouteKey(window.location.hash) || 'overview';
        applyApp4Mode();
        if (shouldOn) navigate(window.DingyingRoutes[route].mobile, {fromPop:true});
        else window.__dyApp4OrigSwitchTab?.(route, {preserveScroll:true});
      }
    });

    // Coalesce actual host changes rather than repeatedly remounting the shell for 21 seconds.
    let shellFrame = 0;
    const scheduleShellSync = () => {
      if (shellFrame || !isApp4Active()) return;
      shellFrame = requestAnimationFrame(() => {
        shellFrame = 0;
        if (!isApp4Active()) return;
        ensureShellDom();
        syncBodyClasses();
        renderTopActions();
        if (state.view === 'home') renderHome();
        if (state.view === 'ledger') renderGuestLedger();
        if (state.view === 'me') { renderMeMenu(); enforceSingleGuestAuthCard(); }
      });
    };
    window.addEventListener('dy-auth-state-changed', scheduleShellSync);
    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(scheduleShellSync);
      for (const id of ['userBar','accountPanelBody','publicLiveKpis','myLiveKpis']) {
        const host = document.getElementById(id);
        if (host) observer.observe(host,{childList:true,subtree:true,characterData:true});
      }
      const calc = document.getElementById('tab-calc');
      if (calc) new MutationObserver(() => {
        if (document.getElementById('dyLotCalcCardR61') && !document.getElementById('dyApp4LotToggle')) scheduleShellSync();
      }).observe(calc,{childList:true,subtree:true});
    }

  }

  window.DingyingMobileApp4 = {
    version: '2026-12-23.65',
    navigate,
    goBack: goBackFromSub,
    switchToClassicMode
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
