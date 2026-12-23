import {firebaseConfig} from './firebase-config.js';
const V='https://www.gstatic.com/firebasejs/11.10.0/';
const $=id=>document.getElementById(id);
const angka=s=>Number(s.replace(/\D/g,'').slice(0,13));
const dibayar=x=>(x.bayar||[]).reduce((a,b)=>a+b.jumlah,0);
const sisa=x=>Math.max(0,x.jumlah-dibayar(x));
const lunas=x=>sisa(x)===0;
const tanggal=t=>new Date(t+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const rp=n=>(n<0?'−':'')+'Rp'+Math.abs(n).toLocaleString('id-ID');

if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

async function mulai(){
  if(firebaseConfig.apiKey.startsWith('ISI')) throw new Error('Firebase belum diatur. Isi file firebase-config.js dulu.');
  const [{initializeApp},A,F]=await Promise.all(['app','auth','firestore'].map(m=>import(`${V}firebase-${m}.js`)));
  const app=initializeApp(firebaseConfig), auth=A.getAuth(app);
  const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
  let data=[], filter='semua', edit=null, col, stop;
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
    const tampil=data.filter(x=>filter==='lunas'?lunas(x):filter==='semua'||(x.jenis===filter&&!lunas(x)))
      .sort((a,b)=>lunas(a)-lunas(b)||(a.tempo||'9999').localeCompare(b.tempo||'9999'));
    $('list').replaceChildren(...tampil.map(x=>{
      const w=x.jenis==='hutang'?'r':'g';
      const b=el('button','item'+(lunas(x)?' done':'')), m=el('span','mid');
      const tgl=x.tempo?' · tempo '+tanggal(x.tempo):'';
      m.append(el('b','',x.nama),el('small','',(x.jenis==='hutang'?'Hutang':'Piutang')+(lunas(x)?' · lunas':tgl)));
      if(dibayar(x)&&!lunas(x)) m.append(el('small','','Dicicil '+rp(dibayar(x))+' dari '+rp(x.jumlah)));
      b.append(el('span','av '+w,x.nama[0].toUpperCase()),m,el('b',w,rp(lunas(x)?x.jumlah:sisa(x))));
      b.onclick=()=>buka(x);
      return b;
    }));
    if(!tampil.length) $('list').append(el('small','','Belum ada catatan. Tekan “Catat Baru” untuk menambah.'));
  }

  const f=$('f');
  function buka(x){
    edit=x||null; f.reset();
    f.jenis.value=x?.jenis||'piutang';
    for(const k of ['nama','tempo','catatan']) f.elements[k].value=x?.[k]||'';
    f.jumlah.value=x?x.jumlah.toLocaleString('id-ID'):'';
    $('judul').textContent=x?'Ubah Catatan':'Catat Baru';
    $('cicil').hidden=$('hapus').hidden=!x;
    $('nominal').value=''; $('tglbayar').value=new Date().toLocaleDateString('en-CA');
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
      baris.append(el('span','',tanggal(c.tgl)+' · '+rp(c.jumlah)),hapus);
      return baris;
    }));
  }
  $('nominal').oninput=()=>{const n=angka($('nominal').value);$('nominal').value=n?n.toLocaleString('id-ID'):''};
  $('nominal').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('bayar').click()}};
  $('semuasisa').onclick=()=>$('nominal').value=sisa(edit).toLocaleString('id-ID');
  $('bayar').onclick=()=>{
    const n=angka($('nominal').value), tgl=$('tglbayar').value;
    if(!n||!tgl) return alert('Isi nominal dan tanggal bayar.');
    if(n>sisa(edit)) return alert('Melebihi sisa '+rp(sisa(edit))+'.');
    F.updateDoc(F.doc(col,edit.id),{bayar:F.arrayUnion({id:Date.now(),tgl,jumlah:n})}).catch(gagal);
    $('nominal').value='';
  };
  $('baru').onclick=()=>buka();
  $('batal').onclick=()=>$('dlg').close();
  f.jumlah.oninput=()=>{const n=f.jumlah.value.replace(/\D/g,'').slice(0,13);f.jumlah.value=n?Number(n).toLocaleString('id-ID'):''};
  // tanpa await: saat offline, data disimpan lokal lalu dikirim otomatis
  f.onsubmit=e=>{
    e.preventDefault();
    const nama=f.elements.nama.value.trim(), jumlah=Number(f.jumlah.value.replace(/\D/g,''));
    if(!nama||!jumlah) return alert('Isi nama dan jumlah dulu.');
    const d={jenis:f.jenis.value,nama,jumlah,tempo:f.tempo.value,catatan:f.catatan.value.trim()};
    if(edit&&jumlah<dibayar(edit)) return alert('Jumlah tidak boleh kurang dari yang sudah dibayar.');
    (edit?F.updateDoc(F.doc(col,edit.id),d):F.setDoc(F.doc(col),d)).catch(gagal);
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
