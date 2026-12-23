/* Network map V2 prototype. Sample data only: every action runs in this browser and never reaches a real router.
   Order: helpers, data model, theme, popups, dialog, status, topology, ports, cards, charts, packing, drawer, search, test mode. */
const $=id=>document.getElementById(id),D=document,qa=(s,r=D)=>[...r.querySelectorAll(s)];
const iconUrl=n=>`url('${new URL(`asus2027/icons/${n}.svg`,location.href)}')`; // absolute: url() in a custom property resolves against the stylesheet
const icon=(n,s='s20')=>`<span class="ic ${s}" style="--i:${iconUrl(n)}"></span>`;
const setIcon=(e,n)=>e.style.setProperty('--i',iconUrl(n));
qa('[data-i]').forEach(e=>setIcon(e,e.dataset.i));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const p2=n=>String(n).padStart(2,'0'),hms=d=>[d.getHours(),d.getMinutes(),d.getSeconds()].map(p2).join(':');
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),last=a=>a[a.length-1];
const sw=(on,attr='',label='')=>`<button type="button" class="toggle" role="switch" aria-checked="${!!on}" ${attr} aria-label="${esc(label)}"><i></i></button>`;
const setSw=(e,v)=>e.setAttribute('aria-checked',!!v);
let toastT;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,2600)}

/* ---------- Data model ---------- */
const URLP=new URLSearchParams(location.search),DEMO=URLP.get('demo')==='1';
const port=(id,label,type,max,link=0,device='',wan=false)=>({id,label,type,max,link,status:link?'connected':'disconnected',device,wan}); // speeds in Mbps
const basePorts=()=>[port('p0','WAN/LAN-1','WAN/LAN',10000,10000,'網際網路',true),port('p1','WAN/LAN-1','WAN/LAN',2500,0,'',true),port('p2','LAN-2','LAN',2500),port('p3','LAN-3','LAN',2500,2500,'AT01'),port('p4','LAN-4','LAN',2500,1000,'ASUS'),port('p5','LAN-5','LAN',1000),port('p6','LAN-6','LAN',10000,10000,'AS-202T')];
const usbPorts=()=>[port('u2','USB 2.0','USB',480),port('u3','USB 3.0','USB',5000,5000,'Kingston HyperX Savage')];
// Any other count is generated for the test mode. 12 ports and up end with two SFP+ ports.
function makePorts(n){const dev=['','AT01','ASUS','','aiboard-5560','AS-202T'];return Array.from({length:n},(_,i)=>i===0?port('p0','WAN','WAN',2500,2500,'網際網路',true):n>=12&&i>=n-2?port('p'+i,'SFP+ '+(i-n+3),'SFP+',10000,i===n-2?10000:0,i===n-2?'上層交換器':''):port('p'+i,'LAN '+i,'LAN',i%4===1?2500:1000,dev[i%6]?1000:0,dev[i%6]))}
const PRODUCTS={
  be19000ai:{name:'GT-BE19000AI',sub:'ROG 電競路由器',img:'asus2027/img/gt-be19000ai.webp',aura:true,ports:basePorts,usb:usbPorts},
  two:{name:'範例機型 A',sub:'2 埠路由器（測試用規格）',ports:()=>makePorts(2),usb:()=>[]},
  switch16:{name:'範例機型 B',sub:'16 埠路由器（測試用規格）',ports:()=>makePorts(16),usb:usbPorts}
};
let P=PRODUCTS.be19000ai;
const S={wan:true,live:true,usb:true,label:'sda1',ssid:'ASUS_E8',mesh:[],detect:true,band:0,range:1,hist:0,aura:true,mode:0,modeAt:0,net:'warning',busy:false,lat:3.9,loss:0,
  ports:P.ports(),usbp:P.usb(),portView:null,shut:new Set(),t0:Date.now()-(12*24+7)*36e5,
  bands:[['2.4G','2.4 GHz',true],['5G','5 GHz',true],['6G-1','6 GHz-1',true],['6G-2','6 GHz-2',true]],mlo:true,
  opt:{qoe:true,qoeMode:'遊戲',vpn:false,vpnType:'WireGuard',ta:true,ap1:true,ap2:true,ap3:true,boost:'AT01',boostOn:false,guest:false,upd:true,led:true,op:'無線路由器模式'}};
const clients=[
  {n:'AT01',i:'desktop',link:'有線',ip:'192.168.50.11',on:true},{n:'ASUS',i:'desktop',link:'有線',ip:'192.168.50.12',on:true},
  {n:'aiboard-5560',i:'mini-pc',link:'有線',ip:'192.168.50.13',on:true},{n:'AS-202T',i:'harddrive',link:'有線',ip:'192.168.50.14',on:true},
  {n:'MacBookPro',i:'nb',link:'6 GHz-1',ip:'192.168.50.15',on:true,rssi:-48},{n:'Phone-01',i:'devices',link:'5 GHz',ip:'192.168.50.16',on:true,rssi:-59},{n:'Tablet-01',i:'devices',link:'5 GHz',ip:'192.168.50.17',on:true,rssi:-76}];
const wired=c=>c.link==='有線',linked=c=>wired(c)||S.bands.find(b=>b[1]===c.link)[2],online=()=>clients.filter(c=>c.on&&linked(c));
const spd=m=>m>=1000?m/1000+' Gbps':m+' Mbps',spdS=m=>m>=1000?m/1000+'G':m+'M';

