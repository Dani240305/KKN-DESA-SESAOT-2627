'use strict';
// Skeletons share grid widths and breakpoints with the content they stand in for.
function skeleton(layout,label='Memuat konten'){
 const root=document.createElement('div');root.className='skeleton';root.setAttribute('role','status');root.setAttribute('aria-label',label);
 const shape=(kind='line')=>'<i class="sk-shape sk-'+kind+'"></i>';
 const lines=shape('title')+shape()+shape('short');
 const grid=(items,cls='',count=3)=>'<div class="grid '+cls+'">'+('<div class="sk-card">'+items+'</div>').repeat(count)+'</div>';
 const table='<div class="sk-table">'+(('<div>'+shape()+shape()+shape('short')+'</div>').repeat(4))+'</div>';
 const tabs=shape('tabs'),heading='<div class="sk-heading">'+shape('short')+shape('title')+shape()+'</div>';
 let content;
 switch(layout){
 case 'beranda': content=grid(shape('short')+shape('title'),'stats',4)+shape('banner');break;
 case 'desa': content=shape('banner')+tabs+lines;break;
 case 'tim': content=grid(shape('face')+lines,'people',8);break;
 case 'foto': content=grid(shape('cover')+lines,'albums',3);break;
 case 'barang': content=tabs+grid(lines+shape('thumb'));break;
 case 'dokumen': content=tabs+grid(lines+shape('short'));break;
 case 'keuangan': content=tabs+grid(shape('short')+shape('title'),'',4)+table;break;
 case 'timeline': content=tabs+'<div class="sk-track">'+('<div>'+shape('node')+lines+'</div>').repeat(5)+'</div>';break;
 case 'detail': content=tabs+'<div class="sk-card">'+lines+table+'</div>';break;
 case 'table': content=table;break;
 case 'form': content=('<div class="sk-field">'+shape('short')+shape('input')+'</div>').repeat(3);break;
 case 'access': content=tabs;break;
 case 'program': content=tabs+grid(lines);break;
 default: content=grid(lines)
 }
 const visual=document.createElement('div');visual.setAttribute('aria-hidden','true');visual.innerHTML=(['beranda','table','form','access'].includes(layout)?'':heading)+content;root.append(visual);return root
}
function pendingImage(img,src){
 img.classList.add('image-pending');
 const done=()=>{img.classList.remove('image-pending');img.removeEventListener('load',done);img.removeEventListener('error',done)};
 img.addEventListener('load',done);img.addEventListener('error',done);img.src=src;
 if(img.complete)done()
}
