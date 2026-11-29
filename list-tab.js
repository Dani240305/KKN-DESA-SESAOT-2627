export default function list(key,admin){if(key==='team'||key==='photos')return collection(key,admin);let rows=entries(key).slice();if(key==='timeline')rows.sort((a,b)=>a.date.localeCompare(b.date));if(key==='photos')rows.sort((a,b)=>b.date.localeCompare(a.date));
 if(key==='program'){const controls=group();const select=el('select');select.setAttribute('aria-label','Filter status program');for(const v of ['Semua','Direncanakan','Berjalan','Selesai'])select.add(new Option(v,v));select.value=filter;select.onchange=()=>{filter=select.value;render()};controls.append(el('span','Status'),select);view.append(controls);if(filter!=='Semua')rows=rows.filter(x=>x.status===filter)}
 if(!rows.length){empty('Belum ada '+labels[key]+(key==='program'&&filter!=='Semua'?' dengan status ini.':' yang tercatat.'));return}
 const grid=group(key==='timeline'?'panel timeline':'grid');
 for(const row of rows){const box=el('article','',key==='timeline'?'entry':key==='photos'?'card visual':'card');const inside=group(key==='photos'?'inside':'');
 if(key==='photos'&&row.file){const img=el('img');img.src=row.file.data;img.alt=row.detail||row.title;img.loading='lazy';img.decoding='async';box.append(img)}
 inside.append(el('h3',row.title));if(row.status)inside.append(el('span',row.status,'pill'));const meta=[row.stage,row.date,row.owner,row.qty&&row.qty+' '+row.unit].filter(Boolean).join(' · ');if(meta)inside.append(el('small',meta,'meta'));if(row.detail)inside.append(el('p',row.detail));
 if(key==='goods'&&albumFiles(row).length){const files=albumFiles(row);const opener=button('Lihat '+files.length+' foto',()=>openAlbum(row),'goods-gallery');opener.prepend(photo(files[0].data,row.title));inside.append(opener)}
 if(key==='docs'&&row.file){const a=link('Unduh '+row.file.name,row.file.data);a.download=row.file.name;inside.append(a)}
 if(admin)inside.append(editTools(key,row));box.append(inside);grid.append(box)}
 view.append(grid)}
