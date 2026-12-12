'use strict';
const repo='Dani240305/KKN-DESA-SESAOT-2627';
const api='https://api.github.com/repos/'+repo+'/contents/portal-data.json';
const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const link=(text,href,cls='link')=>Object.assign(el('a',text,cls),{href});
const button=(text,fn,cls='soft')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const say=text=>{$('notice').textContent=text};
const money=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const pages={beranda:'Beranda',desa:'Profil desa',tim:'Tim KKN',program:'Program kerja',timeline:'Timeline',foto:'Dokumentasi',barang:'Barang Terkumpul',dokumen:'Dokumen',keuangan:'RAB & KAS'};
const section={desa:'profile',tim:'team',program:'program',timeline:'timeline',foto:'photos',barang:'goods',dokumen:'docs',keuangan:'ledger'};
const desc={desa:'Profil dan potensi Desa Sesaot, Kecamatan Narmada.',tim:'Mahasiswa dan pembagian peran dalam tim KKN.',program:'Progres persiapan, pelaksanaan, dan pelaporan kegiatan.',timeline:'Agenda tim disusun menurut tanggal kegiatan.',foto:'Cerita kegiatan lapangan melalui foto dan keterangan dari tim KKN.',barang:'Inventaris yang telah diterima tim KKN.',dokumen:'Berkas kerja yang dibagikan oleh anggota dan admin.',keuangan:'Rencana anggaran, iuran anggota, dan realisasi pengeluaran.'};
const labels={profile:'informasi desa',team:'anggota tim',program:'program',photos:'album',goods:'barang',docs:'dokumen',ledger:'transaksi'};
const service='https://posko-sesaot-publikasi-2627.lucidbun4.chatgpt.site';
const pageCache=new Map();
let profileTimer,renderId=0,syncMessage='',attemptedSync=false;
let galleryRequest;
function galleryIndex(){
 if(!galleryRequest)galleryRequest=(async()=>{
  const ref=await fetch('https://api.github.com/repos/'+repo+'/git/ref/heads/gallery-media',{cache:'no-cache'});
  if(!ref.ok)throw Error('Indeks dokumentasi belum tersedia.');
  const commit=(await ref.json()).object.sha;
  const base='https://raw.githubusercontent.com/'+repo+'/'+commit+'/';
  const response=await fetch(base+'gallery.json');if(!response.ok)throw Error('Daftar album belum tersedia.');
  const index=await response.json();
  for(const row of index.public.photos)row.images=row.images.map((f,keep)=>({name:f.name,keep,thumb:base+f.thumb,full:base+f.full}));
  return index
 })().catch(e=>{galleryRequest=null;throw e});
 return galleryRequest
}
async function pageData(page,auth){
 if(page==='foto')return galleryIndex();
 const response=await fetch(service+'/tab',{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify({page})});
 if(!response.ok)throw Error('Gagal memuat data ('+response.status+').');
 return response.json()
}
async function edit(key,row){
 if(!canEdit(key))return;
 const editor=session,here=route(),body=dialog((row?'Ubah ':'Tambah ')+labels[key]),loading=skeleton('form','Memuat formulir');body.append(loading);
 try{const module=await import('./editor-tab.js?v=6.1');if(modal.open&&loading.isConnected&&editor===session&&route()===here)module.edit(key,row)}
 catch{if(loading.isConnected)loading.replaceWith(el('p','Formulir gagal dimuat.','error'),button('Coba lagi',()=>edit(key,row)))}
}
function publish(key,records,changed){import('./editor-tab.js?v=6.1').then(m=>m.publish(key,records,changed)).catch(()=>say('Formulir gagal dimuat. Silakan coba lagi.'))}
let timelineDetail=false;let paintedRoute,paintedUser;let db={public:{}},sha,session=null,member=null,finance=null,excel=null,loadingExcel=false,serial=0,filter='Semua';
const modal=$('modal'),view=$('view');
function dialog(title){if(modal.open)modal.close();$('dialogTitle').textContent=title;const body=$('dialogBody');body.replaceChildren();modal.showModal();return body}
const group=(cls='tools')=>el('div','',cls);
function field(form,label,node){const l=el('label','','field');l.append(el('span',label),node);form.append(l);return node}
function header(title,sub){const box=group('heading');const left=group('');left.append(el('p','KKN DESA SESAOT','kicker'),el('h2',title),el('p',sub));box.append(left);view.append(box);return box}
function route(){const key=location.hash.slice(1);return Object.hasOwn(pages,key)?key:'beranda'}
function allowed(page){if(['barang','dokumen','keuangan'].includes(page))return !!session;return true}
function canEdit(key){if(key==='timeline')return false;return session?.role==='admin'||(session?.role==='member'&&['goods','docs','photos','ledger','workbook'].includes(key))}
function entries(key){if(key==='ledger')return finance.ledger;if(['goods','docs'].includes(key))return member[key];return db.public[key]}
function login(){const dest=route();const body=dialog('Masuk ke posko');const form=el('form');const select=el('select');for(const [value,text] of [['member','Anggota KKN'],['admin','Admin']])select.add(new Option(text,value));field(form,'Peran',select);
 const input=field(form,'Kata sandi',el('input'));input.type='password';input.autocomplete='current-password';input.required=true;
 const err=el('p','','error'),submit=el('button','Masuk','dark');form.append(err,submit);body.append(form);input.focus();
 form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;submit.disabled=true;const loading=skeleton('access','Memeriksa akses posko');form.append(loading);try{const role=select.value,envelope=(await pageData('access')).access[role];const credentials=await unlock(envelope.box,await passwordKey(input.value,envelope.salt));const mk=await dataKey(credentials.mk),ak=role==='admin'?await dataKey(credentials.ak):null;if(!modal.open||!form.isConnected)return;session={role,mk,ak,memberProof:credentials.mk};pageCache.clear();member={};finance=null;input.value='';modal.close();say('Masuk sebagai '+(ak?'admin.':'anggota KKN.'));if(dest==='beranda')location.hash=ak?'keuangan':'dokumen';else render();}catch{err.textContent='Kata sandi tidak sesuai untuk peran ini.'}finally{loading.remove();submit.disabled=false}};
}
function logout(){pageCache.clear();serial++;session=null;member=null;finance=null;excel=null;loadingExcel=false;syncMessage='';attemptedSync=false;location.hash='beranda';modal.close();say('Kamu sudah keluar.');render()}
function access(){if(!session)return login();const b=dialog(session.role==='admin'?'Ruang admin':'Ruang anggota');const tabs=group('tabs');for(const k of ['barang','dokumen','keuangan'].filter(allowed)){const a=link(pages[k],'#'+k,'');a.onclick=()=>modal.close();tabs.append(a)}b.append(tabs,button('Keluar',logout))}
function card(title,text,href){const a=link('','#'+href,'card');a.append(el('h3',title+' ↗'),el('p',text));return a}