/* ---------- Status vocabulary: icon + word + colour, never colour alone ---------- */
const GL={ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12.200 2.800 2.800L16 9.500"/>',warn:'<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.200v.100"/>',err:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',off:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',unk:'<circle cx="12" cy="12" r="9"/><path d="M9.700 9.700a2.400 2.400 0 1 1 3.400 2.200c-.8.4-1.100.9-1.100 1.700M12 16.600v.100"/>'};
const Q={excellent:['優良','ok','ok'],good:['良好','ok','ok'],fair:['普通','warn','warn'],poor:['不佳','poor','warn'],critical:['嚴重異常','err','err'],offline:['離線','off','off'],unknown:['未知','off','unk'],unused:['未使用','off','off']};
const gl=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GL[k]}</svg>`;
const stat=(q,t,s='')=>`<span class="st ${s} c-${Q[q][1]}">${gl(Q[q][2])}${t||Q[q][0]}</span>`;
const varOf=q=>`var(--color-${{ok:'success',warn:'warning',poor:'poor',err:'error',off:'offline'}[Q[q][1]]})`;
const RANK=['excellent','good','fair','poor','critical'];
const sigQ=c=>S.net==='unknown'?'unknown':!c.on||!linked(c)?'offline':wired(c)?'good':c.rssi>=-55?'excellent':c.rssi>=-67?'good':c.rssi>=-72?'fair':'poor';
const worst=a=>{const r=a.map(q=>RANK.indexOf(q)).filter(i=>i>=0);return r.length?RANK[Math.max(...r)]:'unused'};
const weak=()=>online().filter(c=>sigQ(c)==='poor');
const netQ=()=>S.net==='unknown'?'unknown':!S.wan?'offline':S.loss>=5||S.lat>=300?'critical':S.lat>=120||S.loss>=2?'poor':S.lat>=50?'fair':S.lat<20?'excellent':'good';

/* ---------- Theme ---------- */
const store_=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function applyColor(c,save){D.documentElement.dataset.color=c;if(save)store_('rw-v2-color',c);qa('#themeMenu [data-c]').forEach(b=>b.setAttribute('aria-checked',b.dataset.c===c))}
$('themeMenu').onclick=e=>{const b=e.target.closest('[data-c]');if(b)applyColor(b.dataset.c,true)};

/* ---------- Popups ---------- */
const pops=[['bellBtn','bellMenu'],['themeBtn','themeMenu'],['setBtn','setMenu'],['addBtn','cardMenu'],['dataBtn','dataMenu'],['helpBtn','helpPop'],['moreBtn','moreMenu']];
const closePops=x=>pops.forEach(([b,m])=>{if(m!==x){$(m).hidden=true;$(b).setAttribute('aria-expanded',false)}});
pops.forEach(([b,m])=>{$(b).onclick=()=>{closePops(m);$(m).hidden=!$(m).hidden;$(b).setAttribute('aria-expanded',!$(m).hidden)};$(m).addEventListener('click',e=>{if(e.target.closest('button.row,button.row-x'))closePops()})});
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
  if(e.key==='Escape'){if(pops.some(([,m])=>!$(m).hidden))closePops();else if(D.body.classList.contains('nav-open'))D.body.classList.remove('nav-open');else if(!$('drawer').hidden)guard(closeDrawer);else if($('insight').classList.contains('full'))full(false)}
});
$('rebootBtn').onclick=()=>dialog({t:'重新啟動路由器？',p:'所有裝置會中斷連線約 2 分鐘。',yes:'重新啟動',fn(){progress('正在重新啟動','請勿拔除電源。',2500,()=>{closeDlg();S.t0=Date.now();drawHealth();stamp();toast('已完成重新啟動（原型，未影響真實路由器）')});return false}});
$('logoutBtn').onclick=()=>dialog({t:'登出？',p:'之後需要重新登入才能管理這台路由器。',yes:'登出',fn(){$('dlgT').textContent='已登出';$('dlgP').textContent='原型沒有登入頁面。';$('dlgNo').hidden=true;$('dlgYes').textContent='回到網路地圖';onYes=()=>true;return false}});

/* ---------- Product, health, key numbers ---------- */
// Everything that needs attention comes from the current state. No overall score: the prototype has no reliable source for one.
function issues(){
  const a=[],w=weak();
  if(S.net==='unknown')return[{q:'unknown',t:'無法取得網路資料',d:'路由器沒有回應，這不代表網路中斷。',a:'重試',act:'retry'}];
  if(!S.wan)a.push({q:'critical',t:'網際網路已中斷',d:'原因：主要 WAN 的連線開關已關閉。所有裝置都無法上網。',a:'重新開啟連線',act:'wanOn'});
  else if(netQ()==='critical')a.push({q:'critical',t:'網際網路品質嚴重異常',d:`封包遺失 ${S.loss}%，延遲 ${Math.round(S.lat)} ms。通話、遊戲和影片會中斷。`,a:'執行網路診斷',act:'diag'});
  S.mesh.filter(m=>m.q==='offline').forEach(m=>a.push({q:'critical',t:`${m.name} 已離線`,d:'節點沒有回應，請確認電源。',a:'查看節點',open:['node',m.id]}));
  S.mesh.filter(m=>m.q==='poor').forEach(m=>a.push({q:'poor',t:`${m.name} 回程訊號不佳`,d:'連到這個節點的裝置可能變慢。',a:'查看節點',open:['node',m.id]}));
  if(w.length)a.push({q:'poor',t:`${w.length} 台裝置的 WiFi 訊號較弱`,d:`受影響：${w.map(c=>`${c.n}（${c.link}，${c.rssi} dBm）`).join('、')}`,a:'查看裝置',open:['weak']});
  return a}
const goBtn=(x,c='')=>`<button class="btn ${c}" ${x.open?`data-open="${x.open[0]}" ${x.open[1]!=null?`data-arg="${x.open[1]}"`:''}`:`data-do="${x.act}"`}>${x.a}</button>`;
function drawHealth(){
  const is=issues(),x=is[0],unk=S.net==='unknown',q=netQ(),on=online(),wl=on.filter(c=>!wired(c)),wq=unk?'unknown':wl.length?worst(wl.map(sigQ)):'unused',mq=unk?'unknown':S.mesh.length?S.mesh.some(m=>m.q==='offline')?'critical':worst(S.mesh.map(m=>m.q)):'unused';
  $('verdict').innerHTML=x?`<div class="vtx"><h2><span class="c-${Q[x.q][1]}">${gl(Q[x.q][2])}</span>${esc(x.t)}</h2><p>${esc(x.d)}</p><div class="acts">${goBtn(x,x.q==='critical'?'primary':'')}${is.length>1?`<button class="btn ghost" data-do="bell">另有 ${is.length-1} 項</button>`:''}</div></div>`
    :`<div class="vtx"><h2><span class="c-ok">${gl('ok')}</span>網路狀態良好</h2><p>網際網路、WiFi 與所有裝置都沒有異常。</p></div>`;
  const pc=S.ports.filter(p=>p.link).length;
  const R=[['language','網際網路',q,unk?'':S.wan?`封包遺失 ${S.loss}%`:'連線已關閉','wan'],
    ['wifi_on','WiFi 訊號',wq,unk||!wl.length?'':weak().length?`${wl.length} 台中有 ${weak().length} 台較弱`:`${wl.length} 台訊號正常`,'weak'],
    ['wireless','AiMesh 回程',mq,unk?'':S.mesh.length?`${S.mesh.length} 個節點`:'沒有節點','aimesh'],
    ['ethernet','有線連接',unk?'unknown':pc?'good':'unused',unk?'':`${pc} / ${S.ports.length} 埠已連線`,'ports'],
    ['devices','用戶端',unk?'unknown':!S.wan?'offline':on.length?'good':'unused',unk?'':`${S.wan?on.length:0} / ${clients.length} 台可上網`,'clients']];
  $('checks').innerHTML=R.map(r=>`<li><button data-open="${r[4]}">${icon(r[0])}<b>${r[1]}</b><span class="cap">${r[3]}</span>${stat(r[2],'','sm')}</button></li>`).join('');
  $('bellN').hidden=!is.length;$('bellN').textContent=is.length;$('bellBtn').setAttribute('aria-label',`通知，${is.length} 項需要注意`);
  $('bellMenu').innerHTML=is.map(i=>`<button class="issue row-x" ${i.open?`data-open="${i.open[0]}" ${i.open[1]!=null?`data-arg="${i.open[1]}"`:''}`:`data-do="${i.act}"`}><span class="c-${Q[i.q][1]}">${gl(Q[i.q][2])}</span><span><b>${esc(i.t)}</b><span class="cap">${esc(i.d)}</span></span></button>`).join('')||'<div class="row cap">沒有需要注意的項目</div>';
  $('devSt').outerHTML=(unk?stat('unknown','無法取得狀態'):stat('good','運作中')).replace('class="st','id="devSt" class="st');
  $('prodRows').innerHTML=[['操作模式',S.opt.op],['韌體版本',unk?'—':'3.0.0.6.102（示範）'],['已運作',unk?'—':upt()]].map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
  drawRing();drawMap();drawMetrics()}
const upt=()=>{const h=Math.floor((Date.now()-S.t0)/36e5);return h?`${Math.floor(h/24)} 天 ${h%24} 小時`:'不到 1 小時'};
const rate=v=>v>=1000?[(v/1000).toFixed(2),'Gbps']:[v<10?v.toFixed(1):Math.round(v),'Mbps'];
/* Health ring: every monitored item (internet, clients, AiMesh nodes, connected ports) counted once, so it is a count and not a score. */
function drawRing(){
  const unk=S.net==='unknown',c=[0,0,0],add=q=>{if(q!=='unused')c[q==='critical'||q==='offline'?2:q==='poor'?1:0]++};
  if(!unk){add(netQ());online().forEach(x=>add(S.wan?sigQ(x):'offline'));S.mesh.forEach(m=>add(m.q));S.ports.forEach(p=>p.link&&add('good'))}
  const n=c[0]+c[1]+c[2],R=76,C=2*Math.PI*R,G=n&&c.filter(Boolean).length>1?20:0,w=c.map(v=>v?Math.max(v/n,.07):0),sum=w.reduce((a,b)=>a+b,0)||1;let at=0;
  if(!$('hRing').firstChild)$('hRing').innerHTML='<defs><linearGradient id="hg0" x1="1" y1="0" x2="0" y2="1"><stop stop-color="var(--ring-a)"/><stop offset=".55" stop-color="var(--ring-b)"/><stop offset="1" stop-color="var(--ring-c)"/></linearGradient><linearGradient id="hg1"><stop stop-color="#f2c14b"/><stop offset="1" stop-color="#fb8a3c"/></linearGradient><linearGradient id="hg2"><stop stop-color="#ff8aa0"/><stop offset="1" stop-color="#d81b52"/></linearGradient></defs><circle class="tr" cx="90" cy="90" r="76"/>'+[0,1,2].map(i=>`<circle class="sg" cx="90" cy="90" r="76" stroke="url(#hg${i})"/>`).join('');
  qa('.sg',$('hRing')).forEach((e,i)=>{const L=w[i]/sum*C,len=Math.max(L-G,.1);e.style.opacity=w[i]?1:0;e.style.strokeDasharray=`${G?len:L} ${C}`;e.style.strokeDashoffset=-(at+G/2);at+=L});
  $('hN').textContent=unk?'—':c[0];$('hT').textContent=unk?'沒有資料':`/ ${n} 項正常`;
  $('hC').innerHTML=[['正常','ok'],['注意','poor'],['嚴重','err']].map((x,i)=>`<div class="${c[i]?'c-'+x[1]:'c-off'}"><dd>${unk?'—':c[i]}</dd><dt>${x[0]}</dt></div>`).join('')}
/* Network Map: internet, router, networks, connections. Static markup, only values change, so motion and selection survive updates. */
function drawMap(){
  const unk=S.net==='unknown',o=online(),wd=o.filter(wired).length,wl=o.length-wd,q=netQ(),mx=Math.max(1,wl),g=S.opt.guest;
  $('map').dataset.flow=unk||!S.wan?'off':q==='critical'?'bad':'on';
  $('mWanSt').innerHTML=unk?stat('unknown','無法取得'):S.wan?q==='critical'?stat('critical','連線不穩'):stat('good','已連線'):stat('critical','已中斷');
  $('mWanIp').textContent='WAN IP '+(unk||!S.wan?'—':'192.168.55.91');
  $('mSsid').textContent=S.ssid;$('mWl').textContent=unk?'—':wl;
  $('mBands').innerHTML=S.bands.map(b=>{const k=o.filter(c=>c.link===b[1]).length;return`<li class="${b[2]?'':'off'}"><span>${b[0]}</span><span class="bar"><i style="width:${unk||!b[2]?0:k/mx*100}%"></i></span><b>${unk?'—':b[2]?k:'關閉'}</b></li>`}).join('');
  setSw($('guestTg'),g);$('guestTg').disabled=unk;$('mGuest').classList.toggle('dim',!g);$('mGuestSt').textContent=g?S.ssid+'_Guest':'未啟用';$('mGuestTx').textContent=g?'2.4G / 5G · 0 台裝置':'訪客可上網，但無法存取你的內部裝置。';
  const bad=S.mesh.filter(m=>m.q==='poor'||m.q==='offline').length;$('mMeshN').textContent=unk?'—':S.mesh.length;$('mMeshSt').textContent=unk?'沒有資料':!S.mesh.length?'尚未新增':bad?bad+' 個需要注意':'全部正常';
  $('mUsb').hidden=!S.usbp.length;$('mUsbSt').textContent=S.usb?'USB 3.0 · 已掛載':'已移除';
  $('mCliN').textContent=unk?'—':o.length;$('mMix').innerHTML=unk||!o.length?'':`<i style="flex:${wd}"></i><i style="flex:${wl}"></i>`;$('mMixTx').textContent=unk?'沒有資料':`有線 ${wd} · 無線 ${wl}`}
$('guestTg').onclick=()=>{S.opt.guest=!S.opt.guest;drawMap();again();toast(S.opt.guest?'訪客網路已開啟':'訪客網路已關閉')};
/* Key numbers: built once, then only text, sparkline and ring length change every second. */
$('metrics').innerHTML=[['下載','traffic','d1'],['上傳','traffic','d2'],['延遲','dns','d3']].map(([a,b,c],i)=>`<button data-open="${b}"><span class="l"><i class="dot ${c}"></i>${a}</span><span class="v"></span><svg class="spark" preserveAspectRatio="none" aria-hidden="true"></svg></button>`).join('')+[['CPU','a'],['RAM','b']].map(([a,k])=>`<button data-open="router" class="gauge"><span class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gg${k}" x1="1" y1="0" x2="0" y2="1"><stop stop-color="var(--g1)"/><stop offset="1" stop-color="var(--g3)"/></linearGradient></defs><circle class="tr" cx="50" cy="50" r="44"/><circle class="sg" cx="50" cy="50" r="44" stroke="url(#gg${k})"/></svg><span><b></b><span class="cap">${a}</span></span></span></button>`).join('');
let step=false; // true while a one-second beat is being drawn: lines then slide in instead of jumping
function spark(el,a,tone){const W=el.clientWidth,H=el.clientHeight;if(!W)return;const n=a.length,m=Math.max(...a)*1.15||1,dx=W/(n-2),pt=a.map((v,i)=>`${(i*dx-(step?0:dx)).toFixed(1)},${(H-2-(H-4)*v/m).toFixed(1)}`).join(' ');
  el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.innerHTML=`<g class="${step?'slide':''}" style="--dx:${-dx}px;color:var(--${tone})"><polyline points="${pt}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></g>`}
function drawMetrics(){
  const no=S.net==='unknown',b=[...$('metrics').children],set=(i,h)=>{const e=b[i].querySelector('.v');if(e.innerHTML!==h)e.innerHTML=h},v=(n,u)=>S.busy?'<span class="skel"></span>':no?'—':`${n}<small>${u}</small>`;
  set(0,v(...rate(last(down))));set(1,v(...rate(last(up))));set(2,S.wan?v(last(lat)<100?last(lat).toFixed(1):Math.round(last(lat)),'ms'):'—');
  [[down,'d1'],[up,'d2'],[lat,'d3']].forEach(([a,t],i)=>spark(b[i].querySelector('.spark'),no||(i===2&&!S.wan)?Array(20).fill(0):a.slice(-22),t));
  [cpu,ram].forEach((a,i)=>{const x=last(a),C=2*Math.PI*44;b[3+i].querySelector('b').textContent=no?'—':pct(x);b[3+i].querySelector('.sg').style.strokeDasharray=`${no?0:x/100*C} ${C}`});
  qa('#mIo b').forEach((e,i)=>e.textContent=no?'—':rate(last(i?up:down)).join(' '))}
function drawProduct(){
  qa('[data-model]').forEach(e=>e.textContent=P.name);$('prodSub').textContent=P.sub;D.title='網路地圖 · '+P.name;
  $('shot').innerHTML=P.img?`<img src="${P.img}" alt="${P.name} 產品圖" width="434" height="314">`:`<div class="ph">${icon('wireless','')}產品圖待補</div>`;
  $('auraCard').dataset.no=P.aura?'':'1';$('usbCard').dataset.no=S.usbp.length?'':'1'}

/* ---------- Topology: a tree built from data, laid out again for every size ---------- */
const mkMesh=n=>{const L=n<=3?n:clamp(Math.ceil(n/3),2,4);return Array.from({length:n},(_,i)=>({id:'m'+(i+1),name:'AiMesh 節點 '+(i+1),parent:i<L?null:'m'+((i-L)%L+1),back:i%3===1?'有線':'6 GHz',q:S.net==='normal'?'good':i===9?'offline':i===5?'poor':i===2?'fair':i%2?'good':'excellent'}))};
const hostOf=c=>{const w=clients.filter(x=>!wired(x)),m=S.mesh.filter(x=>x.q!=='offline');return wired(c)||!m.length?null:m[w.indexOf(c)%m.length].id};
function tree(){
  const unk=S.net==='unknown',leaf=c=>{const i=clients.indexOf(c),q=sigQ(c);return{id:'c'+i,k:'leaf',ic:c.i,t:c.n,q,wl:!wired(c),s:!c.on?'已暫停上網':!linked(c)?'頻段已關閉':wired(c)?'有線':c.link,open:['client',i],kids:[]}};
  const group=(id,t,ic,list,wl)=>({id,k:'group',ic,t,q:list.length?worst(list.map(sigQ))==='unused'?'offline':worst(list.map(sigQ)):'unused',wl,s:`${list.filter(c=>c.on&&linked(c)).length} 台`,open:['clients'],kids:list.map(leaf)});
  const mesh=p=>S.mesh.filter(m=>m.parent===p).map(m=>{const cl=clients.filter(c=>hostOf(c)===m.id);return{id:m.id,k:'mesh',ic:'wireless',t:m.name,q:unk?'unknown':m.q,wl:m.back!=='有線',s:m.back,open:['node',m.id],kids:[...mesh(m.id),...cl.map(leaf)]}});
  const wd=clients.filter(wired),wl=clients.filter(c=>!wired(c)&&!hostOf(c)),kids=[group('gw','有線裝置','ethernet',wd,false)];
  if(wl.length)kids.push(group('gl','無線裝置','wifi_on',wl,true));
  kids.push(...mesh(null));
  if(S.usbp.length)kids.push({id:'usb',k:'group',ic:'usb',t:'USB 3.0',q:S.usb?'good':'offline',s:S.usb?'已掛載':'已移除',nq:1,open:['usb'],kids:[]});
  return{id:'net',k:'net',ic:'language',t:'網際網路',q:unk?'unknown':netQ(),s:unk?'無法取得':S.wan?'192.168.55.91':'無 IP',open:['wan'],kids:[{id:'router',k:'router',t:P.name,q:unk?'unknown':netQ(),s:'主路由器',nq:1,open:['router'],kids}]}}
const autoShut=()=>{S.shut=new Set();const n=S.mesh.length;if(n>=2){S.shut.add('gw').add('gl')}if(n>=4)S.mesh.forEach(m=>{if(!S.mesh.some(x=>x.parent===m.id))S.shut.add(m.id)});if(n>8)S.mesh.forEach(m=>S.shut.add(m.id))};
const T={s:1,x:0,y:0,w:0,h:0,W:0,pos:{},touched:false};
function drawTopo(){
  const box=$('canvas'),W=box.clientWidth;if(!W)return;
  const root=tree(),nar=W<560,list=[],mw=S.mesh.length?192:162,NW=[146,186,mw,S.mesh.some(m=>m.parent)?mw:154,154,154],H=n=>n.k==='router'?64:nar?50:46;let row=0,deep=0;
  const count=n=>n.kids.reduce((a,k)=>a+1+count(k),0);
  (function walk(n,d,par){n.d=d;n.par=par;n.shut=S.shut.has(n.id)&&n.kids.length;deep=Math.max(deep,d);list.push(n);
    const ks=n.shut?[]:n.kids;
    if(nar){n.x=d*18;n.w=W-16-n.x;n.y=row;row+=H(n)+8;ks.forEach(k=>walk(k,d+1,n))}
    else{ks.forEach(k=>walk(k,d+1,n));n.w=NW[d];if(ks.length)n.y=(ks[0].y+ks.at(-1).y)/2;else{n.y=row+27;row+=n.k==='leaf'?52:56}}})(root,0,null);
  if(!nar){const sum=NW.slice(0,deep+1).reduce((a,b)=>a+b,0),g=clamp((W-16-sum)/Math.max(deep,1),26,76),X=[];NW.reduce((x,w,i)=>(X[i]=x,x+w+g),0);list.forEach(n=>{n.x=X[n.d];n.y-=H(n)/2});const top=Math.min(...list.map(n=>n.y));list.forEach(n=>n.y-=top);T.w=X[deep]+NW[deep]}else T.w=W-16;
  T.h=Math.max(...list.map(n=>n.y+H(n)));
  let e='',h='';
  list.forEach(n=>{T.pos[n.id]=[n.x+n.w/2,n.y+H(n)/2];
    if(n.par){const p=n.par,x2=n.x,y2=n.y+H(n)/2,c=n.nq?(n.q==='offline'?'var(--color-offline)':'var(--color-success)'):varOf(n.q);
      if(nar){const x1=p.x+9,y1=p.y+H(p);e+=`<path class="${n.wl?'wl':''}" style="color:${c}" d="M${x1} ${y1}V${y2-6}Q${x1} ${y2} ${x1+6} ${y2}H${x2}"/>`}
      else{const x1=p.x+p.w,y1=p.y+H(p)/2,m=(x1+x2)/2;e+=`<path class="${n.wl?'wl':''}" style="color:${n.id==='router'?varOf(n.q):c}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`}}
    const bad=/poor|critical/.test(n.q)||n.q==='offline'&&(n.k==='mesh'||n.k==='net'),sub=n.s+(n.nq||n.k==='net'||n.q==='unused'||n.k==='leaf'&&!n.wl||/^已暫停|^頻段/.test(n.s)?'':` · <span class="s">${Q[n.q][0]}</span>`);
    h+=`<div class="tn ${n.k} ${bad&&n.k!=='router'?'bad c-'+Q[n.q][1]:''}" data-id="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${H(n)}px;--sc:${varOf(n.q)}"><button class="tn-b" data-open="${n.open[0]}" ${n.open[1]!=null?`data-arg="${n.open[1]}"`:''} title="${esc(n.t)}">${n.k==='router'&&P.img?`<img src="${P.img}" alt="">`:icon(n.ic||'wireless')}<span><b>${esc(n.t)}</b><small>${sub}</small></span></button>${n.kids.length&&!/net|router/.test(n.k)?`<button class="tn-x" data-tog="${n.id}" aria-expanded="${!n.shut}" aria-label="${n.shut?'展開':'收合'} ${esc(n.t)}">${n.shut?'+'+count(n):'−'}</button>`:''}</div>`});
  $('world').innerHTML=`<svg class="edges" width="${T.w}" height="${T.h}" aria-hidden="true">${e}</svg>${h}`;
  $('world').style.width=T.w+'px';$('world').style.height=T.h+'px';
  T.W=W;T.nar=nar;if(!T.touched)fit();else place();
  $('nodeFind').hidden=S.mesh.length<4;$('zoom').hidden=nar;
  $('nodeList').innerHTML=[...S.mesh.map(m=>m.name),...clients.map(c=>c.n)].map(t=>`<option value="${esc(t)}">`).join('')}
function fit(){const f=(T.W-16)/T.w;T.s=T.nar?1:Math.min(1,Math.max(f,.8));T.touched=false;const vh=T.nar?T.h:Math.min(T.h*T.s,560);$('canvas').style.setProperty('--h',Math.ceil(vh+12)+'px');
  if(!T.nar&&T.h*T.s>vh)T.s=Math.max(Math.min(T.s,vh/T.h),.7);
  T.x=Math.max(8,(T.W-T.w*T.s)/2);T.y=null;place()}
function place(){const ch=$('canvas').clientHeight,mx=T.W-T.w*T.s,my=ch-T.h*T.s;if(T.y==null)T.y=my>0?my/2:my/2;T.x=mx>=16?mx/2:clamp(T.x,mx-8,8);T.y=my>=0?my/2:clamp(T.y,my-4,4);
  $('world').style.transform=`translate(${T.x}px,${T.y}px) scale(${T.s})`;$('canvas').classList.toggle('pan',!T.nar&&(mx<0||my<-6))}
function zoom(k,cx=T.W/2,cy=$('canvas').clientHeight/2){const s=clamp(T.s*k,.5,1.6),r=s/T.s;T.x=cx-(cx-T.x)*r;T.y=cy-(cy-T.y)*r;T.s=s;T.touched=true;place()}
$('zoom').onclick=e=>{const b=e.target.closest('[data-z]');if(!b)return;b.dataset.z==='fit'?fit():zoom(b.dataset.z==='in'?1.2:1/1.2)};
$('canvas').addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey||T.nar)return;e.preventDefault();const r=$('canvas').getBoundingClientRect();zoom(Math.exp(-e.deltaY/200),e.clientX-r.left,e.clientY-r.top)},{passive:false});
let drag=null;
$('canvas').onpointerdown=e=>{if($('canvas').classList.contains('pan'))drag={x:e.clientX,y:e.clientY,ox:T.x,oy:T.y,mv:false}};
addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.mv=true;if(drag.mv){T.x=drag.ox+dx;T.y=drag.oy+dy;T.touched=true;place()}});
addEventListener('pointerup',()=>{if(drag&&drag.mv)$('canvas').dataset.mv=1;drag=null;setTimeout(()=>delete $('canvas').dataset.mv)});
$('canvas').addEventListener('click',e=>{if($('canvas').dataset.mv){e.stopPropagation();e.preventDefault();return}const b=e.target.closest('[data-tog]');if(b){const i=b.dataset.tog;S.shut.has(i)?S.shut.delete(i):S.shut.add(i);T.touched=false;drawTopo();pack();D.querySelector(`[data-tog="${i}"]`).focus({preventScroll:true})}},true);
$('canvas').addEventListener('focusin',e=>{const n=e.target.closest('.tn');if(n&&e.target.matches(':focus-visible')&&$('canvas').classList.contains('pan'))center(n.dataset.id);$('canvas').scrollTop=$('canvas').scrollLeft=0});
function center(id){const p=T.pos[id];if(!p||T.nar)return;T.x=T.W/2-p[0]*T.s;T.y=$('canvas').clientHeight/2-p[1]*T.s;T.touched=true;place()}
function findNode(t){const m=S.mesh.find(x=>x.name===t),c=clients.find(x=>x.n===t);if(!m&&!c)return;const id=m?m.id:'c'+clients.indexOf(c);let up=m?m.parent:hostOf(c)||(wired(c)?'gw':'gl');while(up){S.shut.delete(up);const q=S.mesh.find(x=>x.id===up);up=q&&q.parent}
  T.touched=false;drawTopo();pack();center(id);const n=D.querySelector(`.tn[data-id="${id}"]`);n.classList.add('hl');if(T.nar)n.scrollIntoView({block:'center'});setTimeout(()=>n.classList.remove('hl'),2500)}
