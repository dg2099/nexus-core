/* Sincronização: o banco local continua valendo; o Firebase espelha os registros entre os aparelhos. */
(() => {
  const config = { apiKey: 'AIzaSyCq2YmUqFAdYDfHxhOKhWCbqTYsuE1hwiU', authDomain: 'nexus-core-ad2ee.firebaseapp.com', projectId: 'nexus-core-ad2ee', storageBucket: 'nexus-core-ad2ee.firebasestorage.app', messagingSenderId: '982660195428', appId: '1:982660195428:web:5a8786618ba8ecf5d5eb71' };
  let col = null, parar = null, estado = 'Sincronizar', fila = Promise.resolve(), carregando = null;
  const pintar = t => { estado = t; const b = document.querySelector('[data-nuvem]'); if (b) b.textContent = t; };
  const falha = e => { pintar('⚠ Sem sincronia'); aviso('Sincronização falhou: ' + (e.code || e.message)); };
  const enviar = o => col && col.doc(encodeURIComponent(o.id)).set({ j: JSON.stringify(o), up: o.up || 0 }).then(() => pintar('☁ Sincronizado')).catch(falha);

  async function juntar(snap, nuvem) {
    const locais = new Map((await new Promise((ok, no) => { const r = db.transaction('r').objectStore('r').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })).map(x => [x.id, x]));
    const novos = [];
    snap.docChanges().forEach(c => {
      if (c.type === 'removed') return;
      const o = JSON.parse(c.doc.data().j), l = locais.get(o.id);
      nuvem.set(o.id, o.up || 0);
      if (!l || ((o.up || 0) >= (l.up || 0) && JSON.stringify(o) !== JSON.stringify(l))) { novos.push(o); locais.set(o.id, o); }
    });
    if (novos.length) { await tx(s => novos.forEach(o => s.put(o))); await load(); }
    if (snap.metadata.fromCache) return;
    locais.forEach(l => { if (!nuvem.has(l.id) || (l.up || 0) > nuvem.get(l.id)) { nuvem.set(l.id, l.up || 0); enviar(l); } });
    if (!snap.metadata.hasPendingWrites) pintar('☁ Sincronizado');
  }

  function sdk() {
    if (window.firebase?.firestore) return Promise.resolve();
    return carregando = carregando || ['app', 'auth', 'firestore'].reduce((p, n) => p.then(() => new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = `https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}-compat.js`;
      s.onload = ok; s.onerror = () => { s.remove(); no(new Error('sem internet')); }; document.head.append(s);
    })), Promise.resolve()).catch(e => { carregando = null; throw e; });
  }

  let pronto = false;
  async function iniciar() {
    await sdk();
    if (pronto) return; pronto = true;
    firebase.initializeApp(config);
    firebase.auth().onAuthStateChanged(u => {
      parar?.(); parar = col = null;
      if (!u) return pintar('Sincronizar');
      col = firebase.firestore().collection('users').doc(u.uid).collection('registros');
      pintar('☁ Conectando…');
      const nuvem = new Map();
      parar = col.onSnapshot({ includeMetadataChanges: true }, s => { fila = fila.then(() => juntar(s, nuvem)).catch(falha); }, falha);
    });
  }

  window.nuvem = {
    status: () => estado,
    async entrarEmail(email, senha) { await iniciar(); await firebase.auth().signInWithEmailAndPassword(email, senha); },
    sair() { window.firebase?.apps?.length && firebase.auth().signOut(); },
    enviar,
    clique() {
      if (!pronto) { iniciar().then(() => aviso('Pronto. Toque em Sincronizar de novo.')).catch(falha); return; }
      const a = firebase.auth();
      if (a.currentUser) { if (confirm('Parar de sincronizar neste aparelho?')) a.signOut(); return; }
      a.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(falha);
    }
  };
  const tentar = () => iniciar().catch(() => pintar('Sincronizar'));
  addEventListener('online', tentar);
  tentar();
})();
