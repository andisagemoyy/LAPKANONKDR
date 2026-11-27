/* Rapikan LAPKA - app.js */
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

function lkdrNo(){const m=S.no.match(/LAPKA\/(.+)$/i);if(m)return 'MANUAL/LKDR/'+m[1];const d=new Date();return `MANUAL/LKDR/JAKK/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`}
function sheetHTML(pt){
  const M=model(),fs=`font-size:${pt}pt`;
  const lk=MODE==='lkdr';
  const kode=lk?'O.83':S.kode,title=lk?'LAPORAN KONDEKTUR (LKDR)':'LAPORAN PERJALANAN KERETA API (LAPKA)';
  let noH;
  if(lk){const n=S.noL||lkdrNo(),m=n.match(/^MANUAL(.*)$/i);noH=m?`<span class="red">${esc(n.slice(0,6))}</span>${esc(m[1])}`:esc(n)}else noH=esc(S.no);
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
  fillForm();draw();
  $('pmsg').textContent=`Terbaca: ${R.crew.length} kru${R.no?', LAPKA '+R.no:''}. `+(kdr?'KDR sudah ada di teks.':'KDR belum ada, isi di kotak oranye.');
  if(!kdr)$('kName').focus();
}
$('bParse').onclick=doParse;
$('raw').addEventListener('paste',()=>setTimeout(()=>{store.set('lapka_raw',$('raw').value);doParse()},30));
$('bSample').onclick=()=>{$('raw').value=SAMPLE;doParse()};
$('bClear').onclick=()=>{$('raw').value='';S.crew=[];for(const k of ['no','ka','rel','lok','rk','berat','tas','cat'])S[k]='';$('kName').value='';$('kNipp').value='';fillForm();draw();$('pmsg').textContent=''};


/* ---------- pratinjau, auto-ukuran, cetak ---------- */
let PT=10;
function renderSheet(){
  const half=$('half'),sh=$('sheet');
  // cari ukuran huruf terbesar (maks 11pt) yang muat di setengah A4
  let pt=11;
  for(;pt>=6;pt-=0.25){sh.innerHTML=sheetHTML(pt);if(sh.scrollHeight<=half.clientHeight-(parseFloat(getComputedStyle(half).paddingTop)+parseFloat(getComputedStyle(half).paddingBottom)))break}
  PT=pt;$('printArea').innerHTML=sheetHTML(PT);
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
  if(!$('kName').value.trim())console.warn('KDR kosong');});
function setMode(m){MODE=m;for(const [id,v] of [['tLapka','lapka'],['tLkdr','lkdr']]){const b=$(id);b.classList.toggle('on',v===m);b.setAttribute('aria-selected',v===m)}
  document.title=(m==='lkdr'?'LKDR':'LAPKA')+' - Rapikan LAPKA JAKK';draw()}
$('tLapka').onclick=()=>setMode('lapka');$('tLkdr').onclick=()=>setMode('lkdr');
$('bPrintLapka').onclick=()=>{setMode('lapka');window.print()};
$('bPrintLkdr').onclick=()=>{setMode('lkdr');window.print()};

/* ---------- logo ---------- */
function showLogo(src){const img=$('logoImg');img.style.display='';$('logoSvg').style.display='none';img.src=src}
$('logoImg').addEventListener('error',()=>{$('logoImg').style.display='none';$('logoSvg').style.display='block'});
$('logoImg').addEventListener('load',()=>{$('logoSvg').style.display='none'});
{const im=$('logoImg');if(im.complete&&!im.naturalWidth){im.style.display='none';$('logoSvg').style.display='block'}}
const savedLogo=store.get('lapka_logo');if(savedLogo)showLogo(savedLogo);
$('logoBox').onclick=()=>$('logoFile').click();
$('logoFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{showLogo(r.result);store.set('lapka_logo',r.result)};r.readAsDataURL(f)};

$('sPpN').value=store.get('lapka_ppN');$('sPpP').value=store.get('lapka_ppP');
const draft=store.get('lapka_raw');
$('raw').value=draft||SAMPLE;doParse();
if(!draft)$('pmsg').textContent='Contoh sudah terisi (LAPKA R62 tanpa KDR). Tempel teks Anda sendiri untuk menggantinya.';
$('raw').addEventListener('input',()=>store.set('lapka_raw',$('raw').value));
scaleA4();
