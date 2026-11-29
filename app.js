'use strict';
const repo='Dani240305/KKN-DESA-SESAOT-2627';
const api='https://api.github.com/repos/'+repo+'/contents/portal-data.json';
const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const link=(text,href,cls='link')=>Object.assign(el('a',text,cls),{href});
const button=(text,fn,cls='soft')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const say=text=>{$('notice').textContent=text};
const money=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const pages={beranda:'Beranda',desa:'Profil desa',tim:'Tim KKN',program:'Program kerja',timeline:'Timeline',foto:'Dokumentasi',barang:'Barang Terkumpul',dokumen:'Dokumen',keuangan:'RAB & kas'};
const section={desa:'profile',tim:'team',program:'program',timeline:'timeline',foto:'photos',barang:'goods',dokumen:'docs',keuangan:'ledger'};
const desc={desa:'Profil dan potensi Desa Sesaot, Kecamatan Narmada.',tim:'Mahasiswa dan pembagian peran dalam tim KKN.',program:'Progres persiapan, pelaksanaan, dan pelaporan kegiatan.',timeline:'Agenda tim disusun menurut tanggal kegiatan.',foto:'Cerita kegiatan lapangan melalui foto dan keterangan dari tim KKN.',barang:'Inventaris yang telah diterima tim KKN.',dokumen:'Berkas kerja yang dibagikan oleh anggota dan admin.',keuangan:'Rencana anggaran, iuran anggota, dan realisasi pengeluaran.'};
const labels={profile:'informasi desa',team:'anggota tim',program:'program',timeline:'agenda',photos:'album',goods:'barang',docs:'dokumen',ledger:'transaksi'};
const fields={
 profile:[['title','Judul'],['detail','Uraian','textarea']],team:[['title','Nama'],['detail','Jabatan atau divisi'],['identifier','NIM / NIP'],['prodi','Program studi'],['kind','Status',['Mahasiswa','Dosen']],['phone','Nomor HP (khusus tim)','tel']],
 program:[['title','Nama program'],['stage','Tahap',['Persiapan','Pelaksanaan','Pelaporan']],['status','Status',['Direncanakan','Berjalan','Selesai']],['owner','Penanggung jawab'],['date','Tenggat','date'],['detail','Deskripsi','textarea']],
 timeline:[['title','Agenda'],['date','Tanggal','date'],['stage','Tahap',stages.map(s=>s.name)],['status','Status',['Direncanakan','Berjalan','Selesai']],['place','Lokasi'],['detail','Keterangan','textarea'],['file','Foto agenda (opsional)','image']],
 photos:[['title','Judul album'],['category','Kategori kegiatan'],['date','Tanggal','date'],['place','Lokasi'],['detail','Deskripsi','textarea'],['author','Fotografer / kontributor'],['file','Foto album','image']],
 goods:[['title','Nama barang'],['qty','Jumlah','number'],['unit','Satuan'],['date','Tanggal diterima','date'],['owner','Penyerah / divisi'],['file','Foto barang (boleh lebih dari satu)','image']],
 docs:[['title','Nama dokumen'],['detail','Keterangan','textarea'],['file','Berkas','document']],
 ledger:[['title','Uraian / nama anggota'],['type','Jenis',['Rencana','Pemasukan','Pengeluaran']],['amount','Nominal (Rp)','number'],['date','Tanggal','date'],['detail','Pos anggaran / keterangan']]
};
let db,sha,session=null,member=null,finance=null,excel=null,loadingExcel=false,serial=0,filter='Semua';
const modal=$('modal'),view=$('view');
function dialog(title){if(modal.open)modal.close();$('dialogTitle').textContent=title;const body=$('dialogBody');body.replaceChildren();modal.showModal();return body}
const group=(cls='tools')=>el('div','',cls);
function field(form,label,node){const l=el('label','','field');l.append(el('span',label),node);form.append(l);return node}
function header(title,sub){const box=group('heading');const left=group('');left.append(el('p','KKN DESA SESAOT','kicker'),el('h2',title),el('p',sub));box.append(left);view.append(box);return box}
function route(){const key=location.hash.slice(1);return Object.hasOwn(pages,key)?key:'beranda'}
function allowed(page){if(page==='keuangan')return session?.role==='admin';if(['barang','dokumen'].includes(page))return !!session;return true}
function canEdit(key){return session?.role==='admin'||(session?.role==='member'&&['goods','docs','photos'].includes(key))}
function entries(key){if(key==='ledger')return finance.ledger;if(['goods','docs'].includes(key))return member[key];return db.public[key]}
function login(){const dest=route();const body=dialog('Masuk ke posko');const form=el('form');const select=el('select');for(const [value,text] of [['member','Anggota KKN'],['admin','Admin']])select.add(new Option(text,value));if(dest==='keuangan')select.value='admin';field(form,'Peran',select);
 const input=field(form,'Kata sandi',el('input'));input.type='password';input.autocomplete='current-password';input.required=true;
 const err=el('p','','error'),submit=el('button','Masuk','dark');form.append(err,submit);body.append(form);input.focus();
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{const role=select.value,envelope=db.access[role];const credentials=await unlock(envelope.box,await passwordKey(input.value,envelope.salt));const mk=await dataKey(credentials.mk),ak=role==='admin'?await dataKey(credentials.ak):null;const m=await unlock(db.member,mk),a=ak?await unlock(db.admin,ak):null;if(!modal.open||!form.isConnected)return;session={role,mk,ak,memberProof:role==='member'?credentials.mk:null};member=m;finance=a;input.value='';modal.close();say('Masuk sebagai '+(ak?'admin.':'anggota KKN.'));if(dest==='beranda')location.hash=ak?'keuangan':'dokumen';else render();}catch{err.textContent='Kata sandi tidak sesuai untuk peran ini.'}finally{submit.disabled=false}};
}
function logout(){serial++;session=null;member=null;finance=null;excel=null;loadingExcel=false;syncMessage='';attemptedSync=false;location.hash='beranda';modal.close();say('Kamu sudah keluar.');render()}
function access(){if(!session)return login();const b=dialog(session.role==='admin'?'Ruang admin':'Ruang anggota');const tabs=group('tabs');for(const k of ['barang','dokumen','keuangan'].filter(allowed)){const a=link(pages[k],'#'+k,'');a.onclick=()=>modal.close();tabs.append(a)}b.append(tabs,button('Keluar',logout))}
function card(title,text,href){const a=link('','#'+href,'card');a.append(el('h3',title+' ↗'),el('p',text));return a}
function home(){homePage()}
function empty(message){view.append(el('p',message,'emptybox'))}
function render(){clearInterval(profileTimer);if(!db)return;const k=route(),admin=session?.role==='admin';$('home').hidden=k!=='beranda';$('access').textContent=session?(admin?'Ruang admin':'Ruang anggota'):'Masuk';$('nav').replaceChildren();
 for(const id of ['beranda','desa','tim','program','timeline','foto',...(session?['dokumen','barang']:[])]){const a=link(pages[id],'#'+id,'');if(k===id)a.setAttribute('aria-current','page');$('nav').append(a)}
 document.title=pages[k]+' · Posko Sesaot';view.replaceChildren();if(k==='beranda')home();else if(!allowed(k)){header('Akses terbatas',k==='keuangan'?'Masuk sebagai admin untuk membuka buku keuangan.':'Masuk sebagai anggota KKN untuk membuka bagian ini.');view.append(button('Masuk',login,'dark'))}
 else {const key=section[k];const h=header(k==='timeline'?'Roadmap Perjalanan KKN':pages[k],k==='timeline'?'Tahapan kegiatan tim Desa Sesaot dari persiapan hingga penarikan.':desc[k]);if(canEdit(key))h.append(button('＋ Tambah '+labels[key],()=>edit(key),'dark admin-only'));
 if(['barang','dokumen','keuangan'].includes(k)){const tabs=group('tabs');for(const id of ['barang','dokumen','keuangan'].filter(allowed)){const a=link(pages[id],'#'+id,'');if(id===k)a.setAttribute('aria-current','page');tabs.append(a)}view.append(tabs)}

 if(k==='keuangan')budget();else if(k==='desa')villagePage(admin);else if(k==='timeline')timelinePage(admin);else list(key,canEdit(key));}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver'in window){const observer=new IntersectionObserver(items=>items.forEach(i=>{if(i.isIntersecting){i.target.classList.add('show');observer.unobserve(i.target)}}));view.querySelectorAll('.card,.entry,.panel,.emptybox').forEach(c=>observer.observe(c))}
}
function list(key,admin){if(key==='team'||key==='photos')return collection(key,admin);let rows=entries(key).slice();if(key==='timeline')rows.sort((a,b)=>a.date.localeCompare(b.date));if(key==='photos')rows.sort((a,b)=>b.date.localeCompare(a.date));
 if(key==='program'){const controls=group();const select=el('select');select.setAttribute('aria-label','Filter status program');for(const v of ['Semua','Direncanakan','Berjalan','Selesai'])select.add(new Option(v,v));select.value=filter;select.onchange=()=>{filter=select.value;render()};controls.append(el('span','Status'),select);view.append(controls);if(filter!=='Semua')rows=rows.filter(x=>x.status===filter)}
 if(!rows.length){empty('Belum ada '+labels[key]+(key==='program'&&filter!=='Semua'?' dengan status ini.':' yang tercatat.'));return}
 const grid=group(key==='timeline'?'panel timeline':'grid');
 for(const row of rows){const box=el('article','',key==='timeline'?'entry':key==='photos'?'card visual':'card');const inside=group(key==='photos'?'inside':'');
 if(key==='photos'&&row.file){const img=el('img');img.src=row.file.data;img.alt=row.detail||row.title;img.loading='lazy';box.append(img)}
 inside.append(el('h3',row.title));if(row.status)inside.append(el('span',row.status,'pill'));const meta=[row.stage,row.date,row.owner,row.qty&&row.qty+' '+row.unit].filter(Boolean).join(' · ');if(meta)inside.append(el('small',meta,'meta'));if(row.detail)inside.append(el('p',row.detail));
 if(key==='goods'&&albumFiles(row).length){const files=albumFiles(row);const opener=button('Lihat '+files.length+' foto',()=>openAlbum(row),'goods-gallery');opener.prepend(photo(files[0].data,row.title));inside.append(opener)}
 if(key==='docs'&&row.file){const a=link('Unduh '+row.file.name,row.file.data);a.download=row.file.name;inside.append(a)}
 if(admin)inside.append(editTools(key,row));box.append(inside);grid.append(box)}
 view.append(grid)}
