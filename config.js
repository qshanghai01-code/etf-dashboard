window.DINGYING_CONFIG = {
apiBase: 'https://api.dingying.ccwu.cc',
supportUrl: '',
supportLabel: '联系管理员了解开通方式',
membershipTerms: '开通 VIP 后即可解锁个人全自动复利账本、每周调仓底牌与券商跟单精确算股；请先免费注册账号并复制用户名，通过已确认的管理员渠道开通。',
preview: false,
modelName: 'DingYing-Alpha',
modelShort: 'DY-Alpha',
release: '2026-12-09.76'
};
(function () {
  if (typeof document === 'undefined') return;
  function loadAlpha() {
    if (document.getElementById('dyAlphaCockpitScript')) return;
    var s = document.createElement('script');
    s.id = 'dyAlphaCockpitScript';
    s.src = './assets/dy-alpha-cockpit.js?v=2026-12-09.76';
    s.defer = true;
    document.head.appendChild(s);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAlpha, { once: true });
  } else {
    loadAlpha();
  }
})();
