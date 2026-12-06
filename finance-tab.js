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

async function syncExcel(file){if(!canEdit('workbook')||loadingExcel)return;const current=serial;loadingExcel=true;syncMessage=file?'Membaca workbook…':'Mengambil data Excel Online…';render();
 try{if(file&&file.size>16*1024*1024)throw Error('Maksimal 16 MB untuk workbook.');const data=file?await parseWorkbook(await file.arrayBuffer()):await readOnline(finance.source);if(serial!==current)return;excel=data;syncMessage='Workbook terbaca · '+data.lastUpdated+'. Simpan arsip untuk menyimpan salinan terenkripsi bagi anggota dan admin.'}
 catch(e){if(serial===current)syncMessage=e.message}finally{if(serial===current){loadingExcel=false;render()}}}
function table(title,headers,rows){const box=group('panel report');box.append(el('h3',title));if(loadingExcel&&!excel&&!finance.workbook&&title!=='Catatan manual dan rencana anggaran'){box.append(skeleton('table','Memuat '+title));return box}if(!rows.length){box.append(el('p','Belum ada catatan.','muted'));return box}
 const table=el('table'),head=el('thead'),tr=el('tr');headers.forEach(h=>tr.append(el('th',h)));head.append(tr);table.append(head);const body=el('tbody');rows.forEach(row=>{const tr=el('tr');row.forEach(cell=>{const td=el('td');if(cell instanceof Node)td.append(cell);else td.textContent=cell;tr.append(td)});body.append(tr)});table.append(body);box.append(table);return box}
export default function budget(){if(!attemptedSync){attemptedSync=true;queueMicrotask(()=>{if(canEdit('workbook')&&route()==='keuangan')syncExcel()})}const wb=excel||finance.workbook;const manual=finance.ledger;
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
