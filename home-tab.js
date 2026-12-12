export default function homePage(){
 const timeline=db.public.timeline.slice().sort((a,b)=>a.date.localeCompare(b.date));const programs=db.public.program,albums=db.public.photos.slice().sort((a,b)=>b.date.localeCompare(a.date));
 const stats=group('grid stats');
 function countCard(label,count,page){
  const card=link('','#'+page,'card');
  card.append(el('strong',String(count),'num'),el('span',label));
  return card
 }
 const agenda=link('','#timeline','card agenda-link');
 const hint=el('span','Lihat roadmap & jadwal','agenda-hint');
 const arrow=el('span','→','agenda-arrow');
 arrow.setAttribute('aria-hidden','true');
 hint.append(arrow);
 agenda.append(el('strong','Agenda tim'),hint);
 stats.append(
  countCard('Personel KKN',db.public.counts.team,'tim'),
  countCard('Program kerja',db.public.counts.program,'program'),
  agenda,
  countCard('Album kegiatan',db.public.counts.photos,'foto')
 );
 view.append(stats);
 const feature=villageBanner('Mengenal Desa Sesaot','Menelusuri hutan, mata air, dan usaha warga di desa tempat tim KKN berkegiatan.',recreationPhoto,'Wisata PUREKMAS Sesaot');feature.lastChild.append(link('Jelajahi profil desa →','#desa','primary'));view.append(feature);
 header('Dari posko','Program kerja dan agenda tim dalam satu tempat.');const grid=group('grid');
 for(const [title,items,k] of [['Program kerja',programs,'program'],['Agenda kegiatan',timeline,'timeline']]){const box=group('card');box.append(el('h3',title));if(items.length)items.slice(0,3).forEach(x=>box.append(el('p',[localDate(x.date),x.title,x.status].filter(Boolean).join(' · '))));else box.append(el('p',k==='program'?'Program akan tampil setelah ditetapkan tim.':'Jadwal lima tahap KKN tersedia di Timeline, dari persiapan hingga penarikan.'));box.append(link('Lihat '+pages[k].toLowerCase()+' →','#'+k));grid.append(box)}view.append(grid);
 header('Tim di lapangan','Kenali mahasiswa dan dosen pembimbing KKN.');const people=group('grid people');orderedTeam(db.public.team).filter(x=>teamRoles.includes(x.detail)).forEach(x=>people.append(memberCard(x,false)));view.append(people,link('Lihat seluruh tim →','#tim'));
 header('Dokumentasi terbaru','Catatan visual dari kegiatan lapangan.');if(albums.length){const g=group('grid albums');albums.slice(0,3).forEach(x=>{const card=link('','#foto','card visual'),body=group('inside');if(x.count){const cover=group('cover');cover.classList.add('thumb-pending');galleryIndex().then(index=>{const first=index.public.photos.find(a=>a.id===x.id)?.images[0];if(!cover.isConnected||!first){cover.classList.remove('thumb-pending');return}const img=photo(first.thumb,x.title);const done=()=>cover.classList.remove('thumb-pending');img.onload=img.onerror=done;cover.prepend(img);if(img.complete)done()}).catch(()=>cover.classList.remove('thumb-pending'));cover.append(el('small',x.count+' foto','count'));card.append(cover)}body.append(el('small',[localDate(x.date),x.place].filter(Boolean).join(' · '),'meta'),el('h3',x.title));card.append(body);g.append(card)});view.append(g)}else empty('Album pertama akan tampil setelah foto kegiatan diunggah.');view.append(link('Buka dokumentasi →','#foto'))}
