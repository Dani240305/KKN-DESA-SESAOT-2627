export default function villagePage(admin){view.append(profileCover(admin));
 const topics=['Ringkasan & identitas','Sejarah & budaya','Potensi desa','Peta wilayah'];const nav=group('tabs'),panel=group('panel');const show=i=>{profileTab=i;panel.replaceChildren(el('h3',topics[i]));Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 if(i===0){db.public.profile.forEach(row=>{panel.append(el('h4',row.title),el('p',row.detail));if(admin)panel.append(editTools('profile',row))});panel.append(el('p','Sesaot termasuk 50 Besar Anugerah Desa Wisata Indonesia 2021.'))}
 if(i===1){panel.append(el('p','Pengolahan hasil kebun menjadi gula aren, dodol nangka, dan keripik merupakan bagian dari kegiatan usaha masyarakat Sesaot.'),el('p','Warga bersama pemerintah daerah mengembangkan wisata berbasis masyarakat. Tradisi Sasak dan gotong royong menjadi bagian dari kehidupan sehari-hari, termasuk ketika warga mengelola tujuan wisata dan usaha lokal.'),link('Sejarah dan budaya · Indonesia Travel ↗','https://www.indonesia.travel/id/id/tourism-village/desa-wisata-sesaot'))}
 if(i===2){panel.append(el('h4','Wisata alam'),el('p','PUREKMAS, Taman Miring, Vetong Hill, Bukit Khasri dan air terjun Tembiras merupakan bagian dari potensi wisata desa.'),el('h4','Usaha warga'),el('p','Kelompok Waroh Maju Bersama dan Pade Girang mengembangkan produk lokal, termasuk olahan pangan dan gula aren.'))}
 if(i<3)panel.append(sectionGallery(['identity','history','potential'][i],admin));
 if(i===3){const map=el('iframe');map.title='Peta Desa Sesaot, Narmada';map.loading='lazy';map.className='village-map';map.src='https://maps.google.com/maps?q=Desa%20Sesaot%20Narmada%20Lombok%20Barat&t=&z=13&ie=UTF8&iwloc=&output=embed';const frame=group('map-frame');frame.classList.add('map-pending');map.onload=()=>frame.classList.remove('map-pending');frame.append(map);panel.append(frame,link('Buka peta di Google Maps ↗','https://www.google.com/maps/search/?api=1&query=Desa+Sesaot+Narmada+Lombok+Barat'))}panel.append(el('p','Sumber informasi','meta'),link('Jejaring Desa Wisata · Sesaot ↗',villageSource))};
 topics.forEach((t,i)=>nav.append(button(t,()=>show(i))));view.append(nav,panel);show(profileTab)}

let profileTab=0;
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
 if(files.length>1&&playing)profileTimer=setInterval(()=>show(index+1),5500);
 hero.append(copy);wrap.append(hero);if(admin)wrap.append(button('Kelola foto sampul',()=>manageMedia('cover')));return wrap
}
