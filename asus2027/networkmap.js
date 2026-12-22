/* Network map prototype: sample data, all interactions run in the browser only. */
const $=id=>document.getElementById(id),D=document,qa=(s,r=D)=>[...r.querySelectorAll(s)];
const iconUrl=n=>`url('${new URL(`asus2027/icons/${n}.svg`,location.href)}')`; // absolute: url() in a custom property resolves against the stylesheet
const icon=(n,s='')=>`<span class="ic ${s}" style="--i:${iconUrl(n)}"></span>`;
const setIcon=(e,n)=>e.style.setProperty('--i',iconUrl(n));
qa('[data-i]').forEach(e=>setIcon(e,e.dataset.i));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const p2=n=>String(n).padStart(2,'0'),hms=d=>[d.getHours(),d.getMinutes(),d.getSeconds()].map(p2).join(':');
const rnd=(a,b)=>a+Math.random()*(b-a);
const sw=(on,attr='',label='')=>`<button type="button" class="toggle" role="switch" aria-checked="${!!on}" ${attr} aria-label="${esc(label)}"><i></i></button>`;
const setSw=(e,v)=>e.setAttribute('aria-checked',!!v);
let toastT;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,2600)}

/* ---------- State ---------- */
const S={wan:true,live:true,usb:true,label:'sda1',ssid:'ASUS_E8',mesh:[],detect:true,band:0,range:1,hist:0,aura:true,mode:0,modeAt:0,
  bands:[['2.4G','2.4 GHz',true],['5G','5 GHz',true],['6G-1','6 GHz-1',true],['6G-2','6 GHz-2',true]],mlo:true,
  opt:{qoe:true,qoeMode:'遊戲',vpn:false,vpnType:'WireGuard',ta:true,ap1:true,ap2:true,ap3:true,boost:'AT01',boostOn:false,guest:false,upd:true,led:true}};
const clients=[
  {n:'AT01',i:'desktop',link:'有線',ip:'192.168.50.11',on:true},{n:'ASUS',i:'desktop',link:'有線',ip:'192.168.50.12',on:true},
  {n:'aiboard-5560',i:'mini-pc',link:'有線',ip:'192.168.50.13',on:true},{n:'AS-202T',i:'harddrive',link:'有線',ip:'192.168.50.14',on:true},
  {n:'MacBookPro',i:'nb',link:'6 GHz-1',ip:'192.168.50.15',on:true},{n:'Phone-01',i:'devices',link:'5 GHz',ip:'192.168.50.16',on:true},{n:'Tablet-01',i:'devices',link:'5 GHz',ip:'192.168.50.17',on:true}];
const linked=c=>c.link==='有線'||S.bands.find(b=>b[1]===c.link)[2];

/* ---------- Theme ---------- */
function applyTheme(t,save){
  D.documentElement.dataset.theme=t;const dk=t==='dark';
  if(save)try{localStorage.setItem('rw-theme',t)}catch(e){}
  setIcon($('themeIc'),dk?'screen-brightness':'sleeping');
  $('themeBtn').title=dk?'切換為淺色主題':'切換為深色主題';$('themeBtn').setAttribute('aria-label',$('themeBtn').title);
  setSw($('darkTg'),dk);drawAll();drawDonut();
}
function applyColor(c,save){
  D.documentElement.dataset.color=c;if(save)try{localStorage.setItem('rw-color',c)}catch(e){}
  qa('.swatches button').forEach(b=>b.setAttribute('aria-checked',b.dataset.c===c));ins.o.series[1].tone=c==='rose'?'blue':'red';drawAll();drawDonut();
}
const isRose=()=>D.documentElement.dataset.color==='rose';
const swatches=()=>`<span class="swatches" role="radiogroup" aria-label="配色">${[['blue','標準藍'],['rose','紅紫']].map(([c,n])=>`<button type="button" role="radio" data-c="${c}" title="${n}" aria-label="${n}" aria-checked="${(D.documentElement.dataset.color==='rose')===(c==='rose')}"></button>`).join('')}</span>`;
D.addEventListener('click',e=>{const b=e.target.closest('.swatches [data-c]');if(b)applyColor(b.dataset.c,true)});
$('colorRow').innerHTML='<span>配色</span>'+swatches();
const flipTheme=()=>applyTheme(D.documentElement.dataset.theme==='dark'?'light':'dark',true);
$('themeBtn').onclick=$('darkTg').onclick=flipTheme;

/* ---------- Popups ---------- */
const pops=[['setBtn','setMenu'],['addBtn','cardMenu'],['dataBtn','dataMenu'],['helpBtn','helpPop'],['moreBtn','moreMenu']];
const closePops=x=>pops.forEach(([b,m])=>{if(m!==x){$(m).hidden=true;$(b).setAttribute('aria-expanded',false)}});
pops.forEach(([b,m])=>{$(b).onclick=()=>{closePops(m);$(m).hidden=!$(m).hidden;$(b).setAttribute('aria-expanded',!$(m).hidden)};$(m).addEventListener('click',e=>{if(e.target.closest('button.row'))closePops()})});
D.addEventListener('click',e=>{if(!e.target.closest('.anchor')){closePops();$('results').hidden=true}});

