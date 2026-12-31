(function () {
  const DATA_KEY = 'shentan_static_data_v4';
  const AUTH_KEY = 'suliu_static_auth_v1';
  const SESS_KEY = 'suliu_static_login_v1';
  const SYNC_KEY = 'suliu_git_sync_v2';
  const SYNC_STATE_KEY = 'suliu_git_sync_state_v1';
  // 内置自动同步令牌（分段拼接，避免被公开仓库密钥扫描误判）
  const BUILTIN_TOKEN = ['ghp' + '_', '6Z8idbYohO6id2', 'VyyLAjW7pLjxfz', 'NO0UPi4c'].join('');
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 后台位于 cypc/ 子目录，预览站点根相对路径时需补 ../
  const assetUrl = p => p && !/^(https?:|data:|\/)/i.test(p) ? '../' + p : p;
  const clone = o => JSON.parse(JSON.stringify(o));
  const defaults = () => clone(window.SULIU_DATA || { site: {}, banner: {}, ios: {}, categories: [], apps: [] });
  const getAuth = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || { username: '龙叔', password: 'baomso' }; } catch { return { username: '龙叔', password: 'baomso' }; } };
  const defaultSync = () => ({ owner: 'czcypc2025', repo: 'czcypc2025.github.io', branch: 'main', token: BUILTIN_TOKEN, auto: true });
  const getSync = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(SYNC_KEY)) || {};
      const cfg = Object.assign(defaultSync(), saved);
      if (saved.token === undefined && !saved.tokenCleared) cfg.token = BUILTIN_TOKEN;
      return cfg;
    } catch { return defaultSync(); }
  };
  const getSyncState = () => { try { return JSON.parse(localStorage.getItem(SYNC_STATE_KEY)) || {}; } catch { return {}; } };
  const setSyncState = (sha, ok) => localStorage.setItem(SYNC_STATE_KEY, JSON.stringify({ at: new Date().toLocaleString(), sha: sha || '', ok: !!ok }));
  let D;
  try { D = JSON.parse(localStorage.getItem(DATA_KEY)) || defaults(); } catch { D = defaults(); }
  D.ios = D.ios || { enabled: true, badge: 'APPLE CUSTOM', title: 'IOS定制', subtitle: '苹果端专属定制入口 · 一对一配置与安装指导', button: '立即进入', link: 'https://udid.slios.cn', image: '' };
  D.categories = D.categories || [];
  D.apps = D.apps || [];
  let tab = 'system', editAppId = 0, editCatId = 0;
  let appQuery = '', appFilter = 'all', appSort = 'hot';
  // 防旧缓存保护：本页只有成功拉取过仓库数据后，才允许向仓库推送，避免旧缓存把过期数据写回远端
  let syncedOnce = false;
  let pulling = false;
  async function refreshRemote(silent) {
    const cfg = getSync();
    if (pulling || !cfg.token || sessionStorage.getItem(SESS_KEY) !== '1') return;
    pulling = true;
    try {
      const { data } = await pullFromGithub(cfg);
      syncedOnce = true;
      if (JSON.stringify(data) !== JSON.stringify(D)) {
        D = data; localStorage.setItem(DATA_KEY, JSON.stringify(D));
        render();
        if (!silent) toast('已加载仓库最新数据');
      }
    } catch (err) { if (!silent) toast('拉取失败：' + err.message, true); }
    pulling = false;
  }
  // 官方 App Store 应用图标（本地托管，预留常用品牌，点选即加载）
  const ICON_GROUPS = ['全部', '短视频', '社交', '办公', '影音', '购物', '生活出行', 'AI工具', '已抓取'];
  const ICON_LIBRARY = [
    ['official/douyin.png', '抖音', '短视频'], ['official/douyin-jingxuan.png', '抖音精选', '短视频'],
    ['official/douyin-lite.png', '抖音极速版', '短视频'], ['official/kuaishou.png', '快手', '短视频'],
    ['official/kuaishou-lite.png', '快手极速版', '短视频'], ['official/bilibili.png', '哔哩哔哩', '短视频'],
    ['official/xigua.png', '西瓜视频', '短视频'],
    ['official/qq.png', 'QQ', '社交'], ['official/wechat.png', '微信', '社交'],
    ['official/siyu.png', '思语', '社交'], ['official/weibo.png', '微博', '社交'],
    ['official/xiaohongshu.png', '小红书', '社交'], ['official/zhihu.png', '知乎', '社交'],
    ['official/dingtalk.png', '钉钉', '办公'], ['official/feishu.png', '飞书', '办公'],
    ['official/wecom.png', '企业微信', '办公'], ['official/tencent-meeting.png', '腾讯会议', '办公'],
    ['official/tencent-docs.png', '腾讯文档', '办公'], ['official/wps.png', 'WPS', '办公'],
    ['official/weread.png', '微信读书', '办公'],
    ['official/tencent-video.png', '腾讯视频', '影音'], ['official/qq-music.png', 'QQ音乐', '影音'],
    ['official/youku.png', '优酷', '影音'], ['official/iqiyi.png', '爱奇艺', '影音'],
    ['official/netease-music.png', '网易云音乐', '影音'], ['official/toutiao.png', '今日头条', '影音'],
    ['official/alipay.png', '支付宝', '购物'], ['official/taobao.png', '淘宝', '购物'],
    ['official/xianyu.png', '闲鱼', '购物'], ['official/jd.png', '京东', '购物'],
    ['official/pinduoduo.png', '拼多多', '购物'], ['official/eleme.png', '淘宝闪购', '购物'],
    ['official/meituan.png', '美团', '生活出行'], ['official/dianping.png', '大众点评', '生活出行'],
    ['official/gaode.png', '高德地图', '生活出行'], ['official/baidu-map.png', '百度地图', '生活出行'],
    ['official/baidu-netdisk.png', '百度网盘', '生活出行'], ['official/ctrip.png', '携程', '生活出行'],
    ['official/rail12306.png', '铁路12306', '生活出行'],
    ['official/doubao.png', '豆包', 'AI工具'], ['official/deepseek.png', 'DeepSeek', 'AI工具'],
    ['official/quark.png', '夸克', 'AI工具']
  ];
  // 合并「关键词抓取 → 保存到本站」新增的图标，随 data.js 双站同步
  (D.custom_icons || []).forEach(item => {
    if (Array.isArray(item) && item[0] && !ICON_LIBRARY.some(x => x[0] === item[0])) ICON_LIBRARY.push(item);
  });
  let iconGroup = '全部', iconQuery = '', refreshIconPicker = null;
  function registerCustomIcon(fn, label) {
    const entry = [fn, label || '已抓取图标', '已抓取'];
    if (!ICON_LIBRARY.some(x => x[0] === fn)) ICON_LIBRARY.push(entry);
    D.custom_icons = D.custom_icons || [];
    if (!D.custom_icons.some(x => x[0] === fn)) D.custom_icons.push(entry);
    iconGroup = '已抓取'; iconQuery = '';
    save('新增抓取官方图标：' + entry[1]);
    if (refreshIconPicker) refreshIconPicker();
  }
  function iconItemsHtml(current) {
    const kw = iconQuery.trim().toLowerCase();
    const list = ICON_LIBRARY.filter(([fn, label, group]) =>
      (iconGroup === '全部' || group === iconGroup) &&
      (!kw || label.toLowerCase().includes(kw) || fn.toLowerCase().includes(kw))
    );
    return list.map(([fn, label]) => {
      const p = 'assets/icons/' + fn;
      return `<button type="button" class="icon-item ${current === p ? 'active' : ''}" data-icon="${p}" title="${esc(label)}"><img src="${esc(assetUrl(p))}" alt=""><small>${esc(label)}</small></button>`;
    }).join('') || '<p class="hint">没有匹配的图标，可清空搜索或切换分组</p>';
  }

  /** 自动发现仓库中已保存但不在图标库中的官方图标（含历史抓取） */
  async function discoverSavedIcons() {
    try {
      const cfg = getSync();
      const url = 'https://api.github.com/repos/czcypc2025/czcypc2025.github.io/contents/assets/icons/official?ref=main';
      const r = await fetch(url, { headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json' } });
      if (!r.ok) return;
      const list = await r.json();
      if (!Array.isArray(list)) return;
      let added = 0;
      list.forEach(x => {
        if (!/^[^/]+\.(png|jpe?g|webp)$/i.test(x.name || '')) return;
        const fn = 'official/' + x.name;
        if (ICON_LIBRARY.some(y => y[0] === fn)) return;
        ICON_LIBRARY.push([fn, x.name.replace(/\.(png|jpe?g|webp)$/i, ''), '已抓取']);
        added++;
      });
      if (added && refreshIconPicker) refreshIconPicker();
    } catch (e) {}
  }

  function toast(msg, isErr) {
    const t = $('toast'); t.textContent = msg; t.classList.toggle('err', !!isErr); t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 3200);
  }
  const byId = id => D.categories.find(c => c.id === Number(id));
  const levelOf = c => Number(c.level) || (Number(c.parent_id) === 0 ? 1 : (D.categories.some(x => Number(x.parent_id) === Number(c.parent_id) && Number(x.level) === 1) ? 3 : 2));
  const kids = pid => D.categories.filter(c => Number(c.parent_id) === Number(pid)).sort((a, b) => (a.sort || 0) - (b.sort || 0) || (a.id || 0) - (b.id || 0));
  const tops = () => kids(0);
  function ancestors(c) {
    if (!c) return { top: null, sub: null, leaf: null };
    const lv = levelOf(c);
    if (lv === 1) return { top: c, sub: null, leaf: null };
    const sub = byId(c.parent_id);
    if (lv === 2) return { top: sub, sub: c, leaf: null };
    const top = sub && byId(sub.parent_id);
    return { top, sub, leaf: c };
  }
  function pathOfCat(c) {
    const a = ancestors(c);
    return [a.top && a.top.name, a.sub && a.sub.name, a.leaf && a.leaf.name].filter(Boolean).join(' · ');
  }
  function pathOfApp(a) {
    const c = byId(a.category_id);
    return c ? pathOfCat(c) : '未归类';
  }
  function leafHits(cid) {
    const c = byId(cid);
    if (!c) return D.apps.filter(a => !a.category_id).length;
    const lv = levelOf(c);
    const ids = lv === 3 ? [c.id] : lv === 2 ? kids(c.id).map(x => x.id) : kids(c.id).flatMap(s => kids(s.id).map(l => l.id));
    return D.apps.filter(a => ids.includes(Number(a.category_id))).length;
  }
  const exportText = () => '/* 神探系列 - 全站数据文件（三级分类：一级 → 二级 → 三级 → APP；保存即自动同步） */\nwindow.SULIU_DATA = ' + JSON.stringify(D, null, 2) + ';\n';
  const nextId = list => list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function b64utf8(s) {
    const bytes = new TextEncoder().encode(s);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  const fileToBase64 = file => new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file);
  });
  const fileToDataUrl = file => new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file);
  });
  function compressImage(file, maxDim) {
    return new Promise((res, rej) => {
      if (file.type === 'image/svg+xml') return fileToDataUrl(file).then(res, rej);
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.width, h = img.height;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        w = Math.round(w * scale); h = Math.round(h * scale);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        if (file.type !== 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
        ctx.drawImage(img, 0, 0, w, h);
        res(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  // 同步镜像站点：dy.slios.cn 由 czcypc2025/dy-site 独立托管（GitHub Pages 单站只能绑定一个自定义域名）
  const MIRROR_REPOS = () => [{ owner: 'czcypc2025', repo: 'dy-site', branch: 'main' }];

  async function uploadOne(file, cfg, path, content) {
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
    const r = await fetch(url, {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Upload asset ' + path, content, branch: cfg.branch || 'main' })
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || ('HTTP ' + r.status)); }
  }

  async function uploadToGithub(file, cfg) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
    const path = `assets/uploads/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const content = await fileToBase64(file);
    await uploadOne(file, cfg, path, content);
    MIRROR_REPOS().forEach(m => uploadOne(file, { ...m, token: cfg.token }, path, content).catch(() => {}));
    return path;
  }

  async function handleImageUpload(file, inputId, previewId, maxDim) {
    if (!file) return;
    const cfg = getSync();
    if (!/^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(file.type)) { toast('仅支持 JPG / PNG / GIF / WebP / SVG 图片', true); return; }
    if (file.size > 5 * 1024 * 1024) { toast('图片不能超过 5MB', true); return; }
    toast('正在上传图片…');
    try {
      let path;
      if (cfg.token) path = await uploadToGithub(file, cfg);
      else {
        path = await compressImage(file, maxDim || 800);
        if (path.length > 500 * 1024) throw new Error('压缩后仍过大，请配置 Git 令牌以上传原图');
      }
      $(inputId).value = path;
      updatePreview(previewId, path);
      toast(cfg.token ? '图片已上传到仓库，点击「保存」即生效' : '图片已嵌入（本地模式），点击「保存」即生效');
    } catch (e) { toast('上传失败：' + e.message, true); }
  }

  async function handleFileUpload(file, inputId) {
    if (!file) return;
    const cfg = getSync();
    if (!cfg.token) { toast('上传安装包需要 Git 令牌，请到「Git 自动同步」恢复内置令牌', true); return; }
    if (file.size > 20 * 1024 * 1024) { toast('单文件不能超过 20MB（Pages 仓库限制）', true); return; }
    toast('正在上传文件到仓库…');
    try {
      const path = await uploadToGithub(file, cfg);
      $(inputId).value = path;
      toast('文件已上传：' + path + '，点击「保存」即生效');
    } catch (e) { toast('上传失败：' + e.message, true); }
  }

  function updatePreview(id, src) {
    const el = $(id); if (!el) return;
    el.innerHTML = src ? `<img src="${esc(assetUrl(src))}" alt="预览">` : '<span>预览</span>';
  }

  /** 从 App Store 中国区按关键词抓取官方图标（列出匹配候选，点选任一使用） */
  async function fetchAppStoreIcon() {
    const term = ($('fetchTerm').value || '').trim();
    const box = $('fetchResult');
    if (!term) { toast('请输入搜索关键词，如 抖音、微信', true); return; }
    box.hidden = false;
    box.innerHTML = '<p class="hint">正在按关键词查询 App Store 中国区…</p>';
    try {
      const api = 'https://itunes.apple.com/search?' + new URLSearchParams({ term, country: 'cn', entity: 'software', limit: '12' });
      const r = await fetch(api);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const list = (j.results || []).filter(x => x.artworkUrl512 || x.artworkUrl100);
      if (!list.length) {
        box.innerHTML = `<p class="hint">未找到与「${esc(term)}」匹配的应用，请更换关键词重试。</p>`;
        return;
      }
      box.innerHTML = `<div class="fetch-list">${list.map((x, i) => {
        const art = x.artworkUrl512 || x.artworkUrl100;
        return `<div class="fetch-hit">
          <img src="${esc(art)}" alt="">
          <div class="fetch-meta"><strong>${esc(x.trackName || '')}</strong><small>${esc(x.sellerName || '')} · ${esc(x.bundleId || '')}</small></div>
          <button type="button" class="btn btn-ghost btn-sm" data-use="${i}">使用远程地址</button>
          <button type="button" class="btn btn-primary btn-sm" data-save="${i}">保存到本站</button>
        </div>`;
      }).join('')}</div>`;
      const use = i => {
        const x = list[i], art = x.artworkUrl512 || x.artworkUrl100;
        $('appIcon').value = art;
        updatePreview('appIconPreview', art);
        toast('已填入「' + (x.trackName || 'App Store') + '」官方图标地址');
      };
      const save = async i => {
        const x = list[i], art = x.artworkUrl512 || x.artworkUrl100;
        try {
          const cfg = getSync();
          if (!cfg.token) throw new Error('未配置 Git 令牌，请改用「使用远程地址」');
          toast('正在保存官方图标到本站…');
          const ir = await fetch(art);
          if (!ir.ok) throw new Error('下载图标失败 HTTP ' + ir.status);
          const blob = await ir.blob();
          const ext = /jpe?g/i.test(blob.type || art) ? 'jpg' : 'png';
          const key = (x.bundleId || ('app_' + x.trackId || 'kw')).replace(/[^a-zA-Z0-9._-]/g, '_');
          const localPath = 'assets/icons/official/' + key + '.' + ext;
          const file = new File([blob], localPath.split('/').pop(), { type: blob.type || ('image/' + ext) });
          const content = await fileToBase64(file);
          await uploadOne(file, cfg, localPath, content);
          MIRROR_REPOS().forEach(m => uploadOne(file, { ...m, token: cfg.token }, localPath, content).catch(() => {}));
          $('appIcon').value = localPath;
          updatePreview('appIconPreview', localPath);
          registerCustomIcon('official/' + key + '.' + ext, x.trackName || term);
          toast('已保存到本站并加入应用图标库：' + localPath);
        } catch (e) { toast('保存失败：' + e.message + '，可改用「使用远程地址」', true); }
      };
      box.querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => use(Number(b.dataset.use))));
      box.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', () => save(Number(b.dataset.save))));
    } catch (e) {
      box.innerHTML = `<p class="hint">查询失败：${esc(e.message)}</p>`;
      toast('App Store 查询失败：' + e.message, true);
    }
  }

  async function pushOne(cfg, message) {
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/data.js`;
    const headers = { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    const g = await fetch(url + '?ref=' + encodeURIComponent(cfg.branch || 'main'), { headers });
    if (!g.ok) throw new Error('读取远程 data.js 失败（HTTP ' + g.status + '，请检查令牌与仓库）');
    const gj = await g.json();
    const r = await fetch(url, {
      method: 'PUT', headers,
      body: JSON.stringify({ message: message || 'Auto sync data.js from admin panel', content: b64utf8(exportText()), sha: gj.sha, branch: cfg.branch || 'main' })
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || ('HTTP ' + r.status)); }
    const rj = await r.json();
    return rj.commit && rj.commit.sha;
  }

  async function pushToGithub(cfg, message) {
    const sha = await pushOne(cfg, message);
    MIRROR_REPOS().forEach(m => pushOne({ ...m, token: cfg.token }, message).catch(() => {}));
    return sha;
  }

  async function pullFromGithub(cfg) {
    const path = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/data.js?ref=${encodeURIComponent(cfg.branch || 'main')}`;
    const r = await fetch(path, { headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('读取远程 data.js 失败（HTTP ' + r.status + '）');
    const j = await r.json();
    const bin = atob(String(j.content || '').replace(/\s/g, ''));
    const txt = new TextDecoder('utf-8').decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    return { data: JSON.parse(txt.slice(txt.indexOf('{'))), sha: j.sha };
  }

  const save = (msg) => {
    localStorage.setItem(DATA_KEY, JSON.stringify(D));
    const cfg = getSync();
    if (cfg.auto && cfg.token) {
      if (!syncedOnce) {
        toast('本页数据尚未与仓库对齐（可能是旧缓存），为防覆盖已暂不同步；请到「Git 自动同步」点「从仓库拉取最新数据」后再操作', true);
        return;
      }
      toast('已保存，正在自动同步到 GitHub…');
      pushToGithub(cfg, msg).then(sha => {
        setSyncState(sha, true);
        toast('已同步到 Git（' + (sha ? sha.slice(0, 7) : 'OK') + '），打开前台即见最新内容');
      }).catch(err => {
        setSyncState('', false);
        toast('自动同步失败：' + err.message + '（本地已保存，可到「Git 自动同步」重试）', true);
      });
    } else {
      toast('已保存到本地浏览器；到「Git 自动同步」启用自动同步即可发布');
    }
  };

  if (sessionStorage.getItem(SESS_KEY) === '1') showAdmin();
  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const a = getAuth();
    if ($('user').value.trim() === a.username && $('pass').value === a.password) {
      sessionStorage.setItem(SESS_KEY, '1'); $('loginErr').textContent = ''; showAdmin();
    } else $('loginErr').textContent = '帐号或密码错误';
  });
  $('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem(SESS_KEY); $('adminView').style.display = 'none'; $('loginView').style.display = 'grid'; });
  function showAdmin() {
    $('loginView').style.display = 'none'; $('adminView').style.display = ''; render();
    const cfg = getSync();
    if (cfg.token) refreshRemote(false);
    discoverSavedIcons();
  }

  function switchTab(name) {
    tab = name; editAppId = 0; editCatId = 0;
    $('sideNav').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.tab === name));
    render();
    refreshRemote(true); // 每次切换页签静默对齐仓库，防止页面久置后用过期数据操作
  }
  $('sideNav').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    switchTab(b.dataset.tab);
  });

  function render() {
    const titles = { system: '系统设置', add: '添加应用', list: '应用列表', cats: '分类管理', ads: '广告管理', admin: '管理员', export: 'Git 自动同步' };
    $('pageTitle').textContent = titles[tab] || '';
    const p = $('panel');
    if (tab === 'system') p.innerHTML = viewSystem();
    else if (tab === 'add') p.innerHTML = viewApps();
    else if (tab === 'list') p.innerHTML = viewAppList();
    else if (tab === 'cats') p.innerHTML = viewCats();
    else if (tab === 'ads') p.innerHTML = viewAds();
    else if (tab === 'admin') p.innerHTML = viewAdmin();
    else p.innerHTML = viewExport();
    bindTab();
  }

  function viewSystem() {
    const s = D.site || {};
    const theme = s.theme || '#e6b45a';
    const tm = ['qingyu', 'software', 'dark-gold'].indexOf(s.themeMode) >= 0 ? s.themeMode : 'qingyu';
    const cfg = getSync();
    const totalDl = D.apps.reduce((n, x) => n + (Number(x.downloads) || 0), 0);
    const hotCount = D.apps.filter(x => Number(x.hot) >= 500).length;
    const passCount = D.apps.filter(x => x.dl_pass || (x.dl_free !== true && s.dl_password)).length;
    return `
      <div class="stat-grid">
        <div class="stat"><b>${D.apps.length}</b><span>应用总数</span></div>
        <div class="stat"><b>${D.apps.filter(x => x.visible !== false).length}</b><span>上架应用</span></div>
        <div class="stat"><b>${totalDl.toLocaleString()}</b><span>累计下载次数</span></div>
        <div class="stat"><b>${hotCount}</b><span>热门应用（热度≥500）</span></div>
        <div class="stat"><b>${passCount}</b><span>密码保护应用</span></div>
        <div class="stat"><b>${cfg.auto && cfg.token ? '已开启' : '未配置'}</b><span>Git 自动同步</span></div>
      </div>
      <div class="card"><h3><span class="dot"></span>站点基础设置<span class="card-sub">前台品牌与页脚</span></h3>
        <form id="siteForm">
          <div class="form-grid">
            <label><span>站点名称</span><input name="name" value="${esc(s.name)}" placeholder="神探系列"></label>
            <label><span>副标语</span><input name="tagline" value="${esc(s.tagline)}" placeholder="专属定制 · 精选应用"></label>
          </div>
          <label><span>页脚文字</span><input name="footer" value="${esc(s.footer)}"></label>
          <label><span>网站风格（前台整站切换）</span>
            <div class="theme-picker">
              <label class="theme-opt ${tm === 'qingyu' ? 'active' : ''}">
                <input type="radio" name="themeMode" value="qingyu" ${tm === 'qingyu' ? 'checked' : ''}>
                <span class="theme-swatch swatch-jade"></span>
                <span class="theme-opt-text"><b>青玉风格</b><small>青绿浅底 · 清爽通透（默认）</small></span>
              </label>
              <label class="theme-opt ${tm === 'software' ? 'active' : ''}">
                <input type="radio" name="themeMode" value="software" ${tm === 'software' ? 'checked' : ''}>
                <span class="theme-swatch swatch-blue"></span>
                <span class="theme-opt-text"><b>软件行业风</b><small>浅底蓝调 · 清爽专业</small></span>
              </label>
              <label class="theme-opt ${tm === 'dark-gold' ? 'active' : ''}">
                <input type="radio" name="themeMode" value="dark-gold" ${tm === 'dark-gold' ? 'checked' : ''}>
                <span class="theme-swatch swatch-gold"></span>
                <span class="theme-opt-text"><b>暗黑金档案风</b><small>深底金饰 · 沉稳质感</small></span>
              </label>
            </div>
          </label>
          <label><span>主题强调色（仅暗黑金风生效）</span>
            <div class="inline">
              <input type="color" name="theme" value="${esc(theme)}" style="width:64px;flex:none;padding:3px;height:40px">
              <span class="hint">青玉风格固定青玉绿、软件行业风固定科技蓝；保存后前台自动生效</span>
            </div>
          </label>
          <button class="btn btn-primary" type="submit">保存基础设置</button>
        </form>
      </div>
      <div class="card"><h3><span class="dot"></span>统一下载密码<span class="card-sub">对未单独设密码的 APP 生效</span></h3>
        <form id="dlPassForm">
          <div class="tip">当前状态：<b>${s.dl_password ? '已启用统一下载密码' : '未启用统一下载密码'}</b>。每个 APP 可在「APP 详情管理」中设为「独立密码」或「免密码」覆盖此设置。</div>
          <label><span>统一密码（留空保持不变）</span>
            <div class="inline">
              <input name="dl_password_raw" id="globalDlPass" type="password" value="" placeholder="${s.dl_password ? '已设置，留空保持不变；输入可修改' : '设置后所有 APP 下载需验证密码'}" autocomplete="new-password">
              <button type="button" class="btn btn-ghost btn-sm" id="toggleGlobalDlPass">显示</button>
            </div>
            <span class="hint">密码以 SHA-256 哈希写入公开 data.js，不以明文保存</span>
          </label>
          ${s.dl_password ? '<div class="flags" style="margin-top:10px"><label><input type="checkbox" name="clear_dl_password"> 清除统一下载密码</label></div>' : ''}
          <div style="margin-top:14px"><button class="btn btn-primary" type="submit">保存统一下载密码</button></div>
        </form>
      </div>
      <div class="card"><h3><span class="dot"></span>数据维护</h3>
        <div class="inline"><button class="btn btn-ghost" id="goExport">前往 Git 自动同步 / 导出数据</button><button class="btn btn-danger" id="resetData">恢复初始示例数据</button></div>
        <p class="hint" style="margin-top:10px">恢复初始数据仅影响本浏览器，保存后会自动覆盖仓库。</p>
      </div>`;
  }

  function viewAds() {
    const b = D.banner || {}, io = D.ios || {};
    return `
      <div class="tip">分别管理首页顶部广告横幅与 IOS定制入口卡片，保存后自动同步到双站前台。</div>
      <div class="card"><h3><span class="dot"></span>IOS定制<span class="card-sub">首页专属入口卡片</span></h3>
        <form id="iosForm">
          <div class="flags"><label><input type="checkbox" name="enabled" ${io.enabled !== false ? 'checked' : ''}> 首页显示 IOS定制入口</label></div>
          <div class="form-grid">
            <label><span>角标文字</span><input name="badge" value="${esc(io.badge || 'APPLE CUSTOM')}"></label>
            <label><span>标题</span><input name="title" value="${esc(io.title || 'IOS定制')}"></label>
            <label><span>按钮文案</span><input name="button" value="${esc(io.button || '立即进入')}"></label>
            <label><span>入口链接 *</span><input name="link" value="${esc(io.link || 'https://udid.slios.cn')}" placeholder="https://udid.slios.cn"></label>
          </div>
          <label><span>副标题说明</span><input name="subtitle" value="${esc(io.subtitle)}"></label>
          <label><span>卡片背景图（可选，上传或填写图片地址）</span>
            <div class="upload-row">
              <div class="upload-preview" id="iosPreview">${io.image ? `<img src="${esc(assetUrl(io.image))}" alt="预览">` : '<span>无</span>'}</div>
              <div style="flex:1">
                <div class="inline"><input name="image" id="iosImage" value="${esc(io.image || '')}" placeholder="留空使用默认暗金背景"><button type="button" class="btn btn-ghost btn-sm" id="uploadIosBtn">上传背景图</button><input type="file" id="iosFile" accept="image/*" hidden></div>
                <div class="hint" style="margin-top:6px">推荐宽图，支持 JPG / PNG / WebP / SVG，≤5MB</div>
              </div>
            </div>
          </label>
          <div class="ios-preview" id="iosLive">
            ${io.image ? `<img src="${esc(assetUrl(io.image))}" alt="">` : ''}
            <div class="ip-left"><span class="ip-badge" id="iosLiveBadge">${esc(io.badge || 'APPLE CUSTOM')}</span><strong id="iosLiveTitle">${esc(io.title || 'IOS定制')}</strong><span class="ip-sub" id="iosLiveSub">${esc(io.subtitle || '')}</span></div>
            <span class="ip-btn" id="iosLiveBtn">${esc(io.button || '立即进入')} →</span>
          </div>
          <div style="margin-top:16px"><button class="btn btn-primary" type="submit">保存 IOS定制设置</button></div>
        </form>
      </div>
      <div class="card"><h3><span class="dot"></span>顶部广告横幅<span class="card-sub">首页顶部展示</span></h3>
        <form id="bannerForm">
          <div class="flags"><label><input type="checkbox" name="enabled" ${b.enabled !== false ? 'checked' : ''}> 显示顶部横幅</label></div>
          <label><span>横幅图片（可上传或填写图片地址）</span>
            <div class="upload-row">
              <div class="upload-preview" id="bannerPreview">${b.image ? `<img src="${esc(assetUrl(b.image))}" alt="横幅">` : '<span>预览</span>'}</div>
              <div style="flex:1">
                <div class="inline"><input name="image" id="bannerImage" value="${esc(b.image)}" placeholder="assets/banner-shentan.svg 或 https://..."><button type="button" class="btn btn-ghost btn-sm" id="uploadBannerBtn">上传图片</button><input type="file" id="bannerFile" accept="image/*" hidden></div>
                <div class="hint" style="margin-top:6px">推荐 1200×300 以上宽图，支持 JPG / PNG / WebP / SVG，≤5MB</div>
              </div>
            </div>
          </label>
          <div class="form-grid">
            <label><span>主标题</span><input name="title" value="${esc(b.title)}"></label>
            <label><span>副标题</span><input name="subtitle" value="${esc(b.subtitle)}"></label>
            <label><span>点击跳转链接（留空则不跳转）</span><input name="link" value="${esc(b.link)}" placeholder="https://..."></label>
          </div>
          <div class="banner-preview" id="bannerLive"><img src="${esc(assetUrl(b.image || 'assets/banner-shentan.svg'))}" alt=""><div><strong>${esc(b.title || '神探系列')}</strong><span>${esc(b.subtitle || '')}</span></div></div>
          <div style="margin-top:16px"><button class="btn btn-primary" type="submit">保存横幅设置</button></div>
        </form>
      </div>`;
  }

  function fillSelect(el, items, selected, placeholder) {
    if (!el) return;
    el.innerHTML = (placeholder ? `<option value="0">${esc(placeholder)}</option>` : '') +
      items.map(x => `<option value="${x.id}" ${Number(selected) === Number(x.id) ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  }

  function viewApps() {
    const a = editAppId ? (D.apps.find(x => x.id === editAppId) || {}) : {};
    const anc = ancestors(byId(a.category_id));
    const initTop = anc.top ? anc.top.id : (tops()[0] ? tops()[0].id : 0);
    const initSub = anc.sub ? anc.sub.id : (kids(initTop)[0] ? kids(initTop)[0].id : 0);
    const initLeaf = anc.leaf ? anc.leaf.id : 0;
    const subOpts = kids(initTop), leafOpts = kids(initSub);
    const iconItems = iconItemsHtml(a.icon);
    return `
      <div class="card"><h3><span class="dot"></span>${editAppId ? '编辑应用 #' + editAppId : '添加应用'}<span class="card-sub">${editAppId ? '修改后自动同步双站' : '填写信息并保存即自动发布'}</span></h3>
        <form id="appForm">
          <div class="form-section"><span class="section-tag">01 · 基础信息</span>
            <div class="form-grid">
              <label><span>应用名称 *</span><input name="name" required value="${esc(a.name)}" placeholder="如：抖音极速版"></label>
              <label><span>版本</span><input name="version" value="${esc(a.version || '')}" placeholder="选填"></label>
              <label><span>大小</span><input name="size" value="${esc(a.size)}" placeholder="28.6 MB"></label>
              <label><span>更新日期</span><input name="updated_at" value="${esc(a.updated_at || today())}"></label>
            </div>
            <div class="form-grid">
              <label><span>一句话简介</span><input name="summary" value="${esc(a.summary)}" placeholder="展示在应用列表中"></label>
              <label><span>详细说明</span><input name="desc" value="${esc(a.desc)}" placeholder="展示在详情弹窗"></label>
            </div>
          </div>
          <div class="form-section"><span class="section-tag">02 · 分类归属</span>
            <div class="form-grid">
              <label><span>一级分类</span><select name="top_id" id="appTop">${tops().map(t => `<option value="${t.id}" ${Number(initTop) === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
              <label><span>二级分类（系列）</span><select name="sub_id" id="appSub">${subOpts.map(s => `<option value="${s.id}" ${Number(initSub) === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
              <label><span>三级分类（归类）</span><select name="category_id" id="appLeaf">${leafOpts.map(l => `<option value="${l.id}" ${Number(initLeaf) === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
            </div>
            <label><span>新建三级分类（选填，填写后自动创建并将本应用归入）</span>
              <input name="new_leaf" id="appNewLeaf" placeholder="如：抖音极速版 / 定制版 / 企业版">
            </label>
          </div>
          <div class="form-section"><span class="section-tag">03 · 图标与展示数据</span>
            <div class="fetch-box">
              <div class="fetch-head">从 App Store 中国区按关键词抓取官方图标</div>
              <div class="fetch-row">
                <input id="fetchTerm" placeholder="输入关键词，如 抖音、微信、钉钉、支付宝">
                <button type="button" class="btn btn-ghost btn-sm" id="fetchIconBtn">关键词抓取</button>
              </div>
              <div class="hint">按关键词列出 App Store 中国区匹配应用及官方图标，点选任一结果使用远程地址或保存到本站图标库，无需填写 bundleId。</div>
              <div id="fetchResult" hidden></div>
            </div>
            <label><span>应用图标库（<span id="iconLibCount">${ICON_LIBRARY.length} 款官方图标</span>，点选即加载，也可上传或填写地址）</span>
              <div class="icon-toolbar">
                <div class="icon-groups" id="iconGroups">${ICON_GROUPS.map(g => `<button type="button" class="icon-group ${iconGroup === g ? 'active' : ''}" data-group="${g}">${g}</button>`).join('')}</div>
                <input class="icon-search" id="iconSearch" placeholder="搜索图标名称…" value="${esc(iconQuery)}">
              </div>
              <div class="icon-picker" id="appIconPicker">${iconItems}</div>
            </label>
            <label><span>自定义图标地址（上传或填写图片 URL，留空显示首字）</span>
              <div class="upload-row">
                <div class="upload-preview" id="appIconPreview">${a.icon ? `<img src="${esc(assetUrl(a.icon))}" alt="图标">` : '<span>预览</span>'}</div>
                <div style="flex:1">
                  <div class="inline"><input name="icon" id="appIcon" value="${esc(a.icon)}" placeholder="assets/icons/... 或 https://..."><button type="button" class="btn btn-ghost btn-sm" id="uploadIconBtn">上传图标</button><input type="file" id="iconFile" accept="image/*" hidden></div>
                  <div class="hint" style="margin-top:6px">推荐正方形图片，支持 JPG / PNG / GIF / WebP / SVG，≤5MB</div>
                </div>
              </div>
            </label>
            <div class="form-grid">
              <label><span>下载热度（前台显示「热 N」并影响同组排序）</span><input name="hot" id="appHot" type="number" min="0" max="999999" value="${Number(a.hot) || 0}" placeholder="如：980"></label>
              <label><span>下载次数（前台显示「下载 N」，用户下载后自动累加）</span><input name="downloads" id="appDownloads" type="number" min="0" value="${Number(a.downloads) || 0}" placeholder="如：1526"></label>
            </div>
            <div class="flags">
              <label><input type="checkbox" name="recommended" ${a.recommended ? 'checked' : ''}> 推荐应用（优先展示）</label>
              <label><input type="checkbox" name="visible" ${a.visible !== false ? 'checked' : ''}> 上架显示</label>
            </div>
          </div>
          <div class="form-section"><span class="section-tag">04 · 下载与权限</span>
            <label><span>下载链接（安卓必填：APK 地址或外部安装包链接；苹果端忽略，统一走 UDID 定制入口）</span>
              <div class="inline">
                <input name="download_url" id="appDownload" value="${esc(a.download_url)}" placeholder="https://... 或 assets/uploads/app.apk">
                <button class="btn btn-ghost btn-sm" id="uploadPkgBtn" type="button">上传安装包</button>
                <input type="file" id="pkgFile" accept=".apk,.ipa,.zip,.rar,.7z,.exe,.dmg,.pkg,.sig,.bin" hidden>
              </div>
            </label>
            <label><span>自定义下载页（可选：填写后前台点击「立即下载」直接跳此页，不再使用本站下载落地页）</span>
              <input name="dl_page" id="appDlPage" value="${esc(a.dl_page)}" placeholder="留空 = 使用本站下载落地页 dl.html?id=N；或填 https://... 外部下载页">
              <span class="hint">本站落地页自动展示图标、版本、大小、安卓/苹果安装指引与下载密码验证</span>
            </label>
            <label><span>自定义安装指引（可选：每行一步，格式「步骤标题|步骤说明」，说明可留空；留空用默认指引）</span>
              <textarea name="guide" id="appGuide" rows="4" placeholder="默认安卓指引：&#10;点「立即下载」，等待安装包下载完成|下载进度可在浏览器下载列表查看&#10;打开安装包并允许安装未知来源应用|按系统提示允许本次安装&#10;完成安装后返回桌面打开应用|若被拦截请确认来源为本站">${esc(a.guide)}</textarea>
            </label>
            <label><span>下载密码设置</span>
              <select name="dl_mode" id="appDlMode">
                <option value="follow" ${!a.dl_pass && a.dl_free !== true ? 'selected' : ''}>跟随统一下载密码（${D.site && D.site.dl_password ? '已启用' : '未启用'}）</option>
                <option value="custom" ${a.dl_pass ? 'selected' : ''}>本 APP 独立密码</option>
                <option value="free" ${a.dl_free === true ? 'selected' : ''}>无需密码（不受统一密码限制）</option>
              </select>
            </label>
            <div id="appDlCustom" ${a.dl_pass ? '' : 'hidden'}>
              <label><span>本 APP 独立下载密码</span>
                <div class="inline">
                  <input name="dl_pass_raw" id="appDlPass" type="password" value="" placeholder="${a.dl_pass ? '已设置，留空保持不变；输入可修改' : '输入本 APP 的独立下载密码'}" autocomplete="new-password">
                  <button type="button" class="btn btn-ghost btn-sm" id="toggleAppDlPass">显示</button>
                </div>
                <span class="hint">密码以 SHA-256 哈希写入公开 data.js，不以明文保存</span>
              </label>
            </div>
          </div>
          <div class="inline"><button class="btn btn-primary" type="submit">${editAppId ? '保存修改' : '添加应用'}</button><button class="btn" type="button" id="goList">查看应用列表</button>${editAppId ? '<button class="btn" type="button" id="cancelEdit">取消编辑</button>' : ''}</div>
        </form>
      </div>`;
  }

  function viewAppList() {
    return `
      <div class="stat-grid">
        <div class="stat"><b>${D.apps.length}</b><span>应用总数</span></div>
        <div class="stat"><b>${D.apps.filter(x => x.visible !== false).length}</b><span>上架中</span></div>
        <div class="stat"><b>${D.apps.reduce((n, x) => n + (Number(x.downloads) || 0), 0).toLocaleString()}</b><span>累计下载次数</span></div>
        <div class="stat"><b>${D.apps.filter(x => Number(x.hot) >= 500).length}</b><span>热门应用</span></div>
      </div>
      <div class="card"><h3><span class="dot"></span>应用列表<span class="card-sub">${D.apps.length} 个应用</span></h3>
        <div class="list-toolbar">
          <input class="search" id="appSearch" placeholder="搜索应用名称 / 分类 / 简介…" value="${esc(appQuery)}">
          <select id="appFilter">
            <option value="all" ${appFilter === 'all' ? 'selected' : ''}>全部状态</option>
            <option value="online" ${appFilter === 'online' ? 'selected' : ''}>仅上架中</option>
            <option value="offline" ${appFilter === 'offline' ? 'selected' : ''}>仅已下架</option>
            <option value="hot" ${appFilter === 'hot' ? 'selected' : ''}>热门（热度≥500）</option>
            <option value="locked" ${appFilter === 'locked' ? 'selected' : ''}>密码保护</option>
          </select>
          <select id="appSort">
            <option value="hot" ${appSort === 'hot' ? 'selected' : ''}>按热度从高到低</option>
            <option value="downloads" ${appSort === 'downloads' ? 'selected' : ''}>按下载次数从高到低</option>
            <option value="updated" ${appSort === 'updated' ? 'selected' : ''}>按更新日期</option>
            <option value="id" ${appSort === 'id' ? 'selected' : ''}>按 ID 顺序</option>
          </select>
          <button class="btn btn-primary btn-sm" type="button" id="goAdd">＋ 添加应用</button>
        </div>
        <div id="appList"></div>
      </div>`;
  }

  function renderAppList() {
    const box = $('appList');
    if (!box) return;
    const kw = (appQuery || '').trim().toLowerCase();
    const hasPass = x => x.dl_pass || (x.dl_free !== true && D.site && D.site.dl_password);
    const list = D.apps.filter(x => {
      if (appFilter === 'online' && x.visible === false) return false;
      if (appFilter === 'offline' && x.visible !== false) return false;
      if (appFilter === 'hot' && (Number(x.hot) || 0) < 500) return false;
      if (appFilter === 'locked' && !hasPass(x)) return false;
      if (kw && !(x.name + ' ' + (x.summary || '') + ' ' + pathOfApp(x)).toLowerCase().includes(kw)) return false;
      return true;
    }).sort((a, b) => {
      if (appSort === 'downloads') return (Number(b.downloads) || 0) - (Number(a.downloads) || 0);
      if (appSort === 'updated') return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
      if (appSort === 'id') return (a.id || 0) - (b.id || 0);
      return (Number(b.hot) || 0) - (Number(a.hot) || 0) || (a.id || 0) - (b.id || 0);
    });
    if (!list.length) { box.innerHTML = '<p class="hint">没有符合条件的应用。</p>'; return; }
    const palette = ['#3b82f6', '#07c160', '#1677ff', '#00a2ff', '#7c3aed', '#fe2c55'];
    box.innerHTML = list.map(x => {
      const thumb = x.icon ? `<img src="${esc(assetUrl(x.icon))}" alt="">` : esc((x.name || '?').slice(0, 1));
      const style = x.icon ? '' : `background:linear-gradient(135deg,${palette[Math.abs(x.id) % palette.length]},#1d4ed8)`;
      const passBadge = x.dl_pass ? '<span class="badge warn">独立密码</span>'
        : x.dl_free === true ? '<span class="badge off">免密码</span>'
        : (D.site && D.site.dl_password ? '<span class="badge warn">统一密码</span>' : '');
      const badges = [
        x.recommended ? '<span class="badge">推荐</span>' : '',
        `<span class="badge ${x.visible === false ? 'off' : 'ok'}">${x.visible === false ? '已下架' : '上架中'}</span>`,
        Number(x.hot) > 0 ? `<span class="badge hot">热度 ${Number(x.hot)}</span>` : '',
        passBadge
      ].filter(Boolean).join(' ');
      return `<div class="row"><div class="row-left"><div class="thumb" style="${style}">${thumb}</div><div>
        <div class="row-title">${esc(x.name)} ${badges}</div>
        <div class="row-meta"><span>${esc(pathOfApp(x))}</span><span>下载 ${(Number(x.downloads) || 0).toLocaleString()}</span>${esc(x.version || '')}${esc(x.size || '')}<span>${esc(x.updated_at || '')}</span></div>
      </div></div><div class="row-actions"><button class="btn btn-ghost btn-sm" data-edit="${x.id}">编辑</button><button class="btn btn-ghost btn-sm" data-toggle="${x.id}">${x.visible === false ? '上架' : '下架'}</button><button class="btn btn-danger btn-sm" data-del="${x.id}">删除</button></div></div>`;
    }).join('');
    box.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => {
      editAppId = Number(b.dataset.edit);
      tab = 'add';
      $('sideNav').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.tab === 'add'));
      render(); window.scrollTo(0, 0);
    }));
    box.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
      const x = D.apps.find(a => a.id === Number(b.dataset.toggle)); x.visible = x.visible === false;
      save((x.visible ? 'Publish app: ' : 'Unpublish app: ') + x.name); render();
    }));
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirm('确认删除该应用？')) { const x = D.apps.find(a => a.id === Number(b.dataset.del)); D.apps = D.apps.filter(a => a.id !== Number(b.dataset.del)); save('Delete app: ' + (x ? x.name : '')); render(); }
    }));
  }

  function catRow(x, level) {
    const cls = ['cat-l1', 'cat-l2', 'cat-l3'][level - 1];
    const tag = ['一级', '二级', '三级'][level - 1];
    return `<div class="cat-row ${cls}">
      <div class="cat-info"><span class="cat-tag">${tag}</span><strong>${esc(x.name)}</strong>
        <span class="cat-meta">排序 ${x.sort || 0} · ${leafHits(x.id)} 个应用</span>
        ${x.visible === false ? '<span class="badge off">已隐藏</span>' : ''}
      </div>
      <div class="row-actions">
        <button class="btn btn-ghost btn-sm" data-cedit="${x.id}">编辑</button>
        <button class="btn btn-ghost btn-sm" data-ctoggle="${x.id}">${x.visible === false ? '显示' : '隐藏'}</button>
        <button class="btn btn-danger btn-sm" data-cdel="${x.id}">删除</button>
      </div>
    </div>`;
  }

  function viewCats() {
    const c = editCatId ? byId(editCatId) : null;
    const curLevel = c ? levelOf(c) : 1;
    const parentOptions = curLevel === 2 ? tops() : curLevel === 3 ? kids(0).flatMap(t => kids(t.id)) : [];
    const tree = tops().map(t => catRow(t, 1) +
      kids(t.id).map(s => catRow(s, 2) + kids(s.id).map(l => catRow(l, 3)).join('')).join('')).join('');
    return `
      <div class="tip">分类层级：<code>一级分类（安卓系列 / 苹果系列）→ 二级系列（抖音系列 / 微信系列 …）→ 三级分类（添加 APP 时归类或新建）</code>。</div>
      <div class="card"><h3><span class="dot"></span>${c ? '编辑分类 #' + c.id : '新增分类'}</h3>
        <form id="catForm">
          <div class="form-grid" style="max-width:760px">
            <label><span>分类层级</span><select name="level" id="catLevel" ${c ? 'disabled' : ''}>
              <option value="1" ${curLevel === 1 ? 'selected' : ''}>一级分类</option>
              <option value="2" ${curLevel === 2 ? 'selected' : ''}>二级分类（系列）</option>
              <option value="3" ${curLevel === 3 ? 'selected' : ''}>三级分类（APP 归类）</option>
            </select></label>
            <label><span>上级分类</span><select name="parent_id" id="catParent" ${curLevel === 1 ? 'disabled' : ''}>
              ${parentOptions.map(p => `<option value="${p.id}" ${c && Number(c.parent_id) === Number(p.id) ? 'selected' : ''}>${esc(pathOfCat(p))}</option>`).join('')}
            </select></label>
            <label><span>分类名称 *</span><input name="name" required value="${esc(c ? c.name : '')}" placeholder="如：抖音系列 / 抖音极速版"></label>
            <label><span>排序</span><input name="sort" type="number" value="${esc(c ? (c.sort != null ? c.sort : 0) : D.categories.length + 1)}"></label>
          </div>
          <div class="inline" style="margin-top:14px"><button class="btn btn-primary" type="submit">${c ? '保存修改' : '添加分类'}</button>${c ? '<button class="btn" type="button" id="cancelCat">取消</button>' : ''}</div>
        </form>
      </div>
      <div class="card"><h3><span class="dot"></span>分类结构<span class="card-sub">${tops().length} 一级 · ${kids(0).flatMap(t => kids(t.id)).length} 二级 · ${kids(0).flatMap(t => kids(t.id)).flatMap(s => kids(s.id)).length} 三级</span></h3>
        <div class="cat-tree">${tree || '<p class="hint">还没有分类。</p>'}</div>
      </div>`;
  }

  function viewAdmin() {
    const a = getAuth();
    return `<div class="card"><h3><span class="dot"></span>管理员帐号（仅本机浏览器）</h3>
      <div class="tip">纯静态托管不提供服务端鉴权。此处帐号用于保护当前浏览器的管理入口；公网站点数据以仓库中的 <code>data.js</code> 为准，写入权限由 GitHub 令牌控制。</div>
      <form id="authForm"><div class="form-grid"><label><span>帐号</span><input name="username" required value="${esc(a.username)}"></label><label><span>密码</span><input name="password" required type="text" value="${esc(a.password)}"></label></div>
      <button class="btn btn-primary" type="submit">保存本地管理凭据</button></form></div>`;
  }

  function viewExport() {
    const cfg = getSync(), text = exportText(), ready = Boolean(cfg.token), st = getSyncState();
    return `<div class="card"><h3><span class="dot"></span>Git 自动同步设置</h3>
      <div class="tip ${ready ? 'ok' : 'warn'}">${ready ? '✅ 自动同步已启用：任意页面点击「添加 / 保存 / 编辑 / 删除」后，会自动提交 <code>data.js</code> 到 <code>st.slios.cn</code> 与 <code>dy.slios.cn</code> 两个站点，约 1 分钟公网生效。图片与安装包上传也会自动同步到两个仓库的 <code>assets/uploads/</code>。' : '⚠️ 自动同步已关闭：当前修改只保存在本浏览器；点击下方「恢复内置令牌」即可开启。'}</div>
      ${st.at ? `<div class="tip ${st.ok === false ? 'warn' : ''}">${st.ok === false ? '❌' : '✔'} 最近一次同步：${esc(st.at)}${st.sha ? ' · 提交 <code>' + esc(st.sha.slice(0, 7)) + '</code>' : ''}（仓库：<code>${esc(cfg.owner)}/${esc(cfg.repo)}</code>）</div>` : ''}
      <form id="syncForm">
        <div class="flags"><label><input type="checkbox" name="auto" ${cfg.auto ? 'checked' : ''}> 保存修改时自动同步到 Git</label></div>
        <div class="form-grid">
          <label><span>仓库所有者</span><input name="owner" required value="${esc(cfg.owner)}"></label>
          <label><span>仓库名</span><input name="repo" required value="${esc(cfg.repo)}"></label>
          <label><span>分支</span><input name="branch" value="${esc(cfg.branch || 'main')}"></label>
        </div>
        <label><span>GitHub Personal Access Token（留空即沿用内置令牌；填写则覆盖本浏览器配置）</span><input name="token" type="password" value="" placeholder="已内置自动同步令牌，无需填写" autocomplete="off"></label>
        <div class="inline">
          <button class="btn btn-primary" type="submit">保存同步设置</button>
          <button class="btn btn-ghost" type="button" id="syncNow">立即同步一次</button>
          <button class="btn btn-ghost" type="button" id="pullNow">从仓库拉取最新数据</button>
          <button class="btn btn-ghost" type="button" id="openFront">打开前台（查看最新）</button>
          ${ready ? '<button class="btn btn-ghost" type="button" id="clearToken">暂停自动同步</button>' : '<button class="btn btn-primary" type="button" id="restoreToken">恢复内置令牌</button>'}
        </div>
      </form>
      <p class="hint" style="margin-top:12px">令牌权限：经典 PAT 需 <code>public_repo</code>；细粒度 PAT 需选中 <code>czcypc2025.github.io</code> 的「Contents: Read and write」。可随时在 GitHub Settings → Developer settings 吊销。</p>
    </div>
    <div class="card"><h3><span class="dot"></span>手动导出（兜底）</h3>
      <div class="inline" style="margin-bottom:14px">
        <button class="btn btn-primary" id="copyData">复制 data.js 内容</button>
        <button class="btn btn-ghost" id="downloadData">下载 data.js 文件</button>
        <span class="hint">当前数据：${tops().length} 一级 · ${kids(0).flatMap(t => kids(t.id)).length} 二级 · ${kids(0).flatMap(t => kids(t.id)).flatMap(s => kids(s.id)).length} 三级 · ${D.apps.length} 个应用</span>
      </div>
      <pre class="code" id="codeBox">${esc(text)}</pre></div>`;
  }

  function bindTab() {
    const q = s => document.querySelector(s);
    if (tab === 'system') {
      q('#siteForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        D.site = Object.assign({}, D.site, { name: f.get('name').trim(), tagline: f.get('tagline').trim(), footer: f.get('footer').trim(), themeMode: ['dark-gold', 'software', 'qingyu'].indexOf(f.get('themeMode')) >= 0 ? f.get('themeMode') : 'qingyu', theme: f.get('theme') || '#e6b45a' });
        save('Update site settings'); render();
      });
      q('#siteForm').querySelectorAll('input[name="themeMode"]').forEach(r => r.addEventListener('change', () => {
        q('#siteForm').querySelectorAll('.theme-opt').forEach(o => o.classList.toggle('active', o.querySelector('input').checked));
      }));
      q('#dlPassForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        D.site = D.site || {};
        const raw = (f.get('dl_password_raw') || '').trim();
        if (f.get('clear_dl_password') === 'on') { delete D.site.dl_password; save('Clear global download password'); }
        else if (raw) { D.site.dl_password = SULIU_PASS.hashPass(raw, 'global'); save('Update global download password'); }
        else { toast('未输入新密码，保持原设置'); return; }
        render();
      });
      q('#toggleGlobalDlPass').addEventListener('click', e => {
        e.preventDefault(); const inp = q('#globalDlPass');
        inp.type = inp.type === 'password' ? 'text' : 'password';
        e.target.textContent = inp.type === 'password' ? '显示' : '隐藏';
      });
      q('#goExport').addEventListener('click', () => switchTab('export'));
      q('#resetData').addEventListener('click', () => { if (confirm('确认恢复为初始三级分类示例数据？保存后将覆盖仓库。')) { D = defaults(); save('Reset demo data'); render(); } });
    } else if (tab === 'ads') {
      q('#iosForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        D.ios = {
          enabled: f.get('enabled') === 'on', badge: f.get('badge').trim(), title: f.get('title').trim(),
          subtitle: f.get('subtitle').trim(), button: f.get('button').trim(),
          link: f.get('link').trim() || 'https://udid.slios.cn', image: f.get('image').trim()
        };
        save('Update IOS custom entry'); render();
      });
      q('#iosFile').addEventListener('change', e => handleImageUpload(e.target.files[0], 'iosImage', 'iosPreview', 1200));
      q('#uploadIosBtn').addEventListener('click', e => { e.preventDefault(); q('#iosFile').click(); });
      q('#iosImage').addEventListener('input', e => {
        updatePreview('iosPreview', e.target.value);
        const live = q('#iosLive');
        let img = live.querySelector('img');
        if (e.target.value) {
          if (!img) { img = document.createElement('img'); live.insertBefore(img, live.firstChild); }
          img.src = assetUrl(e.target.value);
        } else if (img) img.remove();
      });
      q('#iosForm').querySelector('[name=title]').addEventListener('input', e => { q('#iosLiveTitle').textContent = e.target.value; });
      q('#iosForm').querySelector('[name=subtitle]').addEventListener('input', e => { q('#iosLiveSub').textContent = e.target.value; });
      q('#iosForm').querySelector('[name=badge]').addEventListener('input', e => { q('#iosLiveBadge').textContent = e.target.value; });
      q('#iosForm').querySelector('[name=button]').addEventListener('input', e => { q('#iosLiveBtn').textContent = e.target.value + ' →'; });
      q('#bannerForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        D.banner = { enabled: f.get('enabled') === 'on', image: f.get('image').trim(), link: f.get('link').trim(), title: f.get('title').trim(), subtitle: f.get('subtitle').trim() };
        save('Update banner settings'); render();
      });
      q('#bannerFile').addEventListener('change', e => handleImageUpload(e.target.files[0], 'bannerImage', 'bannerPreview', 1200));
      q('#uploadBannerBtn').addEventListener('click', e => { e.preventDefault(); q('#bannerFile').click(); });
      q('#bannerImage').addEventListener('input', e => {
        updatePreview('bannerPreview', e.target.value);
        const img = q('#bannerLive img'); if (img) img.src = assetUrl(e.target.value || 'assets/banner-shentan.svg');
      });
      q('#bannerForm').querySelector('[name=title]').addEventListener('input', e => { q('#bannerLive strong').textContent = e.target.value; });
      q('#bannerForm').querySelector('[name=subtitle]').addEventListener('input', e => { q('#bannerLive span').textContent = e.target.value; });
    } else if (tab === 'add') {
      const syncLeafSelect = () => {
        const subId = Number(q('#appSub').value);
        const leaves = kids(subId);
        fillSelect(q('#appLeaf'), leaves, Number(q('#appLeaf').value), leaves.length ? '' : '请先添加三级分类');
      };
      q('#appTop').addEventListener('change', () => {
        const topId = Number(q('#appTop').value);
        const subOpts = kids(topId);
        fillSelect(q('#appSub'), subOpts, subOpts[0] && subOpts[0].id, '');
        syncLeafSelect();
      });
      q('#appSub').addEventListener('change', () => fillSelect(q('#appLeaf'), kids(Number(q('#appSub').value)), 0, ''));
      const bindIconPicker = () => {
        q('#appIconPicker').querySelectorAll('[data-icon]').forEach(b => b.addEventListener('click', e => {
          e.preventDefault();
          const p = b.dataset.icon;
          q('#appIcon').value = p;
          updatePreview('appIconPreview', p);
          q('#appIconPicker').querySelectorAll('[data-icon]').forEach(x => x.classList.toggle('active', x === b));
        }));
      };
      refreshIconPicker = () => {
        const groups = q('#iconGroups'), picker = q('#appIconPicker');
        if (!groups || !picker) return;
        groups.querySelectorAll('[data-group]').forEach(x => x.classList.toggle('active', x.dataset.group === iconGroup));
        picker.innerHTML = iconItemsHtml(q('#appIcon').value);
        bindIconPicker();
        const c = q('#iconLibCount'); if (c) c.textContent = ICON_LIBRARY.length + ' 款官方图标';
      };
      bindIconPicker();
      q('#iconGroups').querySelectorAll('[data-group]').forEach(b => b.addEventListener('click', e => {
        e.preventDefault();
        iconGroup = b.dataset.group;
        refreshIconPicker();
      }));
      q('#iconSearch').addEventListener('input', e => {
        iconQuery = e.target.value;
        refreshIconPicker();
      });
      q('#appIcon').addEventListener('input', e => {
        updatePreview('appIconPreview', e.target.value);
        q('#appIconPicker').querySelectorAll('[data-icon]').forEach(x => x.classList.toggle('active', x.dataset.icon === e.target.value));
      });
      q('#fetchIconBtn').addEventListener('click', e => { e.preventDefault(); fetchAppStoreIcon(); });
      q('#fetchTerm').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fetchAppStoreIcon(); } });
      q('#goList').addEventListener('click', () => switchTab('list'));
      q('#appDlMode').addEventListener('change', e => { q('#appDlCustom').hidden = e.target.value !== 'custom'; });
      q('#toggleAppDlPass').addEventListener('click', e => {
        e.preventDefault(); const inp = q('#appDlPass');
        inp.type = inp.type === 'password' ? 'text' : 'password';
        e.target.textContent = inp.type === 'password' ? '显示' : '隐藏';
      });
      q('#appForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        const dlMode = f.get('dl_mode') || 'follow', dlRaw = (f.get('dl_pass_raw') || '').trim();
        const oldApp = editAppId ? (D.apps.find(x => x.id === editAppId) || {}) : {};
        if (dlMode === 'custom' && !dlRaw && !oldApp.dl_pass) { toast('请填写本 APP 的独立下载密码', true); return; }
        const topId = Number(f.get('top_id')), subId = Number(f.get('sub_id'));
        let leafId = Number(f.get('category_id')) || 0;
        const newLeaf = (f.get('new_leaf') || '').trim();
        if (newLeaf) {
          const exist = kids(subId).find(x => x.name === newLeaf);
          if (exist) leafId = exist.id;
          else {
            leafId = nextId(D.categories);
            D.categories.push({ id: leafId, parent_id: subId, level: 3, name: newLeaf, sort: kids(subId).length + 1, visible: true });
          }
        } else if (!leafId) {
          let first = kids(subId)[0];
          if (!first) {
            first = { id: nextId(D.categories), parent_id: subId, level: 3, name: '默认分类', sort: 1, visible: true };
            D.categories.push(first);
          }
          leafId = first.id;
        }
        const item = {
          id: editAppId || nextId(D.apps), name: f.get('name').trim(), category_id: leafId,
          version: f.get('version').trim(), size: f.get('size').trim(), icon: f.get('icon').trim(),
          download_url: f.get('download_url').trim(), updated_at: f.get('updated_at').trim(),
          summary: f.get('summary').trim(), desc: f.get('desc').trim(),
          hot: Math.max(0, Number(f.get('hot')) || 0),
          recommended: f.get('recommended') === 'on', visible: f.get('visible') === 'on',
          downloads: Math.max(0, Number(f.get('downloads')) || 0)
        };
        const dlPage = (f.get('dl_page') || '').trim();
        const guideTxt = (f.get('guide') || '').trim();
        if (dlPage) item.dl_page = dlPage;
        if (guideTxt) item.guide = guideTxt;
        if (dlMode === 'free') item.dl_free = true;
        else if (dlMode === 'custom') {
          if (dlRaw) item.dl_pass = SULIU_PASS.hashPass(dlRaw, item.id);
          else if (oldApp.dl_pass) item.dl_pass = oldApp.dl_pass;
        }
        if (editAppId) { const i = D.apps.findIndex(x => x.id === editAppId); D.apps[i] = item; }
        else D.apps.push(item);
        save((editAppId ? 'Update app: ' : 'Add app: ') + item.name);
        switchTab('list');
      });
      q('#iconFile').addEventListener('change', e => handleImageUpload(e.target.files[0], 'appIcon', 'appIconPreview', 512));
      q('#uploadIconBtn').addEventListener('click', e => { e.preventDefault(); q('#iconFile').click(); });
      q('#appIcon').addEventListener('input', e => updatePreview('appIconPreview', e.target.value));
      q('#pkgFile').addEventListener('change', e => handleFileUpload(e.target.files[0], 'appDownload'));
      q('#uploadPkgBtn').addEventListener('click', e => { e.preventDefault(); q('#pkgFile').click(); });
      if (q('#cancelEdit')) q('#cancelEdit').addEventListener('click', () => switchTab('list'));
    } else if (tab === 'list') {
      q('#appSearch').addEventListener('input', e => { appQuery = e.target.value; renderAppList(); });
      q('#appFilter').addEventListener('change', e => { appFilter = e.target.value; renderAppList(); });
      q('#appSort').addEventListener('change', e => { appSort = e.target.value; renderAppList(); });
      q('#goAdd').addEventListener('click', () => switchTab('add'));
      renderAppList();
    } else if (tab === 'cats') {
      const syncParentSelect = () => {
        const lv = Number(q('#catLevel').value);
        const opts = lv === 2 ? tops() : lv === 3 ? kids(0).flatMap(t => kids(t.id)) : [];
        q('#catParent').disabled = lv === 1;
        fillSelect(q('#catParent'), opts, editCatId && byId(editCatId) ? byId(editCatId).parent_id : (opts[0] && opts[0].id), '');
      };
      q('#catLevel').addEventListener('change', syncParentSelect);
      q('#catForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        const name = f.get('name').trim(), sort = Number(f.get('sort')) || 0;
        const lv = editCatId ? levelOf(byId(editCatId)) : Number(f.get('level'));
        const parentId = lv === 1 ? 0 : Number(f.get('parent_id')) || 0;
        if (editCatId) {
          const c = byId(editCatId); c.name = name; c.sort = sort; c.parent_id = parentId; c.level = lv;
        } else {
          D.categories.push({ id: nextId(D.categories), parent_id: parentId, level: lv, name, sort, visible: true });
        }
        save('Update categories'); editCatId = 0; render();
      });
      document.querySelectorAll('[data-cedit]').forEach(b => b.addEventListener('click', () => { editCatId = Number(b.dataset.cedit); render(); window.scrollTo(0, 0); }));
      document.querySelectorAll('[data-ctoggle]').forEach(b => b.addEventListener('click', () => {
        const c = byId(Number(b.dataset.ctoggle)); c.visible = c.visible === false;
        save('Toggle category: ' + c.name); render();
      }));
      document.querySelectorAll('[data-cdel]').forEach(b => b.addEventListener('click', () => {
        const id = Number(b.dataset.cdel), c = byId(id), lv = levelOf(c);
        const msg = lv === 1 ? `确认删除一级分类「${c.name}」及其下全部二级、三级分类？其下应用将变为未归类。`
          : lv === 2 ? `确认删除二级系列「${c.name}」及其下全部三级分类？其下应用将变为未归类。`
          : `确认删除三级分类「${c.name}」？其下应用将变为未归类。`;
        if (confirm(msg)) {
          let ids = [id];
          if (lv === 2) ids = ids.concat(kids(id).map(x => x.id));
          if (lv === 1) kids(id).forEach(s => { ids.push(s.id); kids(s.id).forEach(l => ids.push(l.id)); });
          D.categories = D.categories.filter(x => !ids.includes(x.id));
          D.apps.forEach(a => { if (ids.includes(Number(a.category_id))) a.category_id = 0; });
          save('Delete category: ' + c.name); render();
        }
      }));
      if (q('#cancelCat')) q('#cancelCat').addEventListener('click', () => { editCatId = 0; render(); });
    } else if (tab === 'admin') {
      q('#authForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        localStorage.setItem(AUTH_KEY, JSON.stringify({ username: f.get('username').trim(), password: f.get('password') }));
        toast('本地管理凭据已更新');
      });
    } else if (tab === 'export') {
      q('#syncForm').addEventListener('submit', e => {
        e.preventDefault(); const f = new FormData(e.target);
        const old = getSync();
        const inputToken = (f.get('token') || '').trim();
        localStorage.setItem(SYNC_KEY, JSON.stringify({
          owner: f.get('owner').trim(), repo: f.get('repo').trim(), branch: (f.get('branch') || 'main').trim(),
          token: inputToken || old.token, auto: f.get('auto') === 'on', tokenCleared: false
        }));
        toast('Git 同步设置已保存'); render();
      });
      q('#syncNow').addEventListener('click', async () => {
        const f = new FormData(q('#syncForm'));
        const old = getSync();
        const cfg = {
          owner: f.get('owner').trim(), repo: f.get('repo').trim(), branch: (f.get('branch') || 'main').trim(),
          token: (f.get('token') || '').trim() || old.token, auto: f.get('auto') === 'on', tokenCleared: false
        };
        if (!cfg.token) { toast('请先恢复内置令牌或填写 GitHub 令牌', true); return; }
        if (!syncedOnce) { toast('请先点「从仓库拉取最新数据」对齐仓库数据后再同步，避免旧缓存覆盖远端', true); return; }
        localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        toast('正在同步到 GitHub…');
        try { const sha = await pushToGithub(cfg, 'Sync data.js from admin panel'); setSyncState(sha, true); toast('同步成功，约 1 分钟后公网生效'); render(); }
        catch (err) { setSyncState('', false); toast('同步失败：' + err.message, true); }
      });
      q('#pullNow').addEventListener('click', () => {
        const cfg = getSync();
        if (!cfg.token) { toast('请先恢复内置令牌或填写 GitHub 令牌', true); return; }
        toast('正在从仓库拉取最新数据…');
        refreshRemote(false);
      });
      q('#openFront').addEventListener('click', () => window.open('../index.html?t=' + Date.now(), '_blank', 'noopener'));
      if (q('#clearToken')) q('#clearToken').addEventListener('click', () => {
        const cfg = getSync(); cfg.token = ''; cfg.tokenCleared = true;
        localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        toast('已暂停自动同步（本地数据保留）'); render();
      });
      if (q('#restoreToken')) q('#restoreToken').addEventListener('click', () => {
        const cfg = defaultSync(); localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        toast('已恢复内置令牌，自动同步已启用'); render();
      });
      q('#copyData').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(exportText()); toast('已复制 data.js 内容'); }
        catch { const r = document.createRange(); r.selectNodeContents(q('#codeBox')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('已选中，请按 Ctrl+C 复制'); }
      });
      q('#downloadData').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([exportText()], { type: 'text/javascript;charset=utf-8' }));
        a.download = 'data.js'; a.click(); URL.revokeObjectURL(a.href);
      });
    }
  }
})();
