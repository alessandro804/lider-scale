// As paginas publicas da ajuda: a tela que anda (tocador.js) e a busca da capa.
// O texto todo ja vem no HTML: sem este arquivo a pagina continua lendo bem.
'use strict';
(function () {
  const lingua = document.body.dataset.lingua;
  const um = (s) => document.querySelector(s);
  const topo = document.getElementById('topo');
  const desceu = () => topo.classList.toggle('desceu', window.scrollY > 8);
  window.addEventListener('scroll', desceu, { passive: true }); desceu();

  // quem vai criar a conta encontra o sistema na lingua em que estava lendo
  document.addEventListener('click', function (e) {
    const a = e.target.closest('a[href]');
    if (!a) return;
    try {
      if (a.dataset.lingua) localStorage.setItem('liderscale_lingua_v2', a.dataset.lingua);
      else if (a.pathname.startsWith('/app/') && !localStorage.getItem('scale_idioma')) localStorage.setItem('scale_idioma', lingua);
    } catch (x) { /* navegador que nao guarda: segue na lingua dele */ }
  }, true);

  // ── o guia ──
  const palco = um('.aj-palco');
  if (palco && window.Tocador) {
    const lista = um('.aj-passos');
    window.Tocador.montar(palco, {
      lingua: lingua, so: palco.dataset.so, lista: lista, teclado: true,
      passos: Array.from(lista.querySelectorAll('.aj-passo')).map((b) => ({ cena: b.dataset.cena, alvo: b.dataset.alvo, titulo: b.querySelector('strong').textContent, html: b.querySelector('.tx').innerHTML })),
      aoTrocar: (q) => um('.aj-duas').classList.toggle('cel', q === 'cel'),
    });
  }

  // ── a busca ──
  const caixa = um('.aj-busca'); const achados = um('.aj-achados');
  if (!caixa || !window.AjudaBusca) return;
  caixa.hidden = false;
  const campo = caixa.querySelector('input'); const tudo = um('.aj-tudo');
  let guias = null; let pedido = null;
  const buscarGuias = () => { pedido = pedido || fetch('guias.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((g) => { guias = g; mostrar(); }).catch(() => { pedido = null; }); };
  const nova = (tag, texto, classe) => Object.assign(document.createElement(tag), { textContent: texto, className: classe || '' });
  function mostrar() {
    const termo = campo.value.trim(); const vazio = termo.length < 2 || !guias;
    tudo.hidden = !vazio; achados.textContent = '';
    if (vazio) return;
    const r = window.AjudaBusca.procurar(termo, guias);
    achados.append(nova('h2', r.length ? achados.dataset.achou.replace('{{x}}', termo) : achados.dataset.nada));
    if (!r.length) achados.append(nova('p', achados.dataset.nadaSub));
    r.forEach(function (x) { const a = nova('a', '', 'aj-achado'); a.href = x.guia.u; a.append(nova('b', x.guia.t), nova('span', x.guia.r)); achados.append(a); });
  }
  campo.addEventListener('focus', buscarGuias);
  campo.addEventListener('input', function () { buscarGuias(); mostrar(); });
}());