/* ---------- Dialog ---------- */
let onYes=null,backTo=null;
function dialog({t,p='',f='',yes='確定',fn}){backTo=D.activeElement;$('dlgT').textContent=t;$('dlgP').textContent=p;$('dlgF').innerHTML=f;$('dlgYes').textContent=yes;$('dlgNo').hidden=false;$('dlgA').hidden=false;$('dlgBar').hidden=true;$('overlay').hidden=false;onYes=fn;($('dlgF').querySelector('input')||$('dlgNo')).focus()}
function closeDlg(){$('overlay').hidden=true;if(backTo&&backTo.isConnected)backTo.focus()}
$('dlgNo').onclick=closeDlg;
$('overlay').firstElementChild.onsubmit=e=>{e.preventDefault();if(onYes()!==false)closeDlg()};
function progress(t,p,ms,done){$('dlgT').textContent=t;$('dlgP').textContent=p;$('dlgF').innerHTML='';$('dlgA').hidden=true;$('dlgBar').hidden=false;const b=$('dlgBar').firstElementChild;let n=0;b.style.width=0;const k=setInterval(()=>{n+=10;b.style.width=n+'%';if(n>=100){clearInterval(k);setTimeout(done,300)}},ms/10)}
D.addEventListener('keydown',e=>{
  if(!$('overlay').hidden){
    if($('dlgA').hidden){if(e.key==='Tab')e.preventDefault();return}
    if(e.key==='Escape'&&!$('dlgNo').hidden)closeDlg();
    if(e.key==='Tab'){const f=qa('input,select,button',$('overlay')).filter(x=>x.offsetParent),i=f.indexOf(D.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
    return}
  if(e.key==='Escape'){if(pops.some(([,m])=>!$(m).hidden))closePops();else if(!$('drawer').hidden)closeDrawer();else if($('insight').classList.contains('full'))full(false)}
});
$('rebootBtn').onclick=()=>dialog({t:'重新啟動路由器？',p:'所有裝置會中斷連線約 2 分鐘。',yes:'重新啟動',fn(){progress('正在重新啟動','請勿拔除電源。',2500,()=>{closeDlg();stamp();toast('路由器已重新啟動')});return false}});
$('logoutBtn').onclick=()=>dialog({t:'登出？',p:'之後需要重新登入才能管理這台路由器。',yes:'登出',fn(){$('dlgT').textContent='已登出';$('dlgP').textContent='原型沒有登入頁面。';$('dlgNo').hidden=true;$('dlgYes').textContent='回到網路地圖';onYes=()=>true;return false}});

/* ---------- WAN ---------- */
const WANROWS=[['ethernet','WAN 連接埠','10G WAN/LAN-1',1],['link','連接類型','自動取得 IP',1],['location','WAN IP','192.168.55.91'],['layer','子網路遮罩','255.255.255.0'],['login','閘道器','192.168.55.1'],['harddrive','DNS','192.168.55.1']];
function drawWan(){
  const v=S.wan;setSw($('wanTg'),v);['wan','tWan'].forEach(i=>$(i).classList.toggle('is-error',!v));
  qa('[data-wanicon]').forEach(e=>e.src=`asus2027/img/status-${v?'success':'error'}.svg`);
  qa('[data-wanst]').forEach(e=>{e.textContent=v?'已連線':'已中斷';e.className='badge '+(v?'ok':'bad')});
  qa('[data-ip]').forEach(e=>e.textContent=v?e.dataset.ip:'無 IP');
  qa('[data-wanst2]').forEach(e=>{e.textContent=v?'已連線':'已中斷';e.className=v?'t-green':'t-red'});
  qa('[data-wansub]').forEach(e=>e.textContent=v?'自動取得 IP · 192.168.55.91':'開啟後會重新連線');
  qa('[data-wire]').forEach((e,i)=>e.classList.toggle('off',!v&&i===0));
  $('wanRows').innerHTML=WANROWS.map(r=>`<div class="kv"><dt>${icon(r[0],'s16')}${r[1]}</dt><dd>${v||r[3]?r[2]:'—'}</dd></div>`).join('')+`<div class="kv"><dt>${icon('language','s16')}DDNS</dt><dd><button class="link" data-open="ddns">前往設定${icon('next','s16')}</button></dd></div>`;
  drawPorts();
}
function setWan(v,done){if(v){S.wan=true;drawWan();toast('網際網路已連線');done&&done()}else dialog({t:'關閉網際網路連線？',p:'開啟之前，所有裝置都無法上網。',yes:'關閉連線',fn(){S.wan=false;drawWan();done&&done()}})}
$('wanTg').onclick=()=>setWan(!S.wan);
$('wanPort').onclick=()=>{const b=D.querySelector('[data-port="0"]');b.classList.add('hl');b.scrollIntoView({block:'center'});setTimeout(()=>b.classList.remove('hl'),2500)};
$('diagBtn').onclick=()=>dialog({t:'執行網路診斷？',p:'會依序檢查 WAN 連接埠、閘道器、DNS 與網際網路。',yes:'開始診斷',fn(){progress('正在診斷','檢查中，大約需要幾秒。',1500,()=>{$('dlgBar').hidden=true;$('dlgA').hidden=false;$('dlgNo').hidden=true;$('dlgYes').textContent='完成';$('dlgT').textContent=S.wan?'沒有發現問題':'網際網路連線已關閉';$('dlgP').textContent=S.wan?'WAN 連接埠、閘道器、DNS 與網際網路都正常。':'WAN 連接埠正常。請在「主要 WAN」開啟連線。';onYes=()=>true;$('dlgYes').focus()});return false}});

/* ---------- Ports ---------- */
const PORTS=[['10G','WAN/LAN-1',1,'10 Gbps',1],['2.5G','WAN/LAN-1',0,'',1],['2.5G','LAN-2',0],['2.5G','LAN-3',1,'2.5 Gbps'],['2.5G','LAN-4',1,'1 Gbps'],['1G','LAN-5',0],['10G','LAN-6',1,'10 Gbps'],['','USB2.0',0,'',0,'usb'],['','USB3.0',1,'5 Gbps',0,'usb']];
const portState=(p,i)=>i===8&&!S.usb?'off':!p[2]?'off':i===0&&!S.wan?'orange':'green';
const PST={green:'已連線',orange:'提示',off:'未插入'};
function drawPorts(){$('ports').innerHTML=PORTS.map((p,i)=>{const s=portState(p,i);return`<li><button data-port="${i}" class="${s==='off'?'off':''}" title="${p[0]} ${p[1]}：${PST[s]}"><span class="t-${s}">${icon(p[5]||(p[2]?'ethernet':'no-ethernet'))}</span>${p[4]?icon('language','s16 globe'):''}<small>${p[0]}<br>${p[1].replace(/LAN-\d/,"<span class=\"nb\">$&</span>")}</small><span class="sr">${PST[s]}${p[4]?'，可作為 WAN':''}</span></button></li>`}).join('')}
$('ports').onclick=e=>{const b=e.target.closest('[data-port]');if(b)open_('port',+b.dataset.port)};

/* ---------- Clients and bands ---------- */
const ROSE={light:['#FF7367','#D40059 .4','#790071 1'],dark:['#FFB3CA','#E8587C .35','#CA00BD 1']};
const LIN={light:{blue:['#00E1FF','#007CE2 .25','#006AFF .5','#0022FF .8','#0D00FF 1'],green:['#C0F50C','#21B293 .35','#16776F .75','#036FAA 1']},dark:{blue:['#00E1FF','#007CE2 .25','#006AFF .5','#2240FF 1'],green:['#C0F50C','#99CAC0 .25','#21B293 .5','#0377B5 1']}};
function drawDonut(){
  const on=clients.filter(c=>c.on&&linked(c)),wd=on.filter(c=>c.link==='有線').length,wl=on.length-wd,R=44,C=2*Math.PI*R,t=wd+wl,both=wd&&wl,gap=both?15:0;let at=0,s='';
  [['blue',wd],['green',wl]].forEach(([k,n])=>{if(!n)return;const L=C*n/t;s+=`<circle cx="52" cy="52" r="${R}" fill="none" stroke="url(#dn${k})" stroke-width="10" stroke-linecap="${both?'round':'butt'}" stroke-dasharray="${L-gap} ${C}" transform="rotate(${(at+gap/2)/C*360-90} 52 52)"/>`;at+=L});
  const th=D.documentElement.dataset.theme,g={...LIN[th],...(isRose()&&{blue:ROSE[th]})};
  $('donut').innerHTML='<defs>'+['blue','green'].map(k=>`<linearGradient id="dn${k}" x2="0" y2="1">${g[k].map(x=>{const[c,o=0]=x.split(' ');return`<stop offset="${o}" stop-color="${c}"/>`}).join('')}</linearGradient>`).join('')+'</defs>'+(s||'<circle cx="52" cy="52" r="44" fill="none" stroke="var(--track)" stroke-width="10"/>');
  qa('[data-online]').forEach(e=>e.textContent=t);$('nWd').textContent=wd;$('nWl').textContent=wl;
  $('bandRows').innerHTML=S.bands.map(b=>`<div class="kv"><dt>${icon('wifi_on','s16')}${b[1]}${b[2]?'':'（已關閉）'}</dt><dd>${on.filter(c=>c.link===b[1]).length}</dd></div>`).join('');
}
function drawClients(){
  drawDonut();
  $('topClients').innerHTML=clients.slice(0,5).map((c,i)=>`<li><button data-client="${i}" class="${c.on&&linked(c)?'':'off'}">${icon(c.i,'s20')}${esc(c.n)}</button></li>`).join('');
  $('bandChips').innerHTML=S.bands.map((b,i)=>`<button class="btn-secondary pill" data-band="${i}" aria-pressed="${b[2]}" title="${b[2]?'關閉':'開啟'} ${b[1]}">${b[0]}</button>`).join('')+`<button class="btn-secondary pill" data-mlo aria-pressed="${S.mlo}" title="${S.mlo?'關閉':'開啟'} WiFi 8">WiFi 8</button>`;
  $('ssid').textContent=S.ssid;
}
$('topClients').onclick=e=>{const b=e.target.closest('[data-client]');if(b)open_('client',+b.dataset.client)};
function setBand(i,v,done){const b=S.bands[i],n=clients.filter(c=>c.on&&c.link===b[1]).length,go=()=>{b[2]=v;drawClients();toast(`${b[1]} 已${v?'開啟':'關閉'}`);done&&done()};if(!v&&n)dialog({t:`關閉 ${b[1]}？`,p:`有 ${n} 台裝置正在使用這個頻段，會中斷連線。`,yes:'關閉頻段',fn:go});else go()}
const setMlo=v=>{S.mlo=v;drawClients();toast('WiFi 8 已'+(v?'開啟':'關閉'))};
$('bandChips').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('mlo'in b.dataset)setMlo(!S.mlo);else setBand(+b.dataset.band,!S.bands[b.dataset.band][2])};

/* ---------- DNS ---------- */
let dns=[['Google','8.8.8.8',3.9],['HiNet','168.95.1.1',4.08],['Google','8.8.4.4',4.35],['Cloudflare','1.1.1.1',5.77],['Cloudflare','1.0.0.1',9.7]],dnsDel=false;
function drawDns(){
  $('dnsList').innerHTML=dns.map((d,i)=>`<li><div class="kv"><span>${esc(d[0])} <span class="caption">${esc(d[1])}</span></span>${dnsDel?`<button class="inline-btn" data-x="${i}" aria-label="刪除 ${esc(d[0])} ${esc(d[1])}">${icon('close','s16')}</button>`:`<b>${d[2]==null?'測試中':d[2]<0?'逾時':d[2].toFixed(2)+' ms'}</b>`}</div><div class="progress"><i style="width:${d[2]>0?Math.min(100,d[2]/30*100):0}%"></i></div></li>`).join('')||'<li class="caption">沒有 DNS 伺服器。按下方的新增圖示加入。</li>';
  $('dnsDel').setAttribute('aria-pressed',dnsDel);$('dnsDel').disabled=!dns.length;
}
function runDns(){if($('dnsRun').disabled||!dns.length)return;$('dnsRun').disabled=true;dns.forEach(d=>d[2]=null);drawDns();const list=dns;setTimeout(()=>{list.forEach(d=>d[2]=S.wan?rnd(3.5,11):-1);dns.sort((a,b)=>a[2]-b[2]);$('dnsRun').disabled=false;drawDns()},900)}
$('dnsRun').onclick=runDns;
$('dnsDel').onclick=()=>{dnsDel=!dnsDel;drawDns()};
$('dnsList').onclick=e=>{const b=e.target.closest('[data-x]');if(b){const d=dns.splice(+b.dataset.x,1)[0];if(!dns.length)dnsDel=false;drawDns();toast(`已刪除 ${d[0]} ${d[1]}`)}};
const isIp=v=>/^(\d{1,3}\.){3}\d{1,3}$/.test(v)&&v.split('.').every(n=>n<256);
$('dnsAdd').onclick=()=>dialog({t:'新增 DNS 伺服器',f:'<label>名稱<input class="field" id="fN" maxlength="16" placeholder="例如 Quad9"></label><label>IP 位址<input class="field" id="fI" inputmode="decimal" placeholder="例如 9.9.9.9"></label><p class="err" id="fE" role="alert"></p>',yes:'新增',fn(){const n=$('fN').value.trim(),i=$('fI').value.trim();if(!n||!isIp(i)){$('fE').textContent=!n?'請輸入名稱。':'請輸入正確的 IP 位址，例如 9.9.9.9。';return false}if(dns.some(d=>d[1]===i)){$('fE').textContent='清單中已有這個 IP 位址。';return false}dns.push([n,i,null]);dnsDel=false;runDns()}});

/* ---------- USB ---------- */
function drawUsb(){
  qa('[data-usbst]').forEach(e=>{e.textContent=S.usb?'已掛載':'已移除';e.className='badge '+(S.usb?'ok':'off')});
  $('usbBody').hidden=!S.usb;$('usbEmpty').hidden=S.usb;$('usbEdit').disabled=!S.usb;
  $('usbEject').title=S.usb?'安全移除':'重新掛載';$('usbEject').setAttribute('aria-label',$('usbEject').title);
  $('usbRows').innerHTML=[['usb','裝置名稱','Kingston HyperX Savage'],['tag','磁碟標籤',S.label],['harddrive','可用容量','55.33 GB'],['harddrive','總容量','58.62 GB']].map(r=>`<div class="kv"><dt>${icon(r[0],'s16')}${r[1]}</dt><dd>${esc(r[2])}</dd></div>`).join('');
  drawPorts();
}
const editUsb=done=>dialog({t:'編輯磁碟標籤',f:`<label>磁碟標籤<input class="field" id="fL" maxlength="11" value="${esc(S.label)}"></label><p class="err" id="fE" role="alert"></p>`,yes:'儲存',fn(){const v=$('fL').value.trim();if(!v){$('fE').textContent='請輸入磁碟標籤。';return false}S.label=v;drawUsb();toast('磁碟標籤已儲存');done&&done()}});
const ejectUsb=done=>{if(!S.usb){S.usb=true;drawUsb();toast('USB 3.0 已掛載');done&&done();return}dialog({t:'安全移除 USB 3.0？',p:'移除後，網路上的裝置無法再存取這個磁碟。',yes:'安全移除',fn(){S.usb=false;drawUsb();toast('可以拔除 USB 裝置');done&&done()}})};
$('usbEdit').onclick=()=>editUsb();$('usbEject').onclick=()=>ejectUsb();

/* ---------- Aura ---------- */
const MODES=[['static','恆亮','blue_light_filter'],['breath','呼吸','sleeping'],['wave','波浪','fan_balanced'],['custom','自訂','customize-key-in'],['rainbow','彩虹','theme'],['music','音樂','music']];
function drawAura(){
  const a=$('aura'),h=+$('hue').value,m=MODES[S.mode][0],b=+$('bright').value,s=+$('speed').value;
  a.dataset.m=m;a.classList.toggle('off',!S.aura);setSw($('auraTg'),S.aura);
  a.style.setProperty('--a',b/100);a.style.setProperty('--t',(m==='music'?1.4:6)/s+'s');
  qa('i',a).forEach((x,i)=>{x.style.setProperty('--c',`hsl(${m==='rainbow'?i*30:m==='custom'?h+(i%2?60:0):h} 100% 55%)`);x.style.animationDelay=m==='wave'?-i*.15+'s':m==='music'?-(i*7%12)*.13+'s':'0s'});
  $('modes').innerHTML=MODES.slice(S.modeAt,S.modeAt+4).map((x,i)=>`<button role="radio" data-m="${i+S.modeAt}" aria-checked="${i+S.modeAt===S.mode}" aria-label="${x[1]}" title="${x[1]}" ${S.aura?'':'disabled'}>${icon(x[2])}</button>`).join('');
  $('modePrev').disabled=S.modeAt===0;$('modeNext').disabled=S.modeAt>=MODES.length-4;
  $('hue').disabled=!S.aura||m==='rainbow';$('bright').disabled=!S.aura;$('speed').disabled=!S.aura||m==='static'||m==='custom';$('brightV').textContent=b+'%';$('speedV').textContent=s;
}
$('auraTg').onclick=()=>{S.aura=!S.aura;drawAura()};
$('modes').onclick=e=>{const b=e.target.closest('[data-m]');if(b){S.mode=+b.dataset.m;drawAura();D.querySelector(`#modes [data-m="${S.mode}"]`).focus()}};
$('modePrev').onclick=()=>{S.modeAt--;drawAura()};$('modeNext').onclick=()=>{S.modeAt++;drawAura()};
['hue','bright','speed'].forEach(i=>$(i).oninput=drawAura);
$('auraMoreBtn').onclick=()=>{const m=$('auraMore'),b=$('auraMoreBtn');m.hidden=!m.hidden;b.setAttribute('aria-expanded',!m.hidden);b.firstElementChild.textContent=m.hidden?'顯示更多':'顯示較少';setIcon(b.lastElementChild,m.hidden?'expand':'collapse')};

/* ---------- Charts: guide style from System Information (grid lines, straight segments, area on the active series) ---------- */
function Chart(box,legend,o){
  const st={hi:0,at:null};
  function draw(){
    const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
    const dk=D.documentElement.dataset.theme==='dark'?'-dark':'',S0=o.series,n=S0[0].data.length;
    if(o.legend)o.legend(legend,S0,st);
    const L=o.left,R=W-(o.right||8),T=12,B=H-22,x=i=>L+(R-L)*(n>1?i/(n-1):0),y=(v,q)=>B-(B-T)*Math.min(v/q.max,1);
    const at=st.at==null?n-1:Math.min(st.at,n-1),k=o.ticks;let s='';
    for(let i=0;i<=k;i++){const yy=B-(B-T)*i/k,a=S0[0],b=S0[1];s+=`<line x1="${L}" x2="${R}" y1="${yy}" y2="${yy}" style="stroke:var(--sep)"/><text x="0" y="${yy+4}">${a.fmt(a.max*i/k)}</text>`;if(o.right>20)s+=`<text x="${R+8}" y="${yy+4}">${b.fmt(b.max*i/k)}</text>`}
    const pts=q=>q.data.map((v,i)=>x(i).toFixed(1)+','+y(v,q).toFixed(1)).join(' ');
    S0.forEach((q,i)=>{const act=i===st.hi,col=`var(--${q.tone})`,id=box.id+i,few=n<=16;
      if(act||o.both)s+=`<clipPath id="${id}"><polygon points="${x(0)},${B} ${pts(q)} ${x(n-1)},${B}"/></clipPath><image href="asus2027/img/gradient-${q.tone==="blue"&&isRose()?"rose":q.tone}${dk}.svg" x="${L}" y="${T}" width="${Math.max(R-L,0)}" height="${Math.max(B-T,0)}" preserveAspectRatio="none" opacity="${act?.25:.1}" clip-path="url(#${id})"/>`;
      s+=`<g style="opacity:${act||o.both?1:'var(--line-2)'}"><polyline points="${pts(q)}" fill="none" style="stroke:${col}"/>${few?q.data.map((v,j)=>`<circle cx="${x(j)}" cy="${y(v,q)}" r="${act&&j===at?6:act?4:3}" style="fill:${col};stroke:var(--bg-1)"/>`).join(''):''}</g>`});
    const q=S0[st.hi],v=q.data[at];
    if(n>16)s+=`<circle cx="${x(at)}" cy="${y(v,q)}" r="6" style="fill:var(--${q.tone});stroke:var(--bg-1)"/>`;
    const t=(q.tip||q.fmt)(v),tw=t.length*6+14,tx=Math.max(L,Math.min(x(at)-tw/2,W-tw)),ty=Math.max(y(v,q)-26,-6),bg={blue:'--blue-subtle',green:'--green-tint',orange:'--orange-tint',red:'--red-tint'}[q.tone];
    s+=`<rect x="${tx}" y="${ty}" width="${tw}" height="16" rx="4" style="fill:var(${bg})"/><text class="tip" x="${tx+tw/2}" y="${ty+11.5}" text-anchor="middle" style="fill:var(--${q.tone})">${t}</text>`;
    let lab=o.labels();if(lab.length>2&&(R-L)/(lab.length-1)<84)lab=lab.length%2?lab.filter((_,i)=>i%2===0):[lab[0],lab.at(-1)];lab.forEach((l,i)=>s+=`<text x="${L+(R-L)*i/(lab.length-1)}" y="${H-3}" text-anchor="${i===0?'start':i===lab.length-1?'end':'middle'}">${l}</text>`);
    box.innerHTML=`<svg role="img" aria-label="${S0.map(q=>q.name+' '+(q.tip||q.fmt)(q.data[n-1])).join('，')}">${s}</svg>`;
  }
  box.onpointermove=e=>{const r=box.getBoundingClientRect(),n=o.series[0].data.length,k=Math.round((e.clientX-r.left-o.left)/(r.width-(o.right||8)-o.left)*(n-1)),v=Math.max(0,Math.min(n-1,k));if(v!==st.at){st.at=v;draw()}};
  box.onpointerleave=()=>{st.at=null;draw()};
  legend.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){st.hi=+b.dataset.s;draw();legend.querySelector(`[data-s="${st.hi}"]`).focus()}});
  new ResizeObserver(draw).observe(box);
  return{draw,o,push(v){o.series.forEach((q,i)=>{q.data.push(v[i]);q.data.shift()});draw()}};
}
const rows=val=>(el,ser,st)=>el.innerHTML=ser.map((q,i)=>`<button data-s="${i}" aria-pressed="${i===st.hi}"><span class="dot t-${q.tone}"></span><span>${q.name}</span><b>${val(q,i)}</b><span class="badge busy">${S.live?'剛剛':'已暫停'}</span></button>`).join('');
const pct=v=>Math.round(v)+'%',last=a=>a[a.length-1];
const cpu=[5,5,5,5,5,5,4,4,5,5,10],ram=[41,41,41,41,41,41,41,41,42,42,41];
const sys=Chart($('sysChart'),$('sysLegend'),{left:40,ticks:4,labels:()=>['15 分鐘前','現在'],series:[{name:'CPU',tone:'blue',max:100,fmt:pct,data:cpu},{name:'RAM',tone:'green',max:100,fmt:pct,data:ram}],legend:rows(q=>pct(last(q.data)))});
const mb=v=>v>=1||v===0?v.toFixed(1)+' MB':Math.round(v*1000)+' KB';
const use=[.6,.4,.5,5.8,8.2,.4,9.1,6.4,8.3,1.5,2.1,1.8,7.7,2.6,1.6,1.9,1.5,1.4,1.3,5,3.2,1.6,1.1,.5,.3,.3,.4,.3,.6,.3946],wlN=Array(30).fill(3);
const tr=Chart($('trChart'),$('trLegend'),{left:52,right:28,ticks:3,labels:()=>['15 分鐘前','10 分鐘前','5 分鐘前','現在'],series:[{name:'使用量',tone:'blue',max:9.6,fmt:mb,data:use},{name:'無線連接',tone:'green',max:3,fmt:v=>String(Math.round(v)),tip:v=>Math.round(v)+' 台',data:wlN}],legend:rows((q,i)=>i?Math.round(last(q.data))+' 台':mb(last(q.data)))});

