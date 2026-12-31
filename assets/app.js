(function () {
  const D = window.SULIU_DATA || { site: {}, banner: {}, ios: {}, categories: [], apps: [] };
  const site = D.site || {};
  const banner = D.banner || {};
  const ios = D.ios || { enabled: true, link: 'https://udid.slios.cn' };
  const allCats = (D.categories || []).filter(c => c.visible !== false);
  const byId = {};
  allCats.forEach(c => { byId[c.id] = c; });
  const lv = n => allCats.filter(c => (Number(c.level) || (c.parent_id === 0 ? 1 : 2)) === n)
    .sort((a, b) => (a.sort || 0) - (b.sort || 0) || (a.id || 0) - (b.id || 0));
  const tops = lv(1), subs = lv(2), leaves = lv(3);
  const apps = (D.apps || []).filter(a => a.visible !== false);
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** 兼容旧数据：APP 若挂在二级/一级上，自动落到其下首个三级分类 */
  function leafOf(a) {
    let c = byId[a.category_id];
    if (c && (Number(c.level) || 0) === 3) return c;
    if (c && (Number(c.level) || 0) === 2) return leaves.find(x => x.parent_id === c.id) || { id: 0, parent_id: c.id, name: '未归类', level: 3 };
    if (c && (Number(c.level) || 0) === 1) {
      const s = subs.find(x => x.parent_id === c.id);
      return (s && leaves.find(x => x.parent_id === s.id)) || { id: 0, parent_id: 0, name: '未归类', level: 3 };
    }
    return { id: 0, parent_id: 0, name: '未归类', level: 3 };
  }
  function subOf(cat) { return byId[cat.parent_id] || (Number(cat.parent_id) > 100 ? subs.find(s => s.id === cat.parent_id) : null) || { id: 0, name: '未归类' }; }
  function topOf(cat) {
    const s = subOf(cat);
    return byId[s && s.parent_id] || (s && s.parent_id <= 2 ? byId[s.parent_id] : null) || { id: 0, name: '未归类' };
  }
  function pathOf(a) {
    const c = leafOf(a), s = subOf(c), t = topOf(c);
    return [t.name, s.name, c.name].filter(x => x && x !== '未归类').join(' · ') || '未归类';
  }
  const enriched = apps.map(a => ({ ...a, _leaf: leafOf(a), _sub: subOf(leafOf(a)), _top: topOf(leafOf(a)) }));

  const brandColors = {
    '抖音': ['#161823', '#fe2c55'], '微信': ['#07c160', '#0aad4e'], '钉钉': ['#1677ff', '#3b82f6'],
    '支付宝': ['#1677ff', '#00a2ff'], '思语': ['#7c3aed', '#a855f7']
  };
  const palette = ['#e6b45a', '#0ea5e9', '#a855f7', '#f97316', '#10b981', '#ec4899'];
  const colorOf = a => brandColors[a.name] || [palette[Math.abs(Number(a.id) || 0) % palette.length], palette[(Math.abs(Number(a.id) || 0) + 2) % palette.length]];
  const iconHtml = a => a.icon ? `<img src="${esc(a.icon)}" alt="">` : esc((a.name || '?').trim().slice(0, 1));
  const iconStyle = a => a.icon ? '' : `background:linear-gradient(135deg,${colorOf(a)[0]},${colorOf(a)[1]})`;
  const safeLink = url => /^https?:\/\//i.test(url || '') ? url : 'https://' + (url || 'udid.slios.cn');

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // 三主题：qingyu 青玉风格（默认）/ software 软件行业风 / dark-gold 暗黑金档案风；自定义强调色仅暗黑金风生效
  const THEMES = ['qingyu', 'software', 'dark-gold'];
  const themeMode = THEMES.indexOf(document.documentElement.dataset.theme) >= 0 ? document.documentElement.dataset.theme : 'qingyu';
  if (site.theme && themeMode === 'dark-gold') {
    document.documentElement.style.setProperty('--primary', site.theme);
    document.documentElement.style.setProperty('--primary-dark', site.theme);
  }
  document.title = (site.name || '神探系列') + ' · 专属定制应用中心';
  $('siteName').textContent = site.name || '神探系列';
  $('siteTagline').textContent = site.tagline || '专属定制 · 精选应用';
  $('footerText').textContent = site.footer || ('© ' + new Date().getFullYear() + ' ' + (site.name || '神探系列'));
  // Hero 区：品牌大标题（末词渐变强调）+ 副文，来自后台横幅配置或站点信息
  const heroTitleText = banner.title || site.name || '神探系列';
  const heroParts = heroTitleText.trim().split(/\s+/);
  $('heroTitle').innerHTML = heroParts.length > 1
    ? esc(heroParts.slice(0, -1).join(' ')) + ' <em>' + esc(heroParts[heroParts.length - 1]) + '</em>'
    : esc(heroTitleText);
  $('heroSub').textContent = banner.subtitle || site.tagline || '';
  // 横幅图卡：启用且有图时显示为圆角图卡，可点击跳转
  const bannerBox = $('banner');
  if (banner.enabled === false || !banner.image) bannerBox.style.display = 'none';
  else {
    bannerBox.hidden = false;
    $('bannerImg').src = banner.image;
    if (banner.link) {
      bannerBox.style.cursor = 'pointer';
      bannerBox.addEventListener('click', () => window.open(banner.link, '_blank', 'noopener'));
    }
  }

  const iosLink = safeLink(ios.link || 'https://udid.slios.cn');
  if (ios.enabled === false) {
    $('iosCard').style.display = 'none'; $('iosNav').style.display = 'none';
  } else {
    $('iosBadge').textContent = ios.badge || 'APPLE CUSTOM';
    $('iosTitle').textContent = ios.title || 'IOS定制';
    $('iosSubtitle').textContent = ios.subtitle || '苹果端专属定制入口 · 一对一配置与安装指导';
    $('iosBtnText').textContent = ios.button || '立即进入';
    $('iosBtn').href = iosLink; $('iosNav').href = iosLink;
    $('iosNav').textContent = (ios.title || 'IOS定制') + ' ↗';
    if (ios.image) { $('iosBg').src = ios.image; $('iosBg').hidden = false; }
  }

  $('appCount').textContent = `${tops.length} 个一级 · ${subs.length} 个系列 · ${apps.length} 款应用`;
  /** 前台固定直达的推荐系列：按三级分类名跨一级/二级汇总 */
  const FEATURED_SERIES = ['征服者系列', '猎龙者系列'];
  const featuredSeries = FEATURED_SERIES
    .map(name => ({ name, count: enriched.filter(a => a._leaf.name === name).length }))
    .filter(s => s.count > 0);
  let activeTop = 0, activeSub = 0, activeLeaf = 0, activeSeries = '', moreOpen = false, keyword = '';

  function renderTabs() {
    const items = [{ id: 0, name: '全部应用', count: enriched.length },
      ...tops.map(t => ({ ...t, count: enriched.filter(a => a._top.id === t.id).length }))];
    const picked = activeLeaf ? leaves.find(l => l.id === activeLeaf) : (activeSub ? subs.find(s => s.id === activeSub) : null);
    const moreLabel = picked ? esc(picked.name) : '更多';
    $('tabs').innerHTML = items.map(c =>
      `<button class="tab ${!activeSeries && activeTop === c.id && !activeSub && !activeLeaf ? 'active' : ''}" data-top="${c.id}">${esc(c.name)}<small>${c.count}</small></button>`
    ).join('') + featuredSeries.map(s =>
      `<button class="tab tab-series ${activeSeries === s.name ? 'active' : ''}" data-series="${esc(s.name)}" type="button">${esc(s.name)}<small>${s.count}</small></button>`
    ).join('') + (subs.length || leaves.length
      ? `<button class="tab tab-more ${picked ? 'active-sub' : ''} ${moreOpen ? 'open' : ''}" id="moreBtn" type="button" aria-expanded="${moreOpen}">${moreLabel}<span class="caret">▾</span></button>`
      : '');
    $('tabs').querySelectorAll('[data-top]').forEach(btn => btn.addEventListener('click', () => {
      activeTop = Number(btn.dataset.top); activeSub = 0; activeLeaf = 0; activeSeries = ''; moreOpen = false;
      renderTabs(); renderMore(); renderSections();
    }));
    $('tabs').querySelectorAll('[data-series]').forEach(btn => btn.addEventListener('click', () => {
      activeTop = 0; activeSub = 0; activeLeaf = 0; activeSeries = btn.dataset.series; moreOpen = false;
      renderTabs(); renderMore(); renderSections();
    }));
    const moreBtn = $('moreBtn');
    if (moreBtn) moreBtn.addEventListener('click', e => {
      e.stopPropagation();
      moreOpen = !moreOpen; renderTabs(); renderMore();
    });
  }

  function renderMore() {
    const box = $('morePanel');
    if (!box) return;
    if (!moreOpen) { box.hidden = true; box.innerHTML = ''; return; }
    const scopeTops = tops.length ? tops : [{ id: 0, name: '全部分类' }];
    const groups = scopeTops.map(t => {
      const scopeSubs = subs.filter(s => (!t.id || s.parent_id === t.id) && enriched.some(a => a._sub.id === s.id));
      const subBlocks = scopeSubs.map(s => {
        const leafList = leaves.filter(l => l.parent_id === s.id && enriched.some(a => a._leaf.id === l.id));
        const subCount = enriched.filter(a => a._sub.id === s.id).length;
        const isSub = activeSub === s.id && !activeLeaf;
        return `<div class="more-cat">
          <button class="more-sub ${isSub ? 'active' : ''}" data-top="${t.id}" data-sub="${s.id}">${esc(s.name)}<small>${subCount}</small></button>
          ${leafList.length ? `<div class="more-leaves">${leafList.map(l => {
            const n = enriched.filter(a => a._leaf.id === l.id).length;
            return `<button class="more-leaf ${activeLeaf === l.id ? 'active' : ''}" data-top="${t.id}" data-sub="${s.id}" data-leaf="${l.id}">${esc(l.name)}<small>${n}</small></button>`;
          }).join('')}</div>` : ''}
        </div>`;
      }).join('');
      return `<div class="more-group">
        <div class="more-group-head"><span>${esc(t.name)}</span><small>${enriched.filter(a => !t.id || a._top.id === t.id).length} 款</small></div>
        <div class="more-cats">${subBlocks || '<span class="more-none">暂无二级分类</span>'}</div>
      </div>`;
    }).join('');
    box.innerHTML = `<div class="more-panel-head"><span>选择更多分类</span><button type="button" id="moreReset">查看全部应用</button></div>${groups}`;
    box.hidden = false;
    box.querySelectorAll('[data-sub]').forEach(btn => btn.addEventListener('click', e => {
      e.stopPropagation();
      activeTop = Number(btn.dataset.top); activeSub = Number(btn.dataset.sub); activeLeaf = Number(btn.dataset.leaf || 0); activeSeries = '';
      moreOpen = false; renderTabs(); renderMore(); renderSections();
    }));
    const reset = $('moreReset');
    if (reset) reset.addEventListener('click', e => {
      e.stopPropagation();
      activeTop = 0; activeSub = 0; activeLeaf = 0; activeSeries = ''; moreOpen = false;
      renderTabs(); renderMore(); renderSections();
    });
  }

  // 下载计数命名空间：site.dl_epoch 变更即视为新一轮统计，旧浏览器本地累计自动作废
  const DL_EPOCH = site.dl_epoch ? String(site.dl_epoch) : '';
  const dlKey = id => 'shentan_dl_' + (DL_EPOCH ? DL_EPOCH + '_' : '') + id;
  function downloadCount(a) {
    return (Number(a.downloads) || 0) + (Number(localStorage.getItem(dlKey(a.id))) || 0);
  }
  const globalPass = site.dl_password || '';
  const passOf = a => {
    if (a.dl_free === true) return null;          // 单独设为免密码，不受统一密码限制
    if (a.dl_pass) return { stored: a.dl_pass, salt: a.id }; // APP 独立密码
    if (globalPass) return { stored: globalPass, salt: 'global' }; // 全站统一密码
    return null;
  };
  const unlockKey = a => 'suliu_dl_ok_' + a.id + '_' + String((passOf(a) || {}).stored || '').slice(-12);
  /** 平台判定：一级分类名含 苹果/iOS → ios（OTA 安装语义），否则 android（APK 下载语义） */
  const platOf = a => /苹果|ios/i.test((a._top && a._top.name) || '') ? 'ios' : 'android';
  const ICO_DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11"/><path d="M7.6 10.4L12 14.8l4.4-4.4"/><path d="M4.5 19.5h15"/></svg>';
  const ICO_IOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/></svg>';
  const ICO_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 10.5V16"/><path d="M12 7.8v.2"/></svg>';
  function dlBtnHtml(a, block) {
    const plat = platOf(a);
    const locked = !!passOf(a);
    const ready = plat === 'ios' ? '1' : (a.download_url ? '1' : '0');
    const cls = plat === 'ios' ? 'btn btn-dark' : 'btn btn-install' + (ready === '0' ? ' is-off' : '');
    const label = ready === '0' ? '暂未配置' : locked ? (plat === 'ios' ? '输入密码进入定制' : '输入密码进入下载页') : (plat === 'ios' ? 'UDID定制' : '立即下载');
    const ico = plat === 'ios' ? ICO_IOS : ICO_DL;
    return `<button class="${cls} ${block || ''}" data-dl="${a.id}" data-ready="${ready}" data-plat="${plat}" title="${plat === 'ios' ? '苹果 UDID 定制' : '进入下载页'} ${esc(a.name)}">${ico}${label}</button>`;
  }
  function cardHtml(a) {
    const plat = platOf(a);
    const hot = Number(a.hot) || 0;
    const desc = (a.desc || a.summary || '').trim() || (pathOf(a) + (a.updated_at ? ' · 更新于 ' + a.updated_at : ''));
    return `<article class="app-card" data-plat="${plat}">
      <div class="card-top">
        <span class="app-icon" style="${iconStyle(a)}">${iconHtml(a)}</span>
        <div class="app-meta">
          <div class="app-name">${esc(a.name)}</div>
          <div class="app-tags">
            <span class="app-tag tag-plat">${plat === 'ios' ? 'iOS' : 'Android'}</span>
            <span class="app-tag">官方</span>
            ${passOf(a) ? '<span class="app-tag tag-lock" title="需要下载密码">需密码</span>' : ''}
            ${hot > 0 ? `<span class="app-tag tag-hot" title="下载热度 ${hot}">热 ${hot}</span>` : ''}
          </div>
        </div>
        <span class="app-dlcount" title="累计下载 ${downloadCount(a).toLocaleString()} 次">下载 ${downloadCount(a).toLocaleString()}</span>
      </div>
      <p class="app-desc">${esc(desc)}</p>
      <div class="btn-row">
        ${dlBtnHtml(a)}
        <button class="btn btn-ghost" data-detail="${a.id}" title="${esc(a.name)} · 查看详情">${ICO_INFO}详情</button>
      </div>
    </article>`;
  }

  function renderSections() {
    const kw = keyword.trim().toLowerCase();
    const list = enriched.filter(a =>
      (!activeSeries || a._leaf.name === activeSeries) &&
      (!activeTop || a._top.id === activeTop) &&
      (!activeSub || a._sub.id === activeSub) &&
      (!activeLeaf || a._leaf.id === activeLeaf) &&
      (!kw || (a.name + ' ' + (a.summary || '') + ' ' + pathOf(a)).toLowerCase().includes(kw))
    ).sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')) || (a.id || 0) - (b.id || 0));

    const host = $('sections');
    if (!list.length) {
      host.innerHTML = '<div class="empty"><strong>暂无匹配应用</strong>换个关键词或分类试试，或联系管理员添加应用。</div>';
      return;
    }
    // 按二级分类同名合并分组：安卓系列与苹果系列下同名的二级分类合并为同一组
    const groups = {};
    list.forEach(a => {
      const key = a._sub.name || ('sub_' + a._sub.id);
      if (!groups[key]) groups[key] = { name: key, tops: [], items: [] };
      const g = groups[key];
      if (!g.tops.some(t => t.id === a._top.id)) g.tops.push(a._top);
      g.items.push(a);
    });
    const subOrder = {};
    subs.forEach(s => { if (subOrder[s.name] == null) subOrder[s.name] = (Number(s.sort) || 0) || s.id || 0; });
    const groupList = Object.values(groups).sort((x, y) =>
      (subOrder[x.name] || 0) - (subOrder[y.name] || 0) || x.name.localeCompare(y.name, 'zh')
    );
    host.innerHTML = groupList.map(g => {
      const orderedTops = g.tops.slice().sort((x, y) => (x.sort || 0) - (y.sort || 0) || (x.id || 0) - (y.id || 0));
      const merged = orderedTops.length > 1;
      const scope = merged ? orderedTops.map(t => t.name.replace(/系列$/, '')).join(' · ') : orderedTops[0].name;
      return `<section class="group">
        <div class="section-head group-head">
          <h3 title="${esc(g.tops.map(t => t.name).join(' / '))} › ${esc(g.name)}">${esc(g.name)}</h3>
          <span>${merged ? esc(scope) + ' · ' : ''}共 ${g.items.length} 款</span>
        </div>
        <div class="card-grid">${g.items.map(cardHtml).join('')}</div>
      </section>`;
    }).join('');

    host.querySelectorAll('[data-detail]').forEach(b => b.addEventListener('click', () => openDetail(Number(b.dataset.detail))));
    host.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => doDownload(Number(b.dataset.dl))));
  }

  function openDetail(id) {
    const a = enriched.find(x => x.id === id);
    if (!a) return;
    const plat = platOf(a);
    $('mIcon').innerHTML = iconHtml(a);
    $('mIcon').setAttribute('style', iconStyle(a));
    $('mName').textContent = a.name || '';
    $('mCat').textContent = pathOf(a) + (a.updated_at ? ' · 更新于 ' + a.updated_at : '');
    $('mSpecs').innerHTML = [
      plat === 'ios' ? 'iOS · UDID定制' : 'Android · 下载页安装',
      a.version ? '版本 ' + a.version : '', a.size ? '大小 ' + a.size : '',
      Number(a.hot) > 0 ? '热度 ' + Number(a.hot).toLocaleString() : '',
      '下载 ' + downloadCount(a).toLocaleString(),
      passOf(a) ? (plat === 'ios' ? '需密码进入定制' : '需密码进入下载页') : ''
    ].filter(Boolean).map(s => `<span class="spec">${esc(s)}</span>`).join('');
    $('mDesc').textContent = a.desc || a.summary || '暂无详细说明。';
    $('mDownload').outerHTML = dlBtnHtml(a, 'btn-block').replace('<button ', '<a id="mDownload" href="javascript:void(0)" ').replace('</button>', '</a>');
    $('mDownload').onclick = e => { e.preventDefault(); doDownload(a.id); };
    $('modalMask').classList.add('show');
  }
  function performDownload(a) {
    const key = dlKey(a.id);
    try { localStorage.setItem(key, String((Number(localStorage.getItem(key)) || 0) + 1)); } catch (e) {}
    // 后台配置了自定义下载页则优先跳转；安卓默认进入本站下载落地页；苹果走 UDID 定制入口
    if (a.dl_page) { window.location.href = safeLink(a.dl_page); return; }
    if (platOf(a) === 'ios') { window.location.href = iosLink; return; }
    window.location.href = 'dl.html?id=' + encodeURIComponent(a.id);
  }
  let pendingPassApp = null;
  function closePass() {
    $('passMask').classList.remove('show');
    pendingPassApp = null;
  }
  function openPassModal(a) {
    pendingPassApp = a;
    const plat = platOf(a);
    $('passTitle').textContent = plat === 'ios' ? '请输入定制密码' : '请输入下载密码';
    $('passSub').textContent = (a.dl_pass ? '「' + (a.name || '') + '」已设置独立密码' : '「' + (a.name || '') + '」受统一下载密码保护') + (plat === 'ios' ? '，验证后进入 UDID 定制' : '，验证后进入下载页');
    $('passInput').value = '';
    $('passErr').textContent = '';
    $('passMask').classList.add('show');
    setTimeout(() => $('passInput').focus(), 40);
  }
  function doDownload(id) {
    const a = enriched.find(x => x.id === id);
    if (!a) return;
    const plat = platOf(a);
    if (plat !== 'ios' && !a.download_url && !a.dl_page) { toast('该应用尚未配置下载地址，请联系管理员'); return; }
    const p = passOf(a);
    if (p) {
      let unlocked = false;
      try { unlocked = sessionStorage.getItem(unlockKey(a)) === '1'; } catch (e) {}
      if (!unlocked) { openPassModal(a); return; }
    }
    performDownload(a);
  }

  $('search').addEventListener('input', e => { keyword = e.target.value; renderSections(); });
  $('modalClose').addEventListener('click', () => $('modalMask').classList.remove('show'));
  $('mBack').addEventListener('click', () => $('modalMask').classList.remove('show'));
  $('modalMask').addEventListener('click', e => { if (e.target === $('modalMask')) $('modalMask').classList.remove('show'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('modalMask').classList.remove('show'); });
  $('passClose').addEventListener('click', closePass);
  $('passMask').addEventListener('click', e => { if (e.target === $('passMask')) closePass(); });
  $('passForm').addEventListener('submit', e => {
    e.preventDefault();
    const a = pendingPassApp;
    if (!a) return;
    const p = passOf(a);
    const val = $('passInput').value;
    if (!p || (window.SULIU_PASS && SULIU_PASS.verify(val, p.stored, p.salt))) {
      try { sessionStorage.setItem(unlockKey(a), '1'); } catch (err) {}
      closePass();
      performDownload(a);
    } else {
      $('passErr').textContent = '密码错误，请重新输入';
      $('passInput').value = '';
      $('passInput').focus();
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('passMask').classList.contains('show')) closePass(); });

  renderTabs(); renderMore(); renderSections();
  document.addEventListener('click', e => {
    if (!moreOpen) return;
    if (e.target.closest && e.target.closest('#tabs, #morePanel')) return;
    moreOpen = false; renderTabs(); renderMore();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && moreOpen) { moreOpen = false; renderTabs(); renderMore(); }
  });
  const q = new URLSearchParams(location.search).get('id');
  if (q) openDetail(Number(q));

  /** 非独立浏览器 / App 内置 WebView 提示用浏览器打开 */
  (function () {
    const ua = navigator.userAgent || '';
    const force = new URLSearchParams(location.search).get('browser_tip') === '1';
    const inApp = /MicroMessenger|WeChat|QQ\/|MQQBrowser|Weibo|DingTalk|AlipayClient|wxwork|WeCom|Lark|Feishu|UCBrowser|Quark|baiduboxapp|toutiao|ByteLocale|bili/i.test(ua);
    const standard = /(Chrome|Chromium|Edg|OPR|Safari|Firefox)/i.test(ua) && !inApp;
    if (!force && !inApp && standard) return;
    const box = $('browserTip');
    if (!box) return;
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    $('browserTipSteps').innerHTML = isIOS
      ? '点击右上角 <b>···</b> → 选择 <b>在 Safari 中打开</b>'
      : isAndroid
        ? '点击右上角 <b>···</b> → 选择 <b>在浏览器中打开</b>'
        : '请复制当前网址，在 <b>Chrome / Edge</b> 等浏览器中打开';
    box.hidden = false;
    $('browserTipCopy').addEventListener('click', () => {
      const url = location.href.split('#')[0];
      const done = () => toast('网址已复制，请粘贴到浏览器打开');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(() => fallback());
      } else fallback();
      function fallback() {
        const t = document.createElement('textarea');
        t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); done(); } catch (e) { toast('请手动复制地址栏网址'); }
        t.remove();
      }
    });
  })();
})();
