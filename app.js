import {firebaseConfig} from './firebase-config.js';
const V='https://www.gstatic.com/firebasejs/11.10.0/';
const $=id=>document.getElementById(id);
const angka=s=>Number(s.replace(/\D/g,'').slice(0,13));
const dibayar=x=>(x.bayar||[]).reduce((a,b)=>a+b.jumlah-(b.lebih||0),0);
const kelebihan=x=>(x.bayar||[]).reduce((a,b)=>a+(b.lebih||0),0);
const sisa=x=>Math.max(0,x.jumlah-dibayar(x));
const lunas=x=>sisa(x)===0;
const tanggal=t=>t.split('-').reverse().join('/');
// dd/mm/yyyy -> yyyy-mm-dd; null jika tidak valid
const iso=s=>{const m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!m)return null;const [,d,b,y]=m,t=new Date(y,b-1,d);return t.getDate()==d&&t.getMonth()==b-1?`${y}-${b}-${d}`:null};
const waktu=ms=>{const d=new Date(ms);return tanggal(d.toLocaleDateString('en-CA'))+' '+d.toTimeString().slice(0,5)};
const rp=n=>(n<0?'−':'')+'Rp'+Math.abs(n).toLocaleString('id-ID');

if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

async function mulai(){
  if(firebaseConfig.apiKey.startsWith('ISI')) throw new Error('Firebase belum diatur. Isi file firebase-config.js dulu.');
  const [{initializeApp},A,F]=await Promise.all(['app','auth','firestore'].map(m=>import(`${V}firebase-${m}.js`)));
  const app=initializeApp(firebaseConfig), auth=A.getAuth(app);
  const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
  let data=[], filter='semua', edit=null, col, stop, jamBuat;
  const gagal=e=>alert('Gagal: '+(e.code||e.message));

  $('masuk').onclick=()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()).catch(e=>$('pesan').textContent='Gagal masuk: '+e.code);
  $('keluar').onclick=()=>A.signOut(auth);

  A.onAuthStateChanged(auth,u=>{
    stop?.(); data=[]; $('dlg').close();
    $('login').hidden=!!u; $('app').hidden=!u;
    if(!u) return;
    $('nama').textContent='Halo, '+(u.displayName||u.email);
    col=F.collection(db,'users',u.uid,'catatan');
    stop=F.onSnapshot(col,s=>{data=s.docs.map(d=>({id:d.id,...d.data()}));gambar();
      if(edit&&$('dlg').open){edit=data.find(x=>x.id===edit.id);edit?gambarCicil():$('dlg').close()}},gagal);
  });

  function el(tag,cls,teks){const e=document.createElement(tag);e.className=cls;if(teks!=null)e.textContent=teks;return e}
  function gambar(){
    const total=j=>data.filter(x=>x.jenis===j).reduce((a,x)=>a+sisa(x),0);
    const p=total('piutang'), h=total('hutang');
    $('tp').textContent=rp(p); $('th').textContent=rp(h); $('saldo').textContent=rp(p-h);
    const q=$('cari').value.trim().toLowerCase();
    const cocok=data.filter(x=>x.nama.toLowerCase().includes(q));
    if(filter==='orang') return gambarOrang(cocok);
    const tampil=cocok.filter(x=>filter==='lunas'?lunas(x):filter==='semua'||(x.jenis===filter&&!lunas(x)))
      .sort((a,b)=>lunas(a)-lunas(b)||b.jenis.localeCompare(a.jenis)||(b.dibuat||0)-(a.dibuat||0));
    let grup;
    $('list').replaceChildren(...tampil.flatMap(x=>{
      const w=x.jenis==='hutang'?'r':'g';
      const b=el('button','item'+(lunas(x)?' done':'')), m=el('span','mid');
      const tgl=x.tempo?' · tempo '+tanggal(x.tempo)+(x.jam?' '+x.jam:''):'';
      m.append(el('b','',x.nama),el('small','',(x.jenis==='hutang'?'Saya berutang ke dia':'Berutang ke saya')+(lunas(x)?' · lunas':tgl)));
      if(x.catatan) m.append(el('small','ket',x.catatan));
      if(dibayar(x)&&!lunas(x)) m.append(el('small','','Dicicil '+rp(dibayar(x))+' dari '+rp(x.jumlah)));
      if(kelebihan(x)) m.append(el('small','','Lebih '+rp(kelebihan(x))+' diikhlaskan'));
      if(x.dibuat) m.append(el('small','','Dibuat '+waktu(x.dibuat)));
      b.append(el('span','av '+w,x.nama[0].toUpperCase()),m,el('b',w,rp(lunas(x)?x.jumlah:sisa(x))));
      b.onclick=()=>buka(x);
      const judul=lunas(x)?(x.jenis==='hutang'?'Hutang lunas':'Piutang lunas'):x.jenis==='hutang'?'Hutang: saya berutang kepada':'Piutang: yang berutang ke saya';
      if(judul===grup) return [b];
      grup=judul;
      return [el('b','',judul),b];
    }));
    if(!tampil.length) $('list').append(el('small','',q?'Nama tidak ditemukan.':'Belum ada catatan. Tekan “Catat Baru” untuk menambah.'));
  }

  function gambarOrang(daftar){
    const orang=new Map();
    for(const x of daftar){
      const k=x.nama.trim().toLowerCase();
      const o=orang.get(k)||{nama:x.nama,piutang:0,hutang:0,dariDia:0,dariSaya:0};
      o[x.jenis==='piutang'?'dariDia':'dariSaya']+=kelebihan(x);
      o[x.jenis]+=sisa(x); orang.set(k,o);
    }
    $('list').replaceChildren(...[...orang.values()].sort((a,b)=>a.nama.localeCompare(b.nama)).map(o=>{
      const b=el('button','item'), m=el('span','mid'), selisih=o.piutang-o.hutang;
      m.append(el('b','',o.nama),el('small','g','Piutang (dia berutang ke saya): '+rp(o.piutang)),el('small','r','Hutang (saya berutang ke dia): '+rp(o.hutang)),
        el('small','',selisih>0?'Bersih: dia bayar saya '+rp(selisih):selisih<0?'Bersih: saya bayar dia '+rp(-selisih):'Bersih: impas'));
      if(o.dariDia) m.append(el('b','g','Dia memberi lebih: '+rp(o.dariDia)));
      if(o.dariSaya) m.append(el('small','r','Saya memberi lebih: '+rp(o.dariSaya)));
      b.append(el('span','av',o.nama[0].toUpperCase()),m);
      b.onclick=()=>{$('cari').value=o.nama;$('tabs').querySelector('[data-f=semua]').click()};
      return b;
    }));
    const total=[...orang.values()].reduce((a,o)=>a+o.dariDia,0);
    if(total) $('list').prepend(el('b','','Total kelebihan yang diberikan ke saya: '+rp(total)));
    if(!orang.size) $('list').append(el('small','','Tidak ada data.'));
  }
  $('cari').oninput=gambar;

  const f=$('f');
  function buka(x){
    edit=x||null; f.reset();
    f.jenis.value=x?.jenis||'piutang';
    for(const k of ['nama','jam','catatan']) f.elements[k].value=x?.[k]||'';
    f.elements.tempo.value=x?.tempo?tanggal(x.tempo):'';
    labelNama();
    f.jumlah.value=x?x.jumlah.toLocaleString('id-ID'):'';
    $('judul').textContent=x?'Ubah Catatan':'Catat Baru';
    jamBuat=x?x.dibuat:Date.now();
    $('dibuat').textContent=jamBuat?'Catatan dibuat: '+waktu(jamBuat):'Waktu dibuat tidak tersimpan';
    $('cicil').hidden=$('hapus').hidden=!x;
    $('nominal').value=''; $('jambayar').value=new Date().toTimeString().slice(0,5); $('tglbayar').value=tanggal(new Date().toLocaleDateString('en-CA'));
    if(x) gambarCicil();
    $('dlg').showModal();
  }
  function gambarCicil(){
    $('sisa').textContent=lunas(edit)?'Lunas':'Sisa '+rp(sisa(edit));
    $('form-bayar').hidden=lunas(edit);
    $('riwayat').replaceChildren(...(edit.bayar||[]).map(c=>{
      const baris=el('div',''), hapus=el('button','r','Hapus');
      hapus.type='button';
      hapus.onclick=()=>{if(confirm('Hapus pembayaran '+rp(c.jumlah)+'?'))F.updateDoc(F.doc(col,edit.id),{bayar:F.arrayRemove(c)}).catch(gagal)};
      baris.append(el('span','',tanggal(c.tgl)+(c.jam?' '+c.jam:'')+' · '+rp(c.jumlah)+(c.lebih?' (lebih '+rp(c.lebih)+' diikhlaskan)':'')),hapus);
      return baris;
    }));
  }
  $('nominal').oninput=()=>{const n=angka($('nominal').value);$('nominal').value=n?n.toLocaleString('id-ID'):''};
  $('nominal').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('bayar').click()}};
  $('semuasisa').onclick=()=>$('nominal').value=sisa(edit).toLocaleString('id-ID');
  $('bayar').onclick=()=>{
    const n=angka($('nominal').value), tgl=iso($('tglbayar').value);
    if(!n||!tgl) return alert('Isi nominal dan tanggal bayar (dd/mm/yyyy).');
    const lebih=Math.max(0,n-sisa(edit));
    if(lebih&&!confirm('Bayar '+rp(n)+', lebih '+rp(lebih)+' dari sisa. Catatan jadi lunas dan kelebihannya dicatat sebagai diikhlaskan. Lanjutkan?')) return;
    F.updateDoc(F.doc(col,edit.id),{bayar:F.arrayUnion({id:Date.now(),tgl,jam:$('jambayar').value,jumlah:n,lebih})}).catch(gagal);
    $('nominal').value='';
  };
  function labelNama(){$('lnama').textContent=f.jenis.value==='hutang'?'Nama (saya berutang kepada)':'Nama (yang berutang ke saya)'}
  f.addEventListener('change',labelNama);
  for(const i of document.querySelectorAll('.tgl')) i.addEventListener('input',e=>{
    if(e.inputType?.startsWith('delete')) return;
    const n=i.value.replace(/\D/g,'').slice(0,8);
    i.value=[n.slice(0,2),n.slice(2,4),n.slice(4)].filter(Boolean).join('/');
  });
  for(const p of document.querySelectorAll('.ik input')){
    const teks=p.closest('.kal').querySelector('.tgl');
    p.onclick=()=>{p.value=iso(teks.value)||'';try{p.showPicker()}catch{}};
    p.onchange=()=>{teks.value=p.value?tanggal(p.value):''};
  }
  $('baru').onclick=()=>buka();
  $('batal').onclick=()=>$('dlg').close();
  f.jumlah.oninput=()=>{const n=f.jumlah.value.replace(/\D/g,'').slice(0,13);f.jumlah.value=n?Number(n).toLocaleString('id-ID'):''};
  // tanpa await: saat offline, data disimpan lokal lalu dikirim otomatis
  f.onsubmit=e=>{
    e.preventDefault();
    const nama=f.elements.nama.value.trim(), jumlah=Number(f.jumlah.value.replace(/\D/g,''));
    if(!nama||!jumlah) return alert('Isi nama dan jumlah dulu.');
    const d={jenis:f.jenis.value,nama,jumlah,tempo:iso(f.tempo.value)||'',jam:f.elements.jam.value,catatan:f.catatan.value.trim()};
    if(f.tempo.value&&!d.tempo) return alert('Jatuh tempo harus dd/mm/yyyy, contoh 30/12/2026.');
    if(edit&&jumlah<dibayar(edit)) return alert('Jumlah tidak boleh kurang dari yang sudah dibayar.');
    (edit?F.updateDoc(F.doc(col,edit.id),d):F.setDoc(F.doc(col),{...d,dibuat:jamBuat})).catch(gagal);
    $('dlg').close();
  };
  $('hapus').onclick=()=>{if(confirm('Hapus catatan '+edit.nama+'?')){F.deleteDoc(F.doc(col,edit.id)).catch(gagal);$('dlg').close()}};
  $('tabs').onclick=e=>{
    if(!e.target.dataset.f) return;
    filter=e.target.dataset.f;
    for(const b of $('tabs').children) b.classList.toggle('on',b===e.target);
    gambar();
  };
}
mulai().catch(e=>$('pesan').textContent=e.message);