/* ---------- WiFi Insight ---------- */
const now0=Date.now(),FREQ=['2402 - 2494 MHz','5150 - 5895 MHz','5925 - 6425 MHz','6425 - 7125 MHz'],CHS=[['1','4','1','3'],['36','100','36','149'],['37','5','37','69'],['101','133','101','165']],BWS=['20MHz','160MHz','320MHz','320MHz'],BASE=[[62,100,17],[30,55,9],[8,22,4],[5,15,3]];
const HR=[0,4.66,5.41,6.21].map(h=>new Date(now0-h*36e5)),RNG=[['10m',10],['1H',60],['12H',720],['1D',1440]],store={};
const gen=(b,h)=>{const[a,c,r]=BASE[b],k=1-h*.12;return[Array.from({length:60},()=>rnd(a,c)*k),Array.from({length:60},()=>rnd(r*.75,r*1.15)*k)]};
const insData=()=>store[[S.band,S.range,S.hist]]??=gen(S.band,S.hist);
const ins=Chart($('insChart'),$('insLegend'),{left:44,ticks:4,both:true,series:[{name:'頻道使用率',tone:'orange',max:100,fmt:pct,data:[0]},{name:'頻道內干擾',tone:'red',max:100,fmt:pct,data:[0]}],
  labels:()=>{const m=RNG[S.range][1],e=S.hist?HR[S.hist].getTime():Date.now();return[4,3,2,1,0].map(i=>{const d=new Date(e-m*6e4*i/4);return p2(d.getHours())+':'+p2(d.getMinutes())})},
  legend:(el,ser,st)=>el.innerHTML=ser.map((q,i)=>`<button class="t-${q.tone}" data-s="${i}" aria-pressed="${i===st.hi}"><span class="dot"></span><span>${q.name}</span></button>`).join('')});
