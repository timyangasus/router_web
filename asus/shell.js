/* 共用外框：icon sprite、global header、側欄、危險操作對話框、toast
   頁面在 <body data-page="home|dashboard"> 放一個 <main class="main"> 即可 */
(function () {
  const ICONS = {
    home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    dash:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    devices:'<rect x="2" y="4" width="14" height="10" rx="1"/><path d="M6 18h6M9 14v4"/><rect x="17" y="8" width="5" height="11" rx="1"/>',
    wifi:'<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
    mesh:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M10.8 7.2 6.2 15.8M13.2 7.2l4.6 8.6M7.5 18h9"/>',
    chart:'<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-6"/>',
    globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    lan:'<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/>',
    shield:'<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    family:'<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.2"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M14 20a3.5 3.5 0 0 1 7 0"/>',
    gauge:'<path d="M4 18a9 9 0 1 1 16 0"/><path d="m12 14 4-5"/>',
    cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    check:'<path d="m5 12 5 5 9-10"/>', alert:'<path d="M12 8v5M12 16.5v.01"/>',
    tri:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.01"/>',
    x:'<path d="M6 6l12 12M18 6 6 18"/>', minus:'<path d="M6 12h12"/>', info:'<path d="M12 11v6M12 7.5v.01"/>',
    down:'<path d="M12 4v16M6 14l6 6 6-6"/>', up:'<path d="M12 20V4M6 10l6-6 6 6"/>',
    cpu:'<rect x="6" y="6" width="12" height="12" rx="1"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    mem:'<rect x="2" y="7" width="20" height="10" rx="1"/><path d="M6 11v2M10 11v2M14 11v2M18 11v2"/>',
    ping:'<circle cx="12" cy="12" r="2"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
    chev:'<path d="m9 6 6 6-6 6"/>', search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    power:'<path d="M12 3v9"/><path d="M6.4 6.4a8 8 0 1 0 11.2 0"/>',
    reset:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    router:'<rect x="2" y="13" width="20" height="7" rx="1"/><path d="M6 13V5M18 13V5M6 16.5h.01M10 16.5h.01"/>',
    cloud:'<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>',
    phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    laptop:'<rect x="4" y="4" width="16" height="11" rx="1"/><path d="M2 19h20"/>',
    tv:'<rect x="2" y="4" width="20" height="13" rx="1"/><path d="M8 21h8"/>',
    game:'<rect x="2" y="7" width="20" height="11" rx="4"/><path d="M7 11v3M5.5 12.5h3M15.5 12h.01M18 13.5h.01"/>',
    nas:'<rect x="5" y="2" width="14" height="20" rx="1"/><path d="M8 6h8M8 10h8M9 17h.01M12 17h.01"/>',
    tablet:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M11 18h2"/>',
    cable:'<rect x="5" y="3" width="14" height="10" rx="1"/><path d="M9 13v4h6v-4M12 17v4"/>',
    update:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>',
    pause:'<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    vpn:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    usb:'<rect x="8" y="2" width="8" height="6" rx="1"/><rect x="6" y="8" width="12" height="14" rx="2"/>',
    dns:'<rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M7 7h.01M7 17h.01"/>',
    refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    wave:'<path d="M3 12h3l3-7 4 14 3-7h5"/>',
    guest:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>',
  };
  const sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('') + '</defs></svg>';
  window.ic = (n, cls = '') => `<svg class="i ${cls}"><use href="#i-${n}"/></svg>`;

  const page = document.body.dataset.page;
  const link = (id, href, icon, label, extra = '') =>
    `<a href="${href}" class="${page === id ? 'on' : ''}" ${href === '#' ? 'data-todo' : ''}>${ic(icon)}${label}${extra}</a>`;

  const header = `
  <header class="gh"><div class="gh-in">
    <div class="gh-brand">GT-BN98 Pro <small>Router Admin</small></div>
    <div class="gh-status">
      <span>網際網路<b class="ok">${ic('check')}已連線</b></span>
      <span>WAN IP<b class="num">203.0.113.42</b></span>
      <span>運行時間<b class="num" id="ghUptime">12 天 04:21:37</b></span>
    </div>
    <div class="gh-sp"></div>
    <div class="gh-search">${ic('search')}搜尋設定或裝置</div>
    <button class="gh-icon" title="通知 3 則" data-todo>${ic('bell')}<span class="q">3</span></button>
    <button class="gh-icon" title="管理員帳號" data-todo>${ic('user')}</button>
  </div></header>`;

  const side = `
  <aside class="sn">
    <nav class="sn-group" aria-label="常用">
      <div class="sn-label">常用</div>
      ${link('home', 'router_web_asus_home.html', 'home', '首頁')}
      ${link('dashboard', 'router_web_asus_dashboard.html', 'dash', '儀表板')}
      ${link('netmap', 'router_web_asus_networkmap.html', 'map', '網路地圖')}
      ${link('devices', '#', 'devices', '裝置管理', '<span class="cnt num">23</span>')}
      ${link('wifi', '#', 'wifi', 'Wi-Fi', '<span class="cnt warn" title="2.4 GHz 干擾偏高">! 1</span>')}
      ${link('mesh', '#', 'mesh', 'AiMesh', '<span class="cnt num">2</span>')}
    </nav>
    <nav class="sn-group" aria-label="設定">
      <div class="sn-label">設定</div>
      ${link('wan', '#', 'globe', '網際網路')}
      ${link('lan', '#', 'lan', '區域網路')}
      ${link('sec', '#', 'shield', '安全性與 VPN')}
      ${link('pc', '#', 'family', '家長控制')}
      ${link('qos', '#', 'gauge', 'QoS 與遊戲加速')}
      ${link('sys', '#', 'cog', '系統', '<span class="cnt warn">更新</span>')}
    </nav>
    <section class="sn-danger" aria-label="危險操作">
      <h3>${ic('tri')}系統維護 · 危險操作</h3>
      <p>會中斷所有裝置的連線，請確認沒有人正在使用。</p>
      <button class="btn-danger" data-open="dlgReboot">${ic('power')}重新啟動</button>
      <button class="btn-danger" data-open="dlgReset">${ic('reset')}回復原廠設定</button>
    </section>
  </aside>`;

  const dialogs = `
  <dialog id="dlgReboot" aria-labelledby="dRbT">
    <button class="d-x" data-close aria-label="關閉">${ic('x')}</button>
    <h3 id="dRbT"><span class="d-ic">${ic('power')}</span>重新啟動路由器？</h3>
    <div class="d-body">重新啟動約需 <b class="num">2</b> 分鐘，期間：
      <ul><li>目前 <b class="num">23</b> 台裝置會全部斷線</li><li>AiMesh 節點會一起重新連線</li><li>所有設定都會保留</li></ul></div>
    <div class="d-foot"><button class="btn btn-ghost" data-close>取消</button><button class="btn btn-error" data-act="reboot">重新啟動</button></div>
  </dialog>
  <dialog id="dlgReset" aria-labelledby="dRsT">
    <button class="d-x" data-close aria-label="關閉">${ic('x')}</button>
    <h3 id="dRsT"><span class="d-ic">${ic('reset')}</span>回復原廠設定？</h3>
    <div class="d-body">這個動作<b style="color:var(--error)">無法復原</b>，會清除：
      <ul><li>Wi-Fi 名稱、密碼與管理員帳號</li><li>連接埠轉發、防火牆、VPN 規則</li><li>AiMesh 配對與家長控制設定</li></ul>
      <label for="resetInput">建議先到「系統 → 備份」匯出設定。要繼續，請輸入 <b>RESET</b>
        <input class="tf" id="resetInput" autocomplete="off" placeholder="RESET"></label></div>
    <div class="d-foot"><button class="btn btn-ghost" data-close>取消</button><button class="btn btn-error" id="resetBtn" data-act="reset" disabled>回復原廠設定</button></div>
  </dialog>
  <div class="toast" id="toast" role="status"></div>`;

  const main = document.querySelector('main.main');
  document.body.insertAdjacentHTML('afterbegin', sprite + header);
  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  main.before(wrap);
  wrap.insertAdjacentHTML('afterbegin', side);
  wrap.appendChild(main);
  document.body.insertAdjacentHTML('beforeend', dialogs);

  const $ = s => document.querySelector(s);
  window.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400); };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) $('#' + o.dataset.open).showModal();
    const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
    const a = e.target.closest('[data-act]');
    if (a) { a.closest('dialog').close(); toast(a.dataset.act === 'reboot' ? '（展示）已送出重新啟動指令' : '（展示）已送出回復原廠指令'); }
    const t = e.target.closest('[data-todo]');
    if (t) { e.preventDefault(); toast('這一版只做了首頁和儀表板，其他頁面之後補上'); }
    const sw = e.target.closest('.toggle');
    if (sw) { const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); sw.dispatchEvent(new CustomEvent('toggle', { bubbles: true, detail: on })); }
  });
  $('#resetInput').addEventListener('input', e => { $('#resetBtn').disabled = e.target.value.trim() !== 'RESET'; });
  $('#dlgReset').addEventListener('close', () => { $('#resetInput').value = ''; $('#resetBtn').disabled = true; });

  // 運行時間
  let up = 12 * 86400 + 4 * 3600 + 21 * 60 + 37;
  const p = v => String(v).padStart(2, '0');
  setInterval(() => { up++; $('#ghUptime').textContent = `${Math.floor(up / 86400)} 天 ${p(Math.floor(up % 86400 / 3600))}:${p(Math.floor(up % 3600 / 60))}:${p(up % 60)}`; }, 1000);
})();
