/* Edit LAPKA dan LKDR - app.js */
'use strict';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ORDER=['MAS','ASMAS','KDR','TKA','PENGAWALAN','PAM'];
const S={kode:'O.82',no:'',noL:'',ka:'',rel:'',crew:[],lok:'',rk:'',berat:'',tas:'',cat:''};
const SAMPLE=`O.82
LAPORAN PERJALANAN KERETA API (LAPKA)	KA R62, DINAS RANGKAIAN MANAHAN, Tgl 27 November 2026
No. 01237/LAPKA/JAKK/11/2026	KA PNP Relasi JAKK - GMR
1.	MAS M. SOLEH SUPRIADI (63193) 27 November 2026 dinas JAKK - GMR
2.	ASMAS ALFIN NURFADILAH (75435) 27 November 2026 dinas JAKK - GMR
3.	PENGAWALAN REZA ABID ALBADI (72864) 27 November 2026 dinas JAKK - GMR
4.	LOK CC2061373
5.	RANGKAIAN (1) K100223 , (2) K101935, (3) K101942, (4) K101903, (5) K101939, (6) M101819, (7) K101937, (8) K1018120, (9) K101808, (10) K101938, (11) P02302.
Berat : 486.25 Ton
6.	TASPAT :
antara sta JAKK-GMR km 0+300 kecepatan 20
7.	Catatan lain dalam perjalanan :
Petugas Schowing/TKA	PPKA / PAP
..................................	Tri Andrianto Darussalam
Nipp.	Nipp. 64891
Keterangan : (*) Input Kru KA Manual`;