const stampOf=d=>`${d.getFullYear()}/${p2(d.getMonth()+1)}/${p2(d.getDate())} ${hms(d)}`;
function drawIns(){
  const b=S.bands[S.band][1];
  $('bandTabs').innerHTML=S.bands.map((x,i)=>`<button role="tab" data-b="${i}" aria-selected="${i===S.band}">${x[1]}</button>`).join('');
  $('insBand').textContent=b;$('insFreq').textContent=FREQ[S.band];$('insTitle').textContent=b+' 頻道內干擾';
  $('hist').innerHTML=HR.map((d,i)=>`<button role="radio" data-h="${i}" aria-checked="${i===S.hist}"><span class="kv"><span class="caption">${stampOf(d)}</span>${i?'':'<span class="badge ok">現在</span>'}</span><b>頻道 ${CHS[S.band][i]} / ${BWS[S.band]}</b></button>`).join('');
  $('ranges').innerHTML=RNG.map((r,i)=>`<button class="btn-secondary" role="radio" data-r="${i}" aria-checked="${i===S.range}">${r[0]}</button>`).join('');
  setSw($('detTg'),S.detect);$('detBadge').textContent=S.hist?'歷史紀錄':S.detect?'偵測中':'已停止偵測';$('detBadge').className='badge '+(S.hist||!S.detect?'off':'ok');
  const g=insData();ins.o.series[0].data=g[0];ins.o.series[1].data=g[1];ins.draw();
}
$('bandTabs').onclick=e=>{const b=e.target.closest('[data-b]');if(b){S.band=+b.dataset.b;S.hist=0;drawIns()}};
$('hist').onclick=e=>{const b=e.target.closest('[data-h]');if(b){S.hist=+b.dataset.h;drawIns()}};
$('ranges').onclick=e=>{const b=e.target.closest('[data-r]');if(b){S.range=+b.dataset.r;drawIns()}};
$('detTg').onclick=()=>{S.detect=!S.detect;drawIns()};
function full(v){$('insight').classList.toggle('full',v);setIcon($('fullIc'),v?'shrink':'enlarge');$('fullBtn').title=v?'結束全螢幕':'全螢幕';$('fullBtn').setAttribute('aria-label',$('fullBtn').title)}
$('fullBtn').onclick=()=>full(!$('insight').classList.contains('full'));
$('optBtn').onclick=()=>dialog({t:`最佳化 ${S.bands[S.band][1]} 頻道？`,p:'路由器會改用干擾較少的頻道，這個頻段的裝置會短暫斷線。',yes:'最佳化',fn(){const alt=['6','52','85','197'];CHS[S.band].unshift(alt[S.band]);CHS[S.band].pop();BASE[S.band]=BASE[S.band].map(v=>v*.6);Object.keys(store).forEach(k=>k.startsWith(S.band+',')&&delete store[k]);S.hist=0;drawIns();toast('已切換到頻道 '+CHS[S.band][0])}});
$('clrIns').onclick=()=>{store[[S.band,S.range,S.hist]]=[Array(60).fill(0),Array(60).fill(0)];drawIns();toast('干擾紀錄已清除')};

