'use strict';
const villagePhoto='https://www.indonesia.travel/contentassets/10e5d462b9f345a79dad88bd5cdcae53/purekmas.jpg';
const recreationPhoto='https://ntb.jadesta.com/imgpost/156327.jpg';
const villageSource='https://jadesta.kemenpar.go.id/desa/35787';
function photo(src,alt,cls=''){const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt=alt;img.className=cls;pendingImage(img,src);return img}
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
function albumCard(row,admin){const files=albumFiles(row),box=group('card visual'),cover=button('',()=>openAlbum(row),'cover album-cover');cover.setAttribute('aria-label','Buka album '+row.title);
 if(files.length){const thumb=photo(files[0].thumb,row.title);cover.classList.add('thumb-pending');const ready=()=>cover.classList.remove('thumb-pending');thumb.addEventListener('load',ready,{once:true});thumb.addEventListener('error',ready,{once:true});cover.append(thumb);if(thumb.complete)ready()}cover.append(el('span',row.category||'Kegiatan','category'),el('small',files.length+' foto','count'));
 const body=group('inside');body.append(el('small',[localDate(row.date),row.place].filter(Boolean).join(' · '),'meta'),el('h3',row.title),el('p',row.detail||''));
 const bottom=group('album-foot');bottom.append(el('small',row.author||'Tim KKN','meta'),button('Lihat album →',()=>openAlbum(row),'btnlink'));body.append(bottom);if(admin)body.append(editTools('photos',row));box.append(cover,body);return box}
function openAlbum(row){const body=dialog(row.title),files=albumFiles(row);body.append(el('p',[row.category,localDate(row.date),row.place].filter(Boolean).join(' · '),'meta'),el('p',row.detail||''));if(row.author)body.append(el('small','Foto oleh '+row.author,'meta'));
 if(!files.length)return;
 let index=0,sequence=0;
 const gallery=Boolean(files[0].thumb),stage=group('album-stage'),controls=group(),position=el('span','','meta');
 const show=()=>{
  const current=++sequence,file=files[index],alt=row.title+' · foto '+(index+1);
  position.textContent=(index+1)+' / '+files.length;prev.disabled=index===0;next.disabled=index===files.length-1;
  stage.replaceChildren();stage.removeAttribute('aria-busy');
  if(!gallery){stage.append(photo(file.data,alt,'preview-photo'));return}
  stage.setAttribute('aria-busy','true');
  const preview=photo(file.thumb,alt,'album-preview');preview.loading='eager';
  const badge=el('small','Memuat foto penuh…','album-loading');badge.setAttribute('role','status');stage.append(preview,badge);
  const full=new Image();full.decoding='async';full.alt=alt;full.className='album-original';
  full.onload=()=>{if(sequence!==current||!stage.isConnected)return;stage.replaceChildren(full);stage.removeAttribute('aria-busy')};
  full.onerror=()=>{if(sequence!==current||!stage.isConnected)return;stage.removeAttribute('aria-busy');badge.textContent='Foto penuh gagal dimuat. ';badge.append(button('Coba lagi',show,'btnlink'))};
  full.src=file.full
 };
 const prev=button('← Sebelumnya',()=>{index--;show()}),next=button('Berikutnya →',()=>{index++;show()});
 controls.append(prev,position,next);body.append(stage,controls);show()
}
function collection(key,admin){const items=key==='team'?orderedTeam(entries(key)):entries(key).slice();if(key==='photos')items.sort((a,b)=>b.date.localeCompare(a.date));if(!items.length)return empty('Belum ada album dokumentasi.');const grid=group('grid '+(key==='team'?'people':'albums'));items.forEach(row=>grid.append(key==='team'?memberCard(row,admin):albumCard(row,admin)));view.append(grid)}
function villageBanner(title,body,src,caption){const banner=group('village-banner');const image=photo(src,caption);const inside=group('banner-copy');inside.append(el('small','NARMADA · LOMBOK BARAT','eyebrow'),el('h2',title),el('p',body),link(src===villagePhoto?'Foto · Indonesia Travel ↗':'Foto · Jadesta NTB ↗',src===villagePhoto?'https://www.indonesia.travel/ph/en/travel-ideas/culture/5-aktivitas-berkesan-yang-ditawarkan-desa-wisata-sesaot-kabupaten-lombok-barat':'https://ntb.jadesta.com/desa/sesaot','credit'));banner.append(image,inside);return banner}