$('nodeQ').onchange=e=>findNode(e.target.value.trim());

/* ---------- WAN ---------- */
const WANROWS=[['ethernet','WAN 連接埠','10G WAN/LAN-1',1],['link','連接類型','自動取得 IP',1],['location','WAN IP','192.168.55.91'],['layer','子網路遮罩','255.255.255.0'],['login','閘道器','192.168.55.1'],['harddrive','DNS','192.168.55.1']];
const wanRows=()=>WANROWS.map(r=>[r[0],r[1],S.net==='unknown'?'—':r[1]==='WAN 連接埠'?`${spdS(S.ports[0].max)} ${S.ports[0].label}`:S.wan||r[3]?r[2]:'—']);
function drawWan(){drawDns();
  const v=S.wan,u=S.net==='unknown';setSw($('wanTg'),v);$('wanTg').disabled=u;
  $('wanSt').innerHTML=u?stat('unknown','無法取得狀態'):v?stat('good','已連線'):stat('critical','已中斷');$('wanSub').textContent=u?'請重新整理再試一次。':v?'自動取得 IP · 192.168.55.91':'開啟後會重新連線';
  $('wanRows').innerHTML=wanRows().map(r=>`<div class="kv"><dt>${icon(r[0],'s16')}${r[1]}</dt><dd>${r[2]}</dd></div>`).join('')+`<div class="kv"><dt>${icon('language','s16')}DDNS</dt><dd><button class="link" data-open="ddns">前往設定${icon('next','s16')}</button></dd></div>`;
  drawPorts();drawHealth();drawTopo();pack()}