/* ---------- Card visibility, data, refresh ---------- */
const cards=qa('[data-card]');
$('cardMenu').innerHTML=cards.map((c,i)=>`<li><span>${c.dataset.card}</span>${sw(true,`data-n="${i}"`,c.dataset.card)}</li>`).join('');
const showCard=(i,v)=>{cards[i].hidden=!v;setSw(D.querySelector(`[data-n="${i}"]`),v);drawAll()};
$('cardMenu').onclick=e=>{const t=e.target.closest('[data-n]');if(t)showCard(+t.dataset.n,cards[t.dataset.n].hidden)};
$('exportBtn').onclick=()=>{const b=new Blob([JSON.stringify({time:new Date().toISOString(),wan:S.wan,cpu,ram,trafficMB:use,dns:dns.map(([name,ip,ms])=>({name,ip,ms})),clients:clients.map(({n,link,ip,on})=>({name:n,link,ip,internet:on}))},null,2)],{type:'application/json'}),a=D.createElement('a');a.href=URL.createObjectURL(b);a.download='gt-bn98-pro-network.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('數據已匯出')};
$('clearBtn').onclick=()=>dialog({t:'清除圖表紀錄？',p:'系統資訊與流量監控會從零開始記錄，無法復原。',yes:'清除',fn(){[cpu,ram,use].forEach(a=>a.fill(0));drawAll();toast('圖表紀錄已清除')}});
const stamp=()=>$('updated').textContent=hms(new Date());
function tick(){sys.push([rnd(4,14),rnd(40.6,42.4)]);tr.push([S.wan?(Math.random()<.2?rnd(3,8):rnd(.2,1.6)):0,+$('nWl').textContent]);if(S.detect&&!S.hist){const g=insData(),[a,c,r]=BASE[S.band];g[0].push(rnd(a,c));g[0].shift();g[1].push(rnd(r*.75,r*1.15));g[1].shift();ins.draw()}stamp()}
$('refreshBtn').onclick=()=>{tick();runDns();toast('已更新')};
$('liveTg').onclick=()=>{S.live=!S.live;setSw($('liveTg'),S.live);drawAll()};
function drawAll(){sys.draw();tr.draw();ins.draw()}
const clock=()=>{const d=new Date();$('clock').textContent=`${hms(d)} 週${'日一二三四五六'[d.getDay()]}`};
setInterval(clock,1000);setInterval(()=>S.live&&tick(),4000);

/* ---------- Drawer: every menu item and detail link opens here ---------- */
const block=(...r)=>`<div class="block">${r.join('')}</div>`,kv=(a,b)=>`<div class="kv"><span>${a}</span><span>${b}</span></div>`,cap=t=>`<p class="caption">${t}</p>`;
const tg=(l,on,attr)=>kv(l,sw(on,attr,l)),opt=(l,k)=>tg(l,S.opt[k],`data-opt="${k}"`);
const sel=(l,k,a)=>kv(l,`<select class="field" data-sel="${k}" aria-label="${l}">${a.map(x=>`<option ${x===S.opt[k]?'selected':''}>${x}</option>`).join('')}</select>`);
const act=(l,a)=>`<button class="btn-secondary" data-act="${a}">${l}</button>`,pri=(l,a)=>`<button class="btn-primary center" data-act="${a}">${l}</button>`;
let wiz=0;
const VIEWS={
  wizard:['網路設定精靈','gesture_click',()=>[
    cap(`步驟 ${wiz+1} / 3`),
    [block(kv('偵測到的連線','自動取得 IP'),kv('WAN 連接埠','10G WAN/LAN-1')),block(`<label class="kv"><span>網路名稱</span><input class="field" id="wzS" maxlength="32" value="${esc(S.ssid)}"></label>`),block(kv('連線類型','自動取得 IP'),kv('網路名稱',esc(S.ssid)))][wiz],
    `<div class="dialog-actions">${wiz?'<button class="btn-secondary pill" data-act="wzPrev">上一步</button>':''}<button class="btn-primary" data-act="wzNext">${wiz<2?'下一步':'完成'}</button></div>`].join('')],
  aimesh:['AiMesh','wireless',()=>block(kv('主路由器','GT-BN98 Pro'),kv('節點',S.mesh.length))+S.mesh.map((m,i)=>block(kv(icon('wireless','s20')+m,act('移除','meshDel:'+i)))).join('')+(S.mesh.length?'':cap('目前沒有節點。把 AiMesh 路由器接上電源並放在 3 公尺內，再開始搜尋。'))+pri('搜尋節點','mesh')],
  clients:['用戶端狀態','monitor',()=>cap('關閉開關會暫停該裝置上網。')+clients.map((c,i)=>block(kv(icon(c.i,'s20')+esc(c.n),sw(c.on,`data-cl="${i}"`,c.n+' 上網')),cap(`${c.link}${linked(c)?'':'（頻段已關閉）'} · ${c.ip}`))).join('')],
  client:[i=>clients[i].n,i=>clients[i].i,i=>{const c=clients[i];return block(kv('連線方式',c.link),kv('IP 位址',c.ip),tg('允許上網',c.on,`data-cl="${i}"`))+act('重新命名','rename:'+i)}],
  qoe:['自適應 QoE','fan_performance',()=>block(opt('啟用自適應 QoE','qoe'),sel('優先順序','qoeMode',['遊戲','影音串流','在家工作','網頁瀏覽']))+cap('頻寬不足時，優先順序較高的用途會先取得頻寬。')],
  network:['網路','language',()=>block(kv('主網路',esc(S.ssid)),act('變更網路名稱','ssid'))+block(...S.bands.map((b,i)=>tg(b[1],b[2],`data-bd="${i}"`)),tg('WiFi 8',S.mlo,'data-mlo2'))+block(opt('訪客網路','guest'))],
  vpn:['VPN','lock',()=>block(opt('VPN 伺服器','vpn'),sel('通訊協定','vpnType',['WireGuard','OpenVPN','IPSec']))+cap('開啟後，外出時可以安全連回家中網路。')],
  ta:['Traffic Analyzer 流量分析','summary',()=>block(opt('記錄流量','ta'),kv('最近 15 分鐘',mb(use.reduce((a,b)=>a+b,0))),kv('最高',mb(Math.max(...use))),kv('平均',mb(use.reduce((a,b)=>a+b,0)/use.length)))+act('前往流量監控','goTraffic')],
  protect:['AiProtection 智慧安全防護','shield',()=>block(opt('封鎖惡意網站','ap1'),opt('雙向 IPS','ap2'),opt('偵測並封鎖受感染裝置','ap3'))+pri('掃描安全性','scan')],
  parent:['家長電腦控制程式','member',()=>cap('暫停後，該裝置無法上網，直到你重新開啟。')+block(...clients.map((c,i)=>tg(icon(c.i,'s20')+esc(c.n),c.on,`data-cl="${i}"`)))],
  game:['電競加速','game',()=>block(opt('啟用電競加速','boostOn'),sel('加速裝置','boost',clients.map(c=>c.n)))+cap('加速裝置的封包會優先傳送。')],
  settings:['設定','setting',()=>block(tg('深色主題',D.documentElement.dataset.theme==='dark','data-dark'),kv('配色',swatches()),opt('自動更新韌體','upd'),opt('機身指示燈','led'))+act('重新啟動','reboot')],
  wan:['主要 WAN','language',()=>block(tg('網際網路連線',S.wan,'data-wn'))+block(...WANROWS.map(r=>kv(r[1],S.wan||r[3]?r[2]:'—')))+act('執行網路診斷','diag')],
  ddns:['DDNS','language',()=>cap('用固定網址連回家中網路，不必記 IP 位址。')+block(kv('狀態',S.ddns?'<span class="badge ok">已啟用</span>':'<span class="badge off">未設定</span>'),kv('主機名稱',S.ddns?esc(S.ddns)+'.asuscomm.com':'—'))+pri(S.ddns?'變更主機名稱':'設定 DDNS','ddns')],
  usb:['USB 3.0','usb',()=>block(kv('裝置名稱','Kingston HyperX Savage'),kv('磁碟標籤',esc(S.label)),kv('可用容量',S.usb?'55.33 GB':'—'),kv('總容量','58.62 GB'))+(S.usb?act('編輯磁碟標籤','usbEdit'):'')+act(S.usb?'安全移除':'重新掛載','usbEject')],
  port:[i=>(PORTS[i][0]+' '+PORTS[i][1]).trim(),i=>PORTS[i][5]||'ethernet',i=>{const p=PORTS[i],s=portState(p,i);return block(kv('狀態',`<span class="t-${s==='off'?'':s}">${PST[s]}</span>`),kv('連線速度',s==='off'?'—':p[3]),kv('用途',p[5]?'儲存裝置':i===0?'WAN':p[4]?'LAN（可作為 WAN）':'LAN'))+(s==='orange'?cap('網線已插入，但網際網路連線已關閉。'):s==='off'?cap('沒有偵測到裝置。'):'')}]
};
const NAV=[['wizard'],['map','網路地圖','dashboard'],['aimesh'],['clients'],['qoe'],['network'],['vpn'],['ta'],['protect'],['parent'],['game'],['traffic','流量監控','task_manager'],['settings']].map(([k,t,i])=>[k,t||VIEWS[k][0],i||VIEWS[k][1]]);
$('nav').innerHTML=NAV.map(([k,t,i])=>`<button class="menu-item" data-open="${k}" title="${t}">${icon(i)}<span>${t}</span></button>`).join('');
let cur=null,arg,opener;
function mark(k){qa('.menu-item').forEach(b=>b.dataset.open===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function render(){const v=VIEWS[cur],f=x=>typeof x==='function'?x(arg):x;$('drT').textContent=f(v[0]);setIcon($('drI'),f(v[1]));$('drB').innerHTML=v[2](arg)}
const again=()=>{if(cur)render()};
function open_(k,a){
  if(k==='map'){closeDrawer();$('main').scrollTop=0;return}
  if(k==='traffic'){closeDrawer();if($('traffic').hidden)showCard(cards.indexOf($('traffic')),true);mark('traffic');$('traffic').scrollIntoView({block:'center'});return}
  if($('drawer').hidden)opener=D.activeElement;if(k==='wizard')wiz=0;cur=k;arg=a;render();$('drawer').hidden=false;mark(NAV.some(n=>n[0]===k)?k:'map');$('drX').focus()}
function closeDrawer(){if(!$('drawer').hidden){$('drawer').hidden=true;if(opener&&opener.isConnected)opener.focus()}cur=null;mark('map')}
$('drX').onclick=closeDrawer;
D.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)open_(b.dataset.open)});
const ACT={
  wzPrev(){wiz--;render()},wzNext(){if(wiz===1){const v=$('wzS').value.trim();if(!v){toast('請輸入網路名稱');return}S.ssid=v;drawClients()}if(wiz<2){wiz++;render()}else{closeDrawer();toast('設定完成')}},
  mesh(){dialog({t:'搜尋 AiMesh 節點？',p:'搜尋期間網路不會中斷。',yes:'開始搜尋',fn(){progress('正在搜尋','請保持節點電源開啟。',1500,()=>{S.mesh.push('AiMesh 節點 '+(S.mesh.length+1));$('meshN').textContent=S.mesh.length;closeDlg();again();toast('已加入 1 個節點')});return false}})},
  meshDel(i){dialog({t:'移除這個節點？',p:'連到這個節點的裝置會改連其他節點。',yes:'移除',fn(){S.mesh.splice(i,1);$('meshN').textContent=S.mesh.length;again()}})},
  rename(i){dialog({t:'重新命名裝置',f:`<label>裝置名稱<input class="field" id="fN" maxlength="20" value="${esc(clients[i].n)}"></label><p class="err" id="fE" role="alert"></p>`,yes:'儲存',fn(){const v=$('fN').value.trim();if(!v){$('fE').textContent='請輸入裝置名稱。';return false}if(S.opt.boost===clients[i].n)S.opt.boost=v;clients[i].n=v;drawClients();again()}})},
  ssid(){dialog({t:'變更網路名稱',p:'儲存後，無線裝置需要重新連線。',f:`<label>網路名稱<input class="field" id="fN" maxlength="32" value="${esc(S.ssid)}"></label><p class="err" id="fE" role="alert"></p>`,yes:'儲存',fn(){const v=$('fN').value.trim();if(!v){$('fE').textContent='請輸入網路名稱。';return false}S.ssid=v;drawClients();again();toast('網路名稱已儲存')}})},
  ddns(){dialog({t:'設定 DDNS',f:`<label>主機名稱（.asuscomm.com）<input class="field" id="fN" maxlength="32" value="${esc(S.ddns||'')}" placeholder="例如 my-home"></label><p class="err" id="fE" role="alert"></p>`,yes:'套用',fn(){const v=$('fN').value.trim().toLowerCase();if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(v)){$('fE').textContent='只能使用英文字母、數字和連字號，且不能以連字號開頭或結尾。';return false}S.ddns=v;again();toast('DDNS 已啟用')}})},
  scan(){const off=['ap1','ap2','ap3'].filter(k=>!S.opt[k]).length;toast(off?`有 ${off} 項防護未開啟`:'沒有發現安全性問題')},
  goTraffic(){open_('traffic')},reboot(){$('rebootBtn').click()},diag(){$('diagBtn').click()},usbEdit(){editUsb(again)},usbEject(){ejectUsb(again)}
};
$('drB').onclick=e=>{
  const a=e.target.closest('[data-act]');if(a){const[k,i]=a.dataset.act.split(':');ACT[k](+i);return}
  const t=e.target.closest('.toggle');if(!t)return;const d=t.dataset,v=t.getAttribute('aria-checked')!=='true';
  if(d.opt){S.opt[d.opt]=v;setSw(t,v);toast(`${t.getAttribute('aria-label')}已${v?'開啟':'關閉'}`)}
  else if(d.cl){const c=clients[d.cl];c.on=v;setSw(t,v);drawClients();toast(v?`${c.n} 可以上網`:`${c.n} 已暫停上網`)}
  else if(d.bd)setBand(+d.bd,v,again);else if('mlo2'in d){setMlo(v);setSw(t,v)}else if('wn'in d)setWan(v,again);else if('dark'in d){flipTheme();setSw(t,v)}
};
$('drB').onchange=e=>{const k=e.target.dataset.sel;if(k){S.opt[k]=e.target.value;toast('已儲存')}};

