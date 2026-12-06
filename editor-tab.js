async function documentationPhoto(file){
 const src=URL.createObjectURL(file),image=new Image();
 try{
  image.src=src;await image.decode();
  const scale=Math.min(1,512/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);
  let thumbnail=canvas.toDataURL('image/webp',0.72);
  if(thumbnail.length>185000)thumbnail=canvas.toDataURL('image/webp',0.48);
  if(!thumbnail.startsWith('data:image/webp;')||thumbnail.length>185000)throw Error('Pratinjau WebP gagal dibuat. Pilih foto lain atau gunakan peramban terbaru.');
  return {name:file.name,data:await readFile(file),thumbnail}
 }finally{URL.revokeObjectURL(src)}
}
const fields={
 profile:[['title','Judul'],['detail','Uraian','textarea']],team:[['title','Nama'],['detail','Jabatan atau divisi'],['identifier','NIM / NIP'],['prodi','Program studi'],['kind','Status',['Mahasiswa','Dosen']],['phone','Nomor HP (khusus tim)','tel']],
 program:[['title','Nama program'],['stage','Tahap',['Persiapan','Pelaksanaan','Pelaporan']],['status','Status',['Direncanakan','Berjalan','Selesai']],['owner','Penanggung jawab'],['date','Tenggat','date'],['detail','Deskripsi','textarea']],
 timeline:[['title','Agenda'],['date','Tanggal','date'],['stage','Tahap',["Persiapan","Penerjunan","Pelaksanaan","Monitoring & Evaluasi","Penarikan"]],['status','Status',['Direncanakan','Berjalan','Selesai']],['place','Lokasi'],['detail','Keterangan','textarea'],['file','Foto agenda (opsional)','image']],
 photos:[['title','Judul album'],['category','Kategori kegiatan'],['date','Tanggal','date'],['place','Lokasi'],['detail','Deskripsi','textarea'],['author','Fotografer / kontributor'],['file','Foto album','image']],
 goods:[['title','Nama barang'],['qty','Jumlah','number'],['unit','Satuan'],['date','Tanggal diterima','date'],['owner','Penyerah / divisi'],['file','Foto barang (boleh lebih dari satu)','image']],
 docs:[['title','Nama dokumen'],['detail','Keterangan','textarea'],['file','Berkas','document']],
 ledger:[['title','Uraian / nama anggota'],['type','Jenis',['Rencana','Pemasukan','Pengeluaran']],['amount','Nominal (Rp)','number'],['date','Tanggal','date'],['detail','Pos anggaran / keterangan']]
};
export function edit(key,row){if(!canEdit(key))return;const b=dialog((row?'Ubah ':'Tambah ')+labels[key]);const form=el('form'),inputs={};const multiImage=key==='photos'||key==='goods';let kept=albumFiles(row||{}).slice();
 for(const [name,label,type] of fields[key]){const input=Array.isArray(type)?el('select'):type==='textarea'?el('textarea'):el('input');inputs[name]=input;
 if(Array.isArray(type))type.forEach(v=>input.add(new Option(v,v)));else if(input.tagName==='INPUT')input.type=['image','document'].includes(type)?'file':type||'text';
 if(input.type==='file'){input.accept=type==='image'?'image/jpeg,image/png,image/webp':'.pdf,.docx,.xlsx,.pptx,.txt,.jpg,.jpeg,.png';input.required=key==='photos'?!kept.length:['timeline','goods'].includes(key)?false:!row?.file;if(multiImage)input.multiple=true}
 else{if(name==='phone')input.value=member?.phones?.[row?.id]||'';else if(row?.[name]!=null)input.value=key==='timeline'&&name==='stage'?(row.stage==='Pelaporan'?'Monitoring & Evaluasi':row.stage):row[name];if(input.type==='number'){input.min='1';input.step='1'}input.required=!['detail','owner','date'].includes(name)||['photos','timeline'].includes(key);if(key==='photos'&&name==='detail')input.required=true}
 if(name==='phone')input.required=false;field(form,label,input);if(multiImage&&name==='file'&&kept.length){const preview=group('tools');for(const pic of kept){const thumb=button('Hapus '+pic.name,()=>{kept=kept.filter(p=>p!==pic);thumb.remove();input.required=key==='photos'&&!kept.length});preview.append(thumb)}form.append(preview)}}
 const err=el('p','','error'),submit=el('button','Lanjut simpan','dark');form.append(err,submit);b.append(form);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{const item={...row,id:row?.id||crypto.randomUUID()};for(const [name,input] of Object.entries(inputs)){if(input.type==='file'){if(multiImage){const picked=Array.from(input.files);if(picked.some(f=>f.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)))throw Error('Pilih JPG, PNG, atau WebP maksimal 8 MB per foto.');item.images=kept.slice();for(const f of picked)item.images.push(key==='photos'?await documentationPhoto(f):{name:f.name,data:await readFile(f)});if(key==='photos'&&!item.images.length)throw Error('Pilih minimal satu foto.');delete item.file;continue}const file=input.files[0];if(file){if(file.size>8*1024*1024)throw Error('Maksimal 8 MB per berkas.');if(key==='timeline'&&!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Pilih foto JPG, PNG, atau WebP.');item.file={name:file.name,data:await readFile(file)}}}else item[name]=input.type==='number'?Number(input.value):input.value.trim()}const records=entries(key);publish(key,row?records.map(x=>x.id===row.id?item:x):[...records,item],item)}catch(e){err.textContent=e.message}finally{submit.disabled=false}}
}
async function prepareUpdate(key,records,editor,expected){
 const response=await fetch(api+'?ref=main',{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'});
 if(!response.ok)throw Error('Arsip belum dapat dibaca.');
 const raw=new Uint8Array(await response.arrayBuffer());
 if(await gitHash(raw)!==expected)throw Error('Data telah berubah. Muat ulang tab sebelum menyimpan.');
 const next=JSON.parse(new TextDecoder().decode(raw));
 let m=['goods','docs','team'].includes(key)?await unlock(next.member,editor.mk):null;
 const a0=await unlock(next.admin,editor.ak);let a=a0;
 if(key==='ledger'||key==='workbook'){a={...a0,[key]:records};next.admin=await seal(a,editor.ak)}
 else if(['docs','goods'].includes(key)){m={...m,[key]:records};next.member=await seal(m,editor.mk)}
 else if(key==='team'){
 const phones={};next.public.team=records.map(({phone,...person})=>{const number=phone??m.phones?.[person.id];if(number)phones[person.id]=number;return person});
 m={...m,phones};next.member=await seal(m,editor.mk);
 }else next.public[key]=records;
 const bytes=encode(JSON.stringify(next));if(bytes.length>50*1024*1024)throw Error('Kapasitas arsip 50 MB terlampaui. Kecilkan berkas terlebih dahulu.');
return {bytes,auth:a0.publisher}}

function upload(path,auth,payload,onProgress){
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();xhr.open('POST',service+'/'+path);
  xhr.setRequestHeader('Authorization','Bearer '+auth);xhr.setRequestHeader('Content-Type','application/json');xhr.responseType='json';
  xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(Math.min(99,Math.floor(e.loaded/e.total*100)))};
  xhr.upload.onload=()=>onProgress(99);
  xhr.onerror=()=>reject(Error('Koneksi terputus. Periksa koneksi sebelum mencoba lagi.'));
  xhr.onload=()=>xhr.status>=200&&xhr.status<300&&xhr.response?.sha?resolve(xhr.response):reject(Error([409,422].includes(xhr.status)?'Data telah berubah. Muat ulang tab sebelum menyimpan.':'Penyimpanan gagal ('+xhr.status+').'));
  xhr.send(JSON.stringify(payload))
 })
}
export function publish(key,records,changed){
 if(!canEdit(key)||(session.role==='member'&&!changed&&!['ledger','workbook'].includes(key)))return;
 const editor=session,expected=sha,body=dialog('Simpan perubahan'),message=el('p','Perubahan akan tersedia untuk seluruh tim.'),progress=el('progress'),value=el('output'),meter=group('save-meter');
 progress.max=100;progress.setAttribute('aria-label','Progres penyimpanan');meter.hidden=true;meter.append(progress,value);
 const update=n=>{progress.value=n;value.textContent=n+'%';if(n===99)message.textContent='Menyelesaikan penyimpanan di portal…'};
 const save=button('Simpan ke portal',async()=>{
  if(save.disabled||session!==editor)return;
  const close=modal.querySelector('.close'),prevent=e=>e.preventDefault();
  close.disabled=save.disabled=true;modal.addEventListener('cancel',prevent);meter.hidden=false;update(0);message.className='';message.textContent='Menyiapkan data…';
  try{let payload,auth,path;
   if(key==='photos'){
    path='album-edit';auth=editor.memberProof;
    if(changed){const images=changed.images.map(f=>Number.isInteger(f.keep)?{keep:f.keep}:f);payload={sha:expected,id:changed.id,record:{...changed,images}}}
    else{const removed=entries(key).find(row=>!records.some(r=>r.id===row.id));if(!removed)throw Error('Album tidak ditemukan.');payload={sha:expected,id:removed.id,remove:true,proof:await seal({op:'delete-album',id:removed.id,sha:expected},editor.ak)}}
   }else if(['ledger','workbook'].includes(key)){path='finance-edit';auth=editor.memberProof;payload={sha:expected,section:key,value:records}}
   else if(editor.role==='member'){path='member-edit';auth=editor.memberProof;payload={sha:expected,section:key,record:changed,minimal:true}}
   else{const prepared=await prepareUpdate(key,records,editor,expected);auth=prepared.auth;path='publish';payload={sha:expected,content:base64(prepared.bytes)}}
   message.textContent='Mengunggah perubahan…';const result=await upload(path,auth,payload,update);update(100);message.textContent='Perubahan tersimpan.';
   pageCache.clear();galleryRequest=null;
   if(key==='photos'){const photos=records.map(r=>({...r,images:r.images.map((f,keep)=>({name:f.name,keep,thumb:f.thumb||f.thumbnail,full:f.full||f.data}))}));galleryRequest=Promise.resolve({sha:result.sha,public:{photos}})}
   await new Promise(r=>setTimeout(r,350));modal.close();say('Perubahan tersimpan.');render()
  }catch(e){message.className='error';message.textContent=e.message}finally{close.disabled=save.disabled=false;modal.removeEventListener('cancel',prevent)}
 },'dark');body.append(message,meter,save)
}