function setWan(v,done){if(v){S.wan=true;if(S.lat>300)S.lat=3.9;drawWan();toast('網際網路已連線');done&&done()}else dialog({t:'關閉網際網路連線？',p:'開啟之前，所有裝置都無法上網。',yes:'關閉連線',fn(){S.wan=false;down[down.length-1]=up[up.length-1]=0;drawWan();tr.draw();done&&done()}})}
$('wanTg').onclick=()=>setWan(!S.wan);
$('wanPort').onclick=()=>{showCard(cards.indexOf($('portCard')),true);const b=D.querySelector('[data-port="p0"]');b.classList.add('hl');b.scrollIntoView({block:'center'});setTimeout(()=>b.classList.remove('hl'),2500)};
$('diagBtn').onclick=()=>dialog({t:'執行網路診斷？',p:'會依序檢查 WAN 連接埠、閘道器、DNS 與網際網路。',yes:'開始診斷',fn(){progress('正在診斷','檢查中，大約需要幾秒。',1500,()=>{$('dlgBar').hidden=true;$('dlgA').hidden=false;$('dlgNo').hidden=true;$('dlgYes').textContent='完成';const c=netQ();$('dlgT').textContent=c==='offline'?'網際網路連線已關閉':c==='critical'?'連線品質異常':c==='unknown'?'無法完成診斷':'沒有發現問題';$('dlgP').textContent=(c==='offline'?'WAN 連接埠正常。請在「主要 WAN」開啟連線。':c==='critical'?`WAN 連接埠與閘道器正常，但對外連線遺失 ${S.loss}% 封包。請重新啟動數據機，若仍未改善，請聯絡網路業者。`:c==='unknown'?'路由器沒有回應，請稍後再試。':'WAN 連接埠、閘道器、DNS 與網際網路都正常。')+'（示範結果）';onYes=()=>true;$('dlgYes').focus()});return false}});

/* ---------- Ports: the number of ports picks the layout ---------- */
const portSt=p=>S.net==='unknown'?'unknown':p.id==='u3'&&!S.usb||!p.link?'off':p.id==='p0'&&!S.wan?'warn':'on';
const PST={on:'已連線',warn:'已插線，未上網',off:'未插入',unknown:'未知'};
function drawPorts(){
  const n=S.ports.length,m=n<=2?'rows':n<=8?'tiles':(S.portView||(n>16?'list':'dense')),q=$('portQ').value.trim().toLowerCase();
  const hit=p=>!q||(p.label+p.device+p.type).toLowerCase().includes(q);
  const card=p=>{const s=portSt(p),on=s==='on'||s==='warn',ln=on?(p.type==='USB'?'已掛載':spd(p.link)):PST[s];
    return`<button class="port ${on?'':'off'}" data-port="${p.id}" title="${esc(`${spdS(p.max)} ${p.label}：${PST[s]}`)}"><span class="pi">${icon(p.type==='USB'?'usb':on?'ethernet':'no-ethernet')}${m==='tiles'||m==='dense'?`<span class="mx">${p.type==='USB'?'':spdS(p.max)}</span>`:''}</span><span class="pt"><b>${p.label}</b><small class="ls">${on?`<i class="dot c-${s==='warn'?'warn':'ok'}"></i>`:''}${ln}</small><small class="dv">${esc(p.device&&on?p.device:p.wan&&!on?'可作為 WAN':'　')}</small></span>${m==='rows'||m==='list'?`<span class="mx">最高 ${spdS(p.max)}</span>`:''}</button>`};
  const by=n<=4?[['',S.ports]]:[['WAN',S.ports.filter(p=>p.wan)],['LAN',S.ports.filter(p=>!p.wan&&p.type==='LAN')],['SFP+',S.ports.filter(p=>p.type==='SFP+')]];
  if(S.usbp.length)by.push(['USB',S.usbp]);
  $('ports').dataset.m=m;
  $('ports').innerHTML=by.map(([t,a])=>[t,a.filter(hit)]).filter(g=>g[1].length).map(([t,a])=>`<div>${t?`<p class="cap">${t}</p>`:''}<div class="pg">${a.map(card).join('')}</div></div>`).join('')||'<p class="cap">找不到符合的連接埠</p>';
  $('portSum').textContent=`${S.ports.filter(p=>p.link).length} / ${n} 已連線`;$('portView').hidden=n<9;$('portQ').hidden=n<12;
  qa('#portView button').forEach(b=>b.setAttribute('aria-checked',b.dataset.v===(m==='list'?'list':'grid')))}
$('ports').onclick=e=>{const b=e.target.closest('[data-port]');if(b)open_('port',b.dataset.port)};
$('portView').onclick=e=>{const b=e.target.closest('[data-v]');if(b){S.portView=b.dataset.v==='list'?'list':'dense';drawPorts();pack()}};
$('portQ').oninput=()=>{drawPorts();pack()};

/* ---------- Clients and bands ---------- */
function drawDonut(){
  const on=online(),wd=on.filter(wired).length,wl=on.length-wd,R=49,C=2*Math.PI*R,t=wd+wl,gap=wd&&wl?4:0;let at=0,s='<circle cx="56" cy="56" r="49" fill="none" stroke="var(--track)" stroke-width="9"/>';
  [['d1',wd],['d2',wl]].forEach(([k,n])=>{if(!n)return;const L=C*n/t;s+=`<circle cx="56" cy="56" r="${R}" fill="none" stroke="var(--${k})" stroke-width="9" stroke-dasharray="${L-gap} ${C}" transform="rotate(${(at+gap/2)/C*360-90} 56 56)"/>`;at+=L});
  $('donut').innerHTML=s;qa('[data-online]').forEach(e=>e.textContent=t);$('nWd').textContent=wd;$('nWl').textContent=wl;
  $('bandRows').innerHTML=S.bands.map(b=>`<div class="kv"><dt>${icon('wifi_on','s16')}${b[1]}${b[2]?'':'（已關閉）'}</dt><dd>${on.filter(c=>c.link===b[1]).length}</dd></div>`).join('')}
function drawClients(){
  drawDonut();
  $('bandChips').innerHTML=S.bands.map((b,i)=>`<button data-band="${i}" aria-pressed="${b[2]}" title="${b[2]?'關閉':'開啟'} ${b[1]}">${b[0]}</button>`).join('')+`<button data-mlo aria-pressed="${S.mlo}" title="${S.mlo?'關閉':'開啟'} WiFi 8">WiFi 8</button>`;
  $('ssid').textContent=S.ssid;$('ssidN').textContent=$('nWl').textContent;$('meshN').textContent=S.mesh.length;
  drawHealth();drawInsSum();drawTopo();pack()}
function setBand(i,v,done){const b=S.bands[i],n=clients.filter(c=>c.on&&c.link===b[1]).length,go=()=>{b[2]=v;drawClients();toast(`${b[1]} 已${v?'開啟':'關閉'}`);done&&done()};if(!v&&n)dialog({t:`關閉 ${b[1]}？`,p:`有 ${n} 台裝置正在使用這個頻段，會中斷連線。`,yes:'關閉頻段',fn:go});else go()}
const setMlo=v=>{S.mlo=v;drawClients();toast('WiFi 8 已'+(v?'開啟':'關閉'))};
$('bandChips').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('mlo'in b.dataset)setMlo(!S.mlo);else setBand(+b.dataset.band,!S.bands[b.dataset.band][2])};

/* ---------- DNS ---------- */
let dns=[['Google','8.8.8.8',3.9],['HiNet','168.95.1.1',4.08],['Google','8.8.4.4',4.35],['Cloudflare','1.1.1.1',5.77],['Cloudflare','1.0.0.1',9.7]],dnsDel=false;
function drawDns(){
  const no=!S.wan||S.net==='unknown';$('dnsList').innerHTML=dns.map((d,i)=>`<li><div class="kv"><span>${esc(d[0])} <span class="cap">${esc(d[1])}</span></span>${dnsDel?`<button class="icon-btn sm" data-x="${i}" aria-label="刪除 ${esc(d[0])} ${esc(d[1])}">${icon('close','s16')}</button>`:`<b>${no?'—':d[2]==null?'測試中':d[2]<0?'逾時':d[2].toFixed(2)+' ms'}</b>`}</div><div class="bar"><i style="width:${!no&&d[2]>0?Math.min(100,d[2]/30*100):0}%"></i></div></li>`).join('')||'<li class="cap">沒有 DNS 伺服器。按右上方的新增圖示加入。</li>';
  $('dnsDel').setAttribute('aria-pressed',dnsDel);$('dnsDel').disabled=!dns.length;pack();
}
function runDns(){if($('dnsRun').disabled||!dns.length)return;$('dnsRun').disabled=true;dns.forEach(d=>d[2]=null);drawDns();const list=dns;setTimeout(()=>{list.forEach(d=>d[2]=S.wan?S.net==='critical'?rnd(300,620):rnd(3.5,11):-1);dns.sort((a,b)=>a[2]-b[2]);$('dnsRun').disabled=false;if(S.wan&&list[0]&&S.net!=='critical')S.lat=Math.min(...list.map(d=>d[2]));drawDns();drawHealth()},900)}
$('dnsRun').onclick=runDns;
$('dnsDel').onclick=()=>{dnsDel=!dnsDel;drawDns()};
$('dnsList').onclick=e=>{const b=e.target.closest('[data-x]');if(b){const d=dns.splice(+b.dataset.x,1)[0];if(!dns.length)dnsDel=false;drawDns();toast(`已刪除 ${d[0]} ${d[1]}`)}};
const isIp=v=>/^(\d{1,3}\.){3}\d{1,3}$/.test(v)&&v.split('.').every(n=>n<256);
$('dnsAdd').onclick=()=>dialog({t:'新增 DNS 伺服器',f:'<label>名稱<input class="field" id="fN" maxlength="16" placeholder="例如 Quad9"></label><label>IP 位址<input class="field" id="fI" inputmode="decimal" placeholder="例如 9.9.9.9"></label><p class="err" id="fE" role="alert"></p>',yes:'新增',fn(){const n=$('fN').value.trim(),i=$('fI').value.trim();if(!n||!isIp(i)){$('fE').textContent=!n?'請輸入名稱。':'請輸入正確的 IP 位址，例如 9.9.9.9。';return false}if(dns.some(d=>d[1]===i)){$('fE').textContent='清單中已有這個 IP 位址。';return false}dns.push([n,i,null]);dnsDel=false;runDns()}});

