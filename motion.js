/* NEXUS CORE · transições. Não altera dados nem estrutura; só anima o que render() já desenha. */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  let tela = null, claro = null;
  const entra = (el, i) => el.animate([{ opacity: 0, translate: '0 48px', scale: .88, filter: 'blur(12px)' }, { opacity: 1, translate: '0 0', scale: 1, filter: 'blur(0)' }],
    { duration: 700, delay: Math.min(i, 10) * 75, easing: 'cubic-bezier(.16,1.2,.3,1)', fill: 'backwards' });
  const conta = () => document.querySelectorAll('#m .kpi-card *').forEach(e => {
    const fim = e.textContent.trim(); if (e.children.length || !/^[1-9]\d*$/.test(fim)) return;
    const t0 = performance.now(), passo = t => { const k = Math.min(1, (t - t0) / 900); e.textContent = Math.round(fim * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  });
  const ativo = () => document.querySelector('.nav-btn.on')?.getBoundingClientRect();

  const _render = render;
  render = () => {
    const antes = ativo(), fundo = getComputedStyle(document.body).backgroundColor, corAntes = getComputedStyle(document.documentElement).getPropertyValue('--bg');
    _render();
    if (calmo.matches) return;
    const temaClaro = document.body.classList.contains('claro');
    if (claro !== null && claro !== temaClaro) {
      const v = document.createElement('div'); v.className = 'nx-veu'; v.style.cssText = `inset:0;background:${temaClaro ? '#050811' : '#eef2f7'}`;
      document.body.append(v); v.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }).finished.then(() => v.remove());
    }
    claro = temaClaro;
    if (tela === V) return;               // atualizar a mesma tela não repete a animação
    tela = V;
    const m = document.getElementById('m');
    let i = 0;
    [...m.children].forEach(c => {
      const grade = c.matches('.kpi-grid, .salas-grid, .task-list, .cal-grid');
      if (grade) [...c.children].forEach(f => entra(f, i++)); else entra(c, i++);
    });
    conta();
    const depois = ativo();
    if (antes?.width && depois?.width) {
      const d = document.createElement('div'); d.className = 'nx-desliza';
      const q = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      d.style.borderRadius = getComputedStyle(document.querySelector('.nav-btn.on')).borderRadius;
      document.body.append(d);
      d.animate([{ ...q(antes), opacity: 1 }, { ...q(depois), opacity: 1, offset: .75 }, { ...q(depois), opacity: 0 }], { duration: 480, easing: ease }).finished.then(() => d.remove());
    }
  };

  addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn, .nav-btn, .sl, .sala-card');
    if (calmo.matches || !b || b.closest('dialog')) return;
    const r = b.getBoundingClientRect(), o = document.createElement('div'), i = document.createElement('i'), t = Math.hypot(r.width, r.height) * 2;
    o.className = 'nx-onda';
    o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b).borderRadius}`;
    i.style.cssText = `width:${t}px;height:${t}px;left:${e.clientX - r.left - t / 2}px;top:${e.clientY - r.top - t / 2}px`;
    o.append(i); document.body.append(o); setTimeout(() => o.remove(), 600);
  }, true);

  // luz que segue o mouse e inclinação 3D nos cartões
  const luz = '.kpi-card, .quadro, .sl, .sala-card, .task-row, .widget';
  let alvo = null;
  addEventListener('pointermove', e => {
    if (calmo.matches || e.pointerType !== 'mouse') return;
    const c = e.target.closest(luz), t = e.target.closest('.kpi-card, .sala-card, .sl');
    if (alvo && alvo !== t) alvo.style.transform = '';
    alvo = t;
    if (!c) return;
    const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    c.style.setProperty('--x', x + 'px'); c.style.setProperty('--y', y + 'px');
    if (t) t.style.transform = `perspective(600px) rotateX(${(0.5 - (e.clientY - t.getBoundingClientRect().top) / t.offsetHeight) * 10}deg) rotateY(${((e.clientX - t.getBoundingClientRect().left) / t.offsetWidth - 0.5) * 10}deg) translateY(-4px)`;
  }, { passive: true });

  render();
  if (!calmo.matches) {
    const a = document.createElement('div'); a.id = 'nx-abre'; a.setAttribute('aria-hidden', 'true');
    a.innerHTML = '<div>NEXUS CORE</div><i></i><small>TECHNO CONTROL SYSTEM</small>';
    document.documentElement.append(a);
    a.querySelector('i').animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: 900, easing: ease, fill: 'both' });
    a.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1400, fill: 'forwards' }).finished.then(() => a.remove());
  }
})();
