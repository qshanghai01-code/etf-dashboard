(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__DY_TV_CHARTS_INIT__) return;
  window.__DY_TV_CHARTS_INIT__ = true;

  /* 100% 沿用鼎盈线上 Institutional Obsidian Terminal (机构黑曜石暗夜黑金) 视觉体系 */
  var DY_CARD = '#0b0d11';
  var DY_SURFACE = '#111318';
  var DY_CANVAS_SUB = '#08090c';
  var DY_GRID = 'rgba(255, 255, 255, 0.045)';
  var DY_BORDER = 'rgba(255, 255, 255, 0.08)';
  var DY_TEXT = '#8b909a';

  var WATCHLIST_ETFS = [
    { code: '510300', name: '沪深300ETF', group: 'G8A', qq: 'sh510300', em: '1.510300' },
    { code: '159915', name: '创业板ETF', group: 'G8A', qq: 'sz159915', em: '0.159915' },
    { code: '588000', name: '科创50ETF', group: 'G8A', qq: 'sh588000', em: '1.588000' },
    { code: '510880', name: '红利ETF', group: 'G8A', qq: 'sh510880', em: '1.510880' },
    { code: '518880', name: '黄金ETF', group: 'G8A', qq: 'sh518880', em: '1.518880' },
    { code: '513100', name: '纳指ETF', group: 'G8A', qq: 'sh513100', em: '1.513100' },
    { code: '513180', name: '恒生科技ETF', group: 'G8A', qq: 'sh513180', em: '1.513180' },
    { code: '159981', name: '能源化工ETF', group: 'G8A', qq: 'sz159981', em: '0.159981' },
    { code: '511260', name: '十年国债ETF', group: '避险', qq: 'sh511260', em: '1.511260' },
    { code: '511360', name: '短融ETF', group: '避险', qq: 'sh511360', em: '1.511360' },
    { code: '159985', name: '豆粕ETF', group: '避险', qq: 'sz159985', em: '0.159985' },
    { code: '511010', name: '国债ETF', group: '避险', qq: 'sh511010', em: '1.511010' },
    { code: '512010', name: '医药ETF', group: '扩展', qq: 'sh512010', em: '1.512010' },
    { code: '510500', name: '中证500ETF', group: '扩展', qq: 'sh510500', em: '1.510500' },
    { code: '512480', name: '半导体ETF', group: '扩展', qq: 'sh512480', em: '1.512480' }
  ];
  var ETF_BY_CODE = {};
  WATCHLIST_ETFS.forEach(function (item) { ETF_BY_CODE[item.code] = item; });
  var ETF_CODE_RE = /\b(510300|159915|588000|510880|518880|513100|513180|159981|511260|511360|159985|511010|512010|510500|512480)\b/;

  function isChartHostVisible(el) {
    if (!el || document.hidden) return false;
    if (el.closest && el.closest('.tab-panel:not(.active)')) return false;
    var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    return !rect || (rect.width > 0 && rect.height > 0);
  }

  function observeDebouncedResize(el, handler, delay) {
    if (!el || typeof ResizeObserver !== 'function') return null;
    var timer = 0;
    var raf = 0;
    var disconnected = false;
    var ro = new ResizeObserver(function (entries) {
      if (disconnected || !isChartHostVisible(el)) return;
      clearTimeout(timer);
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      timer = setTimeout(function () {
        if (disconnected || !isChartHostVisible(el)) return;
        var run = function () {
          raf = 0;
          if (disconnected || !isChartHostVisible(el)) return;
          try { handler(entries); } catch (_) {}
        };
        raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : (run(), 0);
      }, delay || 120);
    });
    var origDisconnect = ro.disconnect.bind(ro);
    ro.disconnect = function () {
      disconnected = true;
      clearTimeout(timer);
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      raf = 0;
      origDisconnect();
    };
    ro.observe(el);
    return ro;
  }

  function isChartAlive(chart) {
    return Boolean(chart && !chart.__dyDisposed);
  }

  function injectTvStyles() {
    if (document.getElementById('dyTvChartStyles')) return;
    var st = document.createElement('style');
    st.id = 'dyTvChartStyles';
    st.textContent = [
      '.dy-tv-topbar-right{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end;margin-left:auto;}',
      '.dy-etf-jumpable{cursor:pointer !important;transition:color .15s,background .15s;border-bottom:1px dashed rgba(245,158,11,0.42);}',
      '.dy-etf-jumpable:hover{color:#fbbf24 !important;background:rgba(245,158,11,0.08);}',
      '.dy-tv-wrap{position:relative;width:100%;background:#0b0d11;border:1px solid rgba(255,255,255,0.08);border-radius:14px;overflow:hidden;}',
      '.dy-tv-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#111318;border-bottom:1px solid rgba(255,255,255,0.07);font-size:12px;}',
      '.dy-tv-group{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dy-tv-seg{display:inline-flex;flex-wrap:wrap;align-items:center;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:3px;gap:2px;}',
      '.dy-tv-sep{width:1px;height:14px;background:rgba(255,255,255,0.09);margin:0 2px;display:inline-block;}',
      '.dy-tv-btn{min-height:var(--dy-touch-target);min-width:var(--dy-touch-target);justify-content:center;border:1px solid transparent;background:transparent;color:#9ca3af;padding:4px 9px;border-radius:7px;font-size:11.5px;font-weight:700;cursor:pointer;transition:all .15s;line-height:1.25;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;}',
      '.dy-tv-btn:hover{color:#f3f4f6;}',
      '.dy-tv-btn.is-active{color:#fbbf24;background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.38);box-shadow:0 2px 6px rgba(0,0,0,0.35);}',
      '.dy-tv-chip{min-height:var(--dy-touch-target);min-width:var(--dy-touch-target);justify-content:center;border:1px solid rgba(255,255,255,0.10);background:rgba(255,255,255,0.03);color:#9ca3af;padding:4px 9px;border-radius:8px;font-size:11.5px;font-weight:700;cursor:pointer;transition:all .15s;line-height:1.25;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;}',
      '.dy-tv-chip:hover{color:#f3f4f6;background:rgba(255,255,255,0.07);}',
      '.dy-tv-chip.is-active{color:#fde68a;background:rgba(245,158,11,0.13);border-color:rgba(245,158,11,0.38);}',
      '.dy-tv-chip.is-gold.is-active{color:#fde68a;background:rgba(245,158,11,0.16);border-color:rgba(245,158,11,0.46);}',
      '.dy-tv-chip-dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex-shrink:0;}',
      '.dy-tv-stage{position:relative;width:100%;height:360px;touch-action:none;}',
      '.dy-tv-stage.is-live{height:300px;}',
      '.dy-tv-hud{position:absolute;top:10px;left:12px;z-index:5;pointer-events:none;background:transparent;padding:0;max-width:calc(100% - 88px);font-size:11.5px;line-height:1.5;color:#9ca3af;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px rgba(0,0,0,0.95);}',
      '.dy-tv-hud-date{font-weight:800;color:#f3f4f6;font-size:11.5px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.dy-tv-hud-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:2px;}',
      '.dy-tv-hud-item{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}',
      '.dy-tv-hud-item strong{font-weight:800;}',
      '.dy-tv-hud-signal{margin-top:5px;padding:3px 9px;border-radius:8px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:6px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);}',
      '.dy-tv-hud-signal.buy{background:rgba(248,113,113,0.14);color:#fca5a5;border:1px solid rgba(248,113,113,0.35);}',
      '.dy-tv-hud-signal.sell{background:rgba(52,211,153,0.14);color:#6ee7b7;border:1px solid rgba(52,211,153,0.35);}',
      '.dy-tv-hud-signal.live{background:rgba(245,158,11,0.16);color:#fde68a;border:1px solid rgba(245,158,11,0.44);}',
      '.dy-tv-hud-measure{margin-top:5px;padding:4px 10px;border-radius:8px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(245,158,11,0.18);color:#fde68a;border:1px solid rgba(245,158,11,0.48);backdrop-filter:blur(6px);}',
      '.dy-tv-dot{width:7px;height:7px;border-radius:2px;display:inline-block;flex-shrink:0;}',
      '.dy-tv-klink-btn{border:1px solid rgba(245,158,11,0.42);background:rgba(245,158,11,0.14);color:#fde68a;padding:4px 10px;border-radius:8px;font-size:11.5px;font-weight:700;cursor:pointer;transition:all .15s;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;}',
      '.dy-tv-klink-btn:hover{background:rgba(245,158,11,0.24);border-color:rgba(251,191,36,0.68);color:#fff;}',
      '.chart-wrap.dy-tv-active{overflow-x:hidden !important;}',
      '.chart-wrap.dy-tv-active > svg.chart-svg{display:none !important;}',
      '.chart-wrap.dy-tv-active + .chart-scroll-hint{display:none !important;}',
      '.dy-tv-launch-btn{display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);color:#f3f4f6;border-radius:14px;padding:8px 14px;font-size:12.5px;font-weight:700;cursor:pointer;min-height:38px;backdrop-filter:blur(10px);transition:all .15s;white-space:nowrap;flex-shrink:0;}',
      '.dy-tv-launch-btn i{color:#fbbf24;}',
      '.dy-tv-launch-btn:hover{background:rgba(245,158,11,0.15);border-color:rgba(245,158,11,0.45);color:#fde68a;}',
      '.dy-tv-modal-bg{position:fixed;inset:0;z-index:1200;background:rgba(0,0,0,0.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:14px;}',
      '.dy-tv-modal-bg.is-open{display:flex;}',
      '.dy-tv-terminal{width:100%;max-width:1220px;height:min(89vh,770px);background:#111318;border:1px solid rgba(245,158,11,0.24);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 64px rgba(0,0,0,0.72);}',
      '.dy-tv-term-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:linear-gradient(115deg,#0b0c10 0%,#14161c 62%,#0d0e13 100%);border-bottom:1px solid rgba(255,255,255,0.08);flex-shrink:0;}',
      '.dy-tv-term-title{display:flex;flex-wrap:wrap;align-items:center;gap:12px;min-width:0;}',
      '.dy-tv-term-sym-wrap{display:flex;align-items:baseline;gap:8px;}',
      '.dy-tv-term-symbol{font-size:16.5px;font-weight:800;color:#f9fafb;letter-spacing:0.2px;}',
      '.dy-tv-term-code{font-size:12px;font-weight:700;color:#8b909a;}',
      '.dy-tv-term-px-wrap{display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;}',
      '.dy-tv-term-px{font-size:17px;font-weight:800;letter-spacing:-0.2px;}',
      '.dy-tv-term-chg{font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:999px;}',
      '.dy-tv-term-chg.up{color:#f87171;background:rgba(248,113,113,0.14);}',
      '.dy-tv-term-chg.dn{color:#34d399;background:rgba(52,211,153,0.14);}',
      '.dy-tv-term-sig{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.dy-tv-sig-pill{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid transparent;white-space:nowrap;}',
      '.dy-tv-sig-pill.ok{background:rgba(52,211,153,0.13);color:#6ee7b7;border-color:rgba(52,211,153,0.3);}',
      '.dy-tv-sig-pill.warn{background:rgba(245,158,11,0.14);color:#fcd34d;border-color:rgba(245,158,11,0.34);}',
      '.dy-tv-sig-pill.no{background:rgba(248,113,113,0.13);color:#fca5a5;border-color:rgba(248,113,113,0.3);}',
      '.dy-tv-sig-pill.gold{background:linear-gradient(90deg,rgba(245,158,11,0.16),rgba(251,191,36,0.24));color:#fde68a;border-color:rgba(245,158,11,0.44);}',
      '.dy-tv-term-body{display:grid;grid-template-columns:228px 1fr;flex:1;min-height:0;}',
      '.dy-tv-watchlist-wrap{background:#090a0d;border-right:1px solid rgba(255,255,255,0.08);display:flex;flex-direction:column;min-height:0;}',
      '.dy-tv-wl-head{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11px;font-weight:700;color:#8b909a;}',
      '.dy-tv-watchlist{flex:1;overflow-y:auto;padding:4px 0 24px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.14) transparent;}',
      '.dy-tv-wl-grp{font-size:10.5px;font-weight:700;color:#717782;padding:8px 12px 4px;letter-spacing:0.3px;}',
      '.dy-tv-wl-item{position:relative;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 12px;border:none;border-left:2.5px solid transparent;background:transparent;color:#9ca3af;cursor:pointer;text-align:left;width:100%;transition:background .12s;font-variant-numeric:tabular-nums;}',
      '.dy-tv-wl-item:hover{background:rgba(255,255,255,0.04);color:#f3f4f6;}',
      '.dy-tv-wl-item.is-active{background:rgba(245,158,11,0.13);border-left-color:#f59e0b;color:#fde68a;}',
      '.dy-tv-wl-left{min-width:0;display:flex;flex-direction:column;gap:1px;}',
      '.dy-tv-wl-code-row{display:flex;align-items:center;gap:5px;}',
      '.dy-tv-wl-code{font-size:12.5px;font-weight:700;line-height:1.2;color:#f3f4f6;}',
      '.dy-tv-wl-item.is-active .dy-tv-wl-code{color:#fde68a;}',
      '.dy-tv-wl-tag{font-size:9.5px;font-weight:800;padding:0 5px;border-radius:999px;background:rgba(245,158,11,0.18);color:#fde68a;border:1px solid rgba(245,158,11,0.34);}',
      '.dy-tv-wl-name{font-size:11px;color:#8b909a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.dy-tv-wl-right{text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:1px;}',
      '.dy-tv-wl-px{font-size:12px;font-weight:700;color:#f3f4f6;}',
      '.dy-tv-wl-chg{font-size:10.5px;font-weight:700;}',
      '.dy-tv-wl-chg.up{color:#f87171;}',
      '.dy-tv-wl-chg.dn{color:#34d399;}',
      '.dy-tv-main{display:flex;flex-direction:column;min-width:0;min-height:0;background:#0b0d11;}',
      '.dy-tv-panes{display:flex;flex-direction:column;flex:1;min-height:0;position:relative;}',
      '.dy-tv-kstage-wrap{position:relative;flex:1;min-height:240px;}',
      '.dy-tv-kstage{position:absolute;inset:0;touch-action:none;}',
      '.dy-tv-sub-wrap{position:relative;height:136px;flex-shrink:0;border-top:1px solid rgba(255,255,255,0.08);background:#08090c;}',
      '.dy-tv-sub-wrap.is-hidden{display:none;}',
      '.dy-tv-sub-stage{position:absolute;inset:0;touch-action:none;}',
      '.dy-tv-sub-hud{position:absolute;top:6px;left:12px;z-index:5;pointer-events:none;font-size:11px;font-weight:700;color:#8b909a;display:flex;align-items:center;gap:10px;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,0.95);}',
      '.dy-tv-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#d1d5db;font-size:13px;font-weight:700;background:rgba(11,13,17,0.86);z-index:8;}',
      '.dy-vip-gate-bg{position:fixed;inset:0;z-index:1300;background:rgba(0,0,0,0.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:16px;}',
      '.dy-vip-gate-bg.is-open{display:flex;}',
      '.dy-vip-gate-card{width:100%;max-width:440px;background:linear-gradient(155deg,#111318 0%,#0b0d11 100%);border:1px solid rgba(245,158,11,0.38);border-radius:18px;padding:24px 22px 20px;box-shadow:0 24px 64px rgba(0,0,0,0.78);color:#f3f4f6;text-align:left;}',
      '.dy-vip-gate-badge{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.44);color:#fde68a;font-size:11px;font-weight:800;letter-spacing:0.3px;}',
      '.dy-vip-gate-title{margin:12px 0 8px;font-size:18px;font-weight:800;color:#f9fafb;line-height:1.35;}',
      '.dy-vip-gate-desc{margin:0 0 14px;font-size:13px;line-height:1.6;color:#9ca3af;}',
      '.dy-vip-gate-list{margin:0 0 18px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);list-style:none;display:flex;flex-direction:column;gap:7px;font-size:12.5px;color:#d1d5db;}',
      '.dy-vip-gate-list li{display:flex;align-items:center;gap:8px;}',
      '.dy-vip-gate-list li::before{content:"";width:6px;height:6px;border-radius:50%;background:#fbbf24;flex-shrink:0;}',
      '.dy-vip-gate-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}',
      '.dy-vip-gate-cta{flex:1;min-width:168px;border:1px solid rgba(251,191,36,0.55);background:linear-gradient(135deg,#f59e0b 0%,#fbbf24 100%);color:#0b0d11;border-radius:11px;padding:10px 16px;font-size:13.5px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(245,158,11,0.28);transition:filter .15s;}',
      '.dy-vip-gate-cta:hover{filter:brightness(1.06);}',
      '.dy-vip-gate-cancel{border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);color:#d1d5db;border-radius:11px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;}',
      '.dy-vip-gate-cancel:hover{background:rgba(255,255,255,0.1);color:#fff;}',
      '.dy-tv-wl-iopv{font-size:9.5px;font-weight:700;padding:0 4px;border-radius:4px;margin-left:3px;}',
      '.dy-tv-wl-iopv.prem{background:rgba(248,113,113,0.16);color:#fca5a5;}',
      '.dy-tv-wl-iopv.disc{background:rgba(52,211,153,0.16);color:#6ee7b7;}',
      '.dy-fri-pill{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;min-height:38px;border-radius:14px;border:1px solid rgba(255,255,255,0.13);background:rgba(255,255,255,0.04);color:#d1d5db;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:all .15s;font-variant-numeric:tabular-nums;}',
      '.dy-fri-pill:hover{border-color:rgba(245,158,11,0.45);background:rgba(245,158,11,0.12);color:#fde68a;}',
      '.dy-fri-pill.is-window{border-color:rgba(251,191,36,0.68);background:linear-gradient(135deg,rgba(245,158,11,0.26) 0%,rgba(251,191,36,0.18) 100%);color:#fde68a;box-shadow:0 0 18px rgba(245,158,11,0.28);}',
      '.dy-fri-dot{width:7px;height:7px;border-radius:50%;background:#fbbf24;flex-shrink:0;}',
      '.dy-fri-pill.is-window .dy-fri-dot{background:#f87171;box-shadow:0 0 8px #f87171;}',
      '.dy-fri-modal-bg{position:fixed;inset:0;z-index:1310;background:rgba(0,0,0,0.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:16px;}',
      '.dy-fri-modal-bg.is-open{display:flex;}',
      '.dy-fri-card{width:100%;max-width:480px;background:linear-gradient(160deg,#111318 0%,#0b0d11 100%);border:1px solid rgba(245,158,11,0.34);border-radius:18px;padding:22px 20px 18px;box-shadow:0 24px 64px rgba(0,0,0,0.78);color:#f3f4f6;}',
      '.dy-fri-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px;}',
      '.dy-fri-title{margin:6px 0 2px;font-size:17px;font-weight:800;color:#f9fafb;}',
      '.dy-fri-sub{font-size:12px;color:#9ca3af;font-variant-numeric:tabular-nums;}',
      '.dy-fri-rule-banner{padding:9px 12px;border-radius:11px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.32);color:#fde68a;font-size:12px;font-weight:700;line-height:1.5;margin-bottom:14px;}',
      '.dy-fri-prog-wrap{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-size:12px;color:#9ca3af;}',
      '.dy-fri-prog-bar{flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;}',
      '.dy-fri-prog-fill{height:100%;background:linear-gradient(90deg,#f59e0b,#fbbf24);border-radius:999px;transition:width .2s;}',
      '.dy-fri-list{display:flex;flex-direction:column;gap:8px;margin-bottom:16px;}',
      '.dy-fri-item{display:flex;align-items:flex-start;gap:10px;padding:9px 11px;border-radius:11px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);cursor:pointer;font-size:12.5px;line-height:1.45;color:#e5e7eb;transition:border-color .15s,background .15s;}',
      '.dy-fri-item:hover{border-color:rgba(245,158,11,0.34);background:rgba(245,158,11,0.06);}',
      '.dy-fri-item.is-done{border-color:rgba(52,211,153,0.32);background:rgba(52,211,153,0.07);color:#9ca3af;text-decoration:line-through;}',
      '.dy-fri-item input{margin-top:2px;accent-color:#f59e0b;width:15px;height:15px;flex-shrink:0;cursor:pointer;}',
      '.dy-fri-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.dy-fri-cta{flex:1;min-width:140px;border:1px solid rgba(251,191,36,0.55);background:linear-gradient(135deg,#f59e0b 0%,#fbbf24 100%);color:#0b0d11;border-radius:10px;padding:9px 14px;font-size:12.5px;font-weight:800;cursor:pointer;}',
      '.dy-fri-ghost{border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);color:#d1d5db;border-radius:10px;padding:9px 12px;font-size:12.5px;font-weight:700;cursor:pointer;}',
      '.dy-fri-ghost:hover{background:rgba(255,255,255,0.1);color:#fff;}',
      '@media(max-width:768px){.dy-fri-pill{padding:6px 9px;min-height:34px;border-radius:12px;font-size:11px;}.dy-fri-pill .dy-fri-long{display:none;}.dy-tv-watchlist{scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:none;}.dy-tv-watchlist::-webkit-scrollbar{display:none;}.dy-tv-wl-item{scroll-snap-align:start;min-height:42px;}.dy-tv-btn,.dy-tv-chip{min-height:32px;padding:5px 8px;}.dy-tv-terminal{padding-bottom:env(safe-area-inset-bottom,0px);}.dy-tv-bar{overflow-x:auto;flex-wrap:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none;}.dy-tv-bar::-webkit-scrollbar{display:none;}.dy-tv-group{flex-wrap:nowrap;flex-shrink:0;}}',
            '#accountPanelBody .grid-2{align-items:start;}',
      '#accountPanelBody .grid-2>.card{display:flex!important;flex-direction:column!important;height:auto!important;}',
      '#accountPanelBody .grid-2>.card>button[data-auth-action]{margin-top:14px!important;width:100%!important;}',
      '#accountPanelBody button[data-auth-action="login"],#accountPanelBody button[data-auth-action="register"],#authModal button[data-auth-action="login"],#authModal button[data-auth-action="register"]{background:linear-gradient(135deg,#f5d88d 0%,#e0ae48 56%,#ce9730 100%)!important;background-color:#e0ae48!important;color:#090b10!important;border:1px solid rgba(245,216,141,0.55)!important;font-weight:700!important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.42),0 8px 20px -8px rgba(224,174,72,0.48)!important;}',
      '#accountPanelBody button[data-auth-action="login"]:hover,#accountPanelBody button[data-auth-action="register"]:hover,#authModal button[data-auth-action="login"]:hover,#authModal button[data-auth-action="register"]:hover{filter:brightness(1.06);}',
      '.dy-vip-gate-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px;}',
      '@media(max-width:768px){.dy-tv-topbar-right{gap:6px;flex-wrap:nowrap;}.dy-fri-pill{padding:5px 8px;min-height:32px;font-size:11px;}.dy-tv-launch-btn{padding:5px 9px;min-height:32px;font-size:11.5px;}#accountPanelBody .grid-2{gap:14px;}#accountPanelBody .grid-2>.card{height:auto;}}',
            '.dy-guest-bt-card{margin:0 0 18px;padding:18px 18px 14px;border-radius:16px;background:linear-gradient(160deg,#111318 0%,#0b0d11 100%);border:1px solid rgba(245,158,11,0.28);box-shadow:0 16px 40px rgba(0,0,0,0.45);}',
      '.dy-guest-bt-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;}',
      '.dy-guest-bt-title{margin:4px 0 2px;font-size:16px;font-weight:800;color:#f9fafb;}',
      '.dy-guest-bt-sub{font-size:12px;color:#9ca3af;}',
      '.dy-guest-bt-foot{margin-top:12px;padding:10px 14px;border-radius:11px;background:rgba(245,158,11,0.09);border:1px solid rgba(245,158,11,0.26);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px;color:#fde68a;}',
      '.dy-guest-bt-cta{border:1px solid rgba(251,191,36,0.55);background:linear-gradient(135deg,#f59e0b 0%,#fbbf24 100%);color:#0b0d11;border-radius:9px;padding:7px 14px;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;}',
      '.dy-guest-bt-cta:hover{filter:brightness(1.06);}',
            '#dyEnterpriseFooter{display:none!important;}',
      '.btn.btn-primary,.btn.btn-success,button.btn-primary,button.btn-success,a.btn-primary,a.btn-success{background:linear-gradient(135deg,#f59e0b 0%,#fbbf24 100%)!important;background-color:#f59e0b!important;color:#0b0d11!important;border:1px solid rgba(251,191,36,0.55)!important;font-weight:800!important;box-shadow:0 4px 14px rgba(245,158,11,0.22)!important;}',
      '.btn.btn-primary:hover,.btn.btn-success:hover,button.btn-primary:hover,button.btn-success:hover,a.btn-primary:hover,a.btn-success:hover{filter:brightness(1.06);}',
      '.dy-tv-hud{max-width:calc(100% - 96px)!important;flex-wrap:wrap;}',
      '.dy-tv-hud-row{flex-wrap:wrap!important;}',
      '.dy-guest-bt-card .dy-tv-stage{width:100%!important;min-height:360px;}',
      '.tv-lightweight-charts table,.tv-lightweight-charts tr,.tv-lightweight-charts td,.tv-lightweight-charts th{padding:0!important;margin:0!important;border:none!important;border-bottom:none!important;background:transparent!important;}',
'.is-intraday-mode .dy-tv-bar .dy-tv-sep,.is-intraday-mode .dy-tv-bar .dy-tv-seg:has([data-ksub]),.dy-tv-bar.is-intraday-mode .dy-tv-sep,.dy-tv-bar.is-intraday-mode .dy-tv-seg:has([data-ksub]){display:none!important;}',
'@media(max-width:768px){.dy-tv-term-head{padding:8px 10px!important;gap:6px!important;align-items:flex-start!important;}.dy-tv-term-title{gap:4px 8px!important;flex:1!important;min-width:0!important;}.dy-tv-term-sig{flex-wrap:nowrap!important;overflow-x:auto!important;max-width:100%!important;scrollbar-width:none!important;-webkit-overflow-scrolling:touch;}.dy-tv-term-sig::-webkit-scrollbar{display:none!important;}.dy-tv-close-btn{padding:5px 9px!important;font-size:11.5px!important;}}',
'.dy-tv-bar.is-intraday-mode [data-krange],.dy-tv-bar.is-intraday-mode #dyTvBtnSignals,.dy-tv-bar.is-intraday-mode #dyTvBtnMa30,.dy-tv-bar.is-intraday-mode #dyTvBtnMa10,.dy-tv-bar.is-intraday-mode [data-ksub],.dy-tv-bar.is-intraday-mode #dyTvBtnMeasure{display:none!important;}',
      '.dy-fri-card{max-height:90dvh;overflow-y:auto;}',
      '@media(max-width:768px){.dy-guest-bt-card{padding:14px 12px 12px;}.dy-guest-bt-card .dy-tv-stage{height:310px!important;min-height:310px;}.dy-guest-bt-foot{flex-direction:column;align-items:stretch;}.dy-guest-bt-cta{width:100%;text-align:center;}}',
      '.dy-tv-close-btn{border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);color:#f3f4f6;border-radius:9px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer;flex-shrink:0;transition:all .15s;}',
      '.dy-tv-close-btn:hover{background:rgba(248,113,113,0.16);border-color:rgba(248,113,113,0.42);color:#fff;}',
      '@media(max-width:768px){.dy-tv-stage{height:300px;}.dy-tv-stage.is-live{height:255px;}.dy-tv-bar{padding:6px 8px;gap:5px;}.dy-tv-btn,.dy-tv-chip{padding:4px 7px;font-size:11px;}.dy-tv-hud{top:6px;left:8px;font-size:10.5px;max-width:calc(100% - 68px);}.dy-tv-modal-bg{padding:0;}.dy-tv-terminal{height:100dvh;max-height:100dvh;border-radius:0;border:none;}.dy-tv-term-body{grid-template-columns:1fr;grid-template-rows:auto 1fr;}.dy-tv-wl-head{display:none;}.dy-tv-watchlist{display:flex;flex-direction:row;overflow-x:auto;overflow-y:hidden;border-right:none;border-bottom:1px solid rgba(255,255,255,0.08);padding:5px 8px;gap:4px;}.dy-tv-wl-grp{display:none;}.dy-tv-wl-item{width:auto;min-width:112px;flex:0 0 auto;padding:5px 8px;border-left:none;border-bottom:2px solid transparent;border-radius:8px;}.dy-tv-wl-item.is-active{border-bottom-color:#f59e0b;}.dy-tv-sub-wrap{height:114px;}.dy-tv-launch-btn{padding:6px 11px;min-height:34px;border-radius:12px;font-size:12px;}}'
    ].join('');
    document.head.appendChild(st);
  }

  /* 大厂视觉统一：收敛刺眼纯白/亮绿主按钮至鼎盈曜石鎏金规范 + 修正账号页表单留白 */
  function polishHostDesignSystem() {
    try {
      var allBtns = document.querySelectorAll('button, a, input[type="submit"], [role="button"]');
      for (var i = 0; i < allBtns.length; i++) {
        var b = allBtns[i];
        if (!b || b.__dyPolished61 || b.closest('#dyTvTerminalModal') || b.classList.contains('dy-tv-btn') || b.classList.contains('dy-tv-chip')) continue;
        var txt = (b.textContent || b.value || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 28) continue;
        if (/(查看\s*VIP\s*权益|立即登录|创建账号|开通\s*VIP|去开通)/.test(txt)) {
          b.style.setProperty('background', 'linear-gradient(135deg, #f5d88d 0%, #e0ae48 56%, #ce9730 100%)', 'important');
          b.style.setProperty('background-color', '#e0ae48', 'important');
          b.style.setProperty('background-image', 'linear-gradient(135deg, #f5d88d 0%, #e0ae48 56%, #ce9730 100%)', 'important');
          b.style.setProperty('color', '#090b10', 'important');
          b.style.setProperty('border', '1px solid rgba(245, 216, 141, 0.55)', 'important');
          b.style.setProperty('box-shadow', 'inset 0 1px 0 rgba(255, 255, 255, 0.42), 0 8px 20px -8px rgba(224, 174, 72, 0.48)', 'important');
          b.style.setProperty('font-weight', '700', 'important');
          b.__dyPolished61 = true;
        } else if (/刷新最新净值/.test(txt)) {
          b.style.setProperty('background', 'rgba(251, 191, 36, 0.14)', 'important');
          b.style.setProperty('background-image', 'none', 'important');
          b.style.setProperty('color', '#f4d78f', 'important');
          b.style.setProperty('border', '1px solid rgba(229, 190, 103, 0.36)', 'important');
          b.style.setProperty('font-weight', '600', 'important');
          b.style.setProperty('box-shadow', 'inset 0 1px 0 rgba(255, 255, 255, 0.08)', 'important');
          b.__dyPolished61 = true;
        }
      }
      var links = document.querySelectorAll('#tab-account a, #tab-account button, #authModal a, #authModal button');
      for (var j = 0; j < links.length; j++) {
        var lk = links[j];
        if (!lk || lk.__dyPolished61 || lk.children.length > 0) continue;
        var ltxt = (lk.textContent || '').trim();
        if (ltxt === '忘记密码？' || ltxt === '忘记密码?') {
          lk.style.setProperty('display', 'inline-block', 'important');
          lk.style.setProperty('margin', '10px 0 14px', 'important');
          lk.style.setProperty('padding', '2px 0', 'important');
          lk.style.setProperty('text-decoration', 'none', 'important');
          lk.style.setProperty('text-decoration-line', 'none', 'important');
          lk.style.setProperty('border-bottom', 'none', 'important');
          lk.style.setProperty('box-shadow', 'none', 'important');
          lk.style.setProperty('color', '#e5be67', 'important');
          lk.style.setProperty('font-size', '12.5px', 'important');
          lk.style.setProperty('line-height', '1.5', 'important');
          lk.style.setProperty('opacity', '0.92', 'important');
          lk.__dyPolished61 = true;
          if (lk.parentElement && lk.parentElement.children.length <= 2) {
            lk.parentElement.style.setProperty('margin-bottom', '12px', 'important');
          }
        }
      }
    } catch (_) {}
  }

  /* 全站 14 只 ETF 代码点击直达对应 K 线终端（不改动任何静态文案） */
  function bindEtfClickJump() {
    if (window.__DY_ETF_JUMP_BOUND__) return;
    window.__DY_ETF_JUMP_BOUND__ = true;
    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target || target.closest('#dyTvTerminalModal')) return;
      if (target.closest('button, a, input, textarea, select')) return;
      var cell = target.closest('td, .code, .etf-code, [data-etf-code], span, strong, b');
      if (!cell) return;
      var txt = (cell.textContent || '').trim();
      if (!txt || txt.length > 36) return;
      var m = txt.match(ETF_CODE_RE);
      if (m && ETF_BY_CODE[m[1]]) {
        openEtfKlineTerminal(m[1]);
      }
    });
  }

  function highlightJumpableEtfCells() {
    try {
      var cells = document.querySelectorAll('td, .code, .etf-code, [data-etf-code]');
      for (var i = 0; i < cells.length; i++) {
        var c = cells[i];
        if (!c || c.__dyJumpMarked || c.closest('#dyTvTerminalModal')) continue;
        var t = (c.textContent || '').trim();
        if (t.length <= 28 && ETF_CODE_RE.test(t)) {
          c.__dyJumpMarked = true;
          c.classList.add('dy-etf-jumpable');
          if (!c.title) c.title = '点击查看该 ETF 日/周 K 线、示范账本成交与示范账本成本线';
        }
      }
    } catch (_) {}
  }

  function fixHostLayoutOverlaps() {
    try {
      var offlineBanner = null;
      var candidates = document.querySelectorAll('#offlineBanner, .offline-banner, [data-offline-banner], [role="alert"], [role="status"], div');
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        if (!el || el.children.length > 6) continue;
        var txt = (el.textContent || '').trim();
        if (txt.indexOf('当前网络已断开') !== -1 && txt.length < 160) {
          offlineBanner = el;
          var cs = window.getComputedStyle(el);
          if (cs.position === 'fixed' || cs.position === 'sticky') {
            el.style.setProperty('position', 'sticky', 'important');
            el.style.setProperty('top', '0px', 'important');
            el.style.setProperty('left', '0px', 'important');
            el.style.setProperty('right', '0px', 'important');
            el.style.setProperty('width', '100%', 'important');
            el.style.setProperty('z-index', '1150', 'important');
            if (el.parentNode === document.body && document.body.firstChild !== el) {
              document.body.insertBefore(el, document.body.firstChild);
            }
          }
          break;
        }
      }

      var bannerH = 0;
      if (offlineBanner) {
        var bRect = offlineBanner.getBoundingClientRect();
        var bCs = window.getComputedStyle(offlineBanner);
        if (bCs.display !== 'none' && bCs.visibility !== 'hidden' && bRect.height > 4) {
          bannerH = Math.ceil(bRect.height);
        }
      }
      var tabBtns = document.querySelectorAll('button, a, [role="tab"]');
      var stickyNav = null;
      for (var t = 0; t < tabBtns.length; t++) {
        var tb = tabBtns[t];
        var tTxt = (tb.textContent || '').trim();
        if (tTxt.indexOf('总览') === 0 && tTxt.length <= 12) {
          var cur = tb.parentElement;
          while (cur && cur !== document.body) {
            var curCs = window.getComputedStyle(cur);
            if (curCs.position === 'sticky' || curCs.position === 'fixed') {
              stickyNav = cur;
              break;
            }
            cur = cur.parentElement;
          }
          if (!stickyNav && tb.parentElement) stickyNav = tb.parentElement;
          break;
        }
      }
      if (stickyNav) {
        stickyNav.style.setProperty('background', '#0b0d11', 'important');
        stickyNav.style.setProperty('background-color', '#0b0d11', 'important');
        stickyNav.style.setProperty('opacity', '1', 'important');
        stickyNav.style.setProperty('z-index', '1050', 'important');
        var snCs = window.getComputedStyle(stickyNav);
        if (snCs.position === 'sticky' || snCs.position === 'fixed') {
          stickyNav.style.setProperty('top', bannerH + 'px', 'important');
        }
      }

      var briefingStrip = document.getElementById('overviewBriefingStrip');
      if (briefingStrip) {
        var kicker = briefingStrip.querySelector('.obs-kicker');
        var headline = document.getElementById('overviewBriefingHeadline');
        if (kicker) {
          kicker.style.position = 'relative';
          kicker.style.zIndex = '2';
          kicker.style.flexShrink = '0';
        }
        if (headline && !headline.closest('#dyApp4Home')) {
          headline.style.marginLeft = '12px';
          headline.style.overflow = 'hidden';
          headline.style.flex = '1';
          headline.style.minWidth = '0';
        }
      }

      var btns = document.querySelectorAll('button, a');
      for (var k = 0; k < btns.length; k++) {
        var b = btns[k];
        if (!b || b.__dyTopBtnFixed) continue;
        var bt = (b.textContent || '').trim();
        var aria = (b.getAttribute('aria-label') || '') + ' ' + (b.title || '') + ' ' + (b.id || '') + ' ' + (b.className || '');
        var isTopBtn = bt === '↑' || /返回顶部|回到顶部|back.?to.?top|scroll.?top/i.test(aria);
        if (isTopBtn) {
          var bcs = window.getComputedStyle(b);
          if (bcs.position === 'fixed') {
            b.__dyTopBtnFixed = true;
            b.style.bottom = '16px';
            b.style.right = '14px';
            b.style.zIndex = '950';
            b.addEventListener('click', function (ev) {
              ev.preventDefault();
              try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
              try { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; } catch (_) {}
            }, true);
          }
        }
      }
      polishHostDesignSystem();
      highlightJumpableEtfCells();
    } catch (_) {}
  }

  function fmtPct(v) {
    if (!Number.isFinite(v)) return '—';
    return (v >= 0 ? '+' : '') + v.toFixed(2) + '%';
  }

  function dateSubtractDays(isoDate, days) {
    var ms = Date.parse(isoDate + 'T00:00:00Z');
    if (!Number.isFinite(ms)) return isoDate;
    return new Date(ms - days * 86400000).toISOString().slice(0, 10);
  }

  function syncSubToMain(mainChart, subChart) {
    if (!isChartAlive(mainChart) || !isChartAlive(subChart)) return;
    try {
      var lr = mainChart.timeScale().getVisibleLogicalRange();
      if (lr) subChart.timeScale().setVisibleLogicalRange(lr);
    } catch (_) {}
  }

  function rangeStartIndex(allDates, rangeKey) {
    if (!Array.isArray(allDates) || allDates.length < 2) return 0;
    if (!rangeKey || rangeKey === 'ALL' || rangeKey === '2Y') return 0;
    var last = allDates[allDates.length - 1];
    var targetStart = allDates[0];
    if (rangeKey === '1M') targetStart = dateSubtractDays(last, 31);
    else if (rangeKey === '3M') targetStart = dateSubtractDays(last, 92);
    else if (rangeKey === '6M') targetStart = dateSubtractDays(last, 183);
    else if (rangeKey === '1Y') targetStart = dateSubtractDays(last, 366);
    else if (rangeKey === '3Y') targetStart = dateSubtractDays(last, 1096);
    else if (rangeKey === 'YTD') targetStart = last.slice(0, 4) + '-01-01';
    var fromIdx = 0;
    if (rangeKey === '1Y') {
      // Take the last trading day on/before last-366 so the window always spans >= 1 calendar year;
      // otherwise a holiday/weekend boundary shrinks it below 1 year and hides the annualized lead.
      for (var k = 0; k < allDates.length; k++) {
        if (allDates[k] <= targetStart) fromIdx = k; else break;
      }
    } else {
      for (var i = 0; i < allDates.length; i++) {
        if (allDates[i] >= targetStart) { fromIdx = i; break; }
      }
    }
    if (fromIdx >= allDates.length - 2) fromIdx = Math.max(0, allDates.length - 5);
    return fromIdx;
  }

  function windowReturnPct(endPct, startPct) {
    if (!Number.isFinite(endPct)) return NaN;
    if (!Number.isFinite(startPct)) return endPct;
    return (((1 + endPct / 100) / (1 + startPct / 100)) - 1) * 100;
  }

  function fmtPp(v) {
    if (!Number.isFinite(v)) return '—';
    return (v >= 0 ? '+' : '') + v.toFixed(1) + 'pp';
  }

  function seriesWindowMaxDrawdownPct(arr, startIdx, endIdx) {
    if (!Array.isArray(arr) || startIdx < 0 || endIdx < startIdx) return NaN;
    var peak = NaN, maxDd = 0;
    for (var i = startIdx; i <= endIdx; i++) {
      var value = Number(arr[i]);
      if (!(value > 0) || !Number.isFinite(value)) continue;
      if (!(peak > 0) || value > peak) peak = value;
      if (peak > 0) maxDd = Math.max(maxDd, (1 - value / peak) * 100);
    }
    return maxDd;
  }

  function strategyComparisonText(refData, flagshipKey, dates, rangeKey) {
    if (!refData || !Array.isArray(dates) || dates.length < 2) return '';
    var startIdx = rangeStartIndex(dates, rangeKey);
    var endIdx = dates.length - 1;
    var flagshipArr = refData[flagshipKey];
    var hsArr = refData.hs300;
    if (!Array.isArray(flagshipArr) || !Array.isArray(hsArr)) return '';
    if (!window.DingyingBacktest || typeof window.DingyingBacktest.windowAnnualizedLeadPp !== 'function') return '';
    var lead = window.DingyingBacktest.windowAnnualizedLeadPp(flagshipArr, hsArr, dates, startIdx, endIdx);
    var flagshipDd = seriesWindowMaxDrawdownPct(flagshipArr, startIdx, endIdx);
    var hsDd = seriesWindowMaxDrawdownPct(hsArr, startIdx, endIdx);
    var ddSaved = (Number.isFinite(flagshipDd) && Number.isFinite(hsDd)) ? (hsDd - flagshipDd) : NaN;
    var leadText = '';
    if (lead !== null && Number.isFinite(lead)) {
      leadText = lead >= 0 ? '年化领先 ' + fmtPp(lead) : '年化较沪深300低 ' + Math.abs(lead).toFixed(1) + 'pp';
    }
    var ddText = Number.isFinite(ddSaved)
      ? (ddSaved >= 0 ? '最大回撤少扛 ' + fmtPp(ddSaved) : '最大回撤多 ' + fmtPp(Math.abs(ddSaved)))
      : '';
    return [leadText, ddText].filter(Boolean).join(' · ');
  }

  function rangeDisplayLabel(rangeKey) {
    return rangeKey === 'ALL' ? '全部' : String(rangeKey || 'ALL');
  }

  function applyRange(chart, allDates, rangeKey, subChart) {
    if (!isChartAlive(chart) || !allDates || allDates.length < 2) return;
    if (rangeKey === 'ALL' || rangeKey === '2Y') {
      try {
        var total = allDates.length;
        chart.timeScale().setVisibleLogicalRange({
          from: -Math.max(8, Math.round(total * 0.035)),
          to: total - 1 + 6
        });
      } catch (_) {
        fitContentWithLeftMargin(chart);
      }
      syncSubToMain(chart, subChart);
      return;
    }
    var last = allDates[allDates.length - 1];
    var fromIdx = rangeStartIndex(allDates, rangeKey);
    try {
      var span = Math.max(10, (allDates.length - 1) - fromIdx);
      chart.timeScale().setVisibleLogicalRange({
        from: fromIdx - Math.max(8, Math.round(span * 0.055)),
        to: allDates.length - 1 + 6
      });
    }
    catch (_) {
      try { chart.timeScale().setVisibleRange({ from: allDates[fromIdx], to: last }); }
      catch (__) { fitContentWithLeftMargin(chart); }
    }
    syncSubToMain(chart, subChart);
  }

  function buildRebasedNavPoints(dates, arr, startIdx) {
    var pts = [];
    if (!Array.isArray(dates) || !Array.isArray(arr) || dates.length !== arr.length || !dates.length) return pts;
    var anchorIdx = Math.max(0, Math.min(dates.length - 1, Number(startIdx) || 0));
    var base = Number(arr[anchorIdx]);
    if (!(base > 0) || !Number.isFinite(base)) {
      for (var k = anchorIdx; k < arr.length; k++) {
        var cand = Number(arr[k]);
        if (cand > 0 && Number.isFinite(cand)) { base = cand; break; }
      }
    }
    if (!(base > 0) || !Number.isFinite(base)) base = 1;
    for (var j = 0; j < dates.length; j++) {
      var raw = Number(arr[j]);
      if (!Number.isFinite(raw) || raw <= 0) continue;
      // Strictly positive compound NAV index (100 = +0.0% at range start) so both Linear and Logarithmic scales remain mathematically valid and finite.
      var idxVal = Math.max(0.01, (raw / base) * 100);
      pts.push({ time: dates[j], value: Number(idxVal.toFixed(4)) });
    }
    return pts;
  }

  function fitContentWithLeftMargin(chart) {
    if (!isChartAlive(chart)) return;
    try {
      var ts = chart.timeScale();
      ts.fitContent();
    } catch (_) {}
  }

  function attachResize(chart, stageEl) {
    if (!isChartAlive(chart) || !stageEl || typeof ResizeObserver !== 'function') return null;
    try {
      var ro = observeDebouncedResize(stageEl, function (entries) {
        if (!isChartAlive(chart)) return;
        for (var k = 0; k < entries.length; k++) {
          var rect = entries[k].contentRect;
          var cw = Math.floor(rect.width);
          var ch = Math.floor(rect.height);
          if (cw > 120) {
            var opts = { width: cw };
            if (ch > 120) opts.height = ch;
            try { chart.applyOptions(opts); } catch (_) {}
          }
        }
      });
      return ro;
    } catch (_) {
      return null;
    }
  }
function createBaseChart(stageEl, opts) {
    var LWC = window.LightweightCharts;
    var w = Math.max(stageEl.clientWidth || 640, 240);
    var h = Math.max(stageEl.clientHeight || (opts && opts.defaultHeight) || (opts && opts.isLive ? 300 : 360), 90);
    var isPrice = Boolean(opts && opts.isPrice);
    var isSub = Boolean(opts && opts.isSub);
    var isIndexedNav = Boolean(opts && opts.isIndexedNav);
    return LWC.createChart(stageEl, {
      width: w,
      height: h,
      layout: {
        background: { type: LWC.ColorType.Solid, color: isSub ? DY_CANVAS_SUB : DY_CARD },
        textColor: DY_TEXT,
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Helvetica Neue", "Microsoft YaHei", sans-serif',
        fontSize: 11,
        attributionLogo: false
      },
      grid: { vertLines: { color: DY_GRID }, horzLines: { color: DY_GRID } },
      crosshair: {
        mode: LWC.CrosshairMode.Magnet,
        vertLine: { color: 'rgba(245,158,11,0.42)', width: 1, style: LWC.LineStyle.Dashed, labelBackgroundColor: '#b45309' },
        horzLine: { color: 'rgba(245,158,11,0.42)', width: 1, style: LWC.LineStyle.Dashed, labelBackgroundColor: '#b45309' }
      },
      rightPriceScale: {
        borderColor: DY_BORDER,
        minimumWidth: (isPrice || isSub) ? 68 : 58,
        scaleMargins: isSub ? { top: 0.22, bottom: 0.20 } : (isPrice ? { top: 0.16, bottom: 0.22 } : { top: 0.15, bottom: 0.15 })
      },
      timeScale: {
        borderColor: DY_BORDER,
        timeVisible: false,
        rightOffset: 6,
        minBarSpacing: isPrice ? 0.5 : 0.12,
        visible: isSub ? true : (opts && opts.hideTimeAxis ? false : true)
      },
      localization: {
        locale: 'zh-CN',
        priceFormatter: isSub
          ? function (p) { return Number(p).toFixed(2); }
          : (isPrice
            ? function (p) { return Number(p).toFixed(3); }
            : (isIndexedNav
              ? function (p) {
                  var pct = Number(p) - 100;
                  if (!Number.isFinite(pct)) return '—';
                  return (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%';
                }
              : function (p) { return (p >= 0 ? '+' : '') + Number(p).toFixed(1) + '%'; }))
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true }
    });
  }

  var chartRegistry = new Map();
  function destroyChartFor(key) {
    var rec = chartRegistry.get(key);
    if (!rec) return;
    try { if (rec.ro) rec.ro.disconnect(); } catch (_) {}
    try { if (rec.subRo) rec.subRo.disconnect(); } catch (_) {}
    try {
      if (rec.subChart) {
        rec.subChart.__dyDisposed = true;
        rec.subChart.remove();
      }
    } catch (_) {}
    try {
      if (rec.chart) {
        rec.chart.__dyDisposed = true;
        rec.chart.remove();
      }
    } catch (_) {}
    chartRegistry.delete(key);
  }

  function renderRefBacktestTv() {
    if (!window.LightweightCharts) return false;
    var svg = document.getElementById('refSvgChart');
    if (!svg) return false;
    var wrap = svg.closest('.chart-wrap');
    if (!wrap) return false;
    if (document.hidden || (wrap.closest && wrap.closest('.tab-panel:not(.active)'))) return false;
    if (typeof window.hasVipAccess === 'function' && !window.hasVipAccess()) return false;
    if (typeof window.ensureVipMapsLoaded !== 'function' || !window.DingyingBacktest) return false;
    var p = window.ensureVipMapsLoaded();
    var checked = window.DingyingBacktest.normalizeBacktestRef(p && p.backtest_ref);
    if (!checked || !checked.ok || !checked.ref || !Array.isArray(checked.ref.dates) || checked.ref.dates.length < 5) return false;
    injectTvStyles();

    var refData = checked.ref;
    var dates = refData.dates;
    var n = dates.length;
    var catalog = window.DingyingCatalog || {};
    var flagshipKey = catalog.FLAGSHIP_VARIANT_KEY || (catalog.FLAGSHIP_ENGINE && catalog.FLAGSHIP_ENGINE.key) || 'v4a';
    var flagshipName = (typeof catalog.getFlagshipName === 'function' && catalog.getFlagshipName())
      || (catalog.FLAGSHIP_ENGINE && catalog.FLAGSHIP_ENGINE.name)
      || 'DY-Alpha 6.4';
    var rawMeta = [
      { key: flagshipKey, name: flagshipName, color: '#fbbf24' }
    ].filter(function (s) { return Array.isArray(refData[s.key]) && refData[s.key].length === n; });
    var visibleMeta = rawMeta.slice();
    visibleMeta.push({ key: 'core10Equal', name: '同池10核心ETF等权（月末再平衡）', color: '#38bdf8', dashed: true });
    visibleMeta.push({ key: 'hs300', name: '沪深300（QFQ）', color: '#8b909a', dashed: true });
    var activeFlags = window.refSeries || {};
    var shownSeries = visibleMeta.filter(function (s) {
      return activeFlags[s.key] !== false && Array.isArray(refData[s.key]) && refData[s.key].length === n;
    });
    if (!shownSeries.length) shownSeries = visibleMeta.slice(0, 1);

    var prevRefRec = chartRegistry.get('refSvgChart');
    var preservedRange = prevRefRec && prevRefRec.activeRange ? prevRefRec.activeRange : 'ALL';
    var preservedScale = prevRefRec && prevRefRec.activeScale === 'log' ? 'log' : 'normal';
    destroyChartFor('refSvgChart');
    var host = wrap.querySelector('.dy-tv-wrap[data-tv-id="refSvgChart"]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'dy-tv-wrap';
      host.setAttribute('data-tv-id', 'refSvgChart');
      wrap.insertBefore(host, svg);
    }
    host.innerHTML =
      '<div class="dy-tv-bar">' +
        '<div class="dy-tv-group">' +
          '<div class="dy-tv-seg" data-tv-ranges>' +
            '<button type="button" class="dy-tv-btn" data-range="3M">3M</button>' +
            '<button type="button" class="dy-tv-btn" data-range="6M">6M</button>' +
            '<button type="button" class="dy-tv-btn" data-range="1Y">1Y</button>' +
            '<button type="button" class="dy-tv-btn" data-range="3Y">3Y</button>' +
            '<button type="button" class="dy-tv-btn" data-range="YTD">YTD</button>' +
            '<button type="button" class="dy-tv-btn is-active" data-range="ALL">全部</button>' +
          '</div>' +
        '</div>' +
        '<div class="dy-tv-group">' +
          '<div class="dy-tv-seg" data-tv-scales>' +
            '<button type="button" class="dy-tv-btn is-active" data-scale="normal">收益%</button>' +
            '<button type="button" class="dy-tv-btn" data-scale="log">对数</button>' +
          '</div>' +
          '<button type="button" class="dy-tv-chip" data-reset="1">重置</button>' +
          '<button type="button" class="dy-tv-klink-btn" data-open-kline="1"><i class="fa-solid fa-chart-line" aria-hidden="true"></i> ETF 日/周K线 · 买卖点</button>' +
        '</div>' +
      '</div>' +
      '<div class="dy-tv-stage"><div class="dy-tv-hud"></div></div>';
    wrap.classList.add('dy-tv-active');

    var stageEl = host.querySelector('.dy-tv-stage');
    var hudEl = host.querySelector('.dy-tv-hud');
    var chart = createBaseChart(stageEl, { isLive: false, isIndexedNav: true });
    var refTopMargin = (typeof window !== 'undefined' && window.innerWidth <= 768) ? 0.38 : 0.22;
    chart.priceScale('right').applyOptions({ scaleMargins: { top: refTopMargin, bottom: 0.10 } });
    var LWC = window.LightweightCharts;
    var valueByDate = new Map();
    for (var i = 0; i < n; i++) valueByDate.set(dates[i], {});
    var refSeriesHandles = [];
    shownSeries.forEach(function (meta, idx) {
      var arr = refData[meta.key];
      var base = Number(arr[0]) || 1;
      for (var j = 0; j < n; j++) {
        var pct = (Number(arr[j]) / base - 1) * 100;
        if (!Number.isFinite(pct)) continue;
        var row = valueByDate.get(dates[j]);
        if (row) row[meta.key] = pct;
      }
      var s = (idx === 0 && !meta.dashed)
        ? chart.addAreaSeries({ lineColor: meta.color, topColor: 'rgba(251, 191, 36, 0.22)', bottomColor: 'rgba(251, 191, 36, 0.00)', lineWidth: 2, priceLineVisible: false, lastValueVisible: false })
        : chart.addLineSeries({ color: meta.color, lineWidth: meta.dashed ? 1.3 : 1.8, lineStyle: meta.dashed ? LWC.LineStyle.Dashed : LWC.LineStyle.Solid, priceLineVisible: false, lastValueVisible: false });
      refSeriesHandles.push({ meta: meta, series: s });
    });
    function rebindRefRange(rk) {
      var startIdx = rangeStartIndex(dates, rk);
      refSeriesHandles.forEach(function (h) {
        h.series.setData(buildRebasedNavPoints(dates, refData[h.meta.key], startIdx));
      });
    }
    var DEFAULT_REF_RANGE = 'ALL';
    var activeRange = preservedRange || DEFAULT_REF_RANGE;
    var activeScale = preservedScale || 'normal';
    rebindRefRange(activeRange);
    if (activeScale === 'log') {
      try { chart.priceScale('right').applyOptions({ mode: LWC.PriceScaleMode.Logarithmic }); } catch (_) {}
    }
    function renderHud(dateStr) {
      var d = dateStr || dates[n - 1];
      var row = valueByDate.get(d) || valueByDate.get(dates[n - 1]) || {};
      var baseRow = valueByDate.get(dates[rangeStartIndex(dates, activeRange)]) || {};
      var windowValues = {};
      shownSeries.forEach(function (m) { windowValues[m.key] = windowReturnPct(row[m.key], baseRow[m.key]); });
      var items = shownSeries.map(function (m) {
        var v = windowValues[m.key];
        var cls = Number.isFinite(v) ? (v >= 0 ? '#f87171' : '#34d399') : '#8b909a';
        return '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:' + m.color + '"></span><span>' + m.name + '</span><strong style="color:' + cls + '">' + fmtPct(v) + '</strong></span>';
      });
      var topKey = shownSeries[0] && shownSeries[0].key;
      var comparison = topKey && topKey !== 'hs300' ? strategyComparisonText(refData, topKey, dates, activeRange) : '';
      if (comparison) items.push('<span class="dy-tv-hud-item" style="color:#fbbf24"><strong>' + comparison + '</strong></span>');
      hudEl.innerHTML = '<div class="dy-tv-hud-date">' + d + ' · 区间 ' + rangeDisplayLabel(activeRange) + '</div><div class="dy-tv-hud-row">' + items.join('') + '</div>';
    }
    renderHud(dates[n - 1]);
    chart.subscribeCrosshairMove(function (param) {
      if (!isChartAlive(chart)) return;
      if (!param || !param.time) { renderHud(dates[n - 1]); return; }
      if (typeof param.time === 'string') renderHud(param.time);
    });
    function syncRangeBtns(rk) {
      host.querySelectorAll('[data-range]').forEach(function (b) {
        var on = b.getAttribute('data-range') === rk;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function syncScaleBtns(mode) {
      host.querySelectorAll('[data-scale]').forEach(function (b) {
        var on = b.getAttribute('data-scale') === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function setRefRange(rk) {
      if (!isChartAlive(chart)) return;
      activeRange = rk || DEFAULT_REF_RANGE;
      var reg = chartRegistry.get('refSvgChart');
      if (reg) reg.activeRange = activeRange;
      syncRangeBtns(activeRange);
      try {
        rebindRefRange(activeRange);
        applyRange(chart, dates, activeRange);
      } catch (_) {}
      renderHud(dates[n - 1]);
    }
    syncRangeBtns(activeRange);
    syncScaleBtns(activeScale);
    stageEl.addEventListener('dblclick', function () {
      setRefRange(DEFAULT_REF_RANGE);
    });
    host.querySelectorAll('[data-range]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setRefRange(btn.getAttribute('data-range') || DEFAULT_REF_RANGE);
      });
    });
    host.querySelectorAll('[data-scale]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isChartAlive(chart)) return;
        activeScale = btn.getAttribute('data-scale') === 'log' ? 'log' : 'normal';
        var reg = chartRegistry.get('refSvgChart');
        if (reg) reg.activeScale = activeScale;
        syncScaleBtns(activeScale);
        try {
          chart.priceScale('right').applyOptions({ mode: activeScale === 'log' ? LWC.PriceScaleMode.Logarithmic : LWC.PriceScaleMode.Normal });
        } catch (_) {}
      });
    });
    var resetBtn = host.querySelector('[data-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      if (!isChartAlive(chart)) return;
      activeScale = 'normal';
      var reg = chartRegistry.get('refSvgChart');
      if (reg) reg.activeScale = activeScale;
      syncScaleBtns('normal');
      try { chart.priceScale('right').applyOptions({ mode: LWC.PriceScaleMode.Normal }); } catch (_) {}
      setRefRange(DEFAULT_REF_RANGE);
    });
    var kBtn = host.querySelector('[data-open-kline]');
    if (kBtn) kBtn.addEventListener('click', function () { openEtfKlineTerminal(terminalState.code); });
    applyRange(chart, dates, activeRange);
    var lastObservedW = stageEl.clientWidth || 0;
    var ro = typeof ResizeObserver === 'function' ? observeDebouncedResize(stageEl, function (entries) {
      if (!isChartAlive(chart)) return;
      for (var k = 0; k < entries.length; k++) {
        var cw = Math.floor(entries[k].contentRect.width);
        if (cw > 120) {
          try {
            chart.applyOptions({ width: cw });
            if (lastObservedW <= 120) applyRange(chart, dates, activeRange);
          } catch (_) {}
          lastObservedW = cw;
        }
      }
    }) : null;
    chartRegistry.set('refSvgChart', { chart: chart, ro: ro, dates: dates, activeRange: activeRange, activeScale: activeScale });
    return true;
  }

  function renderLiveTv(svgId, tipId, navPoints, opts) {
    if (!window.LightweightCharts) return false;
    var svg = document.getElementById(svgId);
    if (!svg) return false;
    var wrap = svg.closest('.chart-wrap');
    if (!wrap || !Array.isArray(navPoints) || navPoints.length < 2) return false;
    if (document.hidden || (wrap.closest && wrap.closest('.tab-panel:not(.active)'))) return false;
    injectTvStyles();
    var valid = navPoints.filter(function (p) {
      return p && typeof p.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Number.isFinite(Number(p.retPct));
    });
    if (valid.length < 2) return false;
    var dedupMap = new Map();
    valid.forEach(function (p) { dedupMap.set(p.date, p); });
    var pts = Array.from(dedupMap.values()).sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    if (pts.length < 2) return false;
    var dates = pts.map(function (p) { return p.date; });
    var n = pts.length;
    var mainLabel = (opts && opts.mainLabel) || '实盘收益';
    var benchLabel = (opts && opts.benchLabel) || '沪深300（QFQ）';

    destroyChartFor(svgId);
    var host = wrap.querySelector('.dy-tv-wrap[data-tv-id="' + svgId + '"]');
    if (!host) {
      host = document.createElement('div');
      host.className = 'dy-tv-wrap';
      host.setAttribute('data-tv-id', svgId);
      wrap.insertBefore(host, svg);
    }
    host.innerHTML =
      '<div class="dy-tv-bar">' +
        '<div class="dy-tv-group">' +
          '<div class="dy-tv-seg" data-tv-ranges>' +
            '<button type="button" class="dy-tv-btn" data-range="1M">1M</button>' +
            '<button type="button" class="dy-tv-btn" data-range="3M">3M</button>' +
            '<button type="button" class="dy-tv-btn" data-range="6M">6M</button>' +
            '<button type="button" class="dy-tv-btn is-active" data-range="ALL">全部</button>' +
          '</div>' +
        '</div>' +
        '<div class="dy-tv-group">' +
          '<button type="button" class="dy-tv-chip" data-reset="1">重置</button>' +
          '<button type="button" class="dy-tv-klink-btn" data-open-kline="1"><i class="fa-solid fa-chart-line" aria-hidden="true"></i> ETF 日/周K线 · 买卖点</button>' +
        '</div>' +
      '</div>' +
      '<div class="dy-tv-stage is-live"><div class="dy-tv-hud"></div></div>';
    wrap.classList.add('dy-tv-active');

    var stageEl = host.querySelector('.dy-tv-stage');
    var hudEl = host.querySelector('.dy-tv-hud');
    var chart = createBaseChart(stageEl, { isLive: true });
    var LWC = window.LightweightCharts;
    var mainSeries = chart.addAreaSeries({
      lineColor: '#38bdf8', topColor: 'rgba(56, 189, 248, 0.22)', bottomColor: 'rgba(56, 189, 248, 0.00)',
      lineWidth: 2, priceLineVisible: true, lastValueVisible: true
    });
    mainSeries.setData(pts.map(function (p) { return { time: p.date, value: Number(Number(p.retPct).toFixed(2)) }; }));
    var benchPts = pts.filter(function (p) { return Number.isFinite(Number(p.hs300Pct)); })
      .map(function (p) { return { time: p.date, value: Number(Number(p.hs300Pct).toFixed(2)) }; });
    if (benchPts.length >= 2) {
      var benchSeries = chart.addLineSeries({
        color: '#8b909a', lineWidth: 1.3, lineStyle: LWC.LineStyle.Dashed, priceLineVisible: false, lastValueVisible: true
      });
      benchSeries.setData(benchPts);
    }
    var pointByDate = new Map(pts.map(function (p) { return [p.date, p]; }));
    function renderHud(dateStr) {
      var p = pointByDate.get(dateStr) || pts[n - 1];
      if (!p) return;
      var mainRet = Number(p.retPct);
      var hsRet = Number.isFinite(Number(p.hs300Pct)) ? Number(p.hs300Pct) : NaN;
      var mainColor = mainRet >= 0 ? '#f87171' : '#34d399';
      var html = '<div class="dy-tv-hud-date">' + p.date + '</div><div class="dy-tv-hud-row">' +
        '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:#38bdf8"></span><span>' + mainLabel + '</span><strong style="color:' + mainColor + '">' + fmtPct(mainRet) + '</strong></span>';
      if (Number.isFinite(hsRet)) {
        var hsColor = hsRet >= 0 ? '#f87171' : '#34d399';
        html += '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:#8b909a"></span><span>' + benchLabel + '</span><strong style="color:' + hsColor + '">' + fmtPct(hsRet) + '</strong></span>';
        html += '<span class="dy-tv-hud-item" style="color:#fbbf24"><strong>区间收益差 ' + fmtPct(mainRet - hsRet) + '</strong></span>';
      }
      html += '</div>';
      hudEl.innerHTML = html;
    }
    renderHud(dates[n - 1]);
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) { renderHud(dates[n - 1]); return; }
      if (typeof param.time === 'string') renderHud(param.time);
    });
    stageEl.addEventListener('dblclick', function () { fitContentWithLeftMargin(chart); });
    host.querySelectorAll('[data-range]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        host.querySelectorAll('[data-range]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        applyRange(chart, dates, btn.getAttribute('data-range'));
      });
    });
    var resetBtn = host.querySelector('[data-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      fitContentWithLeftMargin(chart);
      host.querySelectorAll('[data-range]').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-range') === 'ALL'); });
    });
    var kBtn = host.querySelector('[data-open-kline]');
    if (kBtn) kBtn.addEventListener('click', function () { openEtfKlineTerminal(terminalState.code); });
    fitContentWithLeftMargin(chart);
    var ro = typeof ResizeObserver === 'function' ? observeDebouncedResize(stageEl, function (entries) {
      if (!isChartAlive(chart)) return;
      for (var k = 0; k < entries.length; k++) {
        var cw = Math.floor(entries[k].contentRect.width);
        if (cw > 120) {
          try { chart.applyOptions({ width: cw }); } catch (_) {}
        }
      }
    }) : null;
    chartRegistry.set(svgId, { chart: chart, ro: ro });
    return true;
  }

  var klineCache = new Map();
  var klineInFlight = new Map();
  var DY_KLINE_SWR_PREFIX = 'dy_kline_swr_v1_';


  function isCnTradingHoursClient() {
    try {
      var bj = new Date(Date.now() + 8 * 3600 * 1000);
      var dow = bj.getUTCDay();
      if (dow === 0 || dow === 6) return false;
      var mins = bj.getUTCHours() * 60 + bj.getUTCMinutes();
      return (mins >= 565 && mins <= 695) || (mins >= 775 && mins <= 905);
    } catch (_) { return false; }
  }

  function purgeLegacyKlineStorage() {
    try {
      var st = window.localStorage;
      for (var i = st.length - 1; i >= 0; i--) {
        var key = st.key(i);
        if (key && key.indexOf(DY_KLINE_SWR_PREFIX) === 0) st.removeItem(key);
      }
    } catch (_) {}
  }

  function fetchWithTimeoutR18(url, opts, timeoutMs) {
    var ms = timeoutMs || 3800;
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms);
    var merged = Object.assign({}, opts || {}, { signal: ctrl.signal });
    return fetch(url, merged).finally(function () { clearTimeout(timer); });
  }
  var publicLedgerEventsCache = { ts: 0, events: [], promise: null, token: null };
  var prefetchRunning = false;

  var terminalState = {
    open: false,
    code: '513100',
    timeframe: '1D',
    range: '6M',
    showMa30: true,
    showMa10: true,
    showSignals: true,
    subIndicator: 'MACD',
    measureMode: false,
    measureA: null,
    measureB: null
  };

  async function fetchPublicLedgerEvents() {
    // Do not mix personal trades, delayed guest records and the demonstration ledger.
    var acc = await resolveVipAccess(false);
    if (!accessStillValid(acc)) return [];
    if (publicLedgerEventsCache.token === acc.token && Date.now() - publicLedgerEventsCache.ts < 60000) return publicLedgerEventsCache.events;
    if (publicLedgerEventsCache.token === acc.token && publicLedgerEventsCache.promise) return publicLedgerEventsCache.promise;
    var record = {token:acc.token,ts:0,events:[],promise:null};
    publicLedgerEventsCache = record;
    record.promise = fetchWithTimeoutR18(getApiBaseR109() + '/api/public-ledger', {cache:'no-store',headers:{Authorization:'Bearer '+acc.token}}, 4500)
      .then(function(r) {
        if (r.status === 401 || r.status === 403) { if (accessStillValid(acc)) invalidateKlineSession(); return null; }
        return r.ok ? r.json() : null;
      }).then(function(j) {
        if (!accessStillValid(acc) || publicLedgerEventsCache !== record) return [];
        if (!j || j.visibility?.mode !== 'full' || !Array.isArray(j.ledger?.events)) return [];
        record.events = j.ledger.events;
        record.ts = Date.now();
        return record.events;
      }).catch(function(){ return []; }).finally(function(){ record.promise = null; });
    return record.promise;
  }

  /* 计算当前标的是否有在持实盘仓位及其平均持仓成本价 */
  function computeLiveCostBasis(liveEvents, code) {
    if (!Array.isArray(liveEvents)) return null;
    var evs = liveEvents.filter(function (e) { return e && e.code === code && (e.type === 'BUY' || e.type === 'SELL'); });
    if (!evs.length) return null;
    evs.sort(function (a, b) { return String(a.date || '') < String(b.date || '') ? -1 : 1; });
    var shares = 0, costTotal = 0, lastBuyPrice = 0;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      var px = Number(e.price);
      var sh = Number(e.shares) || 0;
      if (!Number.isFinite(px) || px <= 0) continue;
      if (e.type === 'BUY') {
        lastBuyPrice = px;
        if (sh > 0) { shares += sh; costTotal += px * sh; }
        else { shares = Math.max(shares, 1); costTotal = px * shares; }
      } else if (e.type === 'SELL') {
        if (sh > 0 && shares > 0) {
          var avg = costTotal / shares;
          shares = Math.max(0, shares - sh);
          costTotal = avg * shares;
        } else {
          shares = 0; costTotal = 0;
        }
      }
    }
    if (shares <= 0 || costTotal <= 0) return null;
    return { avgCost: costTotal / shares, shares: shares, lastBuyPrice: lastBuyPrice };
  }


  /* === Release 2026-12-10.10: VIP 专属 K 线门禁 + 边缘行情网关 + 实时 IOPV 折溢价 === */
  var quoteSpotCache = new Map();
  var vipAccessCache = { token: null, allowed: false, reason: 'AUTH_REQUIRED', at: 0, promise: null };
  var klineSessionEpoch = 0;
  var KLINE_AUTH_TTL_MS = 30000;

  function getApiBaseR109() {
    var cfg = window.DINGYING_CONFIG || {};
    var base = cfg.apiBase || cfg.apiUrl || 'https://api.dingying.cc.cd';
    return String(base).replace(/\/+$/, '');
  }

  function getSessionTokenR109() {
    try {
      var token = typeof window.getSessionToken === 'function' ? window.getSessionToken() : window.localStorage.getItem('etf_dashboard_session_token_v1');
      return typeof token === 'string' && /^[a-f0-9]{64}$/i.test(token) ? token : null;
    } catch (_) { return null; }
  }

  function accessStillValid(acc) {
    return Boolean(acc && acc.allowed && acc.token && acc.epoch === klineSessionEpoch &&
      acc.token === getSessionTokenR109() &&
      (acc.user?.role === 'admin' || Number(acc.user?.vipExpiresAt || 0) > Date.now()));
  }

  function invalidateKlineSession() {
    klineSessionEpoch++;
    vipAccessCache = {token:null,allowed:false,reason:'AUTH_REQUIRED',at:0,promise:null};
    klineCache.clear(); klineInFlight.clear(); quoteSpotCache.clear();
    if (typeof intradayCache !== 'undefined') intradayCache.clear();
    publicLedgerEventsCache = {ts:0,events:[],promise:null,token:null};
    terminalState.__dyLoadSeq16 = (terminalState.__dyLoadSeq16 || 0) + 1;
    terminalState.measureA = null; terminalState.measureB = null;
    purgeLegacyKlineStorage();
    if (terminalState.open) {
      closeEtfKlineTerminal(true);
      try {
        if (window.history.state?.dyTvModal === 'kline') {
          var state = Object.assign({},window.history.state); delete state.dyTvModal;
          window.history.replaceState(state,'');
        }
      } catch (_) {}
    }
    destroyChartFor('klineTerminal');
    document.getElementById('dyTvTerminalModal')?.remove();
    document.getElementById('dyTvBottomSheetBg')?.remove();
  }

  async function resolveVipAccess(forceRefresh) {
    var token = getSessionTokenR109();
    if (!token) {
      if (vipAccessCache.token || terminalState.open) invalidateKlineSession();
      return {token:null,allowed:false,reason:'AUTH_REQUIRED',epoch:klineSessionEpoch};
    }
    if (vipAccessCache.token && vipAccessCache.token !== token) invalidateKlineSession();
    var now = Date.now(), epoch = klineSessionEpoch;
    if (vipAccessCache.promise && vipAccessCache.token === token) return vipAccessCache.promise;
    if (!forceRefresh && vipAccessCache.token === token && now - vipAccessCache.at < KLINE_AUTH_TTL_MS && accessStillValid(vipAccessCache)) return vipAccessCache;
    var p = (async function() {
      var result = {token:token,allowed:false,reason:'AUTH_REQUIRED',at:Date.now(),promise:null,epoch:epoch};
      try {
        var res = await fetchWithTimeoutR18(getApiBaseR109() + '/api/me',{cache:'no-store',headers:{Authorization:'Bearer '+token}},4500);
        if (res.ok) {
          var j = await res.json();
          result.user = j?.user;
          result.allowed = Boolean(j?.ok && j.user?.isVip && (j.user.role === 'admin' || Number(j.user.vipExpiresAt || 0) > Date.now()));
          result.reason = result.allowed ? 'OK' : 'VIP_REQUIRED';
        } else result.reason = res.status === 403 ? 'VIP_REQUIRED' : 'AUTH_REQUIRED';
      } catch (_) { result.reason = 'AUTH_UNAVAILABLE'; }
      if (epoch !== klineSessionEpoch || token !== getSessionTokenR109()) return {allowed:false,reason:'AUTH_REQUIRED'};
      if (!result.allowed) {
        invalidateKlineSession();
        return result;
      }
      vipAccessCache = result;
      return result;
    })();
    vipAccessCache.token = token;
    vipAccessCache.promise = p;
    return p;
  }

  function showVipKlineGateModal(reason, code) {
    injectTvStyles();
    var bg = document.getElementById('dyVipKlineGateModal');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'dyVipKlineGateModal';
      bg.className = 'dy-vip-gate-bg';
      bg.innerHTML =
        '<div class="dy-vip-gate-card" role="dialog" aria-modal="true" aria-labelledby="dyVipGateTitle">' +
          '<div class="dy-vip-gate-head"><span class="dy-vip-gate-badge">VIP 专属行情权限</span><button type="button" class="dy-tv-close-btn" id="dyVipGateTopClose" aria-label="关闭弹窗">关闭</button></div>' +
          '<h3 class="dy-vip-gate-title" id="dyVipGateTitle">仅限 VIP 会员查看 K 线行情</h3>' +
          '<p class="dy-vip-gate-desc" id="dyVipGateDesc"></p>' +
          '<ul class="dy-vip-gate-list">' +
            '<li>15 只监控池 ETF（8 大核心 + 4 避险 + 3 扩展）日/周 K 线与 MA30/MA10 生命线</li>' +
            '<li>DY-Alpha 历史买卖点标注与实盘持仓成本线</li>' +
            '<li>边缘聚合实时行情与 ETF 实时 IOPV 折溢价率</li>' +
            '<li>专业区间测距工具与黑金高清快照导出</li>' +
          '</ul>' +
          '<div class="dy-vip-gate-actions">' +
            '<button type="button" class="dy-vip-gate-cta" id="dyVipGateGoAccount">立即登录 / 开通 VIP →</button>' +
            '<button type="button" class="dy-vip-gate-cancel" id="dyVipGateClose">暂不查看</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(bg);
      bg.addEventListener('click', function (ev) {
        if (ev.target === bg) bg.classList.remove('is-open');
      });
      bg.querySelector('#dyVipGateClose').addEventListener('click', function () {
        bg.classList.remove('is-open');
      });
      var topClose = bg.querySelector('#dyVipGateTopClose');
      if (topClose) topClose.addEventListener('click', function () { bg.classList.remove('is-open'); });
      bg.querySelector('#dyVipGateGoAccount').addEventListener('click', function () {
        bg.classList.remove('is-open');
        try {
          if (document.body.classList.contains('dy-app4-on') && window.DingyingMobileApp4 && typeof window.DingyingMobileApp4.navigate === 'function') { window.DingyingMobileApp4.navigate('me'); return; }
          window.location.hash = '#account';
          var navBtns = document.querySelectorAll('button, a');
          for (var i = 0; i < navBtns.length; i++) {
            if ((navBtns[i].textContent || '').trim() === '账号与会员') {
              navBtns[i].click();
              break;
            }
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (_) {}
      });
    }
    var meta = code && ETF_BY_CODE[code] ? ETF_BY_CODE[code] : null;
    var targetLabel = meta ? (meta.name + ' (' + meta.code + ') ') : '';
    var descEl = bg.querySelector('#dyVipGateDesc');
    var ctaEl = bg.querySelector('#dyVipGateGoAccount');
    if (reason === 'AUTH_REQUIRED') {
      descEl.textContent = '您当前尚未登录。登录已开通 VIP 的鼎盈账号后，即可解锁 ' + targetLabel + '专业 K 线终端与实时 IOPV 折溢价。';
      ctaEl.textContent = '立即登录 VIP 账号 →';
    } else {
      descEl.textContent = '当前账号尚未开通或 VIP 已过期。开通 VIP 会员后即可解锁 ' + targetLabel + '专业 K 线终端与实时 IOPV 折溢价。';
      ctaEl.textContent = '前往开通 VIP 会员 →';
    }
    bg.classList.add('is-open');
  }

  async function fetchBatchQuotesFromGateway() {
    var acc = await resolveVipAccess(false);
    if (!accessStillValid(acc)) return null;
    try {
      var codes = WATCHLIST_ETFS.map(function (x) { return x.code; }).join(',');
      var res = await fetch(getApiBaseR109() + '/api/quotes/batch?codes=' + encodeURIComponent(codes), {
        headers: { Authorization: 'Bearer ' + acc.token }
      });
      if (res.status === 401 || res.status === 403) {
        if (accessStillValid(acc)) invalidateKlineSession();
        return null;
      }
      if (!res.ok) return null;
      var j = await res.json();
      if (accessStillValid(acc) && j && j.ok && j.quotes) {
        Object.keys(j.quotes).forEach(function (c) {
          quoteSpotCache.set(c, j.quotes[c]);
        });
        return j.quotes;
      }
    } catch (_) {}
    return null;
  }

  async function _fetchEtfOhlcvNetwork(code, meta, vipAcc) {
    if (!accessStillValid(vipAcc)) return [];
    var requestKey = vipAcc.epoch + '|' + code;
    if (klineInFlight.has(requestKey)) return klineInFlight.get(requestKey);
    var p = (async function () {
      try {
        var gwRes = await fetchWithTimeoutR18(getApiBaseR109() + '/api/kline/' + encodeURIComponent(code) + '?limit=480', {
          headers: { Authorization: 'Bearer ' + vipAcc.token }
        }, 3800);
        if (gwRes.status === 401 || gwRes.status === 403) {
          if (accessStillValid(vipAcc)) invalidateKlineSession();
          return [];
        }
        if (gwRes.ok) {
          var gwJson = await gwRes.json();
          if (accessStillValid(vipAcc) && gwJson && gwJson.ok && Array.isArray(gwJson.bars) && gwJson.bars.length >= 2) {
            klineCache.set(code, { ts: Date.now(), bars: gwJson.bars });
            return gwJson.bars;
          }
        }
      } catch (_) {}

      if (!accessStillValid(vipAcc)) return [];
      /* Authorized session only: gateway timeout fallback to public market data. */
      var raceQq = (async function () {
        var qqUrl = 'https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=' + meta.qq + ',day,,,500,qfq';
        var r = await fetchWithTimeoutR18(qqUrl, { mode: 'cors' }, 3500);
        if (!r.ok) throw new Error('qq_err');
        var j = await r.json();
        var d = j && j.data && j.data[meta.qq];
        var raw = (d && (d.qfqday || d.day)) || [];
        var out = [];
        for (var i = 0; i < raw.length; i++) {
          var row = raw[i];
          var time = String(row[0] || '').slice(0, 10);
          var open = parseFloat(row[1]), close = parseFloat(row[2]), high = parseFloat(row[3]), low = parseFloat(row[4]);
          var volume = parseFloat(row[5]) || 0;
          if (time && Number.isFinite(open) && Number.isFinite(close) && Number.isFinite(high) && Number.isFinite(low)) {
            out.push({ time: time, open: open, high: high, low: low, close: close, volume: volume });
          }
        }
        if (out.length < 20) throw new Error('qq_short');
        return out;
      })();

      var raceEm = (async function () {
        var emUrl = 'https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=' + meta.em + '&fields1=f1,f2,f3&fields2=f51,f52,f53,f54,f55,f56&klt=101&fqt=1&end=20500101&lmt=500';
        var er = await fetchWithTimeoutR18(emUrl, { mode: 'cors' }, 3500);
        if (!er.ok) throw new Error('em_err');
        var ej = await er.json();
        var kl = (ej && ej.data && ej.data.klines) || [];
        var out = [];
        for (var k = 0; k < kl.length; k++) {
          var pp = String(kl[k]).split(',');
          var t = pp[0], o = parseFloat(pp[1]), c = parseFloat(pp[2]), h = parseFloat(pp[3]), l = parseFloat(pp[4]), v = parseFloat(pp[5]) || 0;
          if (t && Number.isFinite(o) && Number.isFinite(c) && Number.isFinite(h) && Number.isFinite(l)) {
            out.push({ time: t, open: o, high: h, low: l, close: c, volume: v });
          }
        }
        if (out.length < 20) throw new Error('em_short');
        return out;
      })();

      var bars = [];
      try {
        if (typeof Promise.any === 'function') {
          bars = await Promise.any([raceQq, raceEm]);
        } else {
          bars = await raceQq.catch(function () { return raceEm; });
        }
      } catch (_) {}

      var dedup = [], seen = new Set();
      bars.sort(function (a, b) { return a.time < b.time ? -1 : (a.time > b.time ? 1 : 0); });
      for (var m = 0; m < bars.length; m++) {
        if (!seen.has(bars[m].time)) { seen.add(bars[m].time); dedup.push(bars[m]); }
      }
      if (!accessStillValid(vipAcc)) return [];
      if (dedup.length >= 20) klineCache.set(code, { ts: Date.now(), bars: dedup });
      return dedup;
    })().finally(function () {
      klineInFlight.delete(requestKey);
    });
    klineInFlight.set(requestKey, p);
    return p;
  }

  async function fetchEtfOhlcv(code) {
    var meta = ETF_BY_CODE[code];
    if (!meta) return [];
    var vipAcc = await resolveVipAccess(false);
    if (!accessStillValid(vipAcc)) return [];

    var freshTtl = isCnTradingHoursClient() ? 120000 : 1800000;
    var cachedEntry28 = klineCache.get(code);
    var cachedBars28 = Array.isArray(cachedEntry28) ? cachedEntry28 : (cachedEntry28 && Array.isArray(cachedEntry28.bars) && (!cachedEntry28.ts || Date.now() - cachedEntry28.ts < freshTtl) ? cachedEntry28.bars : null);
    if (cachedBars28 && cachedBars28.length >= 20) return cachedBars28;

    return _fetchEtfOhlcvNetwork(code, meta, vipAcc);
  }

  /* 4 路并发预加载 14 只 ETF 自选池行情 */
  function prefetchWatchlistQuotes() {
    if (!terminalState.open || !accessStillValid(vipAccessCache)) return;
    if (prefetchRunning) return;
    var queue = WATCHLIST_ETFS.map(function (x) { return x.code; }).filter(function (c) { return !klineCache.has(c); });
    if (!queue.length) return;
    prefetchRunning = true;
    var cursor = 0;
    var active = 0;
    var CONCURRENCY = 4;
    var effConcurrency = (typeof window !== 'undefined' && window.innerWidth <= 768) ? 2 : CONCURRENCY;
    function pump() {
      if (!terminalState.open) {
        if (active === 0) prefetchRunning = false;
        return;
      }
      while (active < effConcurrency && cursor < queue.length) {
        (function (code) {
          active++;
          fetchEtfOhlcv(code).then(function () {
            if (terminalState.open) renderWatchlistSidebar();
          }).catch(function () {}).finally(function () {
            active--;
            if (cursor >= queue.length && active === 0) {
              prefetchRunning = false;
            } else {
              pump();
            }
          });
        })(queue[cursor++]);
      }
    }
    pump();
  }

  function isoWeekKey(dateStr) {
    var dt = new Date(dateStr + 'T00:00:00Z');
    var day = dt.getUTCDay() || 7;
    dt.setUTCDate(dt.getUTCDate() + 4 - day);
    var yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
    return dt.getUTCFullYear() + '-W' + (weekNo < 10 ? '0' + weekNo : String(weekNo));
  }

  function aggregateWeeklyBars(dailyBars) {
    var weeks = [];
    var curKey = null;
    var cur = null;
    for (var i = 0; i < dailyBars.length; i++) {
      var b = dailyBars[i];
      var wk = isoWeekKey(b.time);
      if (wk !== curKey) {
        if (cur) weeks.push(cur);
        curKey = wk;
        cur = { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume, weekKey: wk };
      } else {
        cur.time = b.time;
        if (b.high > cur.high) cur.high = b.high;
        if (b.low < cur.low) cur.low = b.low;
        cur.close = b.close;
        cur.volume += b.volume;
      }
    }
    if (cur) weeks.push(cur);
    return weeks;
  }

  function calcSma(bars, period) {
    var out = [], sum = 0;
    for (var i = 0; i < bars.length; i++) {
      sum += bars[i].close;
      if (i >= period) sum -= bars[i - period].close;
      if (i >= period - 1) out.push({ time: bars[i].time, value: Number((sum / period).toFixed(4)) });
    }
    return out;
  }

  function calcEmaValues(values, period) {
    var out = new Array(values.length);
    var k = 2 / (period + 1);
    var ema = null;
    for (var i = 0; i < values.length; i++) {
      if (ema === null) ema = values[i];
      else ema = values[i] * k + ema * (1 - k);
      out[i] = ema;
    }
    return out;
  }

  function calcMacd(bars, fast, slow, signal) {
    fast = fast || 12; slow = slow || 26; signal = signal || 9;
    var closes = bars.map(function (b) { return b.close; });
    var emaFast = calcEmaValues(closes, fast);
    var emaSlow = calcEmaValues(closes, slow);
    var difArr = closes.map(function (_, i) { return emaFast[i] - emaSlow[i]; });
    var deaArr = calcEmaValues(difArr, signal);
    var dif = [], dea = [], hist = [], byDate = new Map();
    for (var i = 0; i < bars.length; i++) {
      var t = bars[i].time;
      if (i < slow - 1) {
        dif.push({ time: t });
        dea.push({ time: t });
        hist.push({ time: t });
        continue;
      }
      var dVal = Number(difArr[i].toFixed(4));
      var eVal = Number(deaArr[i].toFixed(4));
      var hVal = Number(((difArr[i] - deaArr[i]) * 2).toFixed(4));
      dif.push({ time: t, value: dVal });
      dea.push({ time: t, value: eVal });
      hist.push({ time: t, value: hVal, color: hVal >= 0 ? 'rgba(248, 113, 113, 0.72)' : 'rgba(52, 211, 153, 0.72)' });
      byDate.set(t, { dif: dVal, dea: eVal, hist: hVal });
    }
    return { dif: dif, dea: dea, hist: hist, byDate: byDate };
  }

  function calcRsi(bars, period) {
    period = period || 14;
    var pts = [], byDate = new Map();
    if (!bars || bars.length === 0) return { pts: pts, byDate: byDate };
    if (bars.length <= period) {
      for (var z = 0; z < bars.length; z++) pts.push({ time: bars[z].time });
      return { pts: pts, byDate: byDate };
    }
    for (var p0 = 0; p0 < period; p0++) {
      pts.push({ time: bars[p0].time });
    }
    var gainSum = 0, lossSum = 0;
    for (var i = 1; i <= period; i++) {
      var diff = bars[i].close - bars[i - 1].close;
      if (diff >= 0) gainSum += diff; else lossSum -= diff;
    }
    var avgGain = gainSum / period;
    var avgLoss = lossSum / period;
    for (var j = period; j < bars.length; j++) {
      if (j > period) {
        var d = bars[j].close - bars[j - 1].close;
        avgGain = (avgGain * (period - 1) + (d > 0 ? d : 0)) / period;
        avgLoss = (avgLoss * (period - 1) + (d < 0 ? -d : 0)) / period;
      }
      var rs = avgLoss === 0 ? 100 : (avgGain / avgLoss);
      var rsi = avgLoss === 0 ? 100 : (100 - 100 / (1 + rs));
      var val = Number(rsi.toFixed(2));
      pts.push({ time: bars[j].time, value: val });
      byDate.set(bars[j].time, val);
    }
    return { pts: pts, byDate: byDate };
  }

  function computeDyAlphaSignal(bars) {
    if (!bars || bars.length < 30) return null;
    var last = bars[bars.length - 1], prev = bars[bars.length - 2], base20 = bars[bars.length - 21];
    var dayChgPct = prev && prev.close > 0 ? (last.close / prev.close - 1) * 100 : 0;
    var ret20Pct = base20 && base20.close > 0 ? (last.close / base20.close - 1) * 100 : 0;
    var ma30Sum = 0;
    for (var i = bars.length - 30; i < bars.length; i++) ma30Sum += bars[i].close;
    var ma30 = ma30Sum / 30;
    var aboveMa30 = last.close >= ma30;
    var ma30DistPct = ma30 > 0 ? (last.close / ma30 - 1) * 100 : 0;
    var passRet20 = ret20Pct >= 1.5;
    return { price: last.close, dayChgPct: dayChgPct, ret20Pct: ret20Pct, ma30: ma30, aboveMa30: aboveMa30, ma30DistPct: ma30DistPct, passRet20: passRet20, eligible: aboveMa30 && passRet20 };
  }

  function computeDyAlphaTradeMarkers(dailyBars, displayBars, timeframe, liveEvents, code) {
    // Recorded demonstration ledger executions only; never reconstruct DY-Alpha decisions from future bars.
    var displayTimeByWeek = new Map(), displayTimeSet = new Set();
    var lastObservedDate = dailyBars?.length ? dailyBars[dailyBars.length-1].time : '';
    (displayBars || []).forEach(function(b) {
      displayTimeSet.add(b.time);
      displayTimeByWeek.set(isoWeekKey(b.time),b.time);
    });
    var markers=[], signalByDate=new Map(), buyCount=0, sellCount=0;
    (Array.isArray(liveEvents) ? liveEvents : []).forEach(function(ev) {
      if (!ev || ev.code !== code || (ev.type !== 'BUY' && ev.type !== 'SELL')) return;
      var date=String(ev.date || '').slice(0,10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !lastObservedDate || date > lastObservedDate) return;
      var t = timeframe === '1W' ? displayTimeByWeek.get(isoWeekKey(date)) : (displayTimeSet.has(date) ? date : null);
      if (!t) return;
      var isBuy=ev.type === 'BUY', px=Number(ev.price);
      if(isBuy)buyCount++;else sellCount++;
      markers.push({time:t,position:isBuy?'belowBar':'aboveBar',color:isBuy?'#fbbf24':'#38bdf8',
        shape:isBuy?'arrowUp':'arrowDown',text:(isBuy?'示范买':'示范卖')+(Number.isFinite(px)?' '+px.toFixed(3):'')});
      signalByDate.set(t,{date:date,type:ev.type,source:'live',price:px,shares:ev.shares,
        reason:'示范账本记录 · '+date+(Number.isFinite(px)?' @ '+px.toFixed(3):'')+(ev.shares?' ('+Number(ev.shares)+'份)':'')});
    });
    markers.sort(function(a,b){return String(a.time).localeCompare(String(b.time));});
    return {markers:markers,signalByDate:signalByDate,stats:{buyCount:buyCount,sellCount:sellCount,liveCount:buyCount+sellCount,winRatePct:null}};
  }

  /* 一键导出黑曜石黑金高清快照 PNG */
  function exportKlineSnapshot() {
    if (!terminalState.open || !accessStillValid(vipAccessCache)) return;
    var rec = chartRegistry.get('klineTerminal');
    if (!rec || !rec.chart || typeof rec.chart.takeScreenshot !== 'function') return;
    try {
      var mainShot = rec.chart.takeScreenshot();
      var subShot = (rec.subChart && typeof rec.subChart.takeScreenshot === 'function') ? rec.subChart.takeScreenshot() : null;
      var headerH = 44;
      var out = document.createElement('canvas');
      out.width = mainShot.width;
      out.height = headerH + mainShot.height + (subShot ? subShot.height + 2 : 0);
      var ctx = out.getContext('2d');
      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(0, 0, out.width, out.height);
      var meta = ETF_BY_CODE[terminalState.code] || { code: terminalState.code, name: '' };
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText('鼎盈 · DY-Alpha 6.4  |  ' + meta.name + ' (' + meta.code + ') · ' + (terminalState.timeframe === '1M' ? '分时 · VWAP' : (terminalState.timeframe === '1W' ? '周K' : '日K')), 16, 27);
      ctx.fillStyle = '#8b909a';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      var stamp = new Date().toISOString().slice(0, 10) + '  dingying.cc.cd';
      var tw = ctx.measureText(stamp).width;
      ctx.fillText(stamp, Math.max(16, out.width - tw - 16), 27);
      ctx.drawImage(mainShot, 0, headerH);
      if (subShot) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(0, headerH + mainShot.height, out.width, 1);
        ctx.drawImage(subShot, 0, headerH + mainShot.height + 2);
      }
      var link = document.createElement('a');
      link.download = 'dingying-' + meta.code + '-' + terminalState.timeframe + '.png';
      link.href = out.toDataURL('image/png');
      link.click();
    } catch (_) {}
  }

  function ensureTerminalModal() {
    injectTvStyles();
    var bg = document.getElementById('dyTvTerminalModal');
    if (bg) return bg;
    bg = document.createElement('div');
    bg.id = 'dyTvTerminalModal';
    bg.className = 'dy-tv-modal-bg';
    bg.innerHTML =
      '<div class="dy-tv-terminal" role="dialog" aria-modal="true" aria-label="鼎盈 ETF 行情与 示范账本成交终端">' +
        '<div class="dy-tv-term-head">' +
          '<div class="dy-tv-term-title">' +
            '<div class="dy-tv-term-sym-wrap">' +
              '<span class="dy-tv-term-symbol" id="dyTvTermSymbol">纳指ETF</span>' +
              '<span class="dy-tv-term-code" id="dyTvTermCode">513100 · 日K</span>' +
            '</div>' +
            '<div class="dy-tv-term-px-wrap">' +
              '<span class="dy-tv-term-px" id="dyTvTermPx">—</span>' +
              '<span class="dy-tv-term-chg" id="dyTvTermChg"></span>' +
            '</div>' +
            '<div class="dy-tv-term-sig" id="dyTvTermSig"></div>' +
          '</div>' +
          '<div class="dy-tv-term-head-actions">' +
          '<select id="dyTvMobileEtfSelect" class="dy-tv-mobile-etf-select" aria-label="切换 ETF 查看 K 线"></select>' +
          '<button type="button" class="dy-tv-close-btn" id="dyTvTermClose">关闭 (ESC)</button>' +
        '</div>' +
        '</div>' +
        '<div class="dy-tv-term-body">' +
          '<div class="dy-tv-watchlist-wrap">' +
            '<div class="dy-tv-wl-head"><span>监控池 · 14 ETF</span><span>涨跌</span></div>' +
            '<div class="dy-tv-watchlist" id="dyTvWatchlist"></div>' +
          '</div>' +
          '<div class="dy-tv-main">' +
            '<div class="dy-tv-bar">' +
              '<div class="dy-tv-group">' +
                '<div class="dy-tv-seg">' +
                  '<button type="button" class="dy-tv-btn is-active" data-ktf="1D">日K</button>' +
                  '<button type="button" class="dy-tv-btn" data-ktf="1W">周K</button>' +
          '<button type="button" class="dy-tv-btn" data-ktf="1M">分时</button>' +
                '</div>' +
                '<div class="dy-tv-seg">' +
                  '<button type="button" class="dy-tv-btn" data-krange="3M">3M</button>' +
                  '<button type="button" class="dy-tv-btn is-active" data-krange="6M">6M</button>' +
                  '<button type="button" class="dy-tv-btn" data-krange="1Y">1Y</button>' +
                  '<button type="button" class="dy-tv-btn" data-krange="2Y">2Y</button>' +
                '</div>' +
              '</div>' +
              '<div class="dy-tv-group">' +
                '<button type="button" class="dy-tv-chip is-gold is-active" id="dyTvBtnSignals"><span class="dy-tv-chip-dot" style="background:#fbbf24"></span>示范账本成交</button>' +
                '<button type="button" class="dy-tv-chip is-active" id="dyTvBtnMa30"><span class="dy-tv-chip-dot" style="background:#fbbf24"></span>MA30 生命线</button>' +
                '<button type="button" class="dy-tv-chip is-active" id="dyTvBtnMa10"><span class="dy-tv-chip-dot" style="background:#38bdf8"></span>MA10</button>' +
                '<span class="dy-tv-sep"></span>' +
                '<div class="dy-tv-seg">' +
                  '<button type="button" class="dy-tv-btn is-active" data-ksub="MACD">MACD</button>' +
                  '<button type="button" class="dy-tv-btn" data-ksub="RSI">RSI</button>' +
                  '<button type="button" class="dy-tv-btn" data-ksub="NONE">隐藏</button>' +
                '</div>' +
                '<button type="button" class="dy-tv-chip" id="dyTvBtnMeasure" title="开启后依次点击两根 K 线计算区间涨跌与年化">测距</button>' +
                '<button type="button" class="dy-tv-chip" id="dyTvBtnSnapshot" title="导出高清黑金 K 线快照 PNG">快照</button>' +
                '<button type="button" class="dy-tv-chip" id="dyTvKReset">重置</button>' +
              '</div>' +
            '</div>' +
            '<div class="dy-tv-panes">' +
              '<div class="dy-tv-kstage-wrap">' +
                '<div class="dy-tv-kstage" id="dyTvKStage"></div>' +
                '<div class="dy-tv-hud" id="dyTvKHud"></div>' +
              '</div>' +
              '<div class="dy-tv-sub-wrap" id="dyTvSubWrap">' +
                '<div class="dy-tv-sub-stage" id="dyTvSubStage"></div>' +
                '<div class="dy-tv-sub-hud" id="dyTvSubHud"></div>' +
              '</div>' +
              '<div class="dy-tv-loading" id="dyTvKLoading" style="display:none">正在加载前复权 K 线...</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bg);

    bg.addEventListener('click', function (ev) { if (ev.target === bg) closeEtfKlineTerminal(); });
    bg.querySelector('#dyTvTermClose').addEventListener('click', closeEtfKlineTerminal);

    bg.querySelectorAll('[data-ktf]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        terminalState.timeframe = btn.getAttribute('data-ktf');
        terminalState.measureA = null;
        terminalState.measureB = null;
        if (terminalState.timeframe === '1W' && (terminalState.range === '3M' || terminalState.range === '6M')) {
          terminalState.range = '2Y';
          bg.querySelectorAll('[data-krange]').forEach(function (rb) {
            rb.classList.toggle('is-active', rb.getAttribute('data-krange') === '2Y');
          });
        }
        bg.querySelectorAll('[data-ktf]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        loadEtfIntoTerminal(terminalState.code);
      });
    });

    bg.querySelectorAll('[data-krange]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        terminalState.range = btn.getAttribute('data-krange');
        bg.querySelectorAll('[data-krange]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        var rec = chartRegistry.get('klineTerminal');
        if (rec && rec.chart && rec.dates) applyRange(rec.chart, rec.dates, terminalState.range, rec.subChart);
      });
    });

    bg.querySelector('#dyTvBtnSignals').addEventListener('click', function (ev) {
      terminalState.showSignals = !terminalState.showSignals;
      ev.currentTarget.classList.toggle('is-active', terminalState.showSignals);
      var rec = chartRegistry.get('klineTerminal');
      if (rec && rec.candleSeries) {
        rec.candleSeries.setMarkers(terminalState.showSignals ? (rec.markers || []) : []);
      }
    });

    bg.querySelector('#dyTvBtnMa30').addEventListener('click', function (ev) {
      terminalState.showMa30 = !terminalState.showMa30;
      ev.currentTarget.classList.toggle('is-active', terminalState.showMa30);
      var rec = chartRegistry.get('klineTerminal');
      if (rec && rec.ma30Series) rec.ma30Series.applyOptions({ visible: terminalState.showMa30 });
    });

    bg.querySelector('#dyTvBtnMa10').addEventListener('click', function (ev) {
      terminalState.showMa10 = !terminalState.showMa10;
      ev.currentTarget.classList.toggle('is-active', terminalState.showMa10);
      var rec = chartRegistry.get('klineTerminal');
      if (rec && rec.ma10Series) rec.ma10Series.applyOptions({ visible: terminalState.showMa10 });
    });

    bg.querySelectorAll('[data-ksub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        terminalState.subIndicator = btn.getAttribute('data-ksub');
        bg.querySelectorAll('[data-ksub]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        loadEtfIntoTerminal(terminalState.code);
      });
    });

    bg.querySelector('#dyTvBtnMeasure').addEventListener('click', function (ev) {
      terminalState.measureMode = !terminalState.measureMode;
      terminalState.measureA = null;
      terminalState.measureB = null;
      ev.currentTarget.classList.toggle('is-active', terminalState.measureMode);
      var rec = chartRegistry.get('klineTerminal');
      if (rec && typeof rec.refreshHud === 'function') rec.refreshHud();
    });

    bg.querySelector('#dyTvBtnSnapshot').addEventListener('click', exportKlineSnapshot);

    bg.querySelector('#dyTvKReset').addEventListener('click', function () {
      var rec = chartRegistry.get('klineTerminal');
      if (rec && rec.chart) {
        fitContentWithLeftMargin(rec.chart);
        syncSubToMain(rec.chart, rec.subChart);
      }
    });

    
    var mobSel = bg.querySelector('#dyTvMobileEtfSelect');
    if (mobSel && !mobSel.dataset.dyTvMobileEtfSelectBound) {
      mobSel.dataset.dyTvMobileEtfSelectBound = '1';
      var grpMeta = [
        { key: 'G8A', label: '核心进攻池 · G8A' },
        { key: '避险', label: '防御护盾 · 防守' },
        { key: '扩展', label: '扩展观察池' }
      ];
      var optHtml = '';
      grpMeta.forEach(function (gm) {
        optHtml += '<optgroup label="' + gm.label + '">';
        WATCHLIST_ETFS.filter(function (x) { return x.group === gm.key; }).forEach(function (item) {
          optHtml += '<option value="' + item.code + '">' + item.name + ' (' + item.code + ')</option>';
        });
        optHtml += '</optgroup>';
      });
      mobSel.innerHTML = optHtml;
      mobSel.value = terminalState.code || '513100';
      mobSel.addEventListener('change', function () {
        if (this.value) loadEtfIntoTerminal(this.value);
      });
    }
    renderWatchlistSidebar();
    return bg;
  }

  function renderWatchlistSidebar(liveEvents) {
    var el = document.getElementById('dyTvWatchlist');
    if (!el) return;
    var liveCodes = new Set();
    (liveEvents || publicLedgerEventsCache.events || []).forEach(function (ev) {
      if (ev && ev.code && (ev.type === 'BUY' || ev.type === 'SELL')) liveCodes.add(ev.code);
    });
    var groups = ['G8A', '避险', '扩展'];
    var groupLabels = { G8A: '核心进攻池 · G8A', '避险': '防御护盾 · 防守', '扩展': '扩展观察池' };
    var html = '';
    groups.forEach(function (g) {
      html += '<div class="dy-tv-wl-grp">' + groupLabels[g] + '</div>';
      WATCHLIST_ETFS.filter(function (x) { return x.group === g; }).forEach(function (item) {
        var cached = klineCache.get(item.code);
        var cachedBarsWl28 = Array.isArray(cached) ? cached : (cached && Array.isArray(cached.bars) ? cached.bars : null); var sig = cachedBarsWl28 ? computeDyAlphaSignal(cachedBarsWl28) : null;
        var activeCls = terminalState.code === item.code ? ' is-active' : '';
        var qSpot = quoteSpotCache.get(item.code);
        var pxVal = qSpot && Number.isFinite(qSpot.price) ? qSpot.price : (sig ? sig.price : NaN);
        var chgVal = qSpot && Number.isFinite(qSpot.changePct) ? qSpot.changePct : (sig ? sig.dayChgPct : NaN);
        var pxText = Number.isFinite(pxVal) ? pxVal.toFixed(3) : '—';
        var iopvTag = '';
        if (qSpot && Number.isFinite(qSpot.premiumPct) && Math.abs(qSpot.premiumPct) >= 0.3) {
          var isPrem = qSpot.premiumPct > 0;
          iopvTag = '<span class="dy-tv-wl-iopv ' + (isPrem ? 'prem' : 'disc') + '">' + (isPrem ? '溢+' : '折') + qSpot.premiumPct.toFixed(1) + '%</span>';
        }
        var chgHtml = Number.isFinite(chgVal)
          ? '<span class="dy-tv-wl-chg ' + (chgVal >= 0 ? 'up' : 'dn') + '">' + fmtPct(chgVal) + iopvTag + '</span>'
          : '<span class="dy-tv-wl-chg" style="color:#717782">—</span>';
        var liveBadge = liveCodes.has(item.code) ? '<span class="dy-tv-wl-tag">实盘</span>' : '';
        html +=
          '<button type="button" class="dy-tv-wl-item' + activeCls + '" data-wl-code="' + item.code + '">' +
            '<span class="dy-tv-wl-left"><span class="dy-tv-wl-code-row"><span class="dy-tv-wl-code">' + item.code + '</span>' + liveBadge + '</span><span class="dy-tv-wl-name">' + item.name + '</span></span>' +
            '<span class="dy-tv-wl-right"><span class="dy-tv-wl-px">' + pxText + '</span>' + chgHtml + '</span>' +
          '</button>';
      });
    });
    if (!el.dataset.dyWlClickBound) {
    el.dataset.dyWlClickBound = '1';
    el.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-wl-code]') : null;
      if (!btn || !el.contains(btn)) return;
      var targetCode = btn.getAttribute('data-wl-code');
      if (targetCode) loadEtfIntoTerminal(targetCode);
    });
  }
  var existingBtns28 = el.querySelectorAll('[data-wl-code]');
  if (existingBtns28.length === WATCHLIST_ETFS.length) {
    existingBtns28.forEach(function (btn) {
      var c = btn.getAttribute('data-wl-code');
      btn.classList.toggle('is-active', terminalState.code === c);
      var cachedE = klineCache.get(c);
      var cBars = Array.isArray(cachedE) ? cachedE : (cachedE && Array.isArray(cachedE.bars) ? cachedE.bars : null);
      var s = cBars ? computeDyAlphaSignal(cBars) : null;
      var qS = quoteSpotCache.get(c);
      var pVal = qS && Number.isFinite(qS.price) ? qS.price : (s ? s.price : NaN);
      var cVal = qS && Number.isFinite(qS.changePct) ? qS.changePct : (s ? s.dayChgPct : NaN);
      var pxNode = btn.querySelector('.dy-tv-wl-px');
      if (pxNode) pxNode.textContent = Number.isFinite(pVal) ? pVal.toFixed(3) : '—';
      var chgNode = btn.querySelector('.dy-tv-wl-chg');
      if (chgNode) {
        if (Number.isFinite(cVal)) {
          var iTag = '';
          if (qS && Number.isFinite(qS.premiumPct) && Math.abs(qS.premiumPct) >= 0.3) {
            var isP = qS.premiumPct > 0;
            iTag = '<span class="dy-tv-wl-iopv ' + (isP ? 'prem' : 'disc') + '">' + (isP ? '溢+' : '折') + qS.premiumPct.toFixed(1) + '%</span>';
          }
          chgNode.className = 'dy-tv-wl-chg ' + (cVal >= 0 ? 'up' : 'dn');
          chgNode.style.color = '';
          chgNode.innerHTML = fmtPct(cVal) + iTag;
        } else {
          chgNode.className = 'dy-tv-wl-chg';
          chgNode.style.color = '#717782';
          chgNode.textContent = '—';
        }
      }
      var codeRow = btn.querySelector('.dy-tv-wl-code-row');
      if (codeRow) {
        var tagEl = codeRow.querySelector('.dy-tv-wl-tag');
        var hasLive = liveCodes.has(c);
        if (hasLive && !tagEl) {
          var sp = document.createElement('span');
          sp.className = 'dy-tv-wl-tag';
          sp.textContent = '实盘';
          codeRow.appendChild(sp);
        } else if (!hasLive && tagEl) {
          tagEl.remove();
        }
      }
    });
  } else {
    el.innerHTML = html;
  }
    try {
      if (typeof window !== 'undefined' && window.innerWidth <= 768) {
        var dyTvActiveCenter2026121124 = el.querySelector('.dy-tv-wl-item.is-active');
        if (dyTvActiveCenter2026121124 && typeof dyTvActiveCenter2026121124.scrollIntoView === 'function') {
          dyTvActiveCenter2026121124.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }
    } catch (_) {}
  }

  
  /* === Release 2026-12-10.14: VIP 盘中分时 + VWAP 均价线 & 游客 6 年交互回测曲线 === */
  var intradayCache = new Map();
  var publicCurveCache = { at: 0, data: null, promise: null };

  async function fetchEtfIntraday(code) {
    var vipAcc = await resolveVipAccess(false);
    if (!accessStillValid(vipAcc)) return null;
    var cached = intradayCache.get(code);
    if (cached && Date.now() - cached.at < 15000) return cached.data;
    try {
      var res = await fetchWithTimeoutR18(getApiBaseR109() + '/api/intraday/' + encodeURIComponent(code), {
        headers: { Authorization: 'Bearer ' + vipAcc.token }
      }, 4500);
      if (res.status === 401 || res.status === 403) {
        if (accessStillValid(vipAcc)) invalidateKlineSession();
        return null;
      }
      if (!res.ok) return null;
      var j = await res.json();
      if (accessStillValid(vipAcc) && j && j.ok && Array.isArray(j.points) && j.points.length >= 2) {
        intradayCache.set(code, { at: Date.now(), data: j });
        return j;
      }
    } catch (_) {}
    return null;
  }

  async function renderIntradayIntoTerminal(code, meta, els) {
    var symEl = els.symEl, codeEl = els.codeEl, pxEl = els.pxEl, chgEl = els.chgEl, sigEl = els.sigEl;
    var loadingEl = els.loadingEl, stageEl = els.stageEl, hudEl = els.hudEl, subWrap = els.subWrap, subStage = els.subStage;
    symEl.textContent = meta.name; // dy16
codeEl.textContent = meta.code + ' · 分时 · VWAP';
pxEl.textContent = '—';
pxEl.style.color = '#8b909a';
chgEl.textContent = '';
chgEl.className = 'dy-tv-term-chg';
sigEl.innerHTML = '';
if (subWrap) subWrap.style.display = 'none';
    loadingEl.style.display = 'flex';
    loadingEl.textContent = '正在加载 ' + meta.code + ' 盘中分时与 VWAP 均价线...';
    var results = await Promise.all([
      fetchEtfIntraday(code).catch(function () { return null; }),
      fetchPublicLedgerEvents().catch(function () { return []; })
    ]);
    var data = results[0];
    var liveEvents = results[1];
    if (!terminalState.open || !accessStillValid(vipAccessCache) || terminalState.code !== code || terminalState.timeframe !== '1M' || (typeof els.seq === 'number' && terminalState.__dyLoadSeq16 !== els.seq)) return;
    if (!data || !Array.isArray(data.points) || data.points.length < 2 || !window.LightweightCharts) {
      loadingEl.textContent = '当前暂无 ' + meta.code + ' 盘中分时数据，可先切换回日K/周K查看。';
      return;
    }
    loadingEl.style.display = 'none';
    var pts = data.points;
    var preClose = Number(data.preClose) || pts[0].price;
    var lastPt = pts[pts.length - 1];
    var chgPct = preClose > 0 ? ((lastPt.price / preClose - 1) * 100) : 0;
    var vwapDiffPct = lastPt.vwap > 0 ? ((lastPt.price / lastPt.vwap - 1) * 100) : 0;
    var costBasis = computeLiveCostBasis(liveEvents, code);

    pxEl.textContent = lastPt.price.toFixed(3);
    pxEl.style.color = chgPct >= 0 ? '#f87171' : '#34d399';
    chgEl.textContent = fmtPct(chgPct);
    chgEl.className = 'dy-tv-term-chg ' + (chgPct >= 0 ? 'up' : 'dn');

    var costPill = '';
    if (costBasis && costBasis.avgCost > 0) {
      var pnlPct = (lastPt.price / costBasis.avgCost - 1) * 100;
      costPill = '<span class="dy-tv-sig-pill ' + (pnlPct >= 0 ? 'no' : 'ok') + '">示范成本 ' + costBasis.avgCost.toFixed(3) + ' (' + fmtPct(pnlPct) + ')</span>';
    }
    var iopvPill = (function () {
      var q = quoteSpotCache.get(code);
      if (!q || !Number.isFinite(q.premiumPct)) return '';
      var navRef = q.iopv || q.unitNav;
      var cls = Math.abs(q.premiumPct) >= 0.5 ? (q.premiumPct > 0 ? 'no' : 'ok') : 'gold';
      var navTxt = Number.isFinite(navRef) ? ' · IOPV ' + navRef.toFixed(3) : '';
      return '<span class="dy-tv-sig-pill ' + cls + '">折溢价 ' + fmtPct(q.premiumPct) + navTxt + '</span>';
    })();
    sigEl.innerHTML =
      '<span class="dy-tv-sig-pill gold">VWAP 均价 ' + lastPt.vwap.toFixed(3) + ' (' + fmtPct(vwapDiffPct) + ')</span>' +
      '<span class="dy-tv-sig-pill ' + (lastPt.price >= lastPt.vwap ? 'ok' : 'warn') + '">' + (lastPt.price >= lastPt.vwap ? '站上均价线' : '低于均价线') + '</span>' +
      '<span class="dy-tv-sig-pill">昨收 ' + preClose.toFixed(3) + '</span>' +
      costPill + iopvPill;

    destroyChartFor('klineTerminal');
    stageEl.innerHTML = '';
    subStage.innerHTML = '';
    subWrap.classList.add('is-hidden');

    var LWC = window.LightweightCharts;
    var chart = createBaseChart(stageEl, { isPrice: true, hideTimeAxis: false });
    chart.applyOptions({
      timeScale: { timeVisible: true, secondsVisible: false, borderColor: 'rgba(255,255,255,0.08)' }
    });

    var baseDate = data.date || new Date().toISOString().slice(0, 10);
    var priceSeriesData = [];
    var vwapSeriesData = [];
    var volSeriesData = [];
    var pointByTs = new Map();

    var yr18 = parseInt(baseDate.slice(0, 4), 10); if (!Number.isFinite(yr18)) yr18 = 2026;
      var mo18 = parseInt(baseDate.slice(5, 7), 10); if (!Number.isFinite(mo18)) mo18 = 1;
      var dy18 = parseInt(baseDate.slice(8, 10), 10); if (!Number.isFinite(dy18)) dy18 = 1;
      var parsedPts18 = [];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var pxVal = Number(p.price);
        var vwVal = Number(p.vwap);
        if (!Number.isFinite(pxVal) || pxVal <= 0) continue;
        if (!Number.isFinite(vwVal) || vwVal <= 0) vwVal = pxVal;
        var hm = String(p.time || '09:30').trim().split(':');
        var hh = parseInt(hm[0], 10); if (!Number.isFinite(hh)) hh = 9;
        var mm = parseInt(hm[1], 10); if (!Number.isFinite(mm)) mm = 0;
        var ts = Math.floor(Date.UTC(yr18, mo18 - 1, dy18, hh, mm, 0) / 1000);
        parsedPts18.push({ ts: ts, p: p, price: pxVal, vwap: vwVal, volume: Number(p.volume) || 0 });
      }
      parsedPts18.sort(function (a, b) { return a.ts - b.ts; });
      var lastTs18 = -1;
      for (var j = 0; j < parsedPts18.length; j++) {
        var item18 = parsedPts18[j];
        if (item18.ts <= lastTs18) continue;
        lastTs18 = item18.ts;
        priceSeriesData.push({ time: item18.ts, value: item18.price });
        vwapSeriesData.push({ time: item18.ts, value: item18.vwap });
        var prevPx = j > 0 ? parsedPts18[j - 1].price : preClose;
        volSeriesData.push({
          time: item18.ts,
          value: item18.volume,
          color: item18.price >= prevPx ? 'rgba(248, 113, 113, 0.48)' : 'rgba(52, 211, 153, 0.48)'
        });
        pointByTs.set(item18.ts, item18.p);
      }
      chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.14, bottom: 0.22 } });

    var areaSeries = chart.addAreaSeries({
      lineColor: '#e5e7eb',
      topColor: 'rgba(251, 191, 36, 0.22)',
      bottomColor: 'rgba(251, 191, 36, 0.00)',
      lineWidth: 2,
      priceLineVisible: true,
      lastValueVisible: true
    });
    areaSeries.setData(priceSeriesData);
    areaSeries.createPriceLine({
      price: preClose,
      color: '#6b7280',
      lineWidth: 1,
      lineStyle: LWC.LineStyle.Dashed,
      axisLabelVisible: true,
      title: '昨收'
    });
    if (costBasis && costBasis.avgCost > 0) {
      areaSeries.createPriceLine({
        price: costBasis.avgCost,
        color: '#fbbf24',
        lineWidth: 1.5,
        lineStyle: LWC.LineStyle.Dashed,
        axisLabelVisible: true,
        title: '实盘成本'
      });
    }

    var vwapSeries = chart.addLineSeries({
      color: '#fbbf24',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      title: 'VWAP'
    });
    vwapSeries.setData(vwapSeriesData);

    var volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'vol',
      lastValueVisible: false,
      priceLineVisible: false
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.80, bottom: 0 } });
    volSeries.setData(volSeriesData);

    function renderIntradayHud(pt) {
      if (!pt) return;
      var pct = preClose > 0 ? ((pt.price / preClose - 1) * 100) : 0;
      var c = pct >= 0 ? '#f87171' : '#34d399';
      hudEl.innerHTML =
        '<div class="dy-tv-hud-date">' + baseDate + ' ' + pt.time + ' · 分时</div>' +
        '<div class="dy-tv-hud-row">' +
          '<span class="dy-tv-hud-item">价 <strong style="color:' + c + '">' + pt.price.toFixed(3) + ' (' + fmtPct(pct) + ')</strong></span>' +
          '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:#fbbf24"></span>VWAP <strong style="color:#fbbf24">' + pt.vwap.toFixed(3) + '</strong></span>' +
          '<span class="dy-tv-hud-item">量 <strong>' + Math.round(pt.volume || 0) + '</strong></span>' +
        '</div>';
    }
    renderIntradayHud(lastPt);
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) { renderIntradayHud(lastPt); return; }
      var pt = pointByTs.get(param.time);
      if (pt) renderIntradayHud(pt);
    });
    fitContentWithLeftMargin(chart);
      var ro = attachResize(chart, stageEl);
      requestAnimationFrame(function __dyMobileFit20() {
        try {
          var w20 = Math.max(240, Math.floor(stageEl.clientWidth || window.innerWidth || 360));
          chart.applyOptions({ width: w20 });
          fitContentWithLeftMargin(chart);
        } catch (_) {}
      });
    chartRegistry.set('klineTerminal', { chart: chart, ro: ro });
  }

  
  function syncFooterAndNetBannerR114() {
    try {
      var rel = (window.DINGYING_CONFIG && window.DINGYING_CONFIG.release) || '2026-12-23.65';
      var pills = document.querySelectorAll('.dy-inst-ver-pill');
      for (var i = 0; i < pills.length; i++) {
        pills[i].textContent = '版本 ' + rel + ' · 全天候巡航';
      }
      var dup = document.getElementById('dyEnterpriseFooter');
      if (dup && dup.parentNode) dup.style.display = 'none';
    } catch (_) {}
  }

  function dismissStaleOfflineBannerR114() {
    try {
      window.__DY_NET_BANNER_DISMISSED__ = true;
      var b = document.getElementById('dyNetBannerR61');
      if (b && b.parentNode) b.parentNode.removeChild(b);
    } catch (_) {}
  }

  function resizeGuestBacktestChartIfVisibleR114() {
    var stageEl = document.getElementById('dyGuestBtStage');
    var rec = chartRegistry.get('guestBacktestChart');
    if (stageEl && rec && isChartAlive(rec.chart) && stageEl.clientWidth > 120) {
      try {
        rec.chart.applyOptions({ width: stageEl.clientWidth });
        if (rec.dates && rec.dates.length >= 2) applyRange(rec.chart, rec.dates, rec.activeRange || 'ALL');
        else fitContentWithLeftMargin(rec.chart);
      } catch (_) {}
    }
  }

  async function fetchPublicBacktestCurveR113() {
if (publicCurveCache.data && Date.now() - publicCurveCache.at < 300000) return publicCurveCache.data;
try {
  var rawSwr19 = localStorage.getItem('dy_pub_bt_curve_swr_v19');
  if (rawSwr19) {
    var swr19 = JSON.parse(rawSwr19);
    if (swr19 && swr19.data && Date.now() - Number(swr19.at || 0) < 30 * 60 * 1000) {
      publicCurveCache = { at: swr19.at, data: swr19.data, promise: null };
      return swr19.data;
    }
  }
} catch (_) {}
    if (publicCurveCache.data && Date.now() - publicCurveCache.at < 300000) return publicCurveCache.data;
    if (publicCurveCache.promise) return publicCurveCache.promise;
    publicCurveCache.promise = fetch(getApiBaseR109() + '/api/public-backtest-curve', { mode: 'cors', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        publicCurveCache.promise = null;
        if (j && j.ok && j.ref && Array.isArray(j.ref.dates) && j.ref.dates.length >= 10) {
          publicCurveCache.at = Date.now();
          publicCurveCache.data = j;
          return j;
        }
        return null;
      })
      .catch(function () { publicCurveCache.promise = null; return null; });
    return publicCurveCache.promise;
  }

  async function mountGuestBacktestPreview() {
    injectTvStyles();
    var gate = document.getElementById('vipTdxGate');
    if (!gate || gate.style.display === 'none' || !window.LightweightCharts) return;
    if (gate.offsetParent === null || gate.clientWidth < 120) return;
    if (document.getElementById('dyGuestBtPreviewCardR113')) {
      requestAnimationFrame(resizeGuestBacktestChartIfVisibleR114);
      return;
    }

    var card = document.createElement('section');
    card.id = 'dyGuestBtPreviewCardR113';
    card.className = 'dy-guest-bt-card';
    var guestFlagshipName = (typeof window.DingyingCatalog?.getFlagshipName === 'function' && window.DingyingCatalog.getFlagshipName())
      || window.DingyingCatalog?.FLAGSHIP_ENGINE?.name
      || '当前旗舰';
    card.innerHTML =
      '<div class="dy-guest-bt-head">' +
        '<div>' +
          '<span class="dy-vip-gate-badge">6 年历史样本内模拟参考 · 游客免费交互体验</span>' +
          '<h3 class="dy-guest-bt-title">' + guestFlagshipName + ' 穿越牛熊 6 年逐日净值曲线（2021–2026）</h3>' +
          '<div class="dy-guest-bt-sub" id="dyGuestBtSub">正在加载公开历史净值序列...</div>' +
        '</div>' +
      '</div>' +
      '<div class="dy-tv-wrap" id="dyGuestBtHost">' +
        '<div class="dy-tv-bar">' +
          '<div class="dy-tv-group">' +
            '<div class="dy-tv-seg">' +
              '<button type="button" class="dy-tv-btn" data-grange="1Y">1Y</button>' +
              '<button type="button" class="dy-tv-btn" data-grange="3Y">3Y</button>' +
              '<button type="button" class="dy-tv-btn" data-grange="YTD">YTD</button>' +
              '<button type="button" class="dy-tv-btn is-active" data-grange="ALL">全部6年</button>' +
            '</div>' +
          '</div>' +
          '<div class="dy-tv-group">' +
            '<div class="dy-tv-seg">' +
              '<button type="button" class="dy-tv-btn is-active" data-gscale="normal">收益%</button>' +
              '<button type="button" class="dy-tv-btn" data-gscale="log">对数</button>' +
            '</div>' +
            '<button type="button" class="dy-tv-chip" id="dyGuestBtReset">重置</button>' +
          '</div>' +
        '</div>' +
        '<div class="dy-tv-stage" id="dyGuestBtStage"><div class="dy-tv-hud" id="dyGuestBtHud"></div></div>' +
      '</div>' +
      '<div class="dy-guest-bt-foot">' +
        '<span>历史样本内模拟曲线已对游客开放自由缩放验真；不代表未来收益，市场有风险，投资需谨慎。<strong>本周最新实盘调仓底牌</strong>与 <strong>VIP K 线终端</strong>仅限 VIP 会员解锁。</span>' +
        '<button type="button" class="dy-guest-bt-cta" id="dyGuestBtGoVip">免费注册 / 开通 VIP →</button>' +
      '</div>';
    gate.insertBefore(card, gate.firstChild);

    card.querySelector('#dyGuestBtGoVip').addEventListener('click', function () {
      try {
        if (document.body.classList.contains('dy-app4-on') && window.DingyingMobileApp4 && typeof window.DingyingMobileApp4.navigate === 'function') { window.DingyingMobileApp4.navigate('me'); return; }
          window.location.hash = '#account';
        var navBtns = document.querySelectorAll('button, a');
        for (var i = 0; i < navBtns.length; i++) {
          if ((navBtns[i].textContent || '').trim() === '账号与会员') { navBtns[i].click(); break; }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (_) {}
    });

    var data = await fetchPublicBacktestCurveR113();
    if (!data || !data.ref) {
      var sub = card.querySelector('#dyGuestBtSub');
      if (sub) sub.textContent = '历史曲线暂时不可用，请稍后刷新重试。';
      return;
    }
    var ref = data.ref;
    var dates = ref.dates;
    var n = dates.length;
    var subEl = card.querySelector('#dyGuestBtSub');
    if (subEl) subEl.textContent = '区间 ' + data.startDate + ' 至 ' + data.endDate + ' · 共 ' + n + ' 个交易日（可滚轮缩放、拖拽、悬停查看任意日期的收益与回撤对照；同池 10 核心 ETF 等权（月末再平衡）与沪深300（510300 含分红 QFQ）为基准，两项基准按收盘价直接计算、未计入 5bp 交易摩擦）。历史样本内模拟参考，不代表未来收益；市场有风险，投资需谨慎。';

    var stageEl = card.querySelector('#dyGuestBtStage');
    var hudEl = card.querySelector('#dyGuestBtHud');
    var LWC = window.LightweightCharts;
    destroyChartFor('guestBacktestChart');
    var chart = createBaseChart(stageEl, { isLive: false, isIndexedNav: true });
    dismissStaleOfflineBannerR114();
    var guestTopMargin = (typeof window !== 'undefined' && window.innerWidth <= 768) ? 0.38 : 0.22;
    chart.priceScale('right').applyOptions({ scaleMargins: { top: guestTopMargin, bottom: 0.10 } });

    var catalog = window.DingyingCatalog || {};
    var flagshipKey = catalog.FLAGSHIP_VARIANT_KEY || (catalog.FLAGSHIP_ENGINE && catalog.FLAGSHIP_ENGINE.key) || 'v4a';
    var flagshipName = (typeof catalog.getFlagshipName === 'function' && catalog.getFlagshipName())
      || (catalog.FLAGSHIP_ENGINE && catalog.FLAGSHIP_ENGINE.name)
      || 'DY-Alpha 6.4';
    var defs = [
      { key: flagshipKey, name: flagshipName, color: '#fbbf24', area: true },
      { key: 'core10Equal', name: '同池10核心ETF等权（月末再平衡）', color: '#38bdf8', dashed: true },
      { key: 'hs300', name: '沪深300（QFQ）', color: '#8b909a', dashed: true }
    ].filter(function (d) { return Array.isArray(ref[d.key]) && ref[d.key].length === n; });

    var valByDate = new Map();
    for (var i = 0; i < n; i++) valByDate.set(dates[i], {});
    var guestSeriesHandles = [];
    defs.forEach(function (d) {
      var arr = ref[d.key];
      var base = Number(arr[0]) || 1;
      for (var j = 0; j < n; j++) {
        var pct = (Number(arr[j]) / base - 1) * 100;
        if (!Number.isFinite(pct)) continue;
        var row = valByDate.get(dates[j]);
        if (row) row[d.key] = pct;
      }
      var s = d.area
        ? chart.addAreaSeries({ lineColor: d.color, topColor: 'rgba(251, 191, 36, 0.22)', bottomColor: 'rgba(251, 191, 36, 0.00)', lineWidth: 2, priceLineVisible: false, lastValueVisible: false })
        : chart.addLineSeries({ color: d.color, lineWidth: d.dashed ? 1.3 : 1.7, lineStyle: d.dashed ? LWC.LineStyle.Dashed : LWC.LineStyle.Solid, priceLineVisible: false, lastValueVisible: false });
      guestSeriesHandles.push({ def: d, series: s });
    });

    function rebindGuestRange(rk) {
      var startIdx = rangeStartIndex(dates, rk);
      guestSeriesHandles.forEach(function (h) {
        h.series.setData(buildRebasedNavPoints(dates, ref[h.def.key], startIdx));
      });
    }

    var DEFAULT_GUEST_RANGE = 'ALL';
    var guestRec = { chart: chart, ro: null, dates: dates, activeRange: DEFAULT_GUEST_RANGE };
    rebindGuestRange(DEFAULT_GUEST_RANGE);
    function renderGuestHud(dateStr) {
      var dt = dateStr || dates[n - 1];
      var row = valByDate.get(dt) || valByDate.get(dates[n - 1]) || {};
      var baseRow = valByDate.get(dates[rangeStartIndex(dates, guestRec.activeRange)]) || {};
      var windowValues = {};
      defs.forEach(function (m) { windowValues[m.key] = windowReturnPct(row[m.key], baseRow[m.key]); });
      var items = defs.map(function (m) {
        var v = windowValues[m.key];
        var cls = Number.isFinite(v) ? (v >= 0 ? '#f87171' : '#34d399') : '#8b909a';
        return '<span class="dy-tv-hud-item"><span class="dy-tv-dot" style="background:' + m.color + '"></span><span>' + m.name + '</span><strong style="color:' + cls + '">' + fmtPct(v) + '</strong></span>';
      });
      var comparison = strategyComparisonText(ref, flagshipKey, dates, guestRec.activeRange);
      if (comparison) items.push('<span class="dy-tv-hud-item" style="color:#fbbf24"><strong>' + comparison + '</strong></span>');
      hudEl.innerHTML = '<div class="dy-tv-hud-date">' + dt + ' · 区间 ' + rangeDisplayLabel(guestRec.activeRange) + '</div><div class="dy-tv-hud-row">' + items.join('') + '</div>';
    }
    renderGuestHud(dates[n - 1]);
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) { renderGuestHud(dates[n - 1]); return; }
      if (typeof param.time === 'string') renderGuestHud(param.time);
    });
    function syncGuestRangeBtns(rk) {
      card.querySelectorAll('[data-grange]').forEach(function (b) {
        var on = b.getAttribute('data-grange') === rk;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function syncGuestScaleBtns(mode) {
      card.querySelectorAll('[data-gscale]').forEach(function (b) {
        var on = b.getAttribute('data-gscale') === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function setGuestRange(rk) {
      if (!isChartAlive(chart)) return;
      var nextRk = rk || DEFAULT_GUEST_RANGE;
      guestRec.activeRange = nextRk;
      syncGuestRangeBtns(nextRk);
      try {
        rebindGuestRange(nextRk);
        applyRange(chart, dates, nextRk);
      } catch (_) {}
      renderGuestHud(dates[n - 1]);
    }
    syncGuestRangeBtns(DEFAULT_GUEST_RANGE);
    syncGuestScaleBtns('normal');
    stageEl.addEventListener('dblclick', function () {
      setGuestRange(DEFAULT_GUEST_RANGE);
    });
    card.querySelectorAll('[data-grange]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setGuestRange(btn.getAttribute('data-grange') || DEFAULT_GUEST_RANGE);
      });
    });
    card.querySelectorAll('[data-gscale]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isChartAlive(chart)) return;
        var mode = btn.getAttribute('data-gscale') === 'log' ? 'log' : 'normal';
        syncGuestScaleBtns(mode);
        try {
          chart.priceScale('right').applyOptions({ mode: mode === 'log' ? LWC.PriceScaleMode.Logarithmic : LWC.PriceScaleMode.Normal });
        } catch (_) {}
      });
    });
    card.querySelector('#dyGuestBtReset').addEventListener('click', function () {
      if (!isChartAlive(chart)) return;
      syncGuestScaleBtns('normal');
      try { chart.priceScale('right').applyOptions({ mode: LWC.PriceScaleMode.Normal }); } catch (_) {}
      setGuestRange(DEFAULT_GUEST_RANGE);
    });
    applyRange(chart, dates, DEFAULT_GUEST_RANGE);
    guestRec.ro = attachResize(chart, stageEl);
    chartRegistry.set('guestBacktestChart', guestRec);
    requestAnimationFrame(resizeGuestBacktestChartIfVisibleR114);
    setTimeout(resizeGuestBacktestChartIfVisibleR114, 120);
  }

  async function loadEtfIntoTerminal(code) {
    if (!terminalState.open || !accessStillValid(vipAccessCache)) return;
    if (!ETF_BY_CODE[code]) code = '513100';
    terminalState.code = code;
    terminalState.measureA = null;
    terminalState.measureB = null;
    var meta = ETF_BY_CODE[code];
    var bg = ensureTerminalModal();
    renderWatchlistSidebar();

    var mobSelSync2026121124 = bg.querySelector('#dyTvMobileEtfSelect');
    if (mobSelSync2026121124 && mobSelSync2026121124.value !== code) { mobSelSync2026121124.value = code; }
    var symEl = bg.querySelector('#dyTvTermSymbol');
    var codeEl = bg.querySelector('#dyTvTermCode');
    var pxEl = bg.querySelector('#dyTvTermPx');
    var chgEl = bg.querySelector('#dyTvTermChg');
    var sigEl = bg.querySelector('#dyTvTermSig');
    var loadingEl = bg.querySelector('#dyTvKLoading');
    var stageEl = bg.querySelector('#dyTvKStage');
    var hudEl = bg.querySelector('#dyTvKHud');
    var subWrap = bg.querySelector('#dyTvSubWrap');
    var subStage = bg.querySelector('#dyTvSubStage');
    var subHud = bg.querySelector('#dyTvSubHud');
    var ma30Btn = bg.querySelector('#dyTvBtnMa30');
    var ma10Btn = bg.querySelector('#dyTvBtnMa10');

    terminalState.__dyLoadSeq16 = (terminalState.__dyLoadSeq16 || 0) + 1;
var mySeq16 = terminalState.__dyLoadSeq16;
var isIntraday = terminalState.timeframe === '1M';
if (bg) bg.classList.toggle('is-intraday-mode', isIntraday);
if (isIntraday && typeof renderIntradayIntoTerminal === 'function') {
return renderIntradayIntoTerminal(code, meta, { symEl: symEl, codeEl: codeEl, pxEl: pxEl, chgEl: chgEl, sigEl: sigEl, loadingEl: loadingEl, stageEl: stageEl, hudEl: hudEl, subWrap: subWrap, subStage: subStage, seq: mySeq16 });
}
var isWeekly = terminalState.timeframe === '1W';
    if (ma30Btn) ma30Btn.innerHTML = '<span class="dy-tv-chip-dot" style="background:#fbbf24"></span>' + (isWeekly ? 'MA10W 生命线' : 'MA30 生命线');
    if (ma10Btn) ma10Btn.innerHTML = '<span class="dy-tv-chip-dot" style="background:#38bdf8"></span>' + (isWeekly ? 'MA5W' : 'MA10');

    symEl.textContent = meta.name;
    codeEl.textContent = meta.code + (isWeekly ? ' · 周K' : ' · 日K');
    pxEl.textContent = '—';
    pxEl.style.color = '#8b909a';
    chgEl.textContent = '';
    chgEl.className = 'dy-tv-term-chg';
    sigEl.innerHTML = '';
    loadingEl.style.display = 'flex';
    loadingEl.textContent = '正在加载 ' + meta.code + ' 前复权 K 线...';

    var ledgerWithFastCap = Promise.race([
      fetchPublicLedgerEvents().catch(function () { return []; }),
      new Promise(function (resolve) {
        setTimeout(function () {
          resolve(Array.isArray(publicLedgerEventsCache.events) ? publicLedgerEventsCache.events : []);
        }, 1000);
      })
    ]);
    var results = await Promise.all([
      fetchEtfOhlcv(code).catch(function () { return []; }),
      ledgerWithFastCap
    ]);
    var dailyBars = results[0];
    var liveEvents = results[1];
    if (!terminalState.open || !accessStillValid(vipAccessCache) || terminalState.code !== code || terminalState.timeframe === '1M' || (typeof mySeq16 === 'number' && terminalState.__dyLoadSeq16 !== mySeq16)) return;

    if (!Array.isArray(dailyBars) || dailyBars.length < 20 || !window.LightweightCharts) {
      loadingEl.textContent = '暂未获取到 ' + meta.code + ' K 线数据，请稍后重试。';
      return;
    }
    loadingEl.style.display = 'none';
    renderWatchlistSidebar(liveEvents);
    setTimeout(function () { if (terminalState.open) prefetchWatchlistQuotes(); }, 900);

    var displayBars = isWeekly ? aggregateWeeklyBars(dailyBars) : dailyBars;
    var tradeData = computeDyAlphaTradeMarkers(dailyBars, displayBars, terminalState.timeframe, liveEvents, code);
    var costBasis = computeLiveCostBasis(liveEvents, code);
    var sig = computeDyAlphaSignal(dailyBars);

    if (sig) {
      pxEl.textContent = sig.price.toFixed(3);
      pxEl.style.color = sig.dayChgPct >= 0 ? '#f87171' : '#34d399';
      chgEl.textContent = fmtPct(sig.dayChgPct);
      chgEl.className = 'dy-tv-term-chg ' + (sig.dayChgPct >= 0 ? 'up' : 'dn');
      var st = tradeData.stats;
      var dyPill = '<span class="dy-tv-sig-pill gold">示范账本成交 ' + st.liveCount + '笔 · 非预测信号</span>';
      var costPill = '';
      if (costBasis && costBasis.avgCost > 0) {
        var pnlPct = (sig.price / costBasis.avgCost - 1) * 100;
        costPill = '<span class="dy-tv-sig-pill ' + (pnlPct >= 0 ? 'no' : 'ok') + '">示范成本 ' + costBasis.avgCost.toFixed(3) + ' (' + fmtPct(pnlPct) + ')</span>';
      }
      sigEl.innerHTML =
        '<span class="dy-tv-sig-pill ' + (sig.aboveMa30 ? 'ok' : 'no') + '">' + (sig.aboveMa30 ? 'MA30上方' : 'MA30下方') + ' ' + fmtPct(sig.ma30DistPct) + '</span>' +
        '<span class="dy-tv-sig-pill ' + (sig.passRet20 ? 'ok' : 'warn') + '">20日动量 ' + fmtPct(sig.ret20Pct) + '</span>' +
        dyPill + costPill + (function () {
          var q = quoteSpotCache.get(code);
          if (!q || !Number.isFinite(q.premiumPct)) return '';
          var navRef = q.iopv || q.unitNav;
          var cls = Math.abs(q.premiumPct) >= 0.5 ? (q.premiumPct > 0 ? 'no' : 'ok') : 'gold';
          var navTxt = Number.isFinite(navRef) ? ' · IOPV ' + navRef.toFixed(3) : '';
          return '<span class="dy-tv-sig-pill ' + cls + '">折溢价 ' + fmtPct(q.premiumPct) + navTxt + '</span>';
        })();
    }

    destroyChartFor('klineTerminal');
    stageEl.innerHTML = '';
    subStage.innerHTML = '';
    var hasSub = terminalState.subIndicator === 'MACD' || terminalState.subIndicator === 'RSI';
    subWrap.classList.toggle('is-hidden', !hasSub);

    var LWC = window.LightweightCharts;
    var chart = createBaseChart(stageEl, { isPrice: true, hideTimeAxis: hasSub });
    var candleSeries = chart.addCandlestickSeries({
      upColor: '#f87171', downColor: '#34d399',
      borderUpColor: '#f87171', borderDownColor: '#34d399',
      wickUpColor: '#f87171', wickDownColor: '#34d399'
    });
    candleSeries.setData(displayBars.map(function (b) { return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }; }));
    if (terminalState.showSignals && tradeData.markers.length > 0) {
      candleSeries.setMarkers(tradeData.markers);
    }

    /* 实盘持仓成本线：直接在 K 线主图绘制琥珀金虚线 */
    if (costBasis && costBasis.avgCost > 0) {
      candleSeries.createPriceLine({
        price: costBasis.avgCost,
        color: '#fbbf24',
        lineWidth: 1.5,
        lineStyle: LWC.LineStyle.Dashed,
        axisLabelVisible: true,
        title: '实盘成本'
      });
    }

    var volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'vol',
      lastValueVisible: false,
      priceLineVisible: false
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    volSeries.setData(displayBars.map(function (b) {
      return { time: b.time, value: b.volume, color: b.close >= b.open ? 'rgba(248, 113, 113, 0.25)' : 'rgba(52, 211, 153, 0.25)' };
    }));

    var ma30Period = isWeekly ? 10 : 30;
    var ma10Period = isWeekly ? 5 : 10;
    var ma30Pts = calcSma(displayBars, ma30Period);
    var ma10Pts = calcSma(displayBars, ma10Period);
    var ma30Map = new Map(ma30Pts.map(function (p) { return [p.time, p.value]; }));
    var ma10Map = new Map(ma10Pts.map(function (p) { return [p.time, p.value]; }));

    var ma30Series = chart.addLineSeries({ color: '#fbbf24', lineWidth: 1.8, priceLineVisible: false, lastValueVisible: true, visible: terminalState.showMa30 });
    ma30Series.setData(ma30Pts);
    var ma10Series = chart.addLineSeries({ color: '#38bdf8', lineWidth: 1.4, priceLineVisible: false, lastValueVisible: false, visible: terminalState.showMa10 });
    ma10Series.setData(ma10Pts);

    var subChart = null;
    var subRo = null;
    var macdData = null;
    var rsiData = null;

    if (hasSub) {
      subChart = createBaseChart(subStage, { isSub: true, defaultHeight: 134 });
      if (terminalState.subIndicator === 'MACD') {
        macdData = calcMacd(displayBars, 12, 26, 9);
        var histSeries = subChart.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
        histSeries.setData(macdData.hist);
        var difSeries = subChart.addLineSeries({ color: '#fbbf24', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true });
        difSeries.setData(macdData.dif);
        var deaSeries = subChart.addLineSeries({ color: '#38bdf8', lineWidth: 1.3, priceLineVisible: false, lastValueVisible: false });
        deaSeries.setData(macdData.dea);
      } else if (terminalState.subIndicator === 'RSI') {
        rsiData = calcRsi(displayBars, 14);
        var rsiSeries = subChart.addLineSeries({ color: '#fbbf24', lineWidth: 1.6, priceLineVisible: false, lastValueVisible: true });
        rsiSeries.setData(rsiData.pts);
        rsiSeries.createPriceLine({ price: 70, color: 'rgba(248,113,113,0.42)', lineWidth: 1, lineStyle: LWC.LineStyle.Dashed, axisLabelVisible: false, title: '' });
        rsiSeries.createPriceLine({ price: 30, color: 'rgba(52,211,153,0.42)', lineWidth: 1, lineStyle: LWC.LineStyle.Dashed, axisLabelVisible: false, title: '' });
      }

      var syncingRange = false;
      chart.timeScale().subscribeVisibleLogicalRangeChange(function (range) {
        if (syncingRange || !range || !subChart) return;
        syncingRange = true;
        try { subChart.timeScale().setVisibleLogicalRange(range); } catch (_) {}
        syncingRange = false;
      });
      subChart.timeScale().subscribeVisibleLogicalRangeChange(function (range) {
        if (syncingRange || !range) return;
        syncingRange = true;
        try { chart.timeScale().setVisibleLogicalRange(range); } catch (_) {}
        syncingRange = false;
      });

      subRo = typeof ResizeObserver === 'function' ? observeDebouncedResize(subStage, function (entries) {
        for (var k = 0; k < entries.length; k++) {
          var cw = Math.floor(entries[k].contentRect.width);
          var ch = Math.floor(entries[k].contentRect.height);
          if (cw > 120 && ch > 60) {
            subChart.applyOptions({ width: cw, height: ch });
            syncSubToMain(chart, subChart);
          }
        }
      }) : null;
    }

    var barByDate = new Map(displayBars.map(function (b) { return [b.time, b]; }));
    var idxByDate = new Map(displayBars.map(function (b, idx) { return [b.time, idx]; }));
    var dates = displayBars.map(function (b) { return b.time; });
    var lastHoveredDate = dates[dates.length - 1];

    function renderSubHud(dateStr) {
      if (!hasSub) return;
      var d = dateStr || dates[dates.length - 1];
      if (terminalState.subIndicator === 'MACD' && macdData) {
        var m = macdData.byDate.get(d);
        if (!m && dates.length) m = macdData.byDate.get(dates[dates.length - 1]);
        if (m) {
          var hClr = m.hist >= 0 ? '#f87171' : '#34d399';
          subHud.innerHTML =
            '<span style="color:#f3f4f6">MACD(12,26,9)</span>' +
            '<span style="color:#fbbf24">DIF ' + m.dif.toFixed(3) + '</span>' +
            '<span style="color:#38bdf8">DEA ' + m.dea.toFixed(3) + '</span>' +
            '<span style="color:' + hClr + '">HIST ' + m.hist.toFixed(3) + '</span>';
        }
      } else if (terminalState.subIndicator === 'RSI' && rsiData) {
        var rv = rsiData.byDate.get(d);
        if (!Number.isFinite(rv) && dates.length) rv = rsiData.byDate.get(dates[dates.length - 1]);
        if (Number.isFinite(rv)) {
          var rClr = rv >= 70 ? '#f87171' : (rv <= 30 ? '#34d399' : '#fbbf24');
          subHud.innerHTML = '<span style="color:#f3f4f6">RSI(14)</span><strong style="color:' + rClr + '">' + rv.toFixed(2) + '</strong>';
        }
      }
    }

    function buildMeasureHtml() {
      if (!terminalState.measureMode) return '';
      if (!terminalState.measureA) {
        return '<div class="dy-tv-hud-measure"><span>测距模式已开启：请在 K 线图上依次点击起点与终点</span></div>';
      }
      if (!terminalState.measureB) {
        return '<div class="dy-tv-hud-measure"><span>起点 ' + terminalState.measureA.time + ' (' + terminalState.measureA.close.toFixed(3) + ') · 请点击终点 K 线</span></div>';
      }
      var a = terminalState.measureA.time <= terminalState.measureB.time ? terminalState.measureA : terminalState.measureB;
      var b = terminalState.measureA.time <= terminalState.measureB.time ? terminalState.measureB : terminalState.measureA;
      var pct = a.close > 0 ? (b.close / a.close - 1) * 100 : 0;
      var diff = b.close - a.close;
      var barsCnt = Math.abs((idxByDate.get(b.time) || 0) - (idxByDate.get(a.time) || 0));
      var calDays = Math.max(1, Math.round((Date.parse(b.time + 'T00:00:00Z') - Date.parse(a.time + 'T00:00:00Z')) / 86400000));
      var ann = (calDays >= 14 && a.close > 0 && b.close > 0) ? (Math.pow(b.close / a.close, 365.25 / calDays) - 1) * 100 : null;
      var pClr = pct >= 0 ? '#f87171' : '#34d399';
      return '<div class="dy-tv-hud-measure">' +
        '<span>测距 ' + a.time + ' → ' + b.time + '</span>' +
        '<strong style="color:' + pClr + '">' + fmtPct(pct) + '</strong>' +
        '<span>价差 ' + (diff >= 0 ? '+' : '') + diff.toFixed(3) + '</span>' +
        '<span>' + barsCnt + (isWeekly ? '周' : '交易日') + '</span>' +
        (ann !== null && Number.isFinite(ann) && Math.abs(ann) < 9999 ? '<span>折合年化 ' + fmtPct(ann) + '</span>' : '') +
      '</div>';
    }

    function renderKHud(dateStr) {
      var d = dateStr || lastHoveredDate || dates[dates.length - 1];
      lastHoveredDate = d;
      var b = barByDate.get(d) || displayBars[displayBars.length - 1];
      if (!b) return;
      var m30 = ma30Map.get(b.time), m10 = ma10Map.get(b.time);
      var cColor = b.close >= b.open ? '#f87171' : '#34d399';
      var volWan = b.volume >= 1e4 ? (b.volume / 1e4).toFixed(1) + '万' : String(Math.round(b.volume));
      var ma30Lbl = isWeekly ? 'MA10W' : 'MA30';
      var ma10Lbl = isWeekly ? 'MA5W' : 'MA10';
      var sigHit = terminalState.showSignals ? tradeData.signalByDate.get(b.time) : null;
      var sigHtml = '';
      if (sigHit) {
        var sCls = 'live';
        var sTag = sigHit.type === 'BUY' ? '示范账本买入' : '示范账本卖出';
        sigHtml = '<div class="dy-tv-hud-signal ' + sCls + '"><span>' + sTag + '</span><span style="font-weight:500;opacity:0.92">' + sigHit.reason + '</span></div>';
      }
      hudEl.innerHTML =
        '<div class="dy-tv-hud-row">' +
          '<span class="dy-tv-hud-item" style="color:#f3f4f6"><strong>' + b.time + '</strong></span>' +
          '<span class="dy-tv-hud-item">开 <strong style="color:' + cColor + '">' + b.open.toFixed(3) + '</strong></span>' +
          '<span class="dy-tv-hud-item">高 <strong style="color:' + cColor + '">' + b.high.toFixed(3) + '</strong></span>' +
          '<span class="dy-tv-hud-item">低 <strong style="color:' + cColor + '">' + b.low.toFixed(3) + '</strong></span>' +
          '<span class="dy-tv-hud-item">收 <strong style="color:' + cColor + '">' + b.close.toFixed(3) + '</strong></span>' +
          '<span class="dy-tv-hud-item">量 <strong style="color:#f3f4f6">' + volWan + '</strong></span>' +
          (Number.isFinite(m30) ? '<span class="dy-tv-hud-item" style="color:#fbbf24">' + ma30Lbl + ' <strong>' + m30.toFixed(3) + '</strong></span>' : '') +
          (Number.isFinite(m10) ? '<span class="dy-tv-hud-item" style="color:#38bdf8">' + ma10Lbl + ' <strong>' + m10.toFixed(3) + '</strong></span>' : '') +
        '</div>' + sigHtml + buildMeasureHtml();
      renderSubHud(b.time);
    }

    renderKHud(dates[dates.length - 1]);
    chart.subscribeCrosshairMove(function (param) {
      if (!param || !param.time) { renderKHud(dates[dates.length - 1]); return; }
      if (typeof param.time === 'string') renderKHud(param.time);
    });
    chart.subscribeClick(function (param) {
      if (!terminalState.measureMode || !param || typeof param.time !== 'string') return;
      var clickedBar = barByDate.get(param.time);
      if (!clickedBar) return;
      if (!terminalState.measureA || (terminalState.measureA && terminalState.measureB)) {
        terminalState.measureA = clickedBar;
        terminalState.measureB = null;
      } else {
        terminalState.measureB = clickedBar;
      }
      renderKHud(param.time);
    });
    if (subChart) {
      subChart.subscribeCrosshairMove(function (param) {
        if (!param || !param.time) { renderKHud(dates[dates.length - 1]); return; }
        if (typeof param.time === 'string') renderKHud(param.time);
      });
    }
    stageEl.addEventListener('dblclick', function () {
      fitContentWithLeftMargin(chart);
      syncSubToMain(chart, subChart);
    });
    applyRange(chart, dates, terminalState.range, subChart);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () { syncSubToMain(chart, subChart); });
    }

    var ro = typeof ResizeObserver === 'function' ? observeDebouncedResize(stageEl, function (entries) {
      for (var k = 0; k < entries.length; k++) {
        var cw = Math.floor(entries[k].contentRect.width);
        var ch = Math.floor(entries[k].contentRect.height);
        if (cw > 120 && ch > 120) {
          chart.applyOptions({ width: cw, height: ch });
          syncSubToMain(chart, subChart);
        }
      }
    }) : null;

    chartRegistry.set('klineTerminal', {
      chart: chart,
      subChart: subChart,
      ro: ro,
      subRo: subRo,
      dates: dates,
      candleSeries: candleSeries,
      markers: tradeData.markers,
      ma30Series: ma30Series,
      ma10Series: ma10Series,
      refreshHud: function () { renderKHud(lastHoveredDate); }
    });
  }

  function openEtfKlineTerminal(code) {
    resolveVipAccess(true).then(function (acc) {
      if (!accessStillValid(acc)) {
        showVipKlineGateModal(acc && acc.reason, code);
        return;
      }
      _openEtfKlineTerminalVip(code);
      fetchBatchQuotesFromGateway().then(function () {
        if (terminalState.open) renderWatchlistSidebar();
      });
    });
  }

  var __dyKlineHistPushed19 = false;
  function _openEtfKlineTerminalVip(code) {
    if (!window.LightweightCharts || !accessStillValid(vipAccessCache)) return;
    var bg = ensureTerminalModal();
    terminalState.open = true;
    bg.classList.add('is-open');
    try {
      if (typeof window !== 'undefined' && window.history && typeof window.history.pushState === 'function' && (!window.history.state || window.history.state.dyTvModal !== 'kline')) {
        window.history.pushState({ dyTvModal: 'kline' }, '');
        __dyKlineHistPushed19 = true;
      }
    } catch (_) {}
    loadEtfIntoTerminal(code || terminalState.code || '513100');
  }

  function closeEtfKlineTerminal(fromPopstate) {
    var bg = document.getElementById('dyTvTerminalModal');
    if (bg) bg.classList.remove('is-open');
    var bs = document.getElementById('dyTvBottomSheetBg');
    if (bs) bs.classList.remove('is-open');
    try { document.body.classList.remove('dy-tv-immersive'); } catch (_) {}
    terminalState.open = false;
    terminalState.__dyLoadSeq16 = (terminalState.__dyLoadSeq16 || 0) + 1;
    terminalState.measureA = null;
    terminalState.measureB = null;
    if (!fromPopstate && __dyKlineHistPushed19) {
      __dyKlineHistPushed19 = false;
      try {
        if (window.history && window.history.state && window.history.state.dyTvModal === 'kline') {
          window.history.back();
        }
      } catch (_) {}
    } else if (fromPopstate) {
      __dyKlineHistPushed19 = false;
    }
  }
  if (typeof window !== 'undefined' && !window.__dyTvPopstateBound19) {
    window.__dyTvPopstateBound19 = true;
    window.addEventListener('popstate', function () {
      if (terminalState.open) {
        closeEtfKlineTerminal(true);
      }
    });
  }


  /* === Release 2026-12-10.11: 周五收盘窗口(14:45–14:56)智能倒计时与执行清单（严格遵循周五交易，周一不补） === */
  var flagshipChecklistName = (typeof window.DingyingCatalog?.getFlagshipName === 'function' && window.DingyingCatalog.getFlagshipName())
    || window.DingyingCatalog?.FLAGSHIP_ENGINE?.name
    || '当前旗舰';
  var FRIDAY_CHECKLIST_ITEMS = [
    { id: 'c1', text: '14:55 实时核对 ' + flagshipChecklistName + ' 本周目标持仓与风控信号' },
    { id: 'c2', text: '打开 VIP K 线终端核对目标 ETF 实时 IOPV 折溢价率（回避 >0.5% 高溢价）' },
    { id: 'c3', text: '14:55–14:56 窗口内「先卖后买」下单打入 14:57 收盘集合竞价' },
    { id: 'c4', text: '严格遵循周五交易、周一不补：若错过周五 14:56，坚决不于周一早盘补仓' },
    { id: 'c5', text: '收盘后同步登记个人实盘账本，保持示范账本成本线与持仓一致' }
  ];

  function getBjTimePartsR110(nowMs) {
    var bj = new Date((nowMs || Date.now()) + 8 * 3600 * 1000);
    return {
      bj: bj,
      year: bj.getUTCFullYear(),
      month: bj.getUTCMonth() + 1,
      day: bj.getUTCDate(),
      dow: bj.getUTCDay(),
      hh: bj.getUTCHours(),
      mm: bj.getUTCMinutes(),
      ss: bj.getUTCSeconds()
    };
  }

  function pad2R110(n) { return n < 10 ? '0' + n : String(n); }

  function computeFridayWindowState(nowMs) {
    var ms = nowMs || Date.now();
    var p = getBjTimePartsR110(ms);
    var mins = p.hh * 60 + p.mm;
    var secsInDay = p.hh * 3600 + p.mm * 60 + p.ss;
    var winStart = 14 * 3600 + 45 * 60;
    var winEnd = 14 * 3600 + 56 * 60;
    var clockStr = p.year + '-' + pad2R110(p.month) + '-' + pad2R110(p.day) + ' ' + pad2R110(p.hh) + ':' + pad2R110(p.mm) + ':' + pad2R110(p.ss) + ' (北京时间)';

    if (p.dow === 5 && secsInDay >= winStart && secsInDay <= winEnd) {
      var rem = Math.max(0, winEnd - secsInDay);
      var rm = Math.floor(rem / 60);
      var rs = rem % 60;
      return {
        phase: 'WINDOW_OPEN',
        isWindow: true,
        shortLabel: '调仓中 ' + pad2R110(rm) + ':' + pad2R110(rs),
        pillPrefix: '周五黄金窗口 · 剩 ',
        pillTime: pad2R110(rm) + ':' + pad2R110(rs),
        banner: '当前正处于周五 14:45–14:56 黄金调仓窗口！请按清单完成核对与交易，14:56 后不再补仓。',
        clockStr: clockStr,
        weekKey: isoWeekKey(p.year + '-' + pad2R110(p.month) + '-' + pad2R110(p.day))
      };
    }

    var daysAhead = (5 - p.dow + 7) % 7;
    if (p.dow === 5 && secsInDay > winEnd) daysAhead = 7;
    var targetSecOffset = daysAhead * 86400 + (winStart - secsInDay);
    if (targetSecOffset < 0) targetSecOffset += 7 * 86400;
    var d = Math.floor(targetSecOffset / 86400);
    var h = Math.floor((targetSecOffset % 86400) / 3600);
    var m = Math.floor((targetSecOffset % 3600) / 60);
    var s = targetSecOffset % 60;

    var timeStr = d > 0
      ? (d + '天' + pad2R110(h) + '时')
      : (pad2R110(h) + ':' + pad2R110(m) + ':' + pad2R110(s));

    var isMon = p.dow === 1;
    var isFriAfter = p.dow === 5 && mins >= 14 * 60 + 57;
    var banner = isMon
      ? '交易铁律提醒：今日周一严格不补仓！若上周五错过调仓，请保持现状等待本周五 14:45–14:56。'
      : (isFriAfter
        ? '本周五 14:45–14:56 调仓窗口已关闭。严格遵循周五交易、周一不补，请等待下周五窗口。'
        : '严格遵循周五 14:45–14:56 收盘窗口交易，平时保持耐心持仓，切勿盘中追涨杀跌或周一补仓。');

    return {
      phase: isMon ? 'MONDAY_NO_CATCHUP' : (isFriAfter ? 'WINDOW_CLOSED' : 'COUNTDOWN'),
      isWindow: false,
      shortLabel: isMon ? '周一不补 · ' + timeStr : '周五 ' + timeStr,
      pillPrefix: isMon ? '周一不补 · 距周五 ' : '距周五调仓 ',
      pillTime: timeStr,
      banner: banner,
      clockStr: clockStr,
      weekKey: isoWeekKey(p.year + '-' + pad2R110(p.month) + '-' + pad2R110(p.day))
    };
  }

  function loadFridayChecklistState(weekKey) {
    try {
      var raw = window.localStorage.getItem('dy_friday_checklist_' + weekKey);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  function saveFridayChecklistState(weekKey, state) {
    try {
      window.localStorage.setItem('dy_friday_checklist_' + weekKey, JSON.stringify(state));
    } catch (_) {}
  }

  function openFridayChecklistModal() {
    injectTvStyles();
    var bg = document.getElementById('dyFridayChecklistModal');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'dyFridayChecklistModal';
      bg.className = 'dy-fri-modal-bg';
      bg.innerHTML =
        '<div class="dy-fri-card" role="dialog" aria-modal="true" aria-labelledby="dyFriTitle">' +
          '<div class="dy-fri-head">' +
            '<div>' +
              '<span class="dy-vip-gate-badge">周五收盘纪律 · 14:45–14:56</span>' +
              '<h3 class="dy-fri-title" id="dyFriTitle">周五调仓执行清单</h3>' +
              '<div class="dy-fri-sub" id="dyFriClock"></div>' +
            '</div>' +
            '<button type="button" class="dy-tv-close-btn" id="dyFriClose">关闭</button>' +
          '</div>' +
          '<div class="dy-fri-rule-banner" id="dyFriBanner"></div>' +
          '<div class="dy-fri-prog-wrap">' +
            '<span id="dyFriProgTxt">本周执行进度 0 / 5</span>' +
            '<div class="dy-fri-prog-bar"><div class="dy-fri-prog-fill" id="dyFriProgFill" style="width:0%"></div></div>' +
          '</div>' +
          '<div class="dy-fri-list" id="dyFriList"></div>' +
          '<div class="dy-fri-foot">' +
            '<button type="button" class="dy-fri-cta" id="dyFriGoKline">打开 VIP K 线核对 IOPV</button>' +
            '<button type="button" class="dy-fri-ghost" id="dyFriReset">重置清单</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(bg);
      bg.addEventListener('click', function (ev) {
        if (ev.target === bg) bg.classList.remove('is-open');
      });
      bg.querySelector('#dyFriClose').addEventListener('click', function () {
        bg.classList.remove('is-open');
      });
      bg.querySelector('#dyFriGoKline').addEventListener('click', function () {
        bg.classList.remove('is-open');
        openEtfKlineTerminal(terminalState.code || '513100');
      });
      bg.querySelector('#dyFriReset').addEventListener('click', function () {
        var st = computeFridayWindowState();
        saveFridayChecklistState(st.weekKey, {});
        renderFridayChecklistBody();
      });
    }
    renderFridayChecklistBody();
    bg.classList.add('is-open');
  }

  function renderFridayChecklistBody() {
    var bg = document.getElementById('dyFridayChecklistModal');
    if (!bg) return;
    var st = computeFridayWindowState();
    var saved = loadFridayChecklistState(st.weekKey);
    bg.querySelector('#dyFriClock').textContent = st.clockStr + ' · ' + st.weekKey;
    bg.querySelector('#dyFriBanner').textContent = st.banner;
    var doneCount = 0;
    var listEl = bg.querySelector('#dyFriList');
    listEl.innerHTML = '';
    FRIDAY_CHECKLIST_ITEMS.forEach(function (item) {
      var checked = Boolean(saved[item.id]);
      if (checked) doneCount++;
      var lbl = document.createElement('label');
      lbl.className = 'dy-fri-item' + (checked ? ' is-done' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', function () {
        saved[item.id] = cb.checked;
        saveFridayChecklistState(st.weekKey, saved);
        renderFridayChecklistBody();
      });
      var sp = document.createElement('span');
      sp.textContent = item.text;
      lbl.appendChild(cb);
      lbl.appendChild(sp);
      listEl.appendChild(lbl);
    });
    bg.querySelector('#dyFriProgTxt').textContent = '本周执行进度 ' + doneCount + ' / ' + FRIDAY_CHECKLIST_ITEMS.length;
    bg.querySelector('#dyFriProgFill').style.width = Math.round((doneCount / FRIDAY_CHECKLIST_ITEMS.length) * 100) + '%';
  }

  function mountFridayDisciplineWidget() {
    injectTvStyles();
    var group = document.getElementById('dyTvTopbarRightGroup');
    if (!group) return;
    var pill = document.getElementById('dyFridayWindowPill');
    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'dyFridayWindowPill';
      pill.type = 'button';
      pill.className = 'dy-fri-pill';
      pill.title = '查看周五 14:45–14:56 收盘调仓执行清单（严格遵循周五交易，周一不补）';
      pill.addEventListener('click', openFridayChecklistModal);
      group.insertBefore(pill, group.firstChild);
    }
    var lastPillHtml = '';
    function refreshPill() {
      if (document.hidden) return;
      var st = computeFridayWindowState();
      pill.classList.toggle('is-window', st.isWindow);
      var nextHtml =
        '<span class="dy-fri-dot"></span>' +
        '<span class="dy-fri-long">' + st.pillPrefix + '</span>' +
        '<span>' + st.pillTime + '</span>';
      if (nextHtml !== lastPillHtml) {
        lastPillHtml = nextHtml;
        pill.innerHTML = nextHtml;
      }
      var modal = document.getElementById('dyFridayChecklistModal');
      if (modal && modal.classList.contains('is-open')) {
        var clk = modal.querySelector('#dyFriClock');
        if (clk) clk.textContent = st.clockStr + ' · ' + st.weekKey;
      }
    }
    refreshPill();
    if (!window.__DY_FRI_TIMER__) {
      window.__DY_FRI_TIMER__ = setInterval(refreshPill, 1000);
    }
  }

  function mountTopbarLauncher() {
    injectTvStyles();
    if (document.getElementById('dyTvTopbarLaunchBtn')) return;
    var userBar = document.getElementById('userBar') || document.querySelector('.user-bar');
    if (!userBar || !userBar.parentNode) return;
    var rightGroup = document.getElementById('dyTvTopbarRightGroup');
    if (!rightGroup) {
      rightGroup = document.createElement('div');
      rightGroup.id = 'dyTvTopbarRightGroup';
      rightGroup.className = 'dy-tv-topbar-right';
      userBar.parentNode.insertBefore(rightGroup, userBar);
      rightGroup.appendChild(userBar);
    }
    var btn = document.createElement('button');
    btn.id = 'dyTvTopbarLaunchBtn';
    btn.type = 'button';
    btn.className = 'dy-tv-launch-btn';
    btn.title = '打开 14 只 ETF 日/周 K 线与 示范账本成交终端 (快捷键 K)';
    btn.innerHTML = '<i class="fa-solid fa-chart-line" aria-hidden="true"></i> K线行情';
    btn.addEventListener('click', function () { openEtfKlineTerminal(terminalState.code); });
    rightGroup.insertBefore(btn, userBar);
  }

  function installKeyboardShortcuts() {
    document.addEventListener('keydown', function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
      var isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable);
      if (terminalState.open) {
        if (ev.key === 'Escape') { ev.preventDefault(); closeEtfKlineTerminal(); }
        else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          var idx = WATCHLIST_ETFS.findIndex(function (x) { return x.code === terminalState.code; });
          var nextIdx = ev.key === 'ArrowDown' ? (idx + 1) % WATCHLIST_ETFS.length : (idx - 1 + WATCHLIST_ETFS.length) % WATCHLIST_ETFS.length;
          loadEtfIntoTerminal(WATCHLIST_ETFS[nextIdx].code);
        }
        return;
      }
      if (ev.key === 'Escape') { /* __DY_MODAL_ESC_R111__ */
        var vg = document.getElementById('dyVipKlineGateModal');
        if (vg && vg.classList.contains('is-open')) { vg.classList.remove('is-open'); return; }
        var fm = document.getElementById('dyFridayChecklistModal');
        if (fm && fm.classList.contains('is-open')) { fm.classList.remove('is-open'); return; }
      }
      if (!isTyping && !ev.ctrlKey && !ev.metaKey && !ev.altKey && (ev.key === 'k' || ev.key === 'K')) {
        ev.preventDefault();
        openEtfKlineTerminal(terminalState.code);
      }
    });
  }

  function installWrappers() {
    mountTopbarLauncher();
    mountFridayDisciplineWidget();
    mountGuestBacktestPreview();
    syncFooterAndNetBannerR114();
    setTimeout(syncFooterAndNetBannerR114, 600);
    setTimeout(syncFooterAndNetBannerR114, 1800);
    if (!window.__DY_GUEST_BT_CLICK_R113__) {
      window.__DY_GUEST_BT_CLICK_R113__ = true;
      document.addEventListener('click', function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('button, a, [role="tab"]')) {
          setTimeout(mountGuestBacktestPreview, 180);
        }
      }, { passive: true });
    }
    if (!window.__DY_HASH_POLISH_R111__) {
      window.__DY_HASH_POLISH_R111__ = true;
      window.addEventListener('hashchange', function () { setTimeout(function () { polishHostDesignSystem(); fixHostLayoutOverlaps(); mountGuestBacktestPreview(); }, 120); });
    }
    bindEtfClickJump();
    fixHostLayoutOverlaps();
    if (typeof window.renderBacktestRefChart === 'function' && !window.renderBacktestRefChart.__dyTvWrapped) {
      var origRef = window.renderBacktestRefChart;
      var wrappedRef = function () {
        var res = origRef.apply(this, arguments);
        try { renderRefBacktestTv(); } catch (_) {}
        return res;
      };
      wrappedRef.__dyTvWrapped = true;
      window.renderBacktestRefChart = wrappedRef;
    }
    if (typeof window.renderLiveSvgChartV2 === 'function' && !window.renderLiveSvgChartV2.__dyTvWrapped) {
      var origLive = window.renderLiveSvgChartV2;
      var wrappedLive = function (svgId, tipId, navPoints, opts) {
        var res = origLive.apply(this, arguments);
        try { renderLiveTv(svgId, tipId, navPoints, opts); } catch (_) {}
        return res;
      };
      wrappedLive.__dyTvWrapped = true;
      window.renderLiveSvgChartV2 = wrappedLive;
    }
    try {
      var calls = window.__dyLiveChartCallR67 || {};
      Object.keys(calls).forEach(function (k) {
        var c = calls[k];
        if (c && c.svgId && c.navPoints) renderLiveTv(c.svgId, c.tipId, c.navPoints, c.opts);
      });
    } catch (_) {}
    try { renderRefBacktestTv(); } catch (_) {}
  }

  window.DingyingTradingViewCharts = {
    version: '2026-12-23.65',
    watchlist: WATCHLIST_ETFS,
    renderRefBacktestTv: renderRefBacktestTv,
    renderLiveTv: renderLiveTv,
    openEtfKlineTerminal: openEtfKlineTerminal,
    closeEtfKlineTerminal: closeEtfKlineTerminal,
    exportKlineSnapshot: exportKlineSnapshot,
    openFridayChecklistModal: openFridayChecklistModal,
    computeFridayWindowState: computeFridayWindowState,
    mountGuestBacktestPreview: mountGuestBacktestPreview,
    fetchEtfIntraday: fetchEtfIntraday,
    _math: {
      aggregateWeeklyBars: aggregateWeeklyBars,
      buildRebasedNavPoints: buildRebasedNavPoints,
      calcMacd: calcMacd,
      calcRsi: calcRsi,
      computeDyAlphaTradeMarkers: computeDyAlphaTradeMarkers,
      computeLiveCostBasis: computeLiveCostBasis
    }
  };

  installKeyboardShortcuts();
  window.addEventListener('online', fixHostLayoutOverlaps);
  window.addEventListener('offline', fixHostLayoutOverlaps);
  window.addEventListener('resize', fixHostLayoutOverlaps);
  window.addEventListener('hashchange', function () {
    setTimeout(fixHostLayoutOverlaps, 80);
    setTimeout(fixHostLayoutOverlaps, 320);
  });
  document.addEventListener('click', function (ev) {
    if (ev && ev.target && ev.target.closest && ev.target.closest('#dyTvTerminalModal')) return;
    setTimeout(fixHostLayoutOverlaps, 80);
    setTimeout(fixHostLayoutOverlaps, 320);
  }, true);
  (function installDesignSystemObserver() {
    if (window.__DY_POLISH_OBSERVER__ || typeof MutationObserver !== 'function') return;
    var timer = null;
    var obs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && t.closest('#dyTvTerminalModal')) continue;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          polishHostDesignSystem();
          highlightJumpableEtfCells();
        }, 120);
        break;
      }
    });
    function startObs() {
      if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    }
    if (document.body) startObs();
    else document.addEventListener('DOMContentLoaded', startObs);
    window.__DY_POLISH_OBSERVER__ = obs;
  })();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      installWrappers();
      setTimeout(installWrappers, 350);
      setTimeout(fixHostLayoutOverlaps, 1200);
      setTimeout(fixHostLayoutOverlaps, 3000);
    });
  } else {
    installWrappers();
    setTimeout(installWrappers, 350);
    setTimeout(fixHostLayoutOverlaps, 1200);
    setTimeout(fixHostLayoutOverlaps, 3000);
  }

  // No idle prewarm or fixed holding fallback. Revalidate the open VIP terminal only.
  purgeLegacyKlineStorage();
  window.addEventListener('dy-auth-state-changed', invalidateKlineSession);
  window.addEventListener('storage', function(e) {
    if (e.key === 'etf_dashboard_session_token_v1' || e.key === null) invalidateKlineSession();
  });
  function revalidateOpenTerminal(force) {
    if (!terminalState.open) return;
    if (!accessStillValid(vipAccessCache)) { invalidateKlineSession(); return; }
    if (document.hidden) return;
    if (force || Date.now() - vipAccessCache.at >= KLINE_AUTH_TTL_MS) resolveVipAccess(true).catch(invalidateKlineSession);
  }
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) revalidateOpenTerminal(true); });
  setInterval(function(){ revalidateOpenTerminal(false); },5000);
})();


/* === Release 2026-12-12.5: TradingView Mobile Pro Bottom Sheet Symbol Picker & Thumb Action Bar === */
(function initTvMobileBottomSheet202612125() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!document.getElementById('dyTvMobilePro202612125')) {
    var st = document.createElement('style');
    st.id = 'dyTvMobilePro202612125';
    st.textContent = [
      '@media(max-width:768px){',
      '  .dy-tv-terminal{background:#0B0E11!important;padding-bottom:0!important;display:flex!important;flex-direction:column!important;}',
      '  .dy-tv-term-head{background:#0B0E11!important;border-bottom:1px solid #1E2329!important;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px!important;}',
      '  .dy-tv-term-sym-wrap{cursor:pointer;display:flex!important;flex-direction:column!important;}',
      '  .dy-tv-term-symbol::after{content:" ▾";font-size:12px;color:#F0B90B;vertical-align:middle;}',
      '  #dyTvMobileEtfSelect{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;}',
      '  .dy-tv-watchlist-wrap{display:none!important;}',
      '  .dy-tv-term-body{display:flex!important;flex-direction:column!important;flex:1 1 auto!important;min-height:0!important;}',
      '  .dy-tv-main{display:flex!important;flex-direction:column!important;flex:1 1 auto!important;min-height:0!important;}',
      '  .dy-tv-bar{background:#0B0E11!important;border-bottom:1px solid #1E2329!important;padding:4px 10px!important;min-height:36px!important;}',
      '  .dy-tv-bar .dy-tv-seg{background:transparent!important;border:0!important;gap:2px!important;}',
      '  .dy-tv-bar .dy-tv-btn{background:transparent!important;border:0!important;border-radius:0!important;color:#848E9C!important;font-size:12px!important;padding:6px 8px!important;position:relative!important;}',
      '  .dy-tv-bar .dy-tv-btn.is-active{color:#EAECEF!important;font-weight:700!important;}',
      '  .dy-tv-bar .dy-tv-btn.is-active::after{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:16px;height:2px;background:#F0B90B;border-radius:2px;}',
      '  .dy-tv-panes{flex:1 1 auto!important;min-height:0!important;}',
      '  .dy-tv-stage.is-live{height:300px!important;}',
      '  .dy-tv-mob-dock{display:grid!important;grid-template-columns:1fr 1.2fr 1fr;gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));background:#0B0E11;border-top:1px solid #1E2329;flex:0 0 auto;}',
      '  .dy-tv-mob-dock-btn{height:38px;border-radius:8px;border:0;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;}',
      '  .dy-tv-mob-dock-btn.is-sec{background:#1E2329;color:#EAECEF;}',
      '  .dy-tv-mob-dock-btn.is-pri{background:#F0B90B;color:#0B0E11;}',
      '}',
      '@media(min-width:769px){.dy-tv-mob-dock{display:none!important;}}',
      '.dy-tv-bs-bg{position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,0.68);display:none;align-items:flex-end;justify-content:center;}',
      '.dy-tv-bs-bg.is-open{display:flex;}',
      '.dy-tv-bs-sheet{width:100%;max-width:520px;max-height:74dvh;background:#14181F;border-top-left-radius:16px;border-top-right-radius:16px;border-top:1px solid #2B3139;display:flex;flex-direction:column;overflow:hidden;padding-bottom:env(safe-area-inset-bottom,0px);animation:dyBsUp .18s ease-out;}',
      '@keyframes dyBsUp{from{transform:translateY(28px);opacity:0.4}to{transform:translateY(0);opacity:1}}',
      '.dy-tv-bs-handle{width:36px;height:4px;border-radius:2px;background:#3B424D;margin:8px auto 4px;flex:0 0 auto;}',
      '.dy-tv-bs-head{display:flex;align-items:center;justify-content:space-between;padding:6px 14px 10px;border-bottom:1px solid #1E2329;}',
      '.dy-tv-bs-head strong{font-size:15px;color:#EAECEF;}',
      '.dy-tv-bs-close{border:0;background:#1E2329;color:#B7BDC6;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;}',
      '.dy-tv-bs-search{margin:10px 14px 8px;height:36px;border-radius:8px;border:1px solid #2B3139;background:#0B0E11;color:#EAECEF;padding:0 12px;font-size:13px;outline:none;}',
      '.dy-tv-bs-list{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 14px 14px;flex:1 1 auto;}',
      '.dy-tv-bs-row{display:flex;align-items:center;justify-content:space-between;padding:11px 4px;border-bottom:1px solid #1E2329;cursor:pointer;}',
      '.dy-tv-bs-row:active{background:#1E2329;}',
      '.dy-tv-bs-row-l{display:flex;flex-direction:column;}',
      '.dy-tv-bs-row-name{font-size:14px;font-weight:700;color:#EAECEF;}',
      '.dy-tv-bs-row-code{font-size:11px;color:#848E9C;font-variant-numeric:tabular-nums;margin-top:2px;}',
      '.dy-tv-bs-row-badge{font-size:11px;font-weight:700;padding:4px 9px;border-radius:5px;background:#1E2329;color:#F0B90B;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function openBottomSheet() {
    var sel = document.getElementById('dyTvMobileEtfSelect');
    if (!sel) return;
    var bg = document.getElementById('dyTvBottomSheetBg');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'dyTvBottomSheetBg';
      bg.className = 'dy-tv-bs-bg';
      bg.innerHTML = '<div class="dy-tv-bs-sheet" id="dyTvBottomSheet">' +
        '<div class="dy-tv-bs-handle"></div>' +
        '<div class="dy-tv-bs-head"><strong>切换 ETF 标的</strong><button type="button" class="dy-tv-bs-close" id="dyTvBsClose">关闭</button></div>' +
        '<input type="search" class="dy-tv-bs-search" id="dyTvBsSearch" placeholder="搜索代码或名称，如 513100 / 黄金..." />' +
        '<div class="dy-tv-bs-list" id="dyTvBsList"></div>' +
        '</div>';
      document.body.appendChild(bg);
      bg.addEventListener('click', function (e) {
        if (e.target === bg || e.target.id === 'dyTvBsClose') bg.classList.remove('is-open');
      });
      var inp = bg.querySelector('#dyTvBsSearch');
      inp.addEventListener('input', function () { renderList(inp.value.trim().toLowerCase()); });
    }
    function renderList(q) {
      var list = bg.querySelector('#dyTvBsList');
      var opts = Array.prototype.slice.call(sel.options || []);
      var cur = sel.value;
      list.innerHTML = opts.filter(function (o) {
        if (!q) return true;
        return (o.value + ' ' + o.textContent).toLowerCase().indexOf(q) !== -1;
      }).map(function (o) {
        var active = o.value === cur;
        var label = (o.textContent || o.value).replace(o.value, '').replace(/[·\s-]+$/, '').trim() || o.value;
        return '<div class="dy-tv-bs-row" data-bs-code="' + o.value + '">' +
          '<div class="dy-tv-bs-row-l"><span class="dy-tv-bs-row-name">' + label + '</span><span class="dy-tv-bs-row-code">' + o.value + '</span></div>' +
          '<span class="dy-tv-bs-row-badge">' + (active ? '当前查看' : '切换') + '</span></div>';
      }).join('');
      list.querySelectorAll('[data-bs-code]').forEach(function (row) {
        row.addEventListener('click', function () {
          var code = row.getAttribute('data-bs-code');
          sel.value = code;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          bg.classList.remove('is-open');
        });
      });
    }
    var searchInp = bg.querySelector('#dyTvBsSearch');
    if (searchInp) searchInp.value = '';
    renderList('');
    bg.classList.add('is-open');
  }

  function enhanceTerminalDom() {
    var term = document.querySelector('.dy-tv-terminal');
    if (!term) return;
    var symWrap = term.querySelector('.dy-tv-term-sym-wrap');
    if (symWrap && !symWrap.dataset.bsBound) {
      symWrap.dataset.bsBound = '1';
      symWrap.addEventListener('click', function () {
        if (window.innerWidth <= 768) openBottomSheet();
      });
    }
    if (!term.querySelector('#dyTvMobileActionBar')) {
      var dock = document.createElement('div');
      dock.id = 'dyTvMobileActionBar';
      dock.className = 'dy-tv-mob-dock';
      dock.innerHTML =
        '<button type="button" class="dy-tv-mob-dock-btn is-sec" data-tv-act="switch">切换 ETF ▾</button>' +
        '<button type="button" class="dy-tv-mob-dock-btn is-pri" data-tv-act="calc">去跟单算股</button>' +
        '<button type="button" class="dy-tv-mob-dock-btn is-sec" data-tv-act="fri">周五纪律</button>';
      term.appendChild(dock);
      dock.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-tv-act]');
        if (!btn) return;
        var act = btn.getAttribute('data-tv-act');
        if (act === 'switch') openBottomSheet();
        else if (act === 'calc') {
          var closeBtn = document.getElementById('dyTvTermClose');
          if (closeBtn) closeBtn.click();
          if (typeof window.switchTab === 'function') window.switchTab('calc');
        } else if (act === 'fri') {
          if (window.DingyingCharts && typeof window.DingyingCharts.openFridayChecklistModal === 'function') window.DingyingCharts.openFridayChecklistModal();
          else { var friBtn = document.querySelector('.dy-fri-pill'); if (friBtn) friBtn.click(); }
        }
      });
    }
  }

  var _obsT = null; var obs = new MutationObserver(function () { if (_obsT) return; _obsT = setTimeout(function () { _obsT = null; enhanceTerminalDom(); }, 60); });
  function start() {
    enhanceTerminalDom();
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


// === Release 2026-12-12.7: TradingView Mobile Bottom Sheet Category Filter & Active Holding Badges ===
(function initTvMobileProP3_202612127() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!document.getElementById('dyTvMobileProP3_202612127')) {
    var st = document.createElement('style');
    st.id = 'dyTvMobileProP3_202612127';
    st.textContent =
      '@media (max-width:768px){' +
      '.dy-tv-bs-cats{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:0 14px 10px}' +
      '.dy-tv-bs-cats::-webkit-scrollbar{display:none}' +
      '.dy-tv-bs-cat{flex:0 0 auto;height:26px;padding:0 10px;border-radius:13px;border:1px solid #2B3139;background:#181A20;color:#848E9C;font-size:11.5px;font-weight:600;cursor:pointer}' +
      '.dy-tv-bs-cat.is-active{border-color:#F0B90B;background:rgba(240,185,11,0.14);color:#F0B90B;font-weight:700}' +
      '.dy-tv-bs-hold-tag{display:inline-block;margin-left:6px;padding:1px 5px;border-radius:4px;background:rgba(240,185,11,0.16);color:#F0B90B;font-size:10px;font-weight:700;vertical-align:middle}' +
      '}';
    document.head.appendChild(st);
  }

  var CAT_RULES = {
    all: function () { return true; },
    hold: function (code) { return Array.isArray(window.__dyMproActiveCodes) && window.__dyMproActiveCodes.indexOf(code) !== -1; },
    broad: function (code) { return ['510300', '159915', '588000', '510880', '512880', '515000', '512010'].indexOf(code) !== -1; },
    safe: function (code) { return ['511260', '511360', '511010', '518880', '159985'].indexOf(code) !== -1; },
    global: function (code) { return ['513100', '513180', '159985', '159981'].indexOf(code) !== -1; }
  };

  function applySheetEnhancements() {
    var sheet = document.getElementById('dyTvBottomSheet');
    if (!sheet) return;
    var list = sheet.querySelector('#dyTvBsList');
    if (!list) return;

    if (!sheet.querySelector('#dyTvBsCats')) {
      var cats = document.createElement('div');
      cats.id = 'dyTvBsCats';
      cats.className = 'dy-tv-bs-cats';
      cats.innerHTML =
        '<button type="button" class="dy-tv-bs-cat is-active" data-bs-cat="all">全部</button>' +
        '<button type="button" class="dy-tv-bs-cat" data-bs-cat="hold">本周持仓</button>' +
        '<button type="button" class="dy-tv-bs-cat" data-bs-cat="safe">国债/黄金</button>' +
        '<button type="button" class="dy-tv-bs-cat" data-bs-cat="global">跨境/商品</button>' +
        '<button type="button" class="dy-tv-bs-cat" data-bs-cat="broad">A股宽基/行业</button>';
      list.parentNode.insertBefore(cats, list);
      cats.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-bs-cat]');
        if (!btn) return;
        cats.querySelectorAll('.dy-tv-bs-cat').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        sheet.dataset.activeCat = btn.getAttribute('data-bs-cat') || 'all';
        filterRows();
      });
    }

    function filterRows() {
      var cat = sheet.dataset.activeCat || 'all';
      var rule = CAT_RULES[cat] || CAT_RULES.all;
      var activeCodes = Array.isArray(window.__dyMproActiveCodes) ? window.__dyMproActiveCodes : [];
      list.querySelectorAll('.dy-tv-bs-row[data-bs-code]').forEach(function (row) {
        var code = row.getAttribute('data-bs-code') || '';
        row.style.display = rule(code) ? '' : 'none';
        var nameEl = row.querySelector('.dy-tv-bs-row-name');
        if (nameEl && activeCodes.indexOf(code) !== -1 && !nameEl.querySelector('.dy-tv-bs-hold-tag')) {
          var tag = document.createElement('span');
          tag.className = 'dy-tv-bs-hold-tag';
          tag.textContent = '持仓中';
          nameEl.appendChild(tag);
        }
      });
    }
    filterRows();
  }

  var _moSheetT = null; var mo = new MutationObserver(function () { if (_moSheetT) return; _moSheetT = setTimeout(function () { _moSheetT = null; applySheetEnhancements(); }, 60); });
  function start() {
    applySheetEnhancements();
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


// === Release 2026-12-12.9: Binance-Style Underline Range Bar & Non-Overlapping Chart HUD on Mobile ===
(function initTvMobileProP4_202612129() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!document.getElementById('dyTvMobileProP4_202612129')) {
    var st = document.createElement('style');
    st.id = 'dyTvMobileProP4_202612129';
    st.textContent =
      '@media (max-width:768px){' +
      '.dy-tv-bar{background:#0B0E11 !important;border-bottom:1px solid #1E2329 !important;padding:0 8px !important;gap:2px !important}' +
      '.dy-tv-btn{border:0 !important;border-bottom:2px solid transparent !important;border-radius:0 !important;background:transparent !important;box-shadow:none !important;color:#848E9C !important;padding:8px 8px !important;font-size:11.5px !important;font-weight:600 !important}' +
      '.dy-tv-btn.is-active{color:#EAECEF !important;border-bottom-color:#F0B90B !important;font-weight:700 !important}' +
      '.dy-tv-wrap .dy-tv-hud{position:relative !important;top:auto !important;left:auto !important;max-width:100% !important;width:100% !important;padding:5px 10px !important;background:#0B0E11 !important;border-bottom:1px solid #181A20 !important;font-size:11px !important;line-height:1.35 !important;white-space:nowrap !important;overflow-x:auto !important;scrollbar-width:none !important;border-radius:0 !important}' +
      '.dy-tv-wrap .dy-tv-hud::-webkit-scrollbar{display:none}' +
      '}';
    document.head.appendChild(st);
  }
})();

