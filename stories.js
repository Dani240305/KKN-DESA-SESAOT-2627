'use strict';
const villagePhoto='https://www.indonesia.travel/contentassets/10e5d462b9f345a79dad88bd5cdcae53/purekmas.jpg';
const recreationPhoto='https://ntb.jadesta.com/imgpost/156327.jpg';
const villageSource='https://jadesta.kemenpar.go.id/desa/35787';
function photo(src,alt,cls=''){const img=document.createElement('img');img.src=src;img.alt=alt;img.className=cls;img.loading='lazy';return img}
function albumFiles(row){return row.images||(row.file?[row.file]:[])}
function localDate(value){if(!value)return '';const d=new Date(value+'T12:00:00+08:00');return isNaN(d)?value:new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Makassar'}).format(d)}
const teamRoles = ['Pembimbing', 'Ketua', 'Sekretaris', 'Bendahara'];
function teamRank(row) {
 const index = teamRoles.indexOf(row.detail);
 return index < 0 ? teamRoles.length : index;
}
function orderedTeam(rows) {
 return rows.slice().sort((a,b) => teamRank(a) - teamRank(b));
}
function memberCard(row,admin){const box=group('card portrait');const id=row.identifier||row.id;
 const face=photo('./portraits/'+encodeURIComponent(id)+'.webp','Foto '+row.title,'face');
 const holder=group('portrait-head');holder.append(face,el('span',row.detail,'pill'));face.onerror=()=>{const fallback=el('span',row.title.split(' ').slice(0,2).map(x=>x[0]).join(''),'initials');face.replaceWith(fallback)};
 box.append(holder,el('h3',row.title),el('p',row.prodi||''),el('small',(row.kind==='Dosen'?'NIP ':'NIM ')+id,'meta'));
 const phone=session&&member?.phones?.[row.id];if(phone){box.append(link(phone,'tel:'+phone,'contact'))}
 if(admin)box.append(editTools('team',row));return box}
function albumCard(row,admin){const files=albumFiles(row),box=group('card visual'),cover=group('cover');
 if(files.length)cover.append(photo(files[0].data,row.title));cover.append(el('span',row.category||'Kegiatan','category'),el('small',files.length+' foto','count'));
 const body=group('inside');body.append(el('small',[localDate(row.date),row.place].filter(Boolean).join(' · '),'meta'),el('h3',row.title),el('p',row.detail||''));
 const bottom=group('album-foot');bottom.append(el('small',row.author||'Tim KKN','meta'),button('Lihat album →',()=>openAlbum(row),'btnlink'));body.append(bottom);if(admin)body.append(editTools('photos',row));box.append(cover,body);return box}
function openAlbum(row){const body=dialog(row.title),files=albumFiles(row);body.append(el('p',[row.category,localDate(row.date),row.place].filter(Boolean).join(' · '),'meta'),el('p',row.detail||''));if(row.author)body.append(el('small','Foto oleh '+row.author,'meta'));
 if(!files.length)return;let index=0;const frame=photo(files[0].data,row.title,'preview-photo'),controls=group(),position=el('span','','meta');const show=()=>{frame.src=files[index].data;frame.alt=row.title+' · foto '+(index+1);position.textContent=(index+1)+' / '+files.length;prev.disabled=index===0;next.disabled=index===files.length-1};
 const prev=button('← Sebelumnya',()=>{index--;show()}),next=button('Berikutnya →',()=>{index++;show()});show();controls.append(prev,position,next);body.append(frame,controls)}
function collection(key,admin){const items=key==='team'?orderedTeam(entries(key)):entries(key).slice();if(key==='photos')items.sort((a,b)=>b.date.localeCompare(a.date));if(!items.length)return empty('Belum ada album dokumentasi.');const grid=group('grid '+(key==='team'?'people':'albums'));items.forEach(row=>grid.append(key==='team'?memberCard(row,admin):albumCard(row,admin)));view.append(grid)}
function villageBanner(title,body,src,caption){const banner=group('village-banner');const image=photo(src,caption);const inside=group('banner-copy');inside.append(el('small','NARMADA · LOMBOK BARAT','eyebrow'),el('h2',title),el('p',body),link(src===villagePhoto?'Foto · Indonesia Travel ↗':'Foto · Jadesta NTB ↗',src===villagePhoto?'https://www.indonesia.travel/ph/en/travel-ideas/culture/5-aktivitas-berkesan-yang-ditawarkan-desa-wisata-sesaot-kabupaten-lombok-barat':'https://ntb.jadesta.com/desa/sesaot','credit'));banner.append(image,inside);return banner}
function homePage(){
 const timeline=db.public.timeline.slice().sort((a,b)=>a.date.localeCompare(b.date));const programs=db.public.program,albums=db.public.photos.slice().sort((a,b)=>b.date.localeCompare(a.date));
 const stats=group('grid stats');for(const [label,n,k] of [['Personel KKN',db.public.team.length,'tim'],['Program kerja',programs.length,'program'],['Agenda tim',timeline.length,'timeline'],['Album kegiatan',albums.length,'foto']]){const box=link('','#'+k,'card');box.append(el('strong',String(n),'num'),el('span',label));stats.append(box)}view.append(stats);
 const feature=villageBanner('Mengenal Desa Sesaot','Menelusuri hutan, mata air, dan usaha warga di desa tempat tim KKN berkegiatan.',recreationPhoto,'Wisata PUREKMAS Sesaot');feature.lastChild.append(link('Jelajahi profil desa →','#desa','primary'));view.append(feature);
 header('Dari posko','Program kerja dan agenda tim dalam satu tempat.');const grid=group('grid');
 for(const [title,items,k] of [['Program kerja',programs,'program'],['Agenda kegiatan',timeline,'timeline']]){const box=group('card');box.append(el('h3',title));if(items.length)items.slice(0,3).forEach(x=>box.append(el('p',[localDate(x.date),x.title,x.status].filter(Boolean).join(' · '))));else box.append(el('p',k==='program'?'Program akan tampil setelah ditetapkan tim.':'Tanggal kegiatan akan tampil setelah dijadwalkan.'));box.append(link('Lihat '+pages[k].toLowerCase()+' →','#'+k));grid.append(box)}view.append(grid);
 header('Tim di lapangan','Kenali mahasiswa dan dosen pembimbing KKN.');const people=group('grid people');orderedTeam(db.public.team).filter(x=>teamRoles.includes(x.detail)).forEach(x=>people.append(memberCard(x,false)));view.append(people,link('Lihat seluruh tim →','#tim'));
 header('Dokumentasi terbaru','Catatan visual dari kegiatan lapangan.');if(albums.length){const g=group('grid albums');albums.slice(0,3).forEach(x=>g.append(albumCard(x,false)));view.append(g)}else empty('Album pertama akan tampil setelah foto kegiatan diunggah.');view.append(link('Buka dokumentasi →','#foto'))}
function villagePage(admin){view.append(profileCover(admin));
 const topics=['Ringkasan & identitas','Sejarah & budaya','Potensi desa','Peta wilayah'];const nav=group('tabs'),panel=group('panel');const show=i=>{profileTab=i;panel.replaceChildren(el('h3',topics[i]));Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 if(i===0){db.public.profile.forEach(row=>{panel.append(el('h4',row.title),el('p',row.detail));if(admin)panel.append(editTools('profile',row))});panel.append(el('p','Sesaot termasuk 50 Besar Anugerah Desa Wisata Indonesia 2021.'))}
 if(i===1){panel.append(el('p','Pengolahan hasil kebun menjadi gula aren, dodol nangka, dan keripik merupakan bagian dari kegiatan usaha masyarakat Sesaot.'),el('p','Warga bersama pemerintah daerah mengembangkan wisata berbasis masyarakat. Tradisi Sasak dan gotong royong menjadi bagian dari kehidupan sehari-hari, termasuk ketika warga mengelola tujuan wisata dan usaha lokal.'),link('Sejarah dan budaya · Indonesia Travel ↗','https://www.indonesia.travel/id/id/tourism-village/desa-wisata-sesaot'))}
 if(i===2){panel.append(el('h4','Wisata alam'),el('p','PUREKMAS, Taman Miring, Vetong Hill, Bukit Khasri dan air terjun Tembiras merupakan bagian dari potensi wisata desa.'),el('h4','Usaha warga'),el('p','Kelompok Waroh Maju Bersama dan Pade Girang mengembangkan produk lokal, termasuk olahan pangan dan gula aren.'))}
 if(i<3)panel.append(sectionGallery(['identity','history','potential'][i],admin));
 if(i===3){const map=el('iframe');map.title='Peta Desa Sesaot, Narmada';map.loading='lazy';map.className='village-map';map.src='https://maps.google.com/maps?q=Desa%20Sesaot%20Narmada%20Lombok%20Barat&t=&z=13&ie=UTF8&iwloc=&output=embed';panel.append(map,link('Buka peta di Google Maps ↗','https://www.google.com/maps/search/?api=1&query=Desa+Sesaot+Narmada+Lombok+Barat'))}panel.append(el('p','Sumber informasi','meta'),link('Jejaring Desa Wisata · Sesaot ↗',villageSource))};
 topics.forEach((t,i)=>nav.append(button(t,()=>show(i))));view.append(nav,panel);show(profileTab)}

let profileTab=0, profileTimer, roadmapMode='Timeline';
const mediaLabels={cover:'Sampul profil desa',identity:'Ringkasan & Identitas',history:'Sejarah & Budaya',potential:'Potensi Desa'};
function villageMedia(){
 const woods={data:villagePhoto,name:'Lanskap Desa Sesaot · Indonesia Travel'},water={data:recreationPhoto,name:'Wisata PUREKMAS Sesaot · Jadesta NTB'};
 return {cover:[woods,water],identity:[woods],history:[water],potential:[water],...db.public.profileMedia};
}
function manageMedia(key){
 if(session?.role!=='admin')return;
 const body=dialog('Kelola foto · '+mediaLabels[key]),draft=structuredClone(villageMedia()[key]),list=group('media-editor'),input=el('input'),error=el('p','','error');
 input.type='file';input.multiple=true;input.accept='image/jpeg,image/png,image/webp';field(body,'Tambah foto (JPG, PNG, WebP hingga 8 MB per foto)',input);
 function redraw(){list.replaceChildren();for(const item of draft){const box=group('media-row'),title=el('input');title.value=item.name;title.oninput=()=>item.name=title.value;box.append(photo(item.data,item.name));field(box,'Keterangan foto',title);box.append(button('Hapus foto',()=>{draft.splice(draft.indexOf(item),1);redraw()},'danger'));list.append(box)}}
 const save=button('Lanjut simpan',()=>{if(session?.role==='admin')publish('profileMedia',{...villageMedia(),[key]:draft})},'dark');
 input.onchange=async()=>{save.disabled=input.disabled=true;error.textContent='';try{const files=Array.from(input.files);if(files.some(f=>f.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)))throw Error('Pilih foto JPG, PNG, atau WebP hingga 8 MB.');draft.push(...await Promise.all(files.map(async f=>({data:await readFile(f),name:f.name}))));redraw()}catch(e){error.textContent=e.message}finally{input.value='';save.disabled=input.disabled=false}};
 body.append(list,error,save);redraw()
}
function sectionGallery(key,admin){
 const wrap=group('section-media'),grid=group('media-grid');
 for(const item of villageMedia()[key]){const fig=el('figure');fig.append(photo(item.data,item.name),el('figcaption',item.name));grid.append(fig)}
 wrap.append(grid);if(admin)wrap.append(button('Kelola foto · '+mediaLabels[key],()=>manageMedia(key)));return wrap
}
function profileCover(admin){
 const files=villageMedia().cover,wrap=group('profile-cover'),hero=group('village-banner slideshow'),copy=group('banner-copy'),credit=el('small','','slide-credit');
 const slides=files.map((f,i)=>{const img=photo(f.data,f.name,'slide'+(i?'':' active'));img.loading=i?'lazy':'eager';hero.append(img);return img});
 copy.append(el('small','NARMADA · LOMBOK BARAT','eyebrow'),el('h2','Desa Sesaot'),el('p','Desa wisata di Kecamatan Narmada, Kabupaten Lombok Barat, Nusa Tenggara Barat.'),credit);
 let index=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function show(n){index=(n+files.length)%files.length;slides.forEach((img,i)=>{img.classList.toggle('active',i===index);img.setAttribute('aria-hidden',String(i!==index))});credit.textContent=(index+1)+' / '+files.length+' · '+files[index].name}
 if(files.length)show(0);
 if(files.length>1){const controls=group('slide-controls'),pause=button('',()=>{playing=!playing;sync()});function sync(){clearInterval(profileTimer);pause.textContent=playing?'Jeda':'Putar';if(playing)profileTimer=setInterval(()=>show(index+1),5500)}controls.append(button('←',()=>show(index-1)),pause,button('→',()=>show(index+1)));controls.firstChild.setAttribute('aria-label','Foto sebelumnya');controls.lastChild.setAttribute('aria-label','Foto berikutnya');copy.append(controls);sync()}
 hero.append(copy);wrap.append(hero);if(admin)wrap.append(button('Kelola foto sampul',()=>manageMedia('cover')));return wrap
}
const stages=[
 {name:'Persiapan',icon:'📋',desc:'Koordinasi awal, pembekalan tim, dan penyusunan rencana kerja.',targets:['Koordinasi dengan pembimbing','Survei kebutuhan desa','Penyusunan matriks program','Persiapan perlengkapan posko']},
 {name:'Penerjunan',icon:'🏡',desc:'Kedatangan tim dan penerimaan mahasiswa oleh pemerintah Desa Sesaot.',targets:['Penerimaan tim di desa','Penataan posko','Perkenalan dengan perangkat desa','Koordinasi awal dengan warga']},
 {name:'Pelaksanaan',icon:'🌱',desc:'Pelaksanaan program kerja dan pendampingan bersama masyarakat.',targets:['Pelaksanaan program kerja','Pelibatan warga','Pencatatan kegiatan harian','Dokumentasi hasil kegiatan']},
 {name:'Monitoring & Evaluasi',icon:'📊',desc:'Peninjauan capaian, kendala lapangan, dan tindak lanjut bersama pembimbing.',targets:['Monitoring bersama DPL','Evaluasi capaian program','Rekap inventaris dan kas','Penyusunan draf laporan']},
 {name:'Penarikan',icon:'🤝',desc:'Penyerahan hasil kegiatan, penutupan posko, dan penarikan tim KKN.',targets:['Serah terima hasil program','Penyampaian laporan','Penutupan bersama warga','Penarikan tim KKN']}
];
function stageName(row){return row.stage==='Pelaporan'?'Monitoring & Evaluasi':row.stage||'Pelaksanaan'}
function timelinePage(admin){
 const rows=entries('timeline').slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const modes=group('road-switch'),area=group('road-area');view.append(modes,area);
 const info=stages.map(stage=>{const items=rows.filter(r=>stageName(r)===stage.name),dates=items.map(r=>r.date).filter(Boolean);const date=dates.length?[...new Set([dates[0],dates.at(-1)])].map(localDate).join(' – '):'Belum dijadwalkan';const status=items.length&&items.every(r=>r.status==='Selesai')?'Selesai':items.some(r=>r.status==='Berjalan'||r.status==='Selesai')?'Berjalan':items.length?'Direncanakan':'Menunggu jadwal';return {...stage,items,date,status}});
 function draw(mode,focus){roadmapMode=mode;area.replaceChildren();for(const b of modes.children)b.setAttribute('aria-pressed',String(b.textContent===mode));
 if(mode==='Timeline'){const landscape=group('road-landscape'),track=group('road-track');for(const [i,s] of info.entries()){const step=button('',()=>draw('Detail Tahapan',i),'road-step'),card=group('road-card');card.append(el('strong',s.name),el('small',s.date),el('p',s.desc));step.append(el('span',s.icon,'road-icon'),el('span',s.status==='Selesai'?'✓':'','road-dot'),card);step.setAttribute('aria-label',s.name+' · '+s.status+' · '+s.date);track.append(step)}landscape.append(track);area.append(landscape)}
 else for(const [i,s] of info.entries()){const box=group('road-detail'),head=group('road-head'),titles=group(''),date=el('span',s.date,'road-date');box.tabIndex=-1;titles.append(el('small','TAHAP '+(i+1)+' · '+s.status,'meta'),el('h3',s.name));head.append(el('span',s.icon,'road-icon'),titles,date);box.append(head,el('p',s.desc),el('h4','Fokus capaian & target utama'));const targets=group('road-targets');for(const t of s.targets)targets.append(el('span','◎  '+t));box.append(targets);
 for(const r of s.items){const entry=group('entry');if(r.file)entry.append(photo(r.file.data,r.title,'agenda-photo'));const copy=group('');copy.append(el('small',[localDate(r.date),r.place,r.status].filter(Boolean).join(' · '),'meta'),el('h4',r.title),el('p',r.detail||''));if(admin)copy.append(editTools('timeline',r));entry.append(copy);box.append(entry)}area.append(box);if(focus===i)requestAnimationFrame(()=>box.focus())}}
 for(const label of ['Timeline','Detail Tahapan'])modes.append(button(label,()=>draw(label)));draw(roadmapMode)
}