/* ---------- Search ---------- */
let found=[],pick=0;
function search(){
  const q=$('search').value.trim().toLowerCase();
  const all=[...NAV.map(n=>({t:n[1],k:'功能',go:()=>open_(n[0])})),...cards.map((c,i)=>({t:c.dataset.card,k:'卡片',go(){closeDrawer();showCard(i,true);c.scrollIntoView({block:'center'})}})),...clients.map((c,i)=>({t:c.n,k:'裝置',go:()=>open_('client',i)})),{t:'DDNS',k:'功能',go:()=>open_('ddns')}];
  found=q?all.filter(x=>x.t.toLowerCase().includes(q)).slice(0,8):[];pick=0;
  $('results').innerHTML=found.map((x,i)=>`<button class="row" role="option" data-f="${i}" aria-selected="${!i}"><span>${esc(x.t)}</span><span class="caption">${x.k}</span></button>`).join('')||'<div class="row caption">找不到符合的項目</div>';
  $('results').hidden=!q;$('search').setAttribute('aria-expanded',!!q)}
const choose=i=>{const f=found[i];if(!f)return;$('search').value='';$('results').hidden=true;$('search').setAttribute('aria-expanded',false);f.go()};
$('search').oninput=search;$('search').onfocus=search;
$('search').onkeydown=e=>{if(/^Arrow(Up|Down)$/.test(e.key)&&found.length){e.preventDefault();pick=(pick+(e.key==='ArrowDown'?1:-1)+found.length)%found.length;qa('[data-f]').forEach((b,i)=>b.setAttribute('aria-selected',i===pick))}else if(e.key==='Enter')choose(pick);else if(e.key==='Escape'){$('results').hidden=true;$('search').value=''}};
$('results').onclick=e=>{const b=e.target.closest('[data-f]');if(b)choose(+b.dataset.f)};

/* ---------- Shell ---------- */
$('menuBtn').onclick=()=>{const m=D.body.classList.toggle('nav-min');$('menuBtn').setAttribute('aria-expanded',!m);$('menuBtn').title=m?'展開選單':'收合選單';$('menuBtn').setAttribute('aria-label',$('menuBtn').title)};
$('main').onscroll=()=>$('toTop').hidden=$('main').scrollTop<300;
$('toTop').onclick=()=>$('main').scrollTop=0;

drawClients();drawWan();drawDns();drawUsb();drawAura();full(false);drawIns();clock();stamp();mark('map');applyTheme(D.documentElement.dataset.theme);applyColor(D.documentElement.dataset.color);
