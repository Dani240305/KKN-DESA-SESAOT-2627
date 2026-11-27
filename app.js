'use strict';
const repo = 'Dani240305/KKN-DESA-SESAOT-2627';
const rab = 'https://dani240305.github.io/RAB-KKN-DESA-SESAOT/';
const types = {'Persiapan':'persiapan','Program kerja':'program-kerja','Pelaporan':'pelaporan'};
const byId = id => document.getElementById(id);
const make = (tag, value) => Object.assign(document.createElement(tag), {textContent:value});
let activities = [], category = 'Semua', ready = false;
function field(body, label) {
  const lines = (body || '').split(/\r?\n/);
  const index = lines.findIndex(line => line.trim() === '### ' + label);
  if (index < 0) return '';
  const value = lines.slice(index + 1).find(line => line.trim())?.trim() || '';
  return value.startsWith('###') || value === '_No response_' ? '' : value;
}
function parse(issue) {
  if (issue.pull_request) return null;
  const type = Object.keys(types).find(key => issue.title.startsWith('[' + key + ']'));
  if (!type) return null;
  return {type, name:issue.title.slice(type.length + 2).trim() || type, owner:field(issue.body,'Penanggung jawab'), date:field(issue.body,'Tenggat'), closed:issue.state === 'closed', number:issue.number};
}
function render() {
  if (!ready) return;
  const status = byId('status').value;
  const visible = activities.filter(item => (category === 'Semua' || item.type === category) && (status === 'Semua status' || item.closed === (status === 'Selesai')));
  const rows = byId('rows'); rows.replaceChildren();
  for (const item of visible) {
    const row = make('article',''); row.className = 'row';
    const body = make('div',''), link = make('a',item.name);
    link.href = 'https://github.com/' + repo + '/issues/' + item.number;
    const title = make('strong',''); title.append(link);
    body.append(title,make('small',[item.type,item.owner,item.date && 'Tenggat ' + item.date].filter(Boolean).join(' · ')));
    const badge = make('span',item.closed ? 'Selesai' : 'Berjalan'); badge.className = 'pill';
    row.append(body,badge); rows.append(row);
  }
  if (!visible.length) {
    const empty = make('div',''); empty.className = 'empty';
    empty.append(make('strong',activities.length ? 'Belum ada kegiatan yang cocok' : 'Papan kegiatan siap digunakan'),make('span',activities.length ? 'Coba jenis kegiatan atau status lain.' : 'Tambahkan persiapan pertama tim untuk mulai memantau progres.'));
    rows.append(empty);
  }
  byId('prep').textContent = activities.filter(x => x.type === 'Persiapan').length;
  byId('prog').textContent = activities.filter(x => x.type === 'Program kerja').length;
  byId('done').textContent = activities.filter(x => x.closed).length;
}
async function refresh() {
  byId('refresh').disabled = true; byId('info').textContent = 'Mengambil catatan tim…';
  try {
    const next = [];
    for (let page = 1; ; page++) {
      const response = await fetch('https://api.github.com/repos/' + repo + '/issues?state=all&per_page=100&page=' + page);
      if (!response.ok) throw Error();
      const issues = await response.json(); next.push(...issues.map(parse).filter(Boolean));
      if (issues.length < 100) break;
    }
    activities = next; ready = true; render();
    byId('info').textContent = 'Diperbarui ' + new Intl.DateTimeFormat('id-ID',{timeStyle:'short',timeZone:'Asia/Makassar'}).format(new Date()) + ' WITA';
  } catch {
    if (!ready) byId('rows').textContent = 'Kegiatan belum dapat dimuat. Periksa koneksi atau coba lagi nanti.';
    byId('info').replaceChildren(make('a','Lihat catatan tim di GitHub ↗')); byId('info').firstChild.href = 'https://github.com/' + repo + '/issues';
  } finally { byId('refresh').disabled = false; }
}
byId('filters').addEventListener('click', event => {
  if (event.target.tagName !== 'BUTTON') return;
  category = event.target.textContent;
  for (const button of byId('filters').children) button.setAttribute('aria-pressed', String(button === event.target));
  render();
});
byId('status').onchange = render; byId('refresh').onclick = refresh;
for (const [name,slug] of Object.entries(types)) {
  const link = make('a',name + ' ↗'); link.href = 'https://github.com/' + repo + '/issues/new?template=' + slug + '.yml';
  link.target = '_blank'; link.rel = 'noopener'; byId('types').append(link);
}
byId('add').onclick = () => byId('dialog').showModal();
byId('fullrab').href = rab;
byId('budget').onclick = () => {
  const book = byId('book'); book.hidden = !book.hidden;
  if (!book.hidden && !book.querySelector('iframe')) {
    const frame = document.createElement('iframe'); frame.title = 'Monitoring RAB dan kas KKN Desa Sesaot'; frame.src = rab; book.append(frame);
  }
  byId('budget').textContent = book.hidden ? 'Tampilkan RAB ↓' : 'Tutup RAB ↑';
  byId('budget').setAttribute('aria-expanded',String(!book.hidden));
};
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('show',e.isIntersecting)),{threshold:0});
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  const nav = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) document.querySelectorAll('nav a').forEach(a => {
      if (a.hash === '#' + e.target.id) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
    });
  }),{rootMargin:'-15% 0px -45% 0px'});
  document.querySelectorAll('#beranda,#pantau,#keuangan').forEach(el => nav.observe(el));
}
// Stylised contour illustration. The overlapping ridges are decorative, not survey data.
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
drawContours(); if ('ResizeObserver' in window) new ResizeObserver(drawContours).observe(document.querySelector('.hero'));
refresh();