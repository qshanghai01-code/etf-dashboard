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

try {
  window.setupAccessibleUi();
  window.initWorkspaceR2();
  window.initMobileNavAutoHide();
  await window.initializeAuthAndApp();
  if (window.hasVipAccess() && typeof window.syncMyCloudLedger === 'function') {
    window.syncMyCloudLedger(true);
  }
  document.getElementById('bootStatus').hidden = true;
  // Guard against mobile address-bar show/hide height-only resize events that otherwise destroy/rebuild SVG DOM mid-scroll.
  let resizeTimer = 0;
  let lastBootstrapWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastBootstrapWidth) < 24) return;
    lastBootstrapWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (document.getElementById('tab-tdx')?.classList.contains('active')) window.renderBacktestRefChart();
      if (document.getElementById('tab-overview')?.classList.contains('active')) window.renderPublicLiveOverview();
      if (document.getElementById('tab-calc')?.classList.contains('active') && window.hasVipAccess()) window.renderMyLiveDashboard();
    }, 200);
  }, { passive: true });
} catch (error) {
  const box = document.getElementById('bootStatus');
  box.textContent = '页面初始化未完成，请刷新或确认本次前端、shared 模块与 Worker 已完整部署。';
  box.className = 'alert alert-warn';
  console.error('Dingying initialization failed', error);
}