(function initTvMobileProP5_2026121213() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!document.getElementById('dyTvMobileProP5_2026121213')) {
    var st = document.createElement('style');
    st.id = 'dyTvMobileProP5_2026121213';
    st.textContent =
      '@media (max-width:768px){' +
      '.dy-tv-ind-strip{display:flex;align-items:center;gap:4px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:6px 10px;background:#0B0E11;border-top:1px solid #181A20;flex:0 0 auto}' +
      '.dy-tv-ind-strip::-webkit-scrollbar{display:none}' +
      '.dy-tv-ind-btn{flex:0 0 auto;height:26px;padding:0 9px;border-radius:4px;border:1px solid #1E2329;background:#14181F;color:#848E9C;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap}' +
      '.dy-tv-ind-btn.is-active{border-color:rgba(240,185,11,0.45);background:rgba(240,185,11,0.14);color:#F0B90B;font-weight:700}' +
      '.dy-tv-ind-sep{width:1px;height:14px;background:#2B3139;flex:0 0 auto;margin:0 2px}' +
      '.dy-tv-ind-btn.is-fs{margin-left:auto;border-color:#2B3139;color:#EAECEF}' +
      'body.dy-tv-immersive .dy-tv-term-head{padding:4px 10px !important;min-height:36px !important}' +
      'body.dy-tv-immersive .dy-tv-term-sig,body.dy-tv-immersive #dyTvMobileActionBar{display:none !important}' +
      'body.dy-tv-immersive .dy-tv-panes{flex:1 1 auto !important;min-height:0 !important}' +
      '.dy-fri-modal-bg,.dy-vip-gate-bg{align-items:flex-end !important;justify-content:center !important;padding:0 !important;background:rgba(0,0,0,0.72) !important}' +
      '.dy-fri-modal-bg > *,.dy-vip-gate-card{width:100% !important;max-width:100% !important;border-radius:16px 16px 0 0 !important;background:#14181F !important;border:0 !important;border-top:1px solid #2B3139 !important;padding:14px 16px calc(18px + env(safe-area-inset-bottom)) !important;box-shadow:none !important;max-height:86dvh !important;overflow-y:auto !important}' +
      '}' +
      '@media (max-height:500px) and (orientation:landscape){' +
      '#dyTvTerminalModal .dy-tv-term-head{padding:4px 10px !important;min-height:34px !important}' +
      '#dyTvTerminalModal .dy-tv-term-sig,#dyTvTerminalModal #dyTvMobileActionBar{display:none !important}' +
      '#dyTvTerminalModal .dy-tv-bar{padding:0 8px !important}' +
      '#dyTvTerminalModal .dy-tv-btn{padding:5px 7px !important;font-size:11px !important}' +
      '#dyTvTerminalModal .dy-tv-panes{flex:1 1 auto !important;min-height:0 !important}' +
      '}' +
      '@media (min-width:769px){.dy-tv-ind-strip{display:none !important}}';
    document.head.appendChild(st);
  }

  function triggerChartResize() {
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 80);
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 260);
  }

  function syncStripState(strip) {
    if (!strip) return;
    var map = [
      ['ma30', '#dyTvBtnMa30'],
      ['ma10', '#dyTvBtnMa10'],
      ['sig', '#dyTvBtnSignals']
    ];
    map.forEach(function (pair) {
      var src = document.querySelector(pair[1]);
      var dst = strip.querySelector('[data-ind-act="' + pair[0] + '"]');
      if (src && dst) dst.classList.toggle('is-active', src.classList.contains('is-active'));
    });
    ['MACD', 'RSI', 'NONE'].forEach(function (sub) {
      var src = document.querySelector('#dyTvTerminalModal [data-ksub="' + sub + '"]');
      var dst = strip.querySelector('[data-ind-sub="' + sub + '"]');
      if (src && dst) dst.classList.toggle('is-active', src.classList.contains('is-active'));
    });
    var fsBtn = strip.querySelector('[data-ind-act="fs"]');
    if (fsBtn) {
      var on = document.body.classList.contains('dy-tv-immersive');
      fsBtn.classList.toggle('is-active', on);
      fsBtn.textContent = on ? '退出全屏' : '⛶ 全屏';
    }
  }

  function mountIndicatorStrip() {
    var modal = document.getElementById('dyTvTerminalModal');
    if (!modal) return;
    var term = modal.querySelector('.dy-tv-terminal');
    var panes = modal.querySelector('.dy-tv-panes');
    if (!term || !panes) return;
    var strip = term.querySelector('#dyTvMobileIndStrip');
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'dyTvMobileIndStrip';
      strip.className = 'dy-tv-ind-strip';
      strip.innerHTML =
        '<button type="button" class="dy-tv-ind-btn is-active" data-ind-act="ma30">MA30</button>' +
        '<button type="button" class="dy-tv-ind-btn is-active" data-ind-act="ma10">MA10</button>' +
        '<button type="button" class="dy-tv-ind-btn is-active" data-ind-act="sig">买卖点</button>' +
        '<span class="dy-tv-ind-sep"></span>' +
        '<button type="button" class="dy-tv-ind-btn is-active" data-ind-sub="MACD">MACD</button>' +
        '<button type="button" class="dy-tv-ind-btn" data-ind-sub="RSI">RSI</button>' +
        '<button type="button" class="dy-tv-ind-btn" data-ind-sub="NONE">隐藏副图</button>' +
        '<button type="button" class="dy-tv-ind-btn is-fs" data-ind-act="fs">⛶ 全屏</button>';
      var dock = term.querySelector('#dyTvMobileActionBar');
      if (dock) term.insertBefore(strip, dock);
      else term.appendChild(strip);

      strip.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var act = btn.getAttribute('data-ind-act');
        var sub = btn.getAttribute('data-ind-sub');
        if (act === 'ma30') { var b1 = document.getElementById('dyTvBtnMa30'); if (b1) b1.click(); }
        else if (act === 'ma10') { var b2 = document.getElementById('dyTvBtnMa10'); if (b2) b2.click(); }
        else if (act === 'sig') { var b3 = document.getElementById('dyTvBtnSignals'); if (b3) b3.click(); }
        else if (act === 'fs') {
          var nextOn = !document.body.classList.contains('dy-tv-immersive');
          document.body.classList.toggle('dy-tv-immersive', nextOn);
          if (nextOn && modal.requestFullscreen) { modal.requestFullscreen().catch(function () {}); }
          else if (!nextOn && document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(function () {}); }
          triggerChartResize();
        } else if (sub) {
          var sb = modal.querySelector('[data-ksub="' + sub + '"]');
          if (sb) sb.click();
          triggerChartResize();
        }
        setTimeout(function () { syncStripState(strip); }, 40);
      });
    }
    syncStripState(strip);
  }

  window.addEventListener('orientationchange', triggerChartResize);
  var _moStripT = null; var mo = new MutationObserver(function () { if (_moStripT) return; _moStripT = setTimeout(function () { _moStripT = null; mountIndicatorStrip(); }, 60); });
  function start() {
    mountIndicatorStrip();
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

(function dyTvImmersiveCleanup_2026121216() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  function resetImmersiveIfClosed() {
    var modal = document.getElementById('dyTvTerminalModal');
    if (!modal || !modal.classList.contains('is-open')) {
      if (document.body.classList.contains('dy-tv-immersive')) {
        document.body.classList.remove('dy-tv-immersive');
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(function () {});
        }
      }
    }
  }
  document.addEventListener('click', function () { setTimeout(resetImmersiveIfClosed, 40); }, { passive: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setTimeout(resetImmersiveIfClosed, 40); });
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement) resetImmersiveIfClosed();
  });
})();