function editTools(key,row){const g=group('tools admin-only');g.append(button('Ubah',()=>edit(key,row)));if(session?.role==='admin')g.append(button('Hapus',()=>removeEntry(key,row),'danger'));return g}
function removeEntry(key,row){if(session?.role!=='admin')return;const b=dialog('Hapus '+labels[key]+'?');b.append(el('p',row.title),button('Batalkan',()=>modal.close()),button('Hapus dan simpan',()=>publish(key,entries(key).filter(x=>x.id!==row.id)),'danger'))}
function readFile(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Berkas gagal dibaca.'));r.readAsDataURL(file)})}
function edit(key,row){if(!canEdit(key))return;const b=dialog((row?'Ubah ':'Tambah ')+labels[key]);const form=el('form'),inputs={};const multiImage=key==='photos'||key==='goods';let kept=albumFiles(row||{}).slice();
 for(const [name,label,type] of fields[key]){const input=Array.isArray(type)?el('select'):type==='textarea'?el('textarea'):el('input');inputs[name]=input;
 if(Array.isArray(type))type.forEach(v=>input.add(new Option(v,v)));else if(input.tagName==='INPUT')input.type=['image','document'].includes(type)?'file':type||'text';
 if(input.type==='file'){input.accept=type==='image'?'image/jpeg,image/png,image/webp':'.pdf,.docx,.xlsx,.pptx,.txt,.jpg,.jpeg,.png';input.required=key==='photos'?!kept.length:['timeline','goods'].includes(key)?false:!row?.file;if(multiImage)input.multiple=true}
 else{if(name==='phone')input.value=member?.phones?.[row?.id]||'';else if(row?.[name]!=null)input.value=key==='timeline'&&name==='stage'?stageName(row):row[name];if(input.type==='number'){input.min='1';input.step='1'}input.required=!['detail','owner','date'].includes(name)||['photos','timeline'].includes(key);if(key==='photos'&&name==='detail')input.required=true}
 if(name==='phone')input.required=false;field(form,label,input);if(multiImage&&name==='file'&&kept.length){const preview=group('tools');for(const pic of kept){const thumb=button('Hapus '+pic.name,()=>{kept=kept.filter(p=>p!==pic);thumb.remove();input.required=key==='photos'&&!kept.length});preview.append(thumb)}form.append(preview)}}
 const err=el('p','','error'),submit=el('button','Lanjut simpan','dark');form.append(err,submit);b.append(form);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{const item={...row,id:row?.id||crypto.randomUUID()};for(const [name,input] of Object.entries(inputs)){if(input.type==='file'){if(multiImage){const picked=Array.from(input.files);if(picked.some(f=>f.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)))throw Error('Pilih JPG, PNG, atau WebP maksimal 8 MB per foto.');item.images=kept.concat(await Promise.all(picked.map(async f=>({name:f.name,data:await readFile(f)}))));if(key==='photos'&&!item.images.length)throw Error('Pilih minimal satu foto.');delete item.file;continue}const file=input.files[0];if(file){if(file.size>8*1024*1024)throw Error('Maksimal 8 MB per berkas.');if(key==='timeline'&&!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Pilih foto JPG, PNG, atau WebP.');item.file={name:file.name,data:await readFile(file)}}}else item[name]=input.type==='number'?Number(input.value):input.value.trim()}const records=entries(key);publish(key,row?records.map(x=>x.id===row.id?item:x):[...records,item],item)}catch(e){err.textContent=e.message}finally{submit.disabled=false}}
}
async function prepareUpdate(key,records){const next=structuredClone(db);let m=member,a=finance;
 if(key==='ledger'||key==='workbook'){a={...finance,[key]:records};next.admin=await seal(a,session.ak)}
 else if(['docs','goods'].includes(key)){m={...member,[key]:records};next.member=await seal(m,session.mk)}
 else if(key==='team'){
 const phones={};next.public.team=records.map(({phone,...person})=>{const number=phone??member.phones?.[person.id];if(number)phones[person.id]=number;return person});
 m={...member,phones};next.member=await seal(m,session.mk);
 }else next.public[key]=records;
 const bytes=encode(JSON.stringify(next));if(bytes.length>50*1024*1024)throw Error('Kapasitas arsip 50 MB terlampaui. Kecilkan berkas terlebih dahulu.');
return {next,m,a,bytes}}
function publish(key,records,changed){
 if(!canEdit(key)||(session.role==='member'&&!changed))return;
 const body=dialog('Simpan perubahan'),msg=el('p','Perubahan akan tersedia untuk seluruh tim.'),save=button('Simpan ke portal',async()=>{
 save.disabled=true;
 try{const editor=session;const isMember=editor.role==='member';const auth=isMember?editor.memberProof:finance.publisher;const {next,m,a,bytes}=await prepareUpdate(key,records);
 const response=await fetch('https://posko-sesaot-publikasi-2627.lucidbun4.chatgpt.site/'+(isMember?'member-edit':'publish'),{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:JSON.stringify(isMember?{sha,section:key,record:changed}:{sha,content:base64(bytes)})});
 if(!response.ok)throw Error(response.status===409||response.status===422?'Data berubah. Muat ulang halaman sebelum menyimpan kembali.':'Gagal menyimpan ('+response.status+'). Periksa izin publikasi admin atau coba lagi.');
 const result=await response.json();sha=result.sha;if(result.memberBox)next.member=result.memberBox;db=next;if(session===editor){member=m;finance=a}modal.close();say('Perubahan tersimpan.');render();
 }catch(e){msg.textContent=e.message;msg.className='error'}finally{save.disabled=false}
 },'dark');body.append(msg,save)
}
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
if (!$('home').hidden) drawContours(); if ('ResizeObserver' in window) new ResizeObserver(drawContours).observe(document.querySelector('.hero'));
function getDirectDownloadUrls(rawUrl) {
  const url = (rawUrl || "").trim();
  if (!url) return [];
  const list = [];

  if (url.includes("docs.google.com/spreadsheets")) {
    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match) {
      list.push(`https://docs.google.com/spreadsheets/d/${match[1]}/export?format=xlsx`);
    }
  }

  if (url.includes("onedrive.live.com") || url.includes("1drv.ms")) {
    try {
      const directParam = new URL(url);
      directParam.searchParams.set("download", "1");
      list.push(directParam.toString());

      const redeem = directParam.searchParams.get("redeem");
      if (redeem) {
        try {
          const decodedRedeem = atob(redeem);
          list.push(`${decodedRedeem}${decodedRedeem.includes("?") ? "&" : "?"}download=1`);
        } catch {}
      }

      const resid = directParam.searchParams.get("resid");
      const authkey = directParam.searchParams.get("authkey");
      if (resid) {
        let dlUrl = `https://onedrive.live.com/download?resid=${encodeURIComponent(resid)}`;
        if (authkey) dlUrl += `&authkey=${encodeURIComponent(authkey)}`;
        list.push(dlUrl);
      }
    } catch {}
  }

  list.push(url);
  return [...new Set(list)];
}


function parseWorkbook(bytes){return new Promise((resolve,reject)=>{
 const frame=el('iframe');frame.hidden=true;frame.setAttribute('sandbox','allow-scripts');frame.title='Pembaca workbook';frame.src='./reader.html';const id=crypto.randomUUID();
 const end=()=>{clearTimeout(timer);window.removeEventListener('message',receive);frame.remove()};
 const receive=e=>{if(e.source!==frame.contentWindow||e.data?.id!==id)return;end();e.data.error?reject(Error(e.data.error)):resolve(e.data.report)};
 const timer=setTimeout(()=>{end();reject(Error('Waktu pembacaan Excel habis. Silakan coba lagi.'))},30000);
 window.addEventListener('message',receive);frame.onload=()=>frame.contentWindow.postMessage({op:'parse',id,bytes},'*',[bytes]);document.body.append(frame)
 })}
async function readOnline(source){const urls=getDirectDownloadUrls(source.excelUrl);for(const url of urls){try{const reply=await fetch(source.relayUrl+'?url='+encodeURIComponent(url)+'&_t='+Date.now(),{signal:AbortSignal.timeout(10000),cache:'no-store',referrerPolicy:'no-referrer'});if(reply.ok){const p=await reply.json();if(p.ok&&p.base64?.startsWith('UEs'))return await parseWorkbook(unbase64(p.base64).buffer)}}catch{} }
 for(const url of urls){try{const resp=await fetch(url,{signal:AbortSignal.timeout(8000),cache:'no-store',referrerPolicy:'no-referrer'});if(resp.ok)return await parseWorkbook(await resp.arrayBuffer())}catch{}}
 throw Error('Excel Online gagal dimuat. Impor file .xlsx atau buka arsip tersimpan.')}
let syncMessage='',attemptedSync=false;
async function syncExcel(file){if(session?.role!=='admin'||loadingExcel)return;const current=serial;loadingExcel=true;syncMessage=file?'Membaca workbook…':'Mengambil data Excel Online…';render();
 try{if(file&&file.size>16*1024*1024)throw Error('Maksimal 16 MB untuk workbook.');const data=file?await parseWorkbook(await file.arrayBuffer()):await readOnline(finance.source);if(serial!==current)return;excel=data;syncMessage='Workbook terbaca · '+data.lastUpdated+'. Simpan arsip untuk menyimpan salinan terenkripsi bagi admin.'}
 catch(e){if(serial===current)syncMessage=e.message}finally{if(serial===current){loadingExcel=false;render()}}}
function table(title,headers,rows){const box=group('panel report');box.append(el('h3',title));if(!rows.length){box.append(el('p','Belum ada catatan.','muted'));return box}
 const table=el('table'),head=el('thead'),tr=el('tr');headers.forEach(h=>tr.append(el('th',h)));head.append(tr);table.append(head);const body=el('tbody');rows.forEach(row=>{const tr=el('tr');row.forEach(cell=>{const td=el('td');if(cell instanceof Node)td.append(cell);else td.textContent=cell;tr.append(td)});body.append(tr)});table.append(body);box.append(table);return box}
function budget(){if(!attemptedSync){attemptedSync=true;queueMicrotask(()=>{if(session?.role==='admin'&&route()==='keuangan')syncExcel()})}const wb=excel||finance.workbook;const manual=finance.ledger;
 const sum=(list,field)=>list.reduce((n,x)=>n+(Number(x[field])||0),0);
 const total=type=>sum(manual.filter(x=>x.type===type),'amount');
 const income=(wb?sum(wb.members,'paid'):0)+total('Pemasukan'),out=(wb?sum(wb.expenses,'total'):0)+total('Pengeluaran');
 const stats=group('grid');for(const [label,value] of [['Rencana anggaran',total('Rencana')],['Kas masuk',income],['Pengeluaran',out],['Saldo kas',income-out]]){const c=group('card');c.append(el('span',label),el('h3',money(value)));stats.append(c)}
 const tools=group();tools.append(button('Sinkronkan Excel',()=>syncExcel()),button('Impor .xlsx',()=>file.click()),button('Cetak / PDF',()=>print()));if(excel)tools.append(button('Simpan arsip Excel',()=>publish('workbook',excel)));const file=el('input');file.type='file';file.accept='.xlsx';file.hidden=true;file.onchange=()=>{if(file.files[0])syncExcel(file.files[0])};if(loadingExcel)tools.firstChild.disabled=true;
 view.append(tools,file,el('p',syncMessage||(wb?'Arsip workbook · '+wb.lastUpdated:'Belum ada arsip workbook. Sinkronkan Excel atau impor file untuk memuat iuran dan pengeluaran.'),'muted'),stats,
 table('Iuran anggota',['Anggota','Dibayar','Sisa target'],(wb?.members||[]).map(x=>[x.name,money(x.paid),money(Math.max(0,finance.source.target-x.paid))])),
 table('Rincian pengeluaran Excel',['Pos','Tanggal','Uraian','Jumlah','Harga satuan','Total'],(wb?.expenses||[]).map(x=>[x.category,x.date,x.name,x.qty,money(x.unitPrice),money(x.total)])),
 table('Catatan manual dan rencana anggaran',['Uraian','Jenis','Tanggal','Pos','Nominal','Kelola'],manual.map(x=>[x.title,x.type,x.date,x.detail,money(x.amount),editTools('ledger',x)])));
}
async function start(){try{let response;try{response=await fetch(api+'?ref=main',{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'});if(!response.ok)throw Error()}catch{response=await fetch('./portal-data.json',{cache:'no-store'})}if(!response.ok)throw Error();const bytes=new Uint8Array(await response.arrayBuffer());db=JSON.parse(new TextDecoder().decode(bytes));sha=await gitHash(bytes);render()}catch{say('Data portal belum dapat dimuat.');view.replaceChildren(button('Coba lagi',()=>location.reload()))}}
$('access').onclick=()=>{if(db)access()};window.addEventListener('hashchange',()=>{filter='Semua';render();window.scrollTo(0,0)});modal.addEventListener('close',()=>{if(!modal.open)$('dialogBody').replaceChildren()});start();