/* ---------- USB ---------- */
function drawUsb(){
  $('usbSt').innerHTML=S.usb?stat('good','已掛載','sm'):stat('offline','已移除','sm');
  drawMap();$('usbBody').hidden=!S.usb;$('usbEmpty').hidden=S.usb;$('usbEdit').disabled=!S.usb;
  $('usbEject').title=S.usb?'安全移除':'重新掛載';$('usbEject').setAttribute('aria-label',$('usbEject').title);
  $('usbRows').innerHTML=[['usb','裝置名稱','Kingston HyperX Savage'],['tag','磁碟標籤',S.label]].map(r=>`<div class="kv"><dt>${icon(r[0],'s16')}${r[1]}</dt><dd>${esc(r[2])}</dd></div>`).join('');
  drawPorts();drawTopo();pack();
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
$('auraMoreBtn').onclick=()=>{const m=$('auraMore'),b=$('auraMoreBtn');m.hidden=!m.hidden;b.setAttribute('aria-expanded',!m.hidden);b.firstElementChild.textContent=m.hidden?'顯示更多':'顯示較少';setIcon(b.lastElementChild,m.hidden?'expand':'collapse');pack()};

/* ---------- Charts ---------- */
function Chart(box,legend,o){
  const st={hi:0,at:null};
  function draw(){
    const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
    const A=o.series,n=A[0].data.length;if(o.legend)o.legend(legend,A,st);
    if(S.net==='unknown'||A.every(q=>q.data.every(v=>!v))){box.innerHTML=`<div class="empty">${S.net==='unknown'?'無法取得資料':'正在收集資料'}</div>`;return}
    const L=o.left,R=W-(o.right||8),T=14,B=H-26,x=i=>L+(R-L)*(n>1?i/(n-1):0),y=(v,q)=>B-(B-T)*Math.min(v/q.max,1),at=st.at==null?n-1:Math.min(st.at,n-1),k=o.ticks;let s='<defs>';
    A.forEach((q,i)=>s+=`<linearGradient id="${box.id}g${i}" x2="0" y2="1"><stop stop-color="var(--${q.tone})" stop-opacity="${i===st.hi?.2:.08}"/><stop offset="1" stop-color="var(--${q.tone})" stop-opacity="0"/></linearGradient>`);s+='</defs>';
    for(let i=0;i<=k;i++){const yy=B-(B-T)*i/k,a=A[0],b=A[1];s+=`<line x1="${L}" x2="${R}" y1="${yy}" y2="${yy}" stroke="var(--color-border-subtle)"/><text x="0" y="${yy+4}">${a.fmt(a.max*i/k)}</text>`;if(o.right>20)s+=`<text x="${R+8}" y="${yy+4}">${b.fmt(b.max*i/k)}</text>`}
    const mv=o.flow&&step&&st.at==null,dx=mv?(R-L)/(n-1):0;s+=`<clipPath id="${box.id}c"><rect x="${L}" y="0" width="${R-L}" height="${H}"/></clipPath>`;s+=`<g clip-path="url(#${box.id}c)"><g class="${mv?'slide in':''}" style="--dx:${dx}px">`;
    const pts=q=>q.data.map((v,i)=>x(i).toFixed(1)+','+y(v,q).toFixed(1)).join(' ');
    [...A.keys()].sort((a,b)=>(a===st.hi)-(b===st.hi)).forEach(i=>{const q=A[i],act=i===st.hi;s+=`<polygon points="${x(0)},${B} ${pts(q)} ${x(n-1)},${B}" fill="url(#${box.id}g${i})"/><polyline points="${pts(q)}" fill="none" stroke="var(--${q.tone})" stroke-width="${act?2:1.5}" stroke-linejoin="round" opacity="${act?1:.7}"/>`});s+='</g></g>';
    if(st.at!=null)s+=`<line x1="${x(at)}" x2="${x(at)}" y1="${T}" y2="${B}" stroke="var(--color-border)"/>`;
    A.forEach((q,i)=>s+=`<circle cx="${x(at)}" cy="${y(q.data[at],q)}" r="4" fill="var(--${q.tone})" stroke="var(--color-surface-1)" stroke-width="2" class="${mv?'drop':''}" style="--dy:${mv?y(q.data[n-2],q)-y(q.data[n-1],q):0}px"/>`);
    if(st.at!=null){const t=A.map(q=>q.name+' '+(q.tip||q.fmt)(q.data[at])),tw=Math.max(...t.map(v=>[...v].reduce((a,c)=>a+(c.charCodeAt(0)>255?12:6.8),0)))+34,tx=clamp(x(at)+12+tw>W?x(at)-tw-12:x(at)+12,0,W-tw),h=t.length*20+12;
      s+=`<rect x="${tx}" y="${T}" width="${tw}" height="${h}" rx="8" fill="var(--color-surface-hover)" stroke="var(--color-border)"/>`+t.map((v,i)=>`<circle cx="${tx+14}" cy="${T+16+i*20}" r="4" fill="var(--${A[i].tone})"/><text class="tip" x="${tx+24}" y="${T+20+i*20}">${v}</text>`).join('')}
    let lab=o.labels();if(lab.length>2&&(R-L)/(lab.length-1)<84)lab=lab.length%2?lab.filter((_,i)=>i%2===0):[lab[0],lab.at(-1)];lab.forEach((l,i)=>s+=`<text x="${L+(R-L)*i/(lab.length-1)}" y="${H-4}" text-anchor="${i===0?'start':i===lab.length-1?'end':'middle'}">${l}</text>`);
    box.innerHTML=`<svg role="img" aria-label="${A.map(q=>q.name+' '+(q.tip||q.fmt)(q.data[n-1])).join('，')}">${s}</svg>`}
  box.onpointermove=e=>{const r=box.getBoundingClientRect(),n=o.series[0].data.length,v=clamp(Math.round((e.clientX-r.left-o.left)/(r.width-(o.right||8)-o.left)*(n-1)),0,n-1);if(v!==st.at){st.at=v;draw()}};
  box.onpointerleave=()=>{st.at=null;draw()};
  legend.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){st.hi=+b.dataset.s;draw();legend.querySelector(`[data-s="${st.hi}"]`).focus()}});
  new ResizeObserver(draw).observe(box);
  return{draw,o,st}}
const shift=(a,v)=>{a.push(v);a.shift()},pct=v=>Math.round(v)+'%';
const nums=(val,sub)=>(el,A,st)=>{const u=S.net==='unknown';el.innerHTML=A.map((q,i)=>`<button data-s="${i}" aria-pressed="${i===st.hi}"><span class="l"><i class="dot ${q.tone}"></i>${q.name}</span><b>${u?'—':val(q,i)}</b><span class="cap">${u?'沒有資料':S.live?sub(q,i):'已暫停更新'}</span></button>`).join('')};
const cpu=[5,5,5,5,5,5,4,4,5,5,10],ram=[41,41,41,41,41,41,41,41,42,42,41];
const sys=Chart($('sysChart'),$('sysLegend'),{left:42,ticks:4,labels:()=>['15 分鐘前','現在'],series:[{name:'CPU',tone:'d1',max:100,fmt:pct,data:cpu},{name:'RAM',tone:'d2',max:100,fmt:pct,data:ram}],legend:nums(q=>pct(last(q.data)),q=>'最高 '+pct(Math.max(...q.data)))});
const mb=v=>v>=1||v===0?v.toFixed(1)+' MB':Math.round(v*1000)+' KB';
const use=[.6,.4,.5,5.8,8.2,.4,9.1,6.4,8.3,1.5,2.1,1.8,7.7,2.6,1.6,1.9,1.5,1.4,1.3,5,3.2,1.6,1.1,.5,.3,.3,.4,.3,.6,.3946],wlN=Array(30).fill(3);
const walk=(v,lo,hi,burst)=>clamp(v+((Math.random()<.12?burst:rnd(lo,hi))-v)*.42,lo*.8,burst),seed=(n,v,f)=>Array.from({length:n},()=>v=f(v)); // one point per second, last minute
const nDown=v=>walk(v,90,260,rnd(380,640)),nUp=v=>walk(v,18,42,rnd(48,72)),down=seed(61,160,nDown),up=seed(61,28,nUp),lat=seed(61,3.9,()=>3.9+rnd(-.35,.45));
const mbps=v=>rate(v).join(' '),avg=a=>a.reduce((x,y)=>x+y,0)/a.length,TL=()=>['15 分鐘前','10 分鐘前','5 分鐘前','現在'];
const topOf=()=>[100,200,400,800].find(v=>v>=Math.max(...down)*1.05)||800; // axis follows the last minute
const TRV={rate:{left:68,right:8,ticks:4,flow:true,labels:()=>['60 秒前','45 秒','30 秒','15 秒','現在'],series:[{name:'下載',tone:'d1',get max(){return topOf()},fmt:v=>Math.round(v)+' Mbps',tip:mbps,data:down},{name:'上傳',tone:'d2',get max(){return topOf()},fmt:v=>Math.round(v)+' Mbps',tip:mbps,data:up}],legend:nums(q=>{const r=rate(last(q.data));return`${r[0]}<small>${r[1]}</small>`},q=>`尖峰 ${mbps(Math.max(...q.data))} · 平均 ${mbps(avg(q.data))}`)},
  use:{left:56,right:28,ticks:3,flow:false,labels:TL,series:[{name:'使用量',tone:'d1',max:9.6,fmt:mb,data:use},{name:'無線連接',tone:'d2',max:3,fmt:v=>String(Math.round(v)),tip:v=>Math.round(v)+' 台',data:wlN}],legend:nums((q,i)=>i?Math.round(last(q.data))+'<small>台</small>':mb(last(q.data)),(q,i)=>i?'目前':`尖峰 ${mb(Math.max(...q.data))} · 平均 ${mb(avg(q.data))}`)}};
const tr=Chart($('trChart'),$('trLegend'),{...TRV.rate});
function setTr(v){$('trLegend').dataset.v=v;Object.assign(tr.o,TRV[v]);tr.st.hi=0;tr.draw();qa('#trView button').forEach(b=>b.setAttribute('aria-checked',b.dataset.v===v))}
$('trView').onclick=e=>{const b=e.target.closest('[data-v]');if(b)setTr(b.dataset.v)};

/* ---------- WiFi Insight ---------- */
const now0=Date.now(),FREQ=['2402 - 2494 MHz','5150 - 5895 MHz','5925 - 6425 MHz','6425 - 7125 MHz'],CHS=[['1','4','1','3'],['36','100','36','149'],['37','5','37','69'],['101','133','101','165']],BWS=['20MHz','160MHz','320MHz','320MHz'],BASE=[[62,100,17],[30,55,9],[8,22,4],[5,15,3]];
const HR=[0,4.66,5.41,6.21].map(h=>new Date(now0-h*36e5)),RNG=[['10m',10],['1H',60],['12H',720],['1D',1440]],store={};
const gen=(b,h)=>{const[a,c,r]=BASE[b],k=1-h*.12;return[Array.from({length:60},()=>rnd(a,c)*k),Array.from({length:60},()=>rnd(r*.75,r*1.15)*k)]};
const insData=()=>store[[S.band,S.range,S.hist]]??=gen(S.band,S.hist);
const ins=Chart($('insChart'),$('insLegend'),{left:44,ticks:4,both:true,series:[{name:'頻道使用率',tone:'d1',max:100,fmt:pct,data:[0]},{name:'頻道內干擾',tone:'d3',max:100,fmt:pct,data:[0]}],
  labels:()=>{const m=RNG[S.range][1],e=S.hist?HR[S.hist].getTime():Date.now();return[4,3,2,1,0].map(i=>{const d=new Date(e-m*6e4*i/4);return p2(d.getHours())+':'+p2(d.getMinutes())})},
  legend:(el,ser,st)=>el.innerHTML=ser.map((q,i)=>`<button data-s="${i}" aria-pressed="${i===st.hi}"><i class="dot ${q.tone}"></i><span>${q.name}</span></button>`).join('')});
const stampOf=d=>`${d.getFullYear()}/${p2(d.getMonth()+1)}/${p2(d.getDate())} ${hms(d)}`;
function drawIns(){
  const b=S.bands[S.band][1];
  $('bandTabs').innerHTML=S.bands.map((x,i)=>`<button role="tab" data-b="${i}" aria-selected="${i===S.band}">${x[1]}</button>`).join('');
  $('insBand').textContent=b;$('insFreq').textContent=FREQ[S.band];$('insTitle').textContent=b+' 頻道內干擾';
  $('hist').innerHTML=HR.map((d,i)=>`<button role="radio" data-h="${i}" aria-checked="${i===S.hist}"><span class="kv"><span class="cap">${stampOf(d)}</span>${i?'':'<span class="tag">現在</span>'}</span><b>頻道 ${CHS[S.band][i]} / ${BWS[S.band]}</b></button>`).join('');
  $('ranges').innerHTML=RNG.map((r,i)=>`<button role="radio" data-r="${i}" aria-checked="${i===S.range}">${r[0]}</button>`).join('');
  setSw($('detTg'),S.detect);$('detBadge').textContent=S.hist?'歷史紀錄':S.detect?'偵測中':'已停止偵測';$('detBadge').className='tag';
  const g=insData();ins.o.series[0].data=g[0];ins.o.series[1].data=g[1];ins.draw();
}
function drawInsSum(){
  const w=weak(),u=S.net==='unknown',n=online().filter(c=>!wired(c));
  $('insSum').innerHTML=`<div>${stat(u?'unknown':w.length?'poor':n.length?'good':'unused',' ')}<div class="tx"><b>${u?'無法取得資料':w.length?`${w.length} 台裝置訊號較弱`:n.length?'訊號都正常':'沒有無線裝置'}</b><span class="cap">${w.length&&!u?esc(w.map(c=>c.n).join('、')):'無線裝置訊號'}</span></div>${w.length&&!u?'<button class="btn" data-open="weak">查看裝置</button>':''}</div>`+S.bands.map(b=>{const c=n.filter(x=>x.link===b[1]);return`<div>${icon('wifi_on')}<div class="tx"><b>${b[1]}</b><span class="cap">${b[2]?c.length+' 台裝置':'已關閉'}</span></div>${stat(u?'unknown':!b[2]?'offline':c.length?worst(c.map(sigQ)):'unused',b[2]?'':'已關閉','sm')}</div>`}).join('')}
