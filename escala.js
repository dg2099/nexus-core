/* Escala semanal: lê só a linha do Douglas na imagem da planilha. */
const NOME_ESCALA = 'Douglas Dorgival dos Santos';
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function recorte(img, x, y, w, h, novo) {
  const c = novo(w * 5 + 40, h * 5 + 40), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, x, y, w, h, 20, 20, w * 5, h * 5);
  const d = g.getImageData(20, 20, w * 5, h * 5), p = d.data, cor = [[], [], []];
  for (let i = 0; i < p.length; i += 64) cor.forEach((a, k) => a.push(p[i + k]));
  const [r, gg, b] = cor.map(a => a.sort((m, n) => m - n)[a.length >> 1]); // cor de fundo da célula
  const escuro = r + gg + b < 300;
  for (let i = 0; i < p.length; i += 4) { let v = .3 * p[i] + .6 * p[i + 1] + .1 * p[i + 2]; if (escuro) v = 255 - v; p[i] = p[i + 1] = p[i + 2] = v; }
  g.putImageData(d, 20, 20);
  return { c, r, g: gg, b };
}

// img: imagem ou canvas; ler(canvas, psm): devolve { text, words }
async function lerEscala(img, ler, novo, ano) {
  const E = 3, big = novo(img.width * E, img.height * E);
  big.getContext('2d').drawImage(img, 0, 0, big.width, big.height);
  const words = (await ler(big, '11')).words.map(w => ({ t: w.text.toUpperCase(), x: (w.bbox.x0 + w.bbox.x1) / 2 / E, y: (w.bbox.y0 + w.bbox.y1) / 2 / E }));
  const nome = words.find(w => w.t.includes('DOUGLAS'));
  if (!nome) throw new Error('não encontrei o nome Douglas na imagem');
  const ent = words.filter(w => w.t.startsWith('ENTRADA')).sort((a, b) => a.x - b.x);
  const sai = words.filter(w => /^SA[IÍ]DA/.test(w.t)).sort((a, b) => a.x - b.x);
  const dias = [];
  const y = nome.y + 1, alt = 20;
  for (const e of ent) {
    const s = sai.find(w => w.x > e.x);
    if (!s) continue;
    const passo = (s.x - e.x) / 3, larg = passo - 8;
    // data: procura a faixa azul acima do título "Entrada"
    let iso = '';
    for (let dy = 36; dy <= 60 && !iso; dy += 6) {
      const cx = e.x + passo * 2;
      const t = (await ler(recorte(img, cx - 40, e.y - dy - 9, 80, 18, novo).c, '7')).text.toLowerCase();
      const m = t.match(/(\d{1,2})\s*[-–—.]\s*([a-z]{3})/);
      if (m && MESES.includes(m[2])) iso = `${ano(MESES.indexOf(m[2]))}-${String(MESES.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    }
    const cels = [];
    let status = 'Trabalho';
    for (let k = 0; k < 4; k++) {
      const q = recorte(img, e.x + passo * k - larg / 2, y - alt / 2, larg, alt, novo);
      if (q.b > q.r + 40 && q.r < 80) status = 'Folga';
      else if (q.r > 200 && q.g > 150 && q.b < 90) status = 'Licença';
      else if (q.b > 200 && q.r < 160) status = 'Folga concedida';
      if (status !== 'Trabalho') break;
      const m = (await ler(q.c, '7')).text.match(/(\d{1,2})\s*[:.]?\s*(\d{2})/);
      cels.push(m ? m[1].padStart(2, '0') + ':' + m[2] : '');
    }
    const [entrada = '', ini = '', fim = '', saida = ''] = cels;
    dias.push({ data: iso, status, entrada, ini, fim, saida });
  }
  if (!dias.length) throw new Error('não encontrei as colunas de Entrada e Saída');
  if (dias.length === 7) {
    const soma = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
    const votos = {};
    dias.forEach((d, i) => { if (d.data) { const b = soma(d.data, -i); votos[b] = (votos[b] || 0) + 1; } });
    const [melhor] = Object.entries(votos).sort((a, b) => b[1] - a[1]);
    if (melhor && melhor[1] >= 3) dias.forEach((d, i) => d.data = soma(melhor[0], i));
  }
  return dias;
}

if (typeof module !== 'undefined') module.exports = lerEscala;
else {
  let lendo = '';
  let base = ''; // primeiro dia exibido; vazio = semana atual
  const novo = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
  // o ano que deixa o mês mais perto de hoje (vale para a virada dez/jan)
  const ano = m => { const h = new Date(), d = m - h.getMonth(); return h.getFullYear() + (d > 6 ? -1 : d < -6 ? 1 : 0); };
  window.telaEscala = () => {
    const todos = of('esc').sort((a, b) => a.data.localeCompare(b.data));
    // semana de domingo a sábado
    const ini = new Date((base || hj()) + 'T12:00'); if (!base) ini.setDate(ini.getDate() - ini.getDay());
    const semana = [...Array(7)].map((_, i) => { const d = new Date(ini); d.setDate(d.getDate() + i); return d.toLocaleDateString('en-CA'); });
    return `<div class="page-head"><h2>Escala semanal <small>v27</small></h2><label class="btn p">Nova Escala da Semana<input type="file" id="escfile" accept="image/*" multiple hidden></label></div>
      <h3 class="esc-nome">${NOME_ESCALA}</h3><p role="status">${lendo}</p>
      <div class="bar"><button class="btn sm" data-sem="-7">◀ Semana anterior</button><button class="btn sm" data-sem="0">Semana atual</button><button class="btn sm" data-sem="7">Próxima semana ▶</button></div>
      <div class="esc-grid">${semana.map(d => { const x = todos.find(y => y.data === d); return `<button class="quadro esc-dia ${x && x.status !== 'Trabalho' ? 'folga' : ''} ${d === hj() ? 'hoje' : ''}" data-esc="${d}"><small>${new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long' })} ${br(d).slice(0, 5)}</small>${!x ? '<b>—</b>' : x.status !== 'Trabalho' ? `<b>${x.status}</b>` : `<b>${x.entrada || '??'} – ${x.saida || '??'}</b><span>Intervalo ${x.ini || '??'} – ${x.fim || '??'}</span>`}</button>`; }).join('')}</div>
      <p style="color:var(--mu)">Confira os horários com a planilha. Toque em um dia para corrigir.</p>`;
  };
  document.addEventListener('change', async ev => {
    if (ev.target.id !== 'escfile' || !ev.target.files.length) return;
    const arqs = [...ev.target.files];
    const aviso2 = t => { lendo = t; render(); };
    let w;
    try {
      aviso2('Lendo a escala, aguarde…');
      if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = () => no(new Error('sem internet para carregar o leitor')); document.head.append(s); });
      w = await Tesseract.createWorker('por');
      const ler = async (c, psm) => { await w.setParameters({ tessedit_pageseg_mode: psm }); return (await w.recognize(c)).data; };
      const lidas = [];
      for (const f of arqs) {
        const img = await createImageBitmap(f);
        for (const d of await lerEscala(img, ler, novo, ano)) if (d.data) { await put({ id: 'esc-' + d.data, t: 'esc', ...d }); lidas.push(d.data); }
      }
      lidas.sort(); if (lidas.length) base = lidas[0]; // mostra a semana enviada
      aviso2(lidas.length ? `${lidas.length} dia(s) lidos: ${br(lidas[0])} a ${br(lidas[lidas.length - 1])}.` : 'Não consegui ler as datas. Envie um print mais nítido.');
    } catch (e) { aviso2('Não foi possível ler: ' + e.message); }
    finally { w?.terminate(); }
  });
  document.addEventListener('click', ev => {
    const s = ev.target.closest('[data-sem]');
    if (s) {
      const p = +s.dataset.sem, d = new Date((base || hj()) + 'T12:00');
      if (!base) d.setDate(d.getDate() - d.getDay());
      d.setDate(d.getDate() + p); base = p ? d.toLocaleDateString('en-CA') : ''; lendo = ''; render(); return;
    }
    const b = ev.target.closest('[data-esc]'); if (!b) return;
    const d = b.dataset.esc, x = get('esc-' + d) || {};
    modal(`<h3>Escala · ${br(d)}</h3><label>Situação${sel('status', ['Trabalho', 'Folga', 'Folga concedida', 'Licença'], x.status)}</label>${inp('Entrada', 'entrada', x.entrada || '', 'time')}${inp('Início do intervalo', 'ini', x.ini || '', 'time')}${inp('Fim do intervalo', 'fim', x.fim || '', 'time')}${inp('Saída', 'saida', x.saida || '', 'time')}`, f => put({ id: 'esc-' + d, t: 'esc', data: d, ...f }));
  });
}
