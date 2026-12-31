/* 下载落地页逻辑：安卓=APK 下载 + 安卓安装指引；苹果=UDID定制入口 + 定制指引；支持下载密码与后台自定义下载页/指引 */
(function () {
  const D = window.SULIU_DATA || { site: {}, ios: {}, categories: [], apps: [] };
  const site = D.site || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeLink = url => /^https?:\/\//i.test(url || '') ? url : 'https://' + (url || 'udid.slios.cn');
  const iosLink = safeLink((D.ios || {}).link || 'https://udid.slios.cn');

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // 分类链：向上找到一级分类，判定平台（与首页规则一致）
  const byId = {};
  (D.categories || []).forEach(c => { byId[c.id] = c; });
  function topNameOf(a) {
    let c = byId[a.category_id], guard = 0;
    while (c && guard++ < 6) {
      if ((Number(c.level) || 0) === 1 || !c.parent_id) return c.name || '';
      c = byId[c.parent_id];
    }
    return '';
  }
  const id = Number(new URLSearchParams(location.search).get('id'));
  const a = (D.apps || []).find(x => x.id === id);
  if (!a) { $('missPage').hidden = false; document.title = '未找到应用 · ' + (site.name || '神探系列'); return; }

  const plat = /苹果|ios/i.test(topNameOf(a)) ? 'ios' : 'android';
  const isIOS = plat === 'ios';
  // 后台配置了自定义下载页优先跳该页；苹果走 UDID 定制入口；安卓走 download_url
  const target = a.dl_page ? safeLink(a.dl_page) : (isIOS ? iosLink : safeLink(a.download_url || ''));
  const hasTarget = isIOS ? true : !!(a.download_url || a.dl_page);

  const palette = ['#1e7bff', '#0ea5e9', '#a855f7', '#f97316', '#10b981', '#ec4899'];
  const colorOf = () => [palette[Math.abs(Number(a.id) || 0) % palette.length], palette[(Math.abs(Number(a.id) || 0) + 2) % palette.length]];
  $('dIcon').innerHTML = a.icon ? `<img src="${esc(a.icon)}" alt="应用图标">` : esc((a.name || '?').trim().slice(0, 1));
  if (!a.icon) $('dIcon').style.background = `linear-gradient(135deg,${colorOf()[0]},${colorOf()[1]})`;
  $('dName').textContent = a.name || '';
  $('dMeta').innerHTML = [
    a.version ? '版本 ' + a.version : '',
    a.size ? '约 ' + a.size : '',
    isIOS ? 'iOS' : 'Android'
  ].filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('');
  document.title = (a.name || '应用下载') + ' · ' + (site.name || '神探系列');
  $('dFooter').textContent = site.footer || ('© ' + new Date().getFullYear() + ' ' + (site.name || '神探系列'));

  // 主按钮与提示
  const btn = $('dBtn');
  btn.textContent = isIOS ? 'UDID定制' : '立即下载';
  if (!hasTarget) { btn.classList.add('is-off'); btn.textContent = '暂未配置'; }
  $('dHint').innerHTML = isIOS
    ? '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#1e7bff"/><path d="M8 12.5l2.6 2.6L16 9.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>苹果端请用 Safari 打开本页面，按指引完成 UDID 定制</span>'
    : '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#1e7bff"/><path d="M12 7v6m0 0l-2.6-2.6M12 13l2.6-2.6M7 17h10" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>点击「立即下载」获取安装包，按下方安卓指引安装</span>';

  // 安装指引：后台自定义（每行一步，支持「标题|描述」）优先，否则按平台默认
  const DEFAULT_GUIDE = {
    android: [
      ['点「立即下载」，等待安装包下载完成', '为 APK 安装包，下载进度可在浏览器下载列表中查看'],
      ['打开下载的安装包，允许安装未知来源应用', '按系统提示在弹窗或「设置 → 安全」中允许本次安装'],
      ['按提示完成安装，返回桌面打开应用', '若安装被拦截，请确认安装包来源为本站后重试']
    ],
    ios: [
      ['点「UDID定制」，进入苹果专属定制页', '在定制页获取并提交本机 UDID，完成专属定制'],
      ['定制完成后，按页面提示安装应用', '安装过程中请保持网络畅通，不要关闭页面'],
      ['返回桌面打开应用', '如提示未受信任，请到 设置 → 通用 → VPN与设备管理 中信任证书']
    ]
  };
  function guideOf() {
    const raw = (a.guide || '').trim();
    if (!raw) return { title: isIOS ? '安装指引（UDID定制）' : '安装指引（安卓）', steps: DEFAULT_GUIDE[plat] };
    const steps = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(line => {
      const p = line.split('|');
      return [p[0].trim(), (p[1] || '').trim()];
    });
    return { title: isIOS ? '安装指引（UDID定制）' : '安装指引（安卓）', steps: steps.length ? steps : DEFAULT_GUIDE[plat] };
  }
  const g = guideOf();
  $('guideTitle').textContent = g.title;
  $('guideSteps').innerHTML = g.steps.map((s, i) => `<div class="step">
    <div class="step-num">${i + 1}</div>
    <div class="step-body"><div class="step-title">${esc(s[0])}</div>${s[1] ? `<div class="step-desc">${esc(s[1])}</div>` : ''}</div>
  </div>`).join('');

  // 下载密码（与首页同一套哈希与解锁键）
  const globalPass = site.dl_password || '';
  const passOf = () => {
    if (a.dl_free === true) return null;
    if (a.dl_pass) return { stored: a.dl_pass, salt: a.id };
    if (globalPass) return { stored: globalPass, salt: 'global' };
    return null;
  };
  const unlockKey = 'suliu_dl_ok_' + a.id + '_' + String((passOf() || {}).stored || '').slice(-12);
  const unlocked = () => {
    const p = passOf();
    if (!p) return true;
    try { return sessionStorage.getItem(unlockKey) === '1'; } catch (e) { return false; }
  };
  function perform() {
    if (!hasTarget) return;
    // 与首页同一计数命名空间（含 site.dl_epoch），保证两边累加同一条本地计数
    const key = 'shentan_dl_' + (site.dl_epoch ? String(site.dl_epoch) + '_' : '') + a.id;
    try { localStorage.setItem(key, String((Number(localStorage.getItem(key)) || 0) + 1)); } catch (e) {}
    window.location.href = target;
  }
  function gate() {
    if (!hasTarget) return;
    if (unlocked()) { perform(); return; }
    $('pwdBox').hidden = false;
    $('pwdTitle').textContent = a.dl_pass ? '请输入本应用独立下载密码' : '请输入统一下载密码';
    $('pwdSubmit').textContent = isIOS ? '验证并进入 UDID 定制' : '验证并下载';
    setTimeout(() => $('pwdInput').focus(), 40);
    toast('该应用已设置下载密码，请先验证');
  }
  btn.addEventListener('click', e => { e.preventDefault(); if (!hasTarget) { toast('该应用尚未配置下载地址，请联系管理员'); return; } gate(); });
  $('pwdForm').addEventListener('submit', e => {
    e.preventDefault();
    const p = passOf();
    const val = $('pwdInput').value;
    if (window.__DL_DEBUG) console.log('[dl-debug] pwd submit: val=', JSON.stringify(val), 'p=', JSON.stringify(p), 'verify=', !!(window.SULIU_PASS && SULIU_PASS.verify(val, p && p.stored, p && p.salt)));
    if (!p || (window.SULIU_PASS && SULIU_PASS.verify(val, p.stored, p.salt))) {
      try { sessionStorage.setItem(unlockKey, '1'); } catch (err) {}
      $('pwdBox').hidden = true; $('pwdErr').hidden = true;
      perform();
    } else {
      $('pwdErr').hidden = false; $('pwdErr').textContent = '密码错误，请重新输入';
      $('pwdInput').value = ''; $('pwdInput').focus();
    }
  });

  $('backBtn').addEventListener('click', () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = 'index.html';
  });
  $('page').hidden = false;
})();