$('bandTabs').onclick=e=>{const b=e.target.closest('[data-b]');if(b){S.band=+b.dataset.b;S.hist=0;drawIns()}};
$('hist').onclick=e=>{const b=e.target.closest('[data-h]');if(b){S.hist=+b.dataset.h;drawIns()}};
$('ranges').onclick=e=>{const b=e.target.closest('[data-r]');if(b){S.range=+b.dataset.r;drawIns()}};
$('detTg').onclick=()=>{S.detect=!S.detect;drawIns()};
function full(v){$('insight').classList.toggle('full',v);setIcon($('fullIc'),v?'shrink':'enlarge');$('fullBtn').title=v?'結束全螢幕':'全螢幕';$('fullBtn').setAttribute('aria-label',$('fullBtn').title)}
$('fullBtn').onclick=()=>full(!$('insight').classList.contains('full'));
$('optBtn').onclick=()=>dialog({t:`最佳化 ${S.bands[S.band][1]} 頻道？`,p:'路由器會改用干擾較少的頻道，這個頻段的裝置會短暫斷線。',yes:'最佳化',fn(){const alt=['6','52','85','197'];CHS[S.band].unshift(alt[S.band]);CHS[S.band].pop();BASE[S.band]=BASE[S.band].map(v=>v*.6);Object.keys(store).forEach(k=>k.startsWith(S.band+',')&&delete store[k]);S.hist=0;drawIns();toast('已切換到頻道 '+CHS[S.band][0])}});
$('clrIns').onclick=()=>{store[[S.band,S.range,S.hist]]=[Array(60).fill(0),Array(60).fill(0)];drawIns();toast('干擾紀錄已清除')};

/* ---------- Cards: visibility, packing, data ---------- */
const cards=qa('[data-card]');
$('cardMenu').innerHTML=cards.map((c,i)=>`<li><span>${c.dataset.card}</span>${sw(true,`data-n="${i}"`,c.dataset.card)}</li>`).join('');
const hiddenByUser=new Set(),syncCards=()=>cards.forEach((c,i)=>{c.hidden=hiddenByUser.has(i)||c.dataset.no==='1';const b=D.querySelector(`[data-n="${i}"]`);b.closest('li').hidden=c.dataset.no==='1';setSw(b,!hiddenByUser.has(i))});
const showCard=(i,v)=>{v?hiddenByUser.delete(i):hiddenByUser.add(i);syncCards();drawTopo();pack();drawAll()};
$('cardMenu').onclick=e=>{const t=e.target.closest('[data-n]');if(t)showCard(+t.dataset.n,cards[t.dataset.n].hidden)};
/* Packs cards of different heights into columns. Wide cards keep their order; for the narrow ones every column assignment is
   compared and the one with the least leftover space wins. Each card then fills down to the next one. */
const GAP=20,memo={},RANKC=['portCard','用戶數','主要 WAN','DNS 測試','系統資訊','USB 3.0','Aura RGB'];
function pack(){
  const g=$('grid'),W=g.clientWidth,n=W>=940?3:W>=640?2:1,V=cards.filter(c=>!c.hidden&&c.parentElement===$('grid'));g.classList.remove('packed');V.forEach(c=>c.style.gridRow=c.style.gridColumn='');
  if(n===1){g.style.gridTemplateColumns='';return}
  g.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;g.classList.add('measure');
  const it=V.map(c=>{const s=Math.min(n,+c.dataset.span||1);c.style.gridColumn='span '+s;return{c,s,id:c.id}});it.forEach(x=>x.h=Math.ceil(x.c.offsetHeight));g.classList.remove('measure');
  const col=Array(n).fill(0),out=[],put=(x,k)=>{x.k=k;x.y=Math.max(...col.slice(k,k+x.s));for(let j=k;j<k+x.s;j++)col[j]=x.y+x.h+GAP;out.push(x)};
  const low=x=>{let b=0,by=1e9;for(let k=0;k+x.s<=n;k++){const m=Math.max(...col.slice(k,k+x.s));if(m<by){by=m;b=k}}put(x,b)};
  const is=(...a)=>it.filter(x=>a.includes(x.id)),rk=x=>RANKC.findIndex(r=>r===x.id||r===x.c.dataset.card);
  is(...(n===3?['topo','portCard','traffic']:['topo'])).forEach(low);
  const mid=it.filter(x=>!out.includes(x)&&x.s===1).sort((a,b)=>rk(a)-rk(b)),N=n**mid.length,key=[n,V.map(c=>cards.indexOf(c)),S.ports.length,S.mesh.length,S.shut.size,S.portView].join();
  const cost=i=>{const h=[...col];let r=i;mid.forEach(x=>{h[r%n]+=x.h+GAP;r=Math.floor(r/n)});const m=Math.max(...h);return h.reduce((q,v)=>q+(m-v)**2,0)+m*20+(n===2&&mid[0]&&i%2?1e4:0)};
  let best=0,bc=1e18;for(let i=0;i<N;i++){const c=cost(i);if(c<bc){bc=c;best=i}}
  if(memo[key]!=null&&cost(memo[key])<bc+2e4)best=memo[key];memo[key]=best; // cards only move when it saves a clearly visible gap
  let r=best;mid.forEach(x=>{put(x,r%n);r=Math.floor(r/n)});
  const m=Math.max(...col);col.forEach((c,k)=>{const q=mid.filter(x=>x.k===k),e=Math.floor((m-c)/q.length);if(e>0)q.forEach((x,i)=>{x.y+=e*i;x.h+=e;x.add=e});if(q.length)col[k]=m}); // leftover space is shared by the column
  is(...(n===3?['insight']:['traffic','insight'])).forEach(low);
  const end=Math.max(...col);out.forEach((x,i)=>{const u=out.slice(i+1).filter(z=>z.k<x.k+x.s&&z.k+z.s>x.k).map(z=>z.y),to=(u.length?Math.min(...u):end)-GAP;x.gap=to-x.y-x.h+(x.add||0);x.c.dataset.gap=x.gap;x.c.style.gridColumn=`${x.k+1} / span ${x.s}`;x.c.style.gridRow=`${x.y+1} / ${to+1}`});
  g.classList.add('packed');place()}
let gw=0;new ResizeObserver(()=>{const w=$('grid').clientWidth;if(w!==gw){gw=w;requestAnimationFrame(()=>{pack();T.touched=false;drawTopo();pack()})}}).observe($('grid'));

$('exportBtn').onclick=()=>{const b=new Blob([JSON.stringify({sample:true,model:P.name,time:new Date().toISOString(),wan:S.wan,cpu,ram,trafficMB:use,downloadMbps:down,uploadMbps:up,ports:S.ports,dns:dns.map(([name,ip,ms])=>({name,ip,ms})),clients:clients.map(({n,link,ip,on,rssi})=>({name:n,link,ip,rssi,internet:on}))},null,2)],{type:'application/json'}),a=D.createElement('a');a.href=URL.createObjectURL(b);a.download=P.name.toLowerCase().replace(/\s/g,'-')+'-network.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('數據已匯出')};
$('clearBtn').onclick=()=>dialog({t:'清除圖表紀錄？',p:'系統資訊與流量監控會從零開始記錄，無法復原。',yes:'清除',fn(){[cpu,ram,use,down,up].forEach(a=>a.fill(0));drawAll();drawMetrics();toast('圖表紀錄已清除')}});
const stamp=()=>$('updated').textContent=hms(new Date());
function tick(){if(S.net==='unknown')return;shift(cpu,last(cpu));shift(ram,last(ram));const b=Math.random()<.2,ok=S.wan;shift(use,ok?(b?rnd(3,8):rnd(.2,1.6)):0);shift(wlN,+$('nWl').textContent);
  if(S.detect&&!S.hist){const g=insData(),[a,c,r]=BASE[S.band];shift(g[0],rnd(a,c));shift(g[1],rnd(r*.75,r*1.15))}drawAll();drawMetrics();stamp()}
function retry(){S.busy=true;drawMetrics();setTimeout(()=>{S.busy=false;if(S.net==='unknown'){S.net='warning';syncDemo()}drawEvery();stamp();toast('已更新')},900)}
$('refreshBtn').onclick=()=>{if(S.net==='unknown'){retry();return}S.busy=true;drawMetrics();setTimeout(()=>{S.busy=false;tick()},700);runDns();toast('已更新')};
$('liveTg').onclick=()=>{S.live=!S.live;setSw($('liveTg'),S.live);drawAll()};
function drawAll(){sys.draw();tr.draw();ins.draw()}
const clock=()=>{const d=new Date();$('clock').textContent=`${p2(d.getHours())}:${p2(d.getMinutes())} 週${'日一二三四五六'[d.getDay()]}`};
setInterval(clock,1000);setInterval(()=>S.live&&!S.busy&&tick(),4000);
function beat(){if(!S.live||S.busy||S.net==='unknown'||D.hidden)return;const ok=S.wan;shift(down,ok?nDown(last(down)):0);shift(up,ok?nUp(last(up)):0);shift(lat,ok?S.lat*rnd(.92,1.1):0);
  cpu[cpu.length-1]=clamp(last(cpu)+rnd(-3.5,3.8),4,22);ram[ram.length-1]=clamp(last(ram)+rnd(-.5,.5),39,44);step=true;drawMetrics();if(tr.o.flow)tr.draw();step=false;sys.draw()}
setInterval(beat,1000);

/* ---------- Drawer: every menu item and detail link opens here ---------- */
const block=(...r)=>`<div class="block">${r.join('')}</div>`,kv=(a,b)=>`<div class="kv"><span>${a}</span><span>${b}</span></div>`,cap=t=>`<p class="cap">${t}</p>`;
const tg=(l,on,attr)=>kv(l,sw(on,attr,l)),opt=(l,k)=>tg(l,S.opt[k],`data-opt="${k}"`);
const sel=(l,k,a)=>kv(l,`<select class="field" data-sel="${k}" aria-label="${l}">${a.map(x=>`<option ${x===S.opt[k]?'selected':''}>${x}</option>`).join('')}</select>`);
const act=(l,a)=>`<button class="btn" data-act="${a}">${l}</button>`,pri=(l,a)=>`<button class="btn primary" data-act="${a}">${l}</button>`;
let wiz=0;
const VIEWS={
  wizard:['網路設定精靈','gesture_click',()=>[
    cap(`步驟 ${wiz+1} / 3`),
    [block(kv('偵測到的連線','自動取得 IP'),kv('WAN 連接埠','10G WAN/LAN-1')),block(`<label class="kv"><span>網路名稱</span><input class="field" id="wzS" maxlength="32" value="${esc(S.ssid)}"></label>`),block(kv('連線類型','自動取得 IP'),kv('網路名稱',esc(S.ssid)))][wiz],
    `<div class="actions">${wiz?'<button class="btn" data-act="wzPrev">上一步</button>':''}<button class="btn primary" data-act="wzNext">${wiz<2?'下一步':'完成'}</button></div>`].join('')],
  aimesh:['AiMesh','wireless',()=>block(kv('主路由器',P.name),kv('節點',S.mesh.length))+S.mesh.map((m,i)=>block(kv(icon('wireless')+m.name,stat(m.q,'','sm')),kv('回程',m.back+' · 連到 '+(m.parent?S.mesh.find(x=>x.id===m.parent)?.name:P.name)),act('移除','meshDel:'+i))).join('')+(S.mesh.length?'':cap('目前沒有節點。把 AiMesh 路由器接上電源並放在 3 公尺內，再開始搜尋。'))+pri('搜尋節點','mesh')],
  clients:['用戶端狀態','monitor',()=>cap('關閉開關會暫停該裝置上網。')+clients.map((c,i)=>block(kv(icon(c.i,'s20')+esc(c.n),sw(c.on,`data-cl="${i}"`,c.n+' 上網')),cap(`${c.link}${linked(c)?'':'（頻段已關閉）'} · ${c.ip}${c.rssi&&sigQ(c)==='poor'?' · 訊號不佳':''}`))).join('')],
  client:[i=>clients[i].n,i=>clients[i].i,i=>{const c=clients[i];return block(kv('連線方式',c.link),kv('連線品質',stat(sigQ(c),'','sm')),c.rssi?kv('訊號強度',c.rssi+' dBm'):'',hostOf(c)?kv('連到',S.mesh.find(m=>m.id===hostOf(c)).name):'',kv('IP 位址',c.ip),tg('允許上網',c.on,`data-cl="${i}"`))+(sigQ(c)==='poor'?cap('訊號較弱。把裝置移近路由器，或在中間加一台 AiMesh 節點。'):'')+act('重新命名','rename:'+i)}],
  qoe:['自適應 QoE','fan_performance',()=>block(opt('啟用自適應 QoE','qoe'),sel('優先順序','qoeMode',['遊戲','影音串流','在家工作','網頁瀏覽']))+cap('頻寬不足時，優先順序較高的用途會先取得頻寬。')],
  network:['網路','language',()=>block(kv('主網路',esc(S.ssid)),act('變更網路名稱','ssid'))+block(...S.bands.map((b,i)=>tg(b[1],b[2],`data-bd="${i}"`)),tg('WiFi 8',S.mlo,'data-mlo2'))+block(opt('訪客網路','guest'))],
  vpn:['VPN','lock',()=>block(opt('VPN 伺服器','vpn'),sel('通訊協定','vpnType',['WireGuard','OpenVPN','IPSec']))+cap('開啟後，外出時可以安全連回家中網路。')],
  ta:['Traffic Analyzer 流量分析','summary',()=>block(opt('記錄流量','ta'),kv('最近 15 分鐘',mb(use.reduce((a,b)=>a+b,0))),kv('最高',mb(Math.max(...use))),kv('平均',mb(use.reduce((a,b)=>a+b,0)/use.length)))+act('前往流量監控','goTraffic')],
  protect:['AiProtection 智慧安全防護','shield',()=>block(opt('封鎖惡意網站','ap1'),opt('雙向 IPS','ap2'),opt('偵測並封鎖受感染裝置','ap3'))+pri('掃描安全性','scan')],
  parent:['家長電腦控制程式','member',()=>cap('暫停後，該裝置無法上網，直到你重新開啟。')+block(...clients.map((c,i)=>tg(icon(c.i,'s20')+esc(c.n),c.on,`data-cl="${i}"`)))],
  game:['電競加速','game',()=>block(opt('啟用電競加速','boostOn'),sel('加速裝置','boost',clients.map(c=>c.n)))+cap('加速裝置的封包會優先傳送。')],
  settings:['設定','setting',()=>cap('修改後按「套用」才會生效。')+'<b>一般</b>'+block(kv('自動更新韌體',sw(draft.upd,'data-draft="upd"','自動更新韌體')),cap('有新版時在凌晨自動安裝。'),kv('機身指示燈',sw(draft.led,'data-draft="led"','機身指示燈')),cap('關閉後，機身燈號與 Aura 以外的指示燈會熄滅。'))
    +`<details ${draft.op!==S.opt.op?'open':''}><summary>進階設定</summary>${block(kv('操作模式',`<select class="field" data-dsel="op" aria-label="操作模式">${['無線路由器模式','存取點模式','AiMesh 節點模式'].map(x=>`<option ${x===draft.op?'selected':''}>${x}</option>`).join('')}</select>`),cap('變更操作模式會讓所有裝置斷線約 2 分鐘。'),kv('重新啟動',act('重新啟動','reboot')))}</details>`
    +`<div class="actions sticky"><span class="cap grow">${dirty()?'有尚未套用的變更':'沒有變更'}</span><button class="btn" data-act="setNo" ${dirty()?'':'disabled'}>取消</button><button class="btn primary" data-act="setYes" ${dirty()?'':'disabled'}>套用</button></div>`],
  router:[()=>P.name,'wireless',()=>block(kv('型號',P.name),kv('操作模式',S.opt.op),kv('韌體版本','3.0.0.6.102（示範）'),kv('已運作',upt()),kv('網際網路',stat(netQ(),S.wan?'':'已中斷','sm')),kv('CPU',pct(last(cpu))),kv('RAM',pct(last(ram))))+act('開啟設定','goSet')],
  node:[i=>nodeOf(i)?.name||'AiMesh 節點','wireless',i=>{const m=nodeOf(i);if(!m)return cap('這個節點已移除。');const c=clients.filter(x=>hostOf(x)===m.id);return block(kv('狀態',stat(m.q,'','sm')),kv('回程',m.back),kv('連到',m.parent?nodeOf(m.parent)?.name:P.name),kv('用戶端',c.length+' 台'))+(c.length?block(...c.map(x=>kv(icon(x.i)+esc(x.n),stat(sigQ(x),'','sm')))):'')+(m.q==='offline'?cap('請確認節點電源已開啟，再重新整理。'):/poor|fair/.test(m.q)?cap('把節點移近上一層路由器，或改用網路線連接。'):'')+act('移除節點','meshDel:'+S.mesh.indexOf(m))}],
  weak:['WiFi 訊號','wifi_on',()=>{const a=clients.map((c,i)=>[c,i]).filter(([c])=>!wired(c)).sort((x,y)=>x[0].rssi-y[0].rssi);return cap('依訊號強度排列，最弱的在最上面。')+a.map(([c,i])=>block(kv(icon(c.i)+esc(c.n),stat(sigQ(c),'','sm')),kv('頻段',c.link),kv('訊號強度',c.on&&linked(c)?c.rssi+' dBm':'—'),`<button class="btn" data-open="client" data-arg="${i}">查看裝置</button>`)).join('')}],
  ai:['AI 助理（概念）','support',()=>cap('概念展示：尚未連接 AI 服務。以下回答由這個頁面的示範資料整理，不是真正的診斷。')+['目前網路狀況如何？','哪些裝置需要注意？','我要去哪裡改 WiFi 名稱？'].map((q,i)=>`<button class="btn" data-act="ask:${i}">${q}</button>`).join('')+(S.ask==null?'':block(`<p style="padding:8px 0">${esc(answer(S.ask))}</p>`)+(S.ask===2?act('開啟網路設定','goNet'):''))],
  wan:['主要 WAN','language',()=>block(tg('網際網路連線',S.wan,'data-wn'))+block(kv('連線品質',stat(netQ(),'','sm')),...wanRows().map(r=>kv(r[1],r[2])))+act('執行網路診斷','diag')],
  ddns:['DDNS','language',()=>cap('用固定網址連回家中網路，不必記 IP 位址。')+block(kv('狀態',S.ddns?'<span class="tag">已啟用</span>':'<span class="tag">未設定</span>'),kv('主機名稱',S.ddns?esc(S.ddns)+'.asuscomm.com':'—'))+pri(S.ddns?'變更主機名稱':'設定 DDNS','ddns')],
  usb:['USB 3.0','usb',()=>block(kv('裝置名稱','Kingston HyperX Savage'),kv('磁碟標籤',esc(S.label)),kv('可用容量',S.usb?'55.33 GB':'—'),kv('總容量','58.62 GB'))+(S.usb?act('編輯磁碟標籤','usbEdit'):'')+act(S.usb?'安全移除':'重新掛載','usbEject')],
  port:[i=>portOf(i).label,i=>portOf(i).type==='USB'?'usb':'ethernet',i=>{const p=portOf(i),s=portSt(p),on=s==='on'||s==='warn';return block(kv('狀態',s==='warn'?stat('fair',PST[s],'sm'):on?stat('good',PST[s],'sm'):stat(s==='unknown'?'unknown':'offline',PST[s],'sm')),kv('類型',p.type+(p.wan&&p.type!=='WAN'?'（可作為 WAN）':'')),kv('最高速度',spd(p.max)),kv('實際連線速度',on?spd(p.link):'—'),kv('連接裝置',on&&p.device?esc(p.device):'—'),p.id==='p0'?kv('目前下載 / 上傳',on&&S.wan?mbps(last(down))+' / '+mbps(last(up)):'—'):'')+(s==='warn'?cap('網線已插入，但網際網路連線已關閉。'):s==='off'?cap('沒有偵測到裝置。'):on&&p.link<p.max&&p.type!=='USB'?cap(`目前以 ${spd(p.link)} 連線，低於這個埠的上限。可能是對方裝置或網路線只支援這個速度。`):'')}]
};
const nodeOf=i=>S.mesh.find(m=>m.id===i),portOf=i=>[...S.ports,...S.usbp].find(p=>p.id===i);
const answer=i=>{const x=issues();return i===0?(x.length?`目前有 ${x.length} 項需要注意：${x.map(v=>v.t).join('、')}。`:'目前沒有異常。')+(S.wan&&S.net!=='unknown'?`網際網路延遲 ${S.lat.toFixed(1)} ms，封包遺失 ${S.loss}%。`:''):i===1?(weak().length?weak().map(c=>`${c.n} 的訊號是 ${c.rssi} dBm，連在 ${c.link}`).join('；')+'。建議移近路由器。':'目前沒有訊號較弱的裝置。'):'在「網路」裡可以變更網路名稱。儲存後，無線裝置需要重新連線。'};
const NAV=[['map','網路地圖','dashboard','總覽'],['clients'],['traffic','流量監控','task_manager'],['ta'],['wizard',,,'網路'],['network'],['aimesh'],['vpn'],['qoe',,,'最佳化與安全'],['game'],['protect'],['parent'],['settings',,,'系統']].map(([k,t,i,g])=>[k,t||VIEWS[k][0],i||VIEWS[k][1],g]);
$('nav').innerHTML=NAV.map(([k,t,i,g])=>`${g?`<p>${g}</p>`:''}<button class="menu-item" data-open="${k}" title="${t}">${icon(i)}<span>${t}</span></button>`).join('');
let cur=null,arg,opener,draft=null;
const dirty=()=>draft&&Object.keys(draft).some(k=>draft[k]!==S.opt[k]);
const guard=fn=>cur==='settings'&&dirty()?dialog({t:'放棄未套用的變更？',p:'離開後，這次的修改不會保留。',yes:'放棄變更',fn(){draft=null;fn()}}):fn();
function mark(k){qa('.menu-item').forEach(b=>b.dataset.open===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function render(){const v=VIEWS[cur],f=x=>typeof x==='function'?x(arg):x;$('drT').textContent=f(v[0]);setIcon($('drI'),f(v[1]));$('drB').innerHTML=v[2](arg)}
const again=()=>{if(cur)render()};
const jump=(k,id)=>{closeDrawer();showCard(cards.indexOf($(id)||D.querySelector(id)),true);if(k)mark(k);($(id)||D.querySelector(id)).scrollIntoView({block:'center'})};
function open_(k,a){D.body.classList.remove('nav-open');closePops();guard(()=>go_(k,a))}
function go_(k,a){
  if(k==='map'){closeDrawer();$('main').scrollTop=0;return}
  if(k==='traffic')return jump('traffic','traffic');if(k==='ports')return jump('','portCard');if(k==='dns')return jump('','[data-card="DNS 測試"]');
  if(k==='weak'&&!clients.some(c=>!wired(c)))k='clients';
  if($('drawer').hidden)opener=D.activeElement;if(k==='wizard')wiz=0;draft=k==='settings'?{upd:S.opt.upd,led:S.opt.led,op:S.opt.op}:null;cur=k;arg=a;render();$('drawer').hidden=false;$('drB').scrollTop=0;mark(NAV.some(n=>n[0]===k)?k:'map');$('drX').focus()}
function closeDrawer(){draft=null;if(!$('drawer').hidden){$('drawer').hidden=true;if(opener&&opener.isConnected)opener.focus({preventScroll:true})}cur=null;mark('map')}
$('drX').onclick=()=>guard(closeDrawer);
const DO={retry,diag(){$('diagBtn').click()},wanOn(){setWan(true)},bell(){closePops('bellMenu');$('bellMenu').hidden=false;$('bellBtn').setAttribute('aria-expanded',true);$('bellBtn').focus()}};
D.addEventListener('click',e=>{const x=e.target.closest('[data-do]');if(x){e.stopPropagation();const k=x.dataset.do;setTimeout(()=>{closePops();DO[k]()});return}const b=e.target.closest('[data-open]');if(b)open_(b.dataset.open,b.dataset.arg)});
const ACT={
  wzPrev(){wiz--;render()},wzNext(){if(wiz===1){const v=$('wzS').value.trim();if(!v){toast('請輸入網路名稱');return}S.ssid=v;drawClients()}if(wiz<2){wiz++;render()}else{closeDrawer();toast('設定完成')}},
  mesh(){dialog({t:'搜尋 AiMesh 節點？',p:'搜尋期間網路不會中斷。',yes:'開始搜尋',fn(){progress('正在搜尋','請保持節點電源開啟。',1500,()=>{const k=Math.max(0,...S.mesh.map(m=>+m.id.slice(1)))+1;S.mesh.push({id:'m'+k,name:'AiMesh 節點 '+k,parent:null,back:'6 GHz',q:'good'});T.touched=false;closeDlg();drawClients();again();toast('已加入 1 個節點')});return false}})},
  meshDel(i){dialog({t:'移除這個節點？',p:'連到這個節點的裝置會改連其他節點。',yes:'移除',fn(){const m=S.mesh.splice(i,1)[0];S.mesh.forEach(x=>{if(x.parent===m.id)x.parent=m.parent});T.touched=false;drawClients();again()}})},
  rename(i){dialog({t:'重新命名裝置',f:`<label>裝置名稱<input class="field" id="fN" maxlength="20" value="${esc(clients[i].n)}"></label><p class="err" id="fE" role="alert"></p>`,yes:'儲存',fn(){const v=$('fN').value.trim();if(!v){$('fE').textContent='請輸入裝置名稱。';return false}if(S.opt.boost===clients[i].n)S.opt.boost=v;clients[i].n=v;drawClients();again()}})},
  ssid(){dialog({t:'變更網路名稱',p:'儲存後，無線裝置需要重新連線。',f:`<label>網路名稱<input class="field" id="fN" maxlength="32" value="${esc(S.ssid)}"></label><p class="err" id="fE" role="alert"></p>`,yes:'儲存',fn(){const v=$('fN').value.trim();if(!v){$('fE').textContent='請輸入網路名稱。';return false}S.ssid=v;drawClients();again();toast('網路名稱已儲存')}})},
  ddns(){dialog({t:'設定 DDNS',f:`<label>主機名稱（.asuscomm.com）<input class="field" id="fN" maxlength="32" value="${esc(S.ddns||'')}" placeholder="例如 my-home"></label><p class="err" id="fE" role="alert"></p>`,yes:'套用',fn(){const v=$('fN').value.trim().toLowerCase();if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(v)){$('fE').textContent='只能使用英文字母、數字和連字號，且不能以連字號開頭或結尾。';return false}S.ddns=v;again();toast('DDNS 已啟用')}})},
  scan(){const off=['ap1','ap2','ap3'].filter(k=>!S.opt[k]).length;toast(off?`有 ${off} 項防護未開啟`:'沒有發現安全性問題')},
  setNo(){draft={upd:S.opt.upd,led:S.opt.led,op:S.opt.op};render()},
  setYes(){const go=()=>{progress('正在套用','請勿關閉這個頁面。',1200,()=>{Object.assign(S.opt,draft);closeDlg();drawHealth();again();toast('已套用（原型，未變更真實路由器）')});return false};draft.op!==S.opt.op?dialog({t:'變更操作模式？',p:'所有裝置會斷線約 2 分鐘，之後可能需要重新登入。',yes:'變更並套用',fn:go}):dialog({t:'套用設定？',p:'這次的變更不會中斷網路。',yes:'套用',fn:go})},
  ask(i){S.ask=i;render()},goSet(){open_('settings')},goNet(){open_('network')},
  goTraffic(){open_('traffic')},reboot(){$('rebootBtn').click()},diag(){$('diagBtn').click()},usbEdit(){editUsb(again)},usbEject(){ejectUsb(again)}
};
$('drB').onclick=e=>{
  const a=e.target.closest('[data-act]');if(a){const[k,i]=a.dataset.act.split(':');ACT[k](+i);return}
  const t=e.target.closest('.toggle');if(!t)return;const d=t.dataset,v=t.getAttribute('aria-checked')!=='true';
  if(d.draft){draft[d.draft]=v;render();D.querySelector(`[data-draft="${d.draft}"]`).focus()}
  else if(d.opt){S.opt[d.opt]=v;setSw(t,v);if(d.opt==='guest')drawMap();toast(`${t.getAttribute('aria-label')}已${v?'開啟':'關閉'}`)}
  else if(d.cl){const c=clients[d.cl];c.on=v;setSw(t,v);drawClients();toast(v?`${c.n} 可以上網`:`${c.n} 已暫停上網`)}
  else if(d.bd)setBand(+d.bd,v,again);else if('mlo2'in d){setMlo(v);setSw(t,v)}else if('wn'in d)setWan(v,again);
};
$('drB').onchange=e=>{const j=e.target.dataset.dsel;if(j){draft[j]=e.target.value;render();return}const k=e.target.dataset.sel;if(k){S.opt[k]=e.target.value;toast('已儲存')}};

/* ---------- Search: grouped by type, with the place each result opens ---------- */
let found=[],pick=0;
const SETS=[['網際網路連線','wan','主要 WAN'],['變更網路名稱','network','網路'],['訪客網路','network','網路'],['頻段開關','network','網路'],['自動更新韌體','settings','設定'],['機身指示燈','settings','設定'],['操作模式','settings','設定 › 進階'],['VPN 伺服器','vpn','VPN'],['封鎖惡意網站','protect','AiProtection'],['雙向 IPS','protect','AiProtection'],['DDNS','ddns','主要 WAN'],['優先順序','qoe','自適應 QoE']];
function search(){
  const q=$('search').value.trim().toLowerCase();$('searchX').hidden=!q;
  const all=[...NAV.map(n=>({g:'功能',i:n[2],t:n[1],p:'主選單',go:()=>open_(n[0])})),...SETS.map(s=>({g:'設定',i:'control-settings',t:s[0],p:s[2],go:()=>open_(s[1])})),...clients.map((c,i)=>({g:'裝置',i:c.i,t:c.n,p:`${c.link} · ${c.ip}`,go:()=>open_('client',i)})),...S.mesh.map(m=>({g:'裝置',i:'wireless',t:m.name,p:'AiMesh',go:()=>open_('node',m.id)})),...cards.filter(c=>c.dataset.no!=='1').map(c=>({g:'卡片',i:'dashboard',t:c.dataset.card,p:'網路地圖',go(){closeDrawer();showCard(cards.indexOf(c),true);c.scrollIntoView({block:'center'})}}))];
  found=q?all.filter(x=>(x.t+(x.g==='裝置'?x.p:'')).toLowerCase().includes(q)).slice(0,12):[];pick=0;let g='';
  $('results').innerHTML=found.map((x,i)=>`${x.g!==g?(g=x.g,`<p class="cap grp">${g}</p>`):''}<button class="row" role="option" data-f="${i}" aria-selected="${!i}">${icon(x.i)}<span>${esc(x.t)}</span><span class="cap">${esc(x.p)}</span></button>`).join('')||`<div class="row cap">找不到「${esc(q)}」。可以試試功能、設定或裝置名稱。</div>`;
  $('results').hidden=!q;$('search').setAttribute('aria-expanded',!!q)}
const clearQ=()=>{$('search').value='';$('results').hidden=true;$('searchX').hidden=true;$('search').setAttribute('aria-expanded',false)};
const choose=i=>{const f=found[i];if(!f)return;clearQ();f.go()};
$('search').oninput=search;$('search').onfocus=search;$('searchX').onclick=()=>{clearQ();$('search').focus()};
$('search').onkeydown=e=>{if(/^Arrow(Up|Down)$/.test(e.key)&&found.length){e.preventDefault();pick=(pick+(e.key==='ArrowDown'?1:-1)+found.length)%found.length;qa('[data-f]').forEach((b,i)=>{b.setAttribute('aria-selected',i===pick);if(i===pick)b.scrollIntoView({block:'nearest'})})}else if(e.key==='Enter')choose(pick);else if(e.key==='Escape')clearQ()};
$('results').onclick=e=>{const b=e.target.closest('[data-f]');if(b)choose(+b.dataset.f)};

/* ---------- Selection: the card or map tile in use keeps a gradient frame ---------- */
let selEl=null;const select=e=>{if(e===selEl)return;selEl&&selEl.classList.remove('sel');selEl=e;e&&e.classList.add('sel')};
D.addEventListener('pointerdown',e=>{if($('main').contains(e.target))select(e.target.closest('.nt,.card'))});
D.addEventListener('focusin',e=>{if($('main').contains(e.target)&&e.target.matches(':focus-visible'))select(e.target.closest('.nt,.card'))});

/* ---------- Shell ---------- */
$('menuBtn').onclick=()=>{if(innerWidth<=640){D.body.classList.toggle('nav-open');$('menuBtn').setAttribute('aria-expanded',D.body.classList.contains('nav-open'));return}const m=D.body.classList.toggle('nav-min');$('menuBtn').setAttribute('aria-expanded',!m);$('menuBtn').title=m?'展開選單':'收合選單';$('menuBtn').setAttribute('aria-label',$('menuBtn').title)};
$('main').onclick=()=>D.body.classList.remove('nav-open');
$('main').onscroll=()=>$('toTop').hidden=$('main').scrollTop<400;$('toTop').onclick=()=>$('main').scrollTop=0;
function drawEvery(){drawProduct();syncCards();drawClients();drawDns();drawUsb();drawWan();drawAll();pack()}

/* ---------- Test mode: ?demo=1&ports=2&mesh=0&net=warning&product=be19000ai. Nothing here shows without demo=1. ---------- */
function setNet(v){S.net=v;S.wan=v!=='offline';if(!S.wan)down[down.length-1]=up[up.length-1]=0;const bad=v==='critical';S.lat=bad?486:3.9;S.loss=bad?12:0;clients[6].rssi=v==='normal'?-62:-76;S.mesh.forEach((m,i)=>m.q=mkMesh(S.mesh.length)[i].q)}
function syncDemo(){if(DEMO&&$('demo'))$('demo').querySelector('[name=net]').value=S.net}
if(DEMO){
  const F={product:[['be19000ai','GT-BE19000AI'],['two','範例 A（2 埠）'],['switch16','範例 B（16 埠）']],ports:['預設',1,2,4,6,8,12,16,24],mesh:[0,1,2,4,8,16],net:[['normal','正常'],['warning','警示'],['critical','嚴重異常'],['offline','中斷'],['unknown','未知']]},L={product:'產品',ports:'連接埠數',mesh:'節點數',net:'網路狀態'};
  const apply=()=>{const v=k=>$('demo').querySelector(`[name=${k}]`).value;P=PRODUCTS[v('product')];const n=+v('ports');S.ports=n?makePorts(n):P.ports();S.usbp=P.usb();S.portView=null;$('portQ').value='';S.mesh=mkMesh(+v('mesh'));setNet(v('net'));autoShut();T.touched=false;drawEvery();
    try{const u=new URL(location.href);Object.keys(F).forEach(k=>u.searchParams.set(k,v(k)==='預設'?'':v(k)));history.replaceState(null,'',u)}catch(e){}};
  D.body.insertAdjacentHTML('beforeend',`<details class="demo" id="demo"><summary>測試模式 · 模擬資料</summary>${Object.keys(F).map(k=>`<label>${L[k]}<select name="${k}">${F[k].map(o=>{const[a,b]=Array.isArray(o)?o:[o,o];return`<option value="${a}">${b}</option>`}).join('')}</select></label>`).join('')}</details>`);
  Object.keys(F).forEach(k=>{const s=$('demo').querySelector(`[name=${k}]`),q=URLP.get(k);s.value=k==='net'?'warning':s.options[0].value;if(q&&[...s.options].some(o=>o.value===q))s.value=q});
  $('demo').onchange=apply;apply();
}
drawAura();full(false);drawIns();clock();stamp();mark('map');applyColor(D.documentElement.dataset.color);setTr('rate');autoShut();drawEvery();
