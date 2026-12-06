let roadmapMode='Timeline';
const stages=[
 {name:'Persiapan',icon:'📋',start:'2026-11-10',date:'10 – 12 Nov 2026',desc:'Koordinasi, penyusunan program, dan pembekalan kelompok.',targets:['Koordinasi dengan pembimbing','Survei kebutuhan desa','Penyusunan matriks program','Persiapan perlengkapan posko']},
 {name:'Penerjunan',icon:'🏡',start:'2026-12-29',date:'29 Des 2026',desc:'Serah terima mahasiswa KKN kepada pemerintah desa.',targets:['Penerimaan tim di desa','Penataan posko','Perkenalan dengan perangkat desa','Koordinasi awal dengan warga']},
 {name:'Pelaksanaan',icon:'🌱',start:'2026-12-30',date:'30 Des 2026',desc:'Realisasi program kerja, survei, pendampingan masyarakat, dan kegiatan lapangan.',targets:['Pelaksanaan program kerja','Pelibatan warga','Pencatatan kegiatan harian','Dokumentasi hasil kegiatan']},
 {name:'Monitoring & Evaluasi',icon:'📊',start:'2027-02-10',date:'10 Feb 2027',desc:'Evaluasi capaian program, penyusunan laporan, dan refleksi kegiatan.',targets:['Monitoring bersama DPL','Evaluasi capaian program','Rekap inventaris dan kas','Penyusunan draf laporan']},
 {name:'Penarikan',icon:'🤝',start:'2027-02-11',date:'11 Feb 2027',desc:'Serah terima hasil kegiatan dan penarikan mahasiswa KKN.',targets:['Serah terima hasil program','Penyampaian laporan','Penutupan bersama warga','Penarikan tim KKN']}
];
function stageName(row){return row.stage==='Pelaporan'?'Monitoring & Evaluasi':row.stage||'Pelaksanaan'}
export default function timelinePage(admin){
 const rows=entries('timeline').slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const modes=group('road-switch'),area=group('road-area');view.append(modes,area);
 const info=stages.map(stage=>({...stage,items:rows.filter(r=>stageName(r)===stage.name)}));
 function updateSchedule(){const now=new Date();for(const s of info){s.started=now>=new Date(s.start+'T00:00:00+08:00');s.status=s.started?'Tanggal mulai tercapai':'Terjadwal'}}
 updateSchedule();const next=info.find(s=>!s.started);if(next){profileTimer=setTimeout(()=>render(),Math.min(2147483647,new Date(next.start+'T00:00:00+08:00')-Date.now()+100))}
 function draw(mode,focus){roadmapMode=mode;timelineDetail=mode==='Detail Tahapan';area.replaceChildren();for(const b of modes.children)b.setAttribute('aria-pressed',String(b.textContent===mode));
 if(mode==='Timeline'){const landscape=group('road-landscape'),track=group('road-track');for(const [i,s] of info.entries()){const step=button('',()=>draw('Detail Tahapan',i),'road-step'),card=group('road-card');card.append(el('strong',s.name),el('small',s.date),el('p',s.desc));step.append(el('span',s.icon,'road-icon'),el('span',s.started?'✓':'',s.started?'road-dot reached':'road-dot'),card);step.setAttribute('aria-label',s.name+' · '+s.status+' · '+s.date);track.append(step)}landscape.append(track);area.append(landscape)}
 else for(const [i,s] of info.entries()){const box=group('road-detail'),head=group('road-head'),titles=group(''),date=el('span',s.date,'road-date');box.tabIndex=-1;titles.append(el('small','TAHAP '+(i+1)+' · '+s.status,'meta'),el('h3',s.name));head.append(el('span',s.icon,'road-icon'),titles,date);box.append(head,el('p',s.desc),el('h4','Fokus capaian & target utama'));const targets=group('road-targets');for(const t of s.targets)targets.append(el('span','◎  '+t));box.append(targets);
 for(const r of s.items){const entry=group('entry');if(r.file)entry.append(photo(r.file.data,r.title,'agenda-photo'));const copy=group('');copy.append(el('small',[localDate(r.date),r.place,r.status].filter(Boolean).join(' · '),'meta'),el('h4',r.title),el('p',r.detail||''));if(admin)copy.append(editTools('timeline',r));entry.append(copy);box.append(entry)}area.append(box);if(focus===i)requestAnimationFrame(()=>box.focus())}}
 for(const label of ['Timeline','Detail Tahapan'])modes.append(button(label,()=>draw(label)));draw(roadmapMode)
}
