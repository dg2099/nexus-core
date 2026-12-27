/* Login e permissões. É uma trava de tela: quem protege os dados na nuvem são as regras do Firebase. */
(() => {
  const ADM = { usuario: 'dg2099', hash: 'bf4f8c28ea97b07d973340ff3bf8c80c6e8256cb02bc4eae5fe918d075fdc473' };
  let sessao = null; try { sessao = JSON.parse(ler('nx-sessao')); } catch (_) {}
  const adm = () => !!sessao?.adm;
  const negar = () => { tocar('erro'); aviso('Finalizado ou restrito: somente o administrador pode alterar.'); };
  async function hash(u, s) {
    const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(s), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('nexus-core:' + u), iterations: 200000 }, k, 256);
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const entrar = (nome, admin) => { sessao = { nome, adm: admin }; gravar('nx-sessao', JSON.stringify(sessao)); document.getElementById('login')?.remove(); document.body.classList.remove('trancado'); render(); };

  function telaLogin() {
    document.body.classList.add('trancado');
    const d = document.createElement('div'); d.id = 'login';
    d.innerHTML = `<div class="quadro"><h2>NEXUS CORE</h2><p>Controle Técnico</p>
      <form id="f-usuario"><label>Usuário<input name="u" autocomplete="username" required></label><label>Senha<input name="s" type="password" autocomplete="current-password" required></label><button class="btn p">Entrar</button></form>
      <p class="ou">ou entre com e-mail</p>
      <form id="f-email"><label>E-mail<input name="u" type="email" required></label><label>Senha do e-mail no app<input name="s" type="password" required></label><button class="btn">Entrar com e-mail</button></form>
      <p id="erro" role="alert"></p></div>`;
    document.documentElement.append(d);
    const erro = t => d.querySelector('#erro').textContent = t;
    d.querySelector('#f-usuario').onsubmit = async ev => {
      ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)), u = f.u.trim().toLowerCase();
      if (u === ADM.usuario && await hash(u, f.s) === ADM.hash) entrar(u, true); else erro('Usuário ou senha incorretos.');
    };
    d.querySelector('#f-email').onsubmit = async ev => {
      ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); erro('Entrando…');
      try { await window.nuvem.entrarEmail(f.u.trim(), f.s); entrar(f.u.trim(), false); }
      catch (e) { erro('Não foi possível entrar (' + (e.code || e.message) + ').'); }
    };
  }

  const _edit = edit; edit = o => o.id && fim(o) && !adm() ? negar() : _edit(o);
  const _insp = inspec; inspec = (s, data) => get('insp-' + (data || hj()) + s) && !adm() ? negar() : _insp(s, data);

  addEventListener('click', ev => {
    const el = ev.target.closest('button'); if (!el) return;
    const d = el.dataset, parar = () => { ev.stopImmediatePropagation(); ev.preventDefault(); };
    if ('sair' in d) { parar(); if (!confirm('Sair do app?')) return; try { localStorage.removeItem('nx-sessao'); } catch (_) {} window.nuvem?.sair(); location.reload(); return; }
    if (d.pe && adm()) { parar(); const x = get(d.pe); modal('<h3>Editar item do checklist</h3>' + inp('Descrição', 'texto', x.texto, 'text', 'required') + '<label>Tipo' + sel('tipo', ['Afazer', 'Problema'], x.tipo) + '</label><label>Local' + sel('sala', ['Geral', ...SALAS], x.sala || 'Geral') + '</label>' + inp('Prazo', 'prazo', x.prazo || '', 'date') + inp('Lembrete', 'hora', x.hora || '', 'time') + '<label>Repetição' + sel('rep', ['Não repete', 'Diária', 'Semanal', 'Mensal'], x.rep || 'Não repete') + '</label>', f => put({ ...x, ...f, sala: f.sala === 'Geral' ? '' : f.sala })); return; }
    if (d.adexp && adm()) { parar(); const x = get(d.adexp); modal('<h3>Corrigir expediente</h3>' + inp('Entrada', 'inicio', x.inicio, 'datetime-local', 'required') + inp('Saída', 'fim', x.fim || '', 'datetime-local') + area('Observações', 'obs', x.obs), f => put({ ...x, ...f })); return; }
    if ('adinsp' in d && adm()) { parar(); const data = $('#ad-data').value; if (data) inspec($('#ad-sala').value, data); return; }
    if (adm()) return;
    if (d.px || 'cap' in d || 'volta' in d || (d.pf && get(d.pf).status === 'Resolvido') || ('marca' in d && dia < hj())) { parar(); negar(); }
  }, true);
  addEventListener('change', ev => { if (ev.target.id === 'rs' && !adm()) { ev.stopImmediatePropagation(); ev.target.value = ''; negar(); } }, true);

  const _render = render; render = () => {
    _render();
    const rodape = document.querySelector('.nav-footer');
    if (rodape && !rodape.querySelector('[data-sair]')) rodape.insertAdjacentHTML('beforeend', `<button class="btn sm" data-sair>Sair (${adm() ? 'ADM' : 'usuário'})</button>`);
    if (!adm()) { document.querySelectorAll('[data-cap],[data-px],[data-volta]').forEach(e => e.hidden = true); const rs = $('#rs'); if (rs) rs.closest('label').hidden = true; return; }
    document.querySelectorAll('[data-pf]').forEach(b => b.insertAdjacentHTML('afterend', `<button class="btn sm" data-pe="${b.dataset.pf}">Editar</button>`));
    if (V === 'dados') $('#m').insertAdjacentHTML('beforeend', `<section class="quadro"><h3 class="titulo">Área do administrador</h3>
      <p>Corrigir inspeção de qualquer dia</p><div class="bar"><input type="date" id="ad-data" value="${hj()}"><select id="ad-sala">${SALAS.map(s => `<option>${s}</option>`).join('')}</select><button class="btn" data-adinsp>Abrir inspeção</button></div>
      <p>Corrigir expediente</p>${of('exp').sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 15).map(x => `<div class="pitem"><span>${br(x.inicio)} ${x.inicio.slice(11)} até ${x.fim ? x.fim.slice(11) : 'em aberto'}</span><button class="btn sm" data-adexp="${x.id}">Editar</button></div>`).join('') || '<p>Nenhum expediente.</p>'}</section>`);
  };

  if (!sessao) telaLogin();
  if (document.querySelector('.nav-footer')) render();
})();