const store={get(k){try{return localStorage.getItem(k)||''}catch(e){return''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

function parse(t){
  t=t.replace(/\r/g,'').replace(/ /g,' ');
  // pecah teks yang menempel jadi satu baris
  t=t.replace(/\s+(?=\d{1,2}\.\s*(?:MAS|ASMAS|KDR|TKA|PENGAWALAN|PAM|LOK|RANGKAIAN|TASPAT|Catatan)\b)/g,'\n')
     .replace(/\s+(?=Berat\s*:)/g,'\n').replace(/\s+(?=Petugas\s+Schowing)/gi,'\n').replace(/\s+(?=Keterangan\s*:)/g,'\n');
  const R={crew:[],kode:'',no:'',ka:'',rel:'',lok:'',rk:'',berat:'',tas:'',cat:'',ppN:'',ppP:''};
  let m;
  if(m=t.match(/\b(O\.\s?\d+)\b/))R.kode=m[1];
  if(m=t.match(/No\.\s*(\S*LAPKA\S*)/i))R.no=m[1];
  if(m=t.match(/(KA\s+[^,\n\t]+,\s*DINAS[^\n\t]*?Tgl\.?\s*\d{1,2}\s+[A-Za-z]+\s+\d{4})/i))R.ka=m[1].trim();
  else if(m=t.match(/(KA\s+[^,\n\t]+,\s*DINAS[^\n\t]*)/i))R.ka=m[1].trim();
  if(m=t.match(/(KA\s+\w+\s+Relasi\s+[A-Z]+\s*-\s*[A-Z]+)/i))R.rel=m[1].trim();
  const lines=t.split('\n').map(l=>l.replace(/\t+/g,'\t').trim());
  let cur=null;
  for(const L of lines){
    const l=L.replace(/^\d{1,2}\.\s*/,'').replace(/\t/g,' ').trim();
    if(!l)continue;
    if(m=l.match(/^(ASMAS|MAS|KDR|TKA|PENGAWALAN|PAM)\b\s*:?\s*(.*)$/i)){
      cur=null;const role=m[1].toUpperCase(),rest=m[2];
      const c=rest.match(/^(.*?)\s*\((\d+)\)\s*(\(\*\)|\*)?\s*(.*)$/);
      R.crew.push(c?{role,name:c[1].trim(),nipp:c[2],star:!!c[3],tail:c[4].trim()}:{role,name:rest.trim(),nipp:'',star:false,tail:''});
      continue;
    }
    if(m=l.match(/^LOK\b\s*:?\s*(.*)$/i)){R.lok=m[1].trim();cur=null;continue}
    if(m=l.match(/^RANGKAIAN\b\s*:?\s*(.*)$/i)){R.rk=m[1].trim();cur='rk';continue}
    if(m=l.match(/^Berat\s*:\s*([\d.,]+)/i)){R.berat=m[1];cur=null;continue}
    if(m=l.match(/^TASPAT\b\s*:?\s*(.*)$/i)){R.tas=m[1].trim();cur='tas';continue}
    if(m=l.match(/^Catatan lain dalam perjalanan\s*:?\s*(.*)$/i)){R.cat=m[1].trim();cur='cat';continue}
    if(/^(Petugas|Keterangan|LAPORAN|No\.|O\.\d)/i.test(l)||/Relasi/i.test(l)||/DINAS/.test(l)&&/^KA\b/.test(l)){cur=null;continue}
    if(cur){R[cur]=(R[cur]?R[cur]+' ':'')+l}
  }
  // tanda tangan PPKA
  const nipps=[...t.matchAll(/Nipp\.?\s*(\d{3,})/gi)];
  if(nipps.length){R.ppP=nipps[nipps.length-1][1];
    const before=t.slice(0,nipps[nipps.length-1].index).split('\n');before.pop();
    while(before.length&&!before[before.length-1].trim())before.pop();
    const ln=(before.pop()||'').split('\t').map(x=>x.replace(/\.{3,}/g,'').trim()).filter(Boolean);
    const nm=ln.pop()||'';if(nm&&!/PPKA|Petugas|Nipp/i.test(nm))R.ppN=nm;}
  return R;
}

let MODE='lapka';
const F={kode:'fKode',no:'fNo',noL:'fNoL',ka:'fKa',rel:'fRel',lok:'fLok',rk:'fRk',berat:'fBerat',tas:'fTas',cat:'fCat'};
function fillForm(){for(const k in F)$(F[k]).value=S[k];renderCrew()}
function defaultTail(){const c=S.crew.find(c=>c.tail);if(c)return c.tail;
  const d=(S.ka.match(/Tgl\.?\s*(\d{1,2}\s+\w+\s+\d{4})/i)||[])[1]||'';const r=(S.rel.match(/Relasi\s+(.+)$/i)||[])[1]||'';
  return [d,r?'dinas '+r:''].filter(Boolean).join(' ')}

function crewAll(){
  const kn=$('kName').value.trim(),kp=$('kNipp').value.trim();
  const out=S.crew.filter(c=>c.role!=='KDR');
  if(kn||kp)out.push({role:'KDR',name:kn.toUpperCase(),nipp:kp,star:$('kStar').checked,tail:defaultTail()});
  return out.map((c,i)=>({...c,i})).sort((a,b)=>(ORDER.indexOf(a.role)-ORDER.indexOf(b.role))||a.i-b.i);
}
function renderCrew(){
  $('crewList').innerHTML=S.crew.map((c,i)=>c.role==='KDR'?'':`
  <div class="crew" data-i="${i}">
    <select data-k="role" aria-label="Jabatan">${ORDER.filter(r=>r!=='KDR').map(r=>`<option${r===c.role?' selected':''}>${r}</option>`).join('')}</select>
    <input data-k="name" value="${esc(c.name)}" aria-label="Nama">
    <input class="nipp" data-k="nipp" value="${esc(c.nipp)}" aria-label="NIPP" inputmode="numeric">
    <button class="x" data-del="${i}" aria-label="Hapus kru">✕</button>
    <div class="crewtail"><input data-k="tail" value="${esc(c.tail)}" aria-label="Tanggal dan dinas" style="flex:1"><label class="chk" style="margin:0"><input type="checkbox" data-k="star"${c.star?' checked':''}>(*)</label></div>
  </div>`).join('');
}
$('crewList').addEventListener('input',e=>{const row=e.target.closest('.crew');if(!row)return;const c=S.crew[+row.dataset.i],k=e.target.dataset.k;c[k]=k==='star'?e.target.checked:e.target.value;draw()});
$('crewList').addEventListener('click',e=>{const d=e.target.dataset.del;if(d!==undefined){S.crew.splice(+d,1);renderCrew();draw()}});
$('bAddCrew').onclick=()=>{S.crew.push({role:'PENGAWALAN',name:'',nipp:'',star:false,tail:defaultTail()});renderCrew();draw()};

function model(){
  const items=[];
  for(const c of crewAll())items.push({kind:'crew',label:c.role,text:` ${c.name.toUpperCase()}${c.nipp?` (${c.nipp})`:''}${c.star?' (*)':''}${c.tail?' '+c.tail:''}`});
  items.push({kind:'lok',label:'LOK',text:' '+S.lok});
  items.push({kind:'rk',label:'RANGKAIAN',text:' '+S.rk,extra:S.berat?`Berat : ${S.berat} Ton`:''});
  items.push({kind:'tas',label:'TASPAT',text:' :',extra:S.tas});
  items.push({kind:'cat',label:'',text:'Catatan lain dalam perjalanan : '+(S.cat||'')});
  return {items,tkaN:$('sTkaN').value.trim(),tkaP:$('sTkaP').value.trim(),ppN:$('sPpN').value.trim(),ppP:$('sPpP').value.trim(),ket:$('sKet').checked};
}

function lkdrNo(){return S.no?S.no.replace(/LAPKA/i,'LKDR'):''}
function sheetHTML(pt){
  const M=model(),fs=`font-size:${pt}pt`;
  const lk=MODE==='lkdr';
  const kode=lk?'O.83':S.kode,title=lk?'LAPORAN KONDEKTUR (LKDR)':'LAPORAN PERJALANAN KERETA API (LAPKA)';
  let noH;
  noH=esc(lk?(S.noL||lkdrNo()):S.no);
  let h=`<div style="${fs}"><table><tr><td colspan="2" class="b">${esc(kode)}</td></tr><tr>
  <td style="width:65%;vertical-align:middle"><span class="b u">${title}</span><br><span class="b">No. ${noH}</span></td>
  <td style="width:35%;vertical-align:middle"><span class="b u">${esc(S.ka)}</span><br><span class="b">${esc(S.rel)}</span></td></tr></table>
  <div style="height:.8em"></div><table>`;
  M.items.forEach((it,i)=>{
    h+=`<tr><td style="width:2.2em">${i+1}.</td><td>${it.label?`<span class="b">${esc(it.label)}</span>`:''}${esc(it.text)}${it.extra?`<br>${it.kind==='tas'?'<span class="b">':''}${esc(it.extra)}${it.kind==='tas'?'</span>':''}`:''}${it.kind==='cat'?'<br><br>':''}</td></tr>`;
  });
  h+=`</table><div style="height:1.6em"></div><table><tr>
  <td style="width:70%" class="b"><span class="u">Petugas Schowing/TKA</span><br><br><br><br>${esc(M.tkaN||'..................................')}<br>Nipp. ${esc(M.tkaP)}</td>
  <td style="width:30%" class="b"><span class="u">PPKA / PAP</span><br><br><br><br>${esc(M.ppN)}<br>Nipp. ${esc(M.ppP)}</td></tr>
  ${M.ket?'<tr><td><br>Keterangan : (*) Input Kru KA Manual</td><td></td></tr>':''}</table></div>`;
  return h;
}


function draw(){
  if($('fNoL'))$('fNoL').placeholder='otomatis: '+lkdrNo();
  for(const k in F)S[k]=$(F[k]).value;
  const has=!!($('kName').value.trim()&&$('kNipp').value.trim());
  $('kdrCard').classList.toggle('miss',!has);$('kchip').textContent=has?'sudah diisi':'belum ada';$('kchip').classList.toggle('ok',has);
  renderSheet();
  store.set('lapka_ppN',$('sPpN').value);store.set('lapka_ppP',$('sPpP').value);
}
document.querySelector('main').addEventListener('input',e=>{if(!e.target.closest('#crewList')&&e.target.id!=='raw')draw()});
document.querySelector('main').addEventListener('change',e=>{if(e.target.tagName==='SELECT'&&!e.target.closest('#crewList'))draw()});

function doParse(){
  const t=$('raw').value;if(!t.trim()){$('pmsg').textContent='Tempel teks LAPKA dulu.';return}
  const R=parse(t);
  const kdr=R.crew.find(c=>c.role==='KDR');
  S.crew=R.crew.filter(c=>c.role!=='KDR');
  for(const k of ['kode','no','ka','rel','lok','rk','berat','tas','cat'])S[k]=R[k]||(k==='kode'?'O.82':'');S.noL='';
  $('kName').value=kdr?kdr.name:'';$('kNipp').value=kdr?kdr.nipp:'';$('kStar').checked=kdr?kdr.star:false;
  if(R.ppN)$('sPpN').value=R.ppN;if(R.ppP)$('sPpP').value=R.ppP;
  if(kdr)ingatKdr(kdr.name,kdr.nipp,false);
  fillForm();draw();
  $('pmsg').textContent=`Terbaca: ${R.crew.length} kru${R.no?', LAPKA '+R.no:''}. `+(kdr?'KDR sudah ada di teks.':'KDR belum ada, isi di kotak oranye.');
  if(!kdr)$('kName').focus();
}
$('bParse').onclick=doParse;
$('raw').addEventListener('paste',()=>setTimeout(()=>{store.set('lapka_raw',$('raw').value);doParse()},30));
$('bSample').onclick=()=>{$('raw').value=SAMPLE;doParse()};
$('bClear').onclick=()=>{$('raw').value='';store.set('lapka_raw','');S.crew=[];for(const k of ['no','ka','rel','lok','rk','berat','tas','cat'])S[k]='';$('kName').value='';$('kNipp').value='';fillForm();draw();$('pmsg').textContent=''};


/* ---------- pratinjau, auto-ukuran, cetak ---------- */
let PT=10,DUA=false;
// cari ukuran huruf terbesar (maks 11pt) yang muat di setengah A4, untuk jenis laporan tertentu
function fit(mode){
  const old=MODE;MODE=mode;
  const half=$('half'),sh=$('sheet'),cs=getComputedStyle(half);
  const ruang=half.clientHeight-(parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom));
  let pt=11,h='';
  for(;pt>=6;pt-=0.25){h=sheetHTML(pt);sh.innerHTML=h;if(sh.scrollHeight<=ruang)break}
  MODE=old;return {pt,h};
}
function renderSheet(){
  const pa=$('printArea');
  if(DUA){ // 1 lembar: atas LAPKA, bawah LKDR terbalik (seperti lembar operasional GAPEKA)
    const a=fit('lapka'),b=fit('lkdr');
    pa.className='lk dua';
    pa.innerHTML=`<div class="isi">${a.h}</div><div class="isi balik">${b.h}</div>`;
  }
  const r=fit(MODE);$('sheet').innerHTML=r.h;PT=r.pt;
  if(!DUA){pa.className='lk';pa.innerHTML=r.h}
}
function scaleA4(){
  const st=document.querySelector('.stage'),a4=$('a4');
  const k=Math.min(1,st.clientWidth/a4.offsetWidth)*0.95;
  a4.style.marginLeft=((st.clientWidth-a4.offsetWidth*k)/2)+'px';
  a4.style.transform=`scale(${k}) rotateX(4deg)`;
  st.style.height=(a4.offsetHeight*k*0.62)+'px';
}
const ro=new ResizeObserver(scaleA4);ro.observe(document.querySelector('.stage'));
window.addEventListener('beforeprint',()=>{draw();
  ingatKdr($('kName').value,$('kNipp').value,true);});
// peringatan kalau KDR belum diisi sebelum mencetak
function cekKdr(jenis){
  if($('kName').value.trim()&&$('kNipp').value.trim())return true;
  if(confirm(`Nama atau NIPP kondektur (KDR) belum diisi.\n\nTetap cetak ${jenis}?`))return true;
  $($('kName').value.trim()?'kNipp':'kName').focus();return false;
}
function setMode(m){MODE=m;for(const [id,v] of [['tLapka','lapka'],['tLkdr','lkdr']]){const b=$(id);b.classList.toggle('on',v===m);b.setAttribute('aria-selected',v===m)}
  document.title=(m==='lkdr'?'LKDR':'LAPKA')+' - Edit LAPKA dan LKDR';draw()}
$('tLapka').onclick=()=>setMode('lapka');$('tLkdr').onclick=()=>setMode('lkdr');
$('bPrintLapka').onclick=()=>{setMode('lapka');if(cekKdr('LAPKA'))window.print()};
$('bPrintLkdr').onclick=()=>{setMode('lkdr');if(cekKdr('LKDR'))window.print()};
$('bPrintDua').onclick=()=>{
  if(!cekKdr('LAPKA + LKDR bolak-balik'))return;
  DUA=true;draw();window.print();
};
window.addEventListener('afterprint',()=>{if(DUA){DUA=false;draw()}});

/* ---------- logo ---------- */
function showLogo(src){const img=$('logoImg');img.style.display='';$('logoSvg').style.display='none';img.src=src}
$('logoImg').addEventListener('error',()=>{$('logoImg').style.display='none';$('logoSvg').style.display='block'});
$('logoImg').addEventListener('load',()=>{$('logoSvg').style.display='none'});
{const im=$('logoImg');if(im.complete&&!im.naturalWidth){im.style.display='none';$('logoSvg').style.display='block'}}
const savedLogo=store.get('lapka_logo');if(savedLogo)showLogo(savedLogo);
$('logoBox').onclick=()=>$('logoFile').click();
$('logoFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{showLogo(r.result);store.set('lapka_logo',r.result)};r.readAsDataURL(f)};

/* ---------- daftar kondektur: belajar sendiri dari yang pernah dicetak ---------- */
const KDR_KEY='lapka_kdr';
let KDR=[];try{KDR=JSON.parse(store.get(KDR_KEY)||'[]');if(!Array.isArray(KDR))KDR=[]}catch(e){KDR=[]}
const normNama=s=>String(s||'').replace(/\s+/g,' ').trim().toUpperCase();
function simpanKdr(){store.set(KDR_KEY,JSON.stringify(KDR));kdrInfo()}
// tambah=true saat mencetak (dihitung sebagai pemakaian), false saat hanya terbaca dari teks Pranopka
function ingatKdr(nama,nipp,tambah){
  nama=normNama(nama);nipp=String(nipp||'').trim();
  if(!nama||!/^\d{3,}$/.test(nipp))return;
  const k=KDR.find(x=>x.nipp===nipp);
  if(k){k.name=nama;if(tambah){k.n=(k.n||0)+1;k.t=Date.now()}}
  else KDR.push({name:nama,nipp,n:tambah?1:0,t:Date.now()});
  KDR.sort((a,b)=>b.n-a.n||b.t-a.t);if(KDR.length>300)KDR.length=300;
  simpanKdr();
}
function kdrInfo(){$('kInfo').textContent=KDR.length
  ?`${KDR.length} kondektur tersimpan di komputer ini. Ketik nama atau NIPP, lalu pilih.`
  :'Nama kondektur yang pernah dicetak akan diingat di komputer ini.'}
let kSel=-1,kHasil=[],kBlurT;
function kCari(){
  const q=normNama($('kName').value),qd=q.replace(/\D/g,'');
  // urutan: nama diawali kata yang diketik → ada kata yang diawali → mengandung di tengah
  const skor=x=>!q||x.name.startsWith(q)||(qd&&x.nipp.startsWith(qd))?0:x.name.split(' ').some(w=>w.startsWith(q))?1:2;
  kHasil=KDR.filter(x=>!q||x.name.includes(q)||(qd&&x.nipp.includes(qd)))
    .map((x,i)=>({x,i,s:skor(x)})).sort((a,b)=>a.s-b.s||a.i-b.i).map(o=>o.x).slice(0,6);
  if(kHasil.length===1&&kHasil[0].name===q&&kHasil[0].nipp===$('kNipp').value.trim())kHasil=[]; // sudah terpilih
  kSel=-1;kRender();
}
function kRender(){
  const L=$('kList'),inp=$('kName');
  if(!kHasil.length){L.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');return}
  L.innerHTML=kHasil.map((x,i)=>`<div class="ac-item${i===kSel?' on':''}" role="option" id="kOpt${i}" data-i="${i}" aria-selected="${i===kSel}"><span><b>${esc(x.name)}</b><small>${esc(x.nipp)}</small></span><button type="button" class="ac-del" data-del="${i}" title="Hapus dari daftar" aria-label="Hapus ${esc(x.name)} dari daftar">✕</button></div>`).join('');
  L.hidden=false;inp.setAttribute('aria-expanded','true');
  if(kSel>=0)inp.setAttribute('aria-activedescendant','kOpt'+kSel);else inp.removeAttribute('aria-activedescendant');
}
function kPilih(i){const x=kHasil[i];if(!x)return;$('kName').value=x.name;$('kNipp').value=x.nipp;kHasil=[];kRender();draw()}
$('kName').addEventListener('input',kCari);
$('kName').addEventListener('focus',()=>{clearTimeout(kBlurT);kCari()});
$('kName').addEventListener('blur',()=>{kBlurT=setTimeout(()=>{kHasil=[];kRender()},150)});
$('kName').addEventListener('keydown',e=>{
  if($('kList').hidden)return;
  if(e.key==='ArrowDown'){e.preventDefault();kSel=(kSel+1)%kHasil.length;kRender()}
  else if(e.key==='ArrowUp'){e.preventDefault();kSel=(kSel-1+kHasil.length)%kHasil.length;kRender()}
  else if(e.key==='Enter'&&kSel>=0){e.preventDefault();kPilih(kSel)}
  else if(e.key==='Escape'){kHasil=[];kRender()}
});
$('kList').addEventListener('mousedown',e=>{
  e.preventDefault(); // fokus tetap di kotak nama
  const d=e.target.closest('[data-del]');
  if(d){const x=kHasil[+d.dataset.del];
    if(x&&confirm(`Hapus ${x.name} (${x.nipp}) dari daftar kondektur?`)){KDR=KDR.filter(k=>k!==x);simpanKdr()}
    $('kName').focus();kCari();return}
  const it=e.target.closest('.ac-item');if(it)kPilih(+it.dataset.i);
});
// ketik NIPP yang sudah dikenal → nama terisi sendiri
$('kNipp').addEventListener('input',()=>{
  if($('kName').value.trim())return;
  const x=KDR.find(k=>k.nipp===$('kNipp').value.trim());
  if(x){$('kName').value=x.name;draw()}
});
kdrInfo();

$('sPpN').value=store.get('lapka_ppN');$('sPpP').value=store.get('lapka_ppP');
const draft=store.get('lapka_raw');
$('raw').value=draft||SAMPLE;doParse();
if(!draft)$('pmsg').textContent='Contoh sudah terisi (LAPKA R62 tanpa KDR). Tempel teks Anda sendiri untuk menggantinya.';
$('raw').addEventListener('input',()=>store.set('lapka_raw',$('raw').value));
scaleA4();