function empty(message){view.append(el('p',message,'emptybox'))}
async function render(){const id=++renderId;clearInterval(profileTimer);const k=route(),editor=session,admin=editor?.role==='admin';$('home').hidden=k!=='beranda';if(k==='beranda'){const hero=$('home').querySelector('.hero-photo');if(!hero.hasAttribute('src'))pendingImage(hero,hero.dataset.src)}$('access').textContent=session?(admin?'Ruang admin':'Ruang anggota'):'Masuk';$('nav').replaceChildren();
 for(const id of ['beranda','desa','tim','program','timeline','foto',...(session?['dokumen','barang','keuangan']:[])]){const a=link(pages[id],'#'+id,'');if(k===id)a.setAttribute('aria-current','page');$('nav').append(a)}
 document.title=pages[k]+' · Posko Sesaot';if(!allowed(k)){view.replaceChildren();view.removeAttribute('aria-busy');paintedRoute=null;header('Akses terbatas',k==='keuangan'?'Masuk sebagai anggota atau admin untuk membuka RAB & KAS.':'Masuk sebagai anggota KKN untuk membuka bagian ini.');view.append(button('Masuk',login,'dark'))}
 else {
 const cached=pageCache.has(k);
 if(!cached||paintedRoute!==k||paintedUser!==editor){view.setAttribute('aria-busy','true');view.replaceChildren(skeleton(k==='timeline'&&timelineDetail?'detail':k,'Memuat '+pages[k]));paintedRoute=null}
 try{
 if(!cached)pageCache.set(k,pageData(k,['tim','barang','dokumen','keuangan'].includes(k)?editor?.memberProof:null));
 const path={beranda:'home',desa:'desa',timeline:'timeline',keuangan:'finance'}[k]||'list';
 const [data,page]=await Promise.all([pageCache.get(k),import('./'+path+'-tab.js?v=6.1')]);
 if(id!==renderId||editor!==session)return;
 const sharedFinance=k==='keuangan'?data.finance:null;
 if(id!==renderId||editor!==session)return;
 db={public:data.public||{}};sha=data.sha;member=editor?data.member||{}:null;if(sharedFinance)finance=sharedFinance;
 view.removeAttribute('aria-busy');paintedRoute=k;paintedUser=editor;view.replaceChildren();
 if(k==='beranda')page.default();else {
 const key=section[k];const h=header(k==='timeline'?'Roadmap Perjalanan KKN':pages[k],k==='timeline'?'Tahapan kegiatan tim Desa Sesaot dari persiapan hingga penarikan.':desc[k]);if(canEdit(key))h.append(button('＋ Tambah '+labels[key],()=>edit(key),'dark admin-only'));
 if(['barang','dokumen','keuangan'].includes(k)){const tabs=group('tabs');for(const id of ['barang','dokumen','keuangan'].filter(allowed)){const a=link(pages[id],'#'+id,'');if(id===k)a.setAttribute('aria-current','page');tabs.append(a)}view.append(tabs)}

 if(path==='list')page.default(key,canEdit(key));else page.default(admin)}
 }catch(e){if(id!==renderId)return;pageCache.delete(k);paintedRoute=null;view.removeAttribute('aria-busy');view.replaceChildren(el('p','Bagian ini belum dapat dimuat.','error'),button('Coba lagi',render));return}
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver'in window){const observer=new IntersectionObserver(items=>items.forEach(i=>{if(i.isIntersecting){i.target.classList.add('show');observer.unobserve(i.target)}}));view.querySelectorAll('.card,.entry,.panel,.emptybox').forEach(c=>observer.observe(c))}
}
function editTools(key,row){const g=group('tools admin-only');g.append(button('Ubah',()=>edit(key,row)));if(session?.role==='admin'||(key==='ledger'&&canEdit(key)))g.append(button('Hapus',()=>removeEntry(key,row),'danger'));return g}
function removeEntry(key,row){if(!canEdit(key))return;if(session?.role!=='admin'&&!(key==='ledger'&&canEdit(key)))return;const b=dialog('Hapus '+labels[key]+'?');b.append(el('p',row.title),button('Batalkan',()=>modal.close()),button('Hapus dan simpan',()=>publish(key,entries(key).filter(x=>x.id!==row.id)),'danger'))}
function readFile(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Berkas gagal dibaca.'));r.readAsDataURL(file)})}
function drawContours() {
  const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, scale = Math.min(devicePixelRatio || 1,2);
  canvas.width = w * scale; canvas.height = h * scale; ctx.scale(scale,scale);
  const left = w < 680 ? w * .73 : w * .42;
  ctx.save(); ctx.beginPath(); ctx.rect(left,0,w-left,h); ctx.clip();
  ctx.translate(w * .84,h * .51); ctx.rotate(-.28);
  const radius = Math.max(210,w * .26);
  for (let ring = 80; ring > 0; ring--) {
    ctx.beginPath();
    for (let i = 0; i <= 360; i += 2) {
      const a = i * Math.PI / 180, r = radius * ring / 40;
      const shape = 1 + .14*Math.sin(3*a + ring*.017) + .12*Math.cos(5*a - ring*.014) + .04*Math.sin(9*a);
      const x = Math.cos(a)*r*shape, y = Math.sin(a)*r*shape*.69;
      if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.closePath(); ctx.strokeStyle = ring%5 ? '#99bf813e' : '#c5d79b88'; ctx.lineWidth = ring%5 ? .8 : 1.4; ctx.stroke();
  }
  ctx.restore();
  const fade = ctx.createLinearGradient(left,0,w,0); fade.addColorStop(0,'#123f37'); fade.addColorStop(.4,'#123f3740'); fade.addColorStop(1,'#123f3700'); ctx.fillStyle=fade; ctx.fillRect(left,0,w-left,h);
}
const cloudflareOrigin = 'https://kkn-sesaot.pages.dev';
const githubPortal = new URL('https://dani240305.github.io/KKN-DESA-SESAOT-2627/');

function displayHostedPortal() {
 const frame = document.createElement('iframe');
 frame.title = 'Posko KKN Desa Sesaot';
 frame.style.cssText = 'display:block;width:100%;height:100%;border:0;background:white';
 frame.src = githubPortal.href + '?portal=6.1#' + route();
 document.body.style.cssText = 'margin:0;height:100dvh;overflow:hidden';
 const loading=skeleton(route(),'Memuat '+pages[route()]);loading.classList.add('portal-opening');
 frame.addEventListener('load',()=>loading.remove(),{once:true});document.body.replaceChildren(frame,loading);

 window.addEventListener('message', event => {
  if (event.origin !== githubPortal.origin || event.source !== frame.contentWindow) return;
  const message = event.data;
  if (message?.type !== 'sesaot-page' || !Object.hasOwn(pages, message.page)) return;
  history.replaceState(null, '', '#' + message.page);
  document.title = pages[message.page] + ' · Posko Sesaot';
 });
 window.addEventListener('hashchange', () => {
  frame.contentWindow.postMessage({type:'sesaot-navigate', page:route()}, githubPortal.origin);
 });
}

function connectPortalNavigation() {
 if (window.parent === window || location.origin !== githubPortal.origin) return;
 const announce = () => window.parent.postMessage({type:'sesaot-page', page:route()}, cloudflareOrigin);
 window.addEventListener('hashchange', announce);
 window.addEventListener('message', event => {
  if (event.origin !== cloudflareOrigin || event.source !== window.parent) return;
  const message = event.data;
  if (message?.type === 'sesaot-navigate' && Object.hasOwn(pages, message.page)) location.hash = message.page;
 });
 announce();
}

if (location.origin === cloudflareOrigin) {
 displayHostedPortal();
} else {
 connectPortalNavigation();
if (!$('home').hidden) drawContours(); if ('ResizeObserver' in window) new ResizeObserver(drawContours).observe(document.querySelector('.hero'));
$('access').onclick=()=>{if(db)access()};window.addEventListener('hashchange',()=>{filter='Semua';render();window.scrollTo(0,0)});modal.addEventListener('close',()=>{if(!modal.open)$('dialogBody').replaceChildren()});render();
}
