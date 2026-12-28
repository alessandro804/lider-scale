// ═══════════════════════════════════════════════════════════════════════════
// CAMADAS · a casca comum de todo modal, e a chegada de cada tela
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ NENHUMA TELA PRECISA SABER DISTO. Cada uma continua abrindo o modal
//   com `classList.add('aberta')` e fechando com `remove('aberta')`. Este
//   arquivo observa a classe e poe em volta o que todo modal tem de ter: o
//   botao de fechar, o Escape, o voltar do celular, o foco preso dentro, a
//   saida animada e a pergunta antes de perder o que foi digitado. Escrito em
//   cada tela, seriam vinte copias, e a vigesima primeira nasceria sem.
//
// ★★★★ QUEM FECHA E SEMPRE A TELA. Varias fazem coisa importante ao fechar:
//   param de perguntar pelo QR, limpam o motivo, redesenham a lista. Por isso
//   todo caminho daqui vira um toque no fundo do modal, que toda tela ja trata.
//
// O `menu.js` carrega este arquivo, entao toda tela do painel ja nasce com ele.
'use strict';
(function () {
  if (window.Camadas || typeof MutationObserver !== 'function') return;

  const semMovimento = function () {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  const txt = function (k) { return typeof window.t === 'function' ? window.t(k) : ''; };
  /* fechar: o xis · atencao: o triangulo de aviso */
  const ICO_FECHAR = '<path d="M18 6L6 18"></path><path d="M6 6l12 12"></path>';
  const ICO_ATENCAO = '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>';
  const svg = function (dentro, tam) {
    return '<svg class="ico" width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + dentro + '</svg>';
  };

  let abertas = [];              // as gavetas abertas, da mais funda para a de cima
  const mexidos = new Map();     // campo que a pessoa tocou, com o valor de antes
  const deQuem = new WeakMap();  // o que tinha o foco quando a gaveta abriu
  let pergunta = null;
  let liberado = false;          // verdadeiro enquanto o fechamento e nosso
  let desceuEm = null;

  const aDeCima = function () {
    abertas = abertas.filter(function (g) { return g.isConnected && g.classList.contains('aberta'); });
    return abertas[abertas.length - 1] || null;
  };

  // ── o que foi digitado e ainda nao foi salvo ─────────────────────────────
  // ★★★★ COMPARA COM O VALOR DE ANTES, e so conta campo que ainda esta na
  //   tela: quem escreveu e apagou nao mudou nada, e modal que redesenhou o
  //   formulario depois de salvar ja nao tem o campo antigo.
  const valorDe = function (c) { return /^(checkbox|radio)$/.test(c.type) ? String(c.checked) : c.value; };
  const ehCampo = function (c) {
    return !!c && /^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName) && !/^(search|button|submit|file)$/.test(c.type) &&
      !c.readOnly && !c.hasAttribute('data-sem-pergunta');
  };
  const guardar = function (ev) {
    const c = ev.target;
    if (ev.isTrusted && ehCampo(c) && !mexidos.has(c) && c.closest('.gaveta')) mexidos.set(c, valorDe(c));
  };
  document.addEventListener('focusin', guardar, true);
  document.addEventListener('pointerdown', guardar, true);
  const temMudanca = function (g) {
    let sim = false;
    mexidos.forEach(function (antes, c) {
      if (!c.isConnected) mexidos.delete(c);
      else if (g.contains(c) && valorDe(c) !== antes) sim = true;
    });
    return sim;
  };
  const esquecer = function (g) {
    mexidos.forEach(function (_, c) { if (!c.isConnected || g.contains(c)) mexidos.delete(c); });
  };

  // ── fechar, sempre pela mesma porta ──────────────────────────────────────
  function fechar(g) {
    esquecer(g);
    liberado = true;
    try { g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } finally { liberado = false; }
    if (g.isConnected && g.classList.contains('aberta')) g.classList.remove('aberta');
  }
  function pedirFechar(g) {
    if (!g || pergunta) return;
    if (temMudanca(g)) perguntar(g); else fechar(g);
  }

  function perguntar(g) {
    const voltarPara = document.activeElement;
    pergunta = document.createElement('div');
    pergunta.className = 'camada-pergunta';
    pergunta.setAttribute('role', 'alertdialog');
    pergunta.setAttribute('aria-modal', 'true');
    pergunta.setAttribute('aria-labelledby', 'camTitulo');
    pergunta.innerHTML = '<div>' + svg(ICO_ATENCAO, 30) +
      '<h3 id="camTitulo"></h3><p></p><div class="botoes">' +
      '<button type="button" class="btn btn-secundario" data-descartar></button>' +
      '<button type="button" class="btn btn-principal" data-continuar></button></div></div>';
    pergunta.querySelector('h3').textContent = txt('cam.titulo');
    pergunta.querySelector('p').textContent = txt('cam.texto');
    const nao = pergunta.querySelector('[data-continuar]');
    const sim = pergunta.querySelector('[data-descartar]');
    nao.textContent = txt('cam.continuar');
    sim.textContent = txt('cam.descartar');
    nao.addEventListener('click', function () {
      sairDaPergunta();
      if (voltarPara && voltarPara.isConnected && voltarPara.focus) voltarPara.focus();
    });
    sim.addEventListener('click', function () { sairDaPergunta(); fechar(g); });
    pergunta.addEventListener('click', function (ev) { if (ev.target === pergunta) nao.click(); });
    document.body.appendChild(pergunta);
    nao.focus();
  }
  function sairDaPergunta() { if (pergunta) { pergunta.remove(); pergunta = null; } }

  // ── a casca ──────────────────────────────────────────────────────────────
  function vestir(g) {
    const folha = g.querySelector('.gaveta-folha');
    if (!folha || folha.querySelector('.camada-topo')) return folha;
    const topo = document.createElement('div');
    topo.className = 'camada-topo';
    topo.innerHTML = '<button type="button" class="camada-fechar">' + svg(ICO_FECHAR, 18) + '</button>';
    const x = topo.firstChild;
    x.setAttribute('aria-label', txt('cam.fechar'));
    x.addEventListener('click', function (ev) { ev.stopPropagation(); pedirFechar(g); });
    const alca = document.createElement('div');
    alca.className = 'camada-alca';
    alca.setAttribute('aria-hidden', 'true');
    puxar(alca, folha, g);
    folha.insertBefore(topo, folha.firstChild);
    folha.insertBefore(alca, topo);
    folha.setAttribute('tabindex', '-1');
    g.setAttribute('role', 'dialog');
    g.setAttribute('aria-modal', 'true');
    const titulo = folha.querySelector('h2');
    if (titulo && !g.hasAttribute('aria-labelledby')) {
      if (!titulo.id) titulo.id = (g.id || 'gaveta') + 'TituloCamada';
      g.setAttribute('aria-labelledby', titulo.id);
    }
    return folha;
  }

  /* puxar a alca para baixo fecha, no celular */
  function puxar(alca, folha, g) {
    let y0 = null;
    let d = 0;
    alca.addEventListener('pointerdown', function (ev) { y0 = ev.clientY; d = 0; alca.setPointerCapture(ev.pointerId); });
    alca.addEventListener('pointermove', function (ev) {
      if (y0 === null) return;
      d = Math.max(0, ev.clientY - y0);
      folha.style.transform = 'translateY(' + d + 'px)';
    });
    const soltar = function () {
      if (y0 === null) return;
      y0 = null;
      folha.style.transform = '';
      if (d > 90) pedirFechar(g);
    };
    alca.addEventListener('pointerup', soltar);
    alca.addEventListener('pointercancel', function () { d = 0; soltar(); });
  }

  function abriu(g) {
    abertas = abertas.filter(function (x) { return x !== g; });
    abertas.push(g);
    g.classList.remove('saindo');
    esquecer(g);
    deQuem.set(g, document.activeElement);
    const folha = vestir(g);
    /* ★★★★ COMECA DO COMECO: no celular a folha entra subindo, e o foco que a
       tela poe no primeiro campo fazia o navegador rolar atras dele no meio
       da subida. O modal de plano abria ja no fim do formulario. */
    g.scrollTop = 0;
    travarFundo();
    marcarHistorico();
    let mexeu = false;
    ['wheel', 'touchmove', 'keydown'].forEach(function (e) { g.addEventListener(e, function () { mexeu = true; }, { once: true, passive: true }); });
    /* ★★★ sem roubar o foco de quem ja escolheu um campo: varias telas poem o
       cursor no lugar certo ao abrir. */
    setTimeout(function () {
      if (g.classList.contains('aberta') && !mexeu) g.scrollTop = 0;
      if (folha && g.classList.contains('aberta') && !g.contains(document.activeElement) && !pergunta) {
        folha.focus({ preventScroll: true });
      }
    }, 90);
  }
  function fechou(g) {
    abertas = abertas.filter(function (x) { return x !== g; });
    esquecer(g);
    travarFundo();
    const antes = deQuem.get(g);
    if (antes && antes.isConnected && antes !== document.body && antes.focus && !aDeCima()) antes.focus({ preventScroll: true });
    if (!g.isConnected || semMovimento()) return;
    g.classList.add('saindo');
    setTimeout(function () { g.classList.remove('saindo'); }, 210);
  }
  function travarFundo() {
    const tem = !!aDeCima();
    const raiz = document.documentElement;
    const barra = window.innerWidth - raiz.clientWidth;
    if (tem && raiz.style.overflow !== 'hidden') {
      raiz.style.overflow = 'hidden';
      if (barra > 0) document.body.style.paddingRight = barra + 'px';
    } else if (!tem) {
      raiz.style.overflow = '';
      document.body.style.paddingRight = '';
    }
  }

  // ── o voltar do celular fecha o modal, e nao a tela ──────────────────────
  // ★★★★★ NUNCA CHAMA `history.back()` AO FECHAR PELO BOTAO: varias telas
  //   fecham o modal e navegam em seguida, e o voltar cancelaria a navegacao.
  //   A marca fica no historico ja gasta, e o proximo voltar passa por ela.
  let naMarca = false;
  try { naMarca = !!(history.state && history.state.camada === 1); } catch (e) { /* sem historico, sem recurso */ }
  function marcarHistorico() {
    if (naMarca) return;
    try {
      history.replaceState(Object.assign({}, history.state, { camada: 0 }), '');
      history.pushState({ camada: 1 }, '');
      naMarca = true;
    } catch (e) { /* idem */ }
  }
  window.addEventListener('popstate', function (ev) {
    const estado = ev.state && ev.state.camada;
    if (estado === 1) { naMarca = true; return; }
    if (!naMarca || estado !== 0) return;
    naMarca = false;
    if (pergunta) { sairDaPergunta(); marcarHistorico(); return; }
    const g = aDeCima();
    if (!g) { history.back(); return; }
    pedirFechar(g);
    if (aDeCima()) marcarHistorico();
  });

  // ── teclado e toque no fundo ─────────────────────────────────────────────
  window.addEventListener('keydown', function (ev) {
    const g = aDeCima();
    if (!g && !pergunta) return;
    if (document.querySelector('[data-presa]')) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (pergunta) pergunta.querySelector('[data-continuar]').click(); else pedirFechar(g);
      return;
    }
    if (ev.key !== 'Tab') return;
    const caixa = pergunta || g.querySelector('.gaveta-folha');
    if (!caixa) return;
    const alvos = Array.prototype.filter.call(
      caixa.querySelectorAll('a[href], button, input, select, textarea, [tabindex="0"]'),
      function (e) { return !e.disabled && e.offsetParent !== null; });
    if (!alvos.length) return;
    const primeiro = alvos[0];
    const ultimo = alvos[alvos.length - 1];
    const aqui = document.activeElement;
    if (!caixa.contains(aqui) || (ev.shiftKey && (aqui === primeiro || aqui === caixa))) {
      ev.preventDefault(); (ev.shiftKey ? ultimo : primeiro).focus();
    } else if (!ev.shiftKey && aqui === ultimo) { ev.preventDefault(); primeiro.focus(); }
  }, true);

  window.addEventListener('pointerdown', function (ev) { desceuEm = ev.target; }, true);
  window.addEventListener('click', function (ev) {
    if (liberado || !ev.isTrusted) return;
    const g = ev.target;
    if (!g.classList || !g.classList.contains('gaveta') || !g.classList.contains('aberta')) return;
    /* ★★★★ quem seleciona um texto arrastando e solta fora da folha nao quis
       fechar: o toque so vale se comecou e terminou no fundo. */
    if (desceuEm && desceuEm !== g) { ev.stopImmediatePropagation(); return; }
    if (temMudanca(g)) { ev.stopImmediatePropagation(); perguntar(g); }
  }, true);

  // ── quem abre e quem fecha ───────────────────────────────────────────────
  const estavaAberta = new WeakSet();
  function olhar(g) {
    const aberta = g.isConnected && g.classList.contains('aberta');
    if (aberta && !estavaAberta.has(g)) { estavaAberta.add(g); abriu(g); }
    else if (!aberta && estavaAberta.has(g)) { estavaAberta.delete(g); fechou(g); }
  }
  new MutationObserver(function (lista) {
    if (!window.document) return;   // a tela ja foi embora, nao ha o que vestir
    lista.forEach(function (m) {
      if (m.type === 'attributes') {
        if (m.target.classList.contains('gaveta')) olhar(m.target);
        return;
      }
      [m.addedNodes, m.removedNodes].forEach(function (nos) {
        nos.forEach(function (n) { if (n.classList && n.classList.contains('gaveta')) olhar(n); });
      });
    });
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
  document.querySelectorAll('.gaveta').forEach(olhar);

  // ═════════════════════════════════════════════════════════════════════════
  // A TELA CHEGA
  // ═════════════════════════════════════════════════════════════════════════
  // ★★★★ ESPERA O CONTEUDO, E NAO O RELOGIO: a classe fica enquanto a tela
  //   mostra esqueleto e sai pouco depois de o dado chegar. O teto existe para
  //   ela sair de qualquer jeito.
  (function () {
    const area = document.querySelector('main.area');
    if (!area || semMovimento()) return;
    const corpo = document.body;
    corpo.classList.add('chegando');
    let marcado = false;
    const sair = function () { corpo.classList.remove('chegando'); olho.disconnect(); };
    const ver = function () {
      if (marcado || area.querySelector('.esqueleto') || !area.textContent.trim()) return;
      marcado = true;
      setTimeout(sair, 1300);
    };
    const olho = new MutationObserver(ver);
    olho.observe(area, { childList: true, subtree: true });
    ver();
    setTimeout(sair, 8000);
  }());

  // ── a altura do topo, para quem gruda embaixo dele ───────────────────────
  (function () {
    const topo = document.querySelector('.topo');
    if (!topo) return;
    const medir = function () { document.documentElement.style.setProperty('--alto-topo', topo.offsetHeight + 'px'); };
    medir();
    window.addEventListener('resize', medir, { passive: true });
  }());

  // ── o titulo do topo espera a faixa sair ─────────────────────────────────
  (function () {
    const area = document.querySelector('main.area');
    const topo = document.querySelector('.topo');
    const h1 = topo && topo.querySelector('h1');
    if (!area || !h1) return;
    const ver = function () {
      if (!window.document) return;
      const h2 = area.querySelector('.faixa-painel h2');
      const a_vista = !!h2 && h2.textContent.trim() === h1.textContent.trim() &&
        h2.getBoundingClientRect().bottom > topo.getBoundingClientRect().bottom;
      if (a_vista !== document.body.classList.contains('titulo-na-faixa')) document.body.classList.toggle('titulo-na-faixa', a_vista);
    };
    new MutationObserver(ver).observe(area, { childList: true, subtree: true });
    window.addEventListener('scroll', ver, { passive: true, capture: true });
    ver();
  }());

  // `esquecer`: a tela salvou e ficou aberta, entao nao ha mais o que perder
  window.Camadas = { fechar: pedirFechar, esquecer: esquecer };
}());
