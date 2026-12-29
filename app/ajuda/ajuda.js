// ═══════════════════════════════════════════════════════════════════════════
// A AJUDA · a capa, a busca, o guia e a tela que anda sozinha
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★ NAO TEM TEXTO NEM GUIA ESCRITO AQUI. A lista mora em guias.js, o texto
//   em textos-<lingua>.js e o lugar de cada marca em fotos-<lingua>.js, que o
//   script das fotos gera. So a lingua de quem le e carregada.
//
// O endereco diz o que mostrar:
//   ?guia=<id>    um guia          ?pedidos=1   os pedidos ao suporte
//   ?tela=<id>    o guia de uma tela do menu (o botao "Guia desta tela")
'use strict';
const Guias = (function () {
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TODOS = window.AJUDA_GUIAS;
  /* os icones: foguete, alvo, documento, calendario, engrenagem, e os da tela */
  const ICO = {
    comecar: '<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.100-.1-2.900a2.200 2.200 0 0 0-2.900-.1z"></path><path d="M12 15l-3-3a22 22 0 0 1 2-4A12.900 12.900 0 0 1 22 2c0 2.700-.8 7.500-6 11a22.400 22.400 0 0 1-4 2z"></path>',
    prospectar: '<circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4.500"></circle><path d="M12 12l6.500-5"></path>',
    vender: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path><path d="M8 14l3 3 5-5"></path>',
    atender: '<rect x="3" y="4" width="18" height="18" rx="2"></rect><path d="M16 2v4"></path><path d="M8 2v4"></path><path d="M3 10h18"></path>',
    administrar: '<path d="M4 21v-7"></path><path d="M4 10V3"></path><path d="M12 21v-9"></path><path d="M12 8V3"></path><path d="M20 21v-5"></path><path d="M20 12V3"></path><path d="M1 14h6"></path><path d="M9 8h6"></path><path d="M17 16h6"></path>',
    lupa: '<circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.300-4.300"></path>',
    seta: '<path d="M9 18l6-6-6-6"></path>', desce: '<path d="M6 9l6 6 6-6"></path>',
    elo: '<path d="M10 13a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7l-1.700 1.700"></path><path d="M14 11a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7l1.700-1.700"></path>',
    dica: '<path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.700c.600.500 1 1.300 1 2.300h6c0-1 .400-1.800 1-2.300A7 7 0 0 0 12 2z"></path>',
    atencao: '<path d="M10.300 3.900L1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z"></path><path d="M12 9v4"></path><path d="M12 17h.010"></path>',
  };
  const ico = (n, t) => '<svg width="' + (t || 18) + '" height="' + (t || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>';

  let X = null;            // os textos da lingua
  let ligado = {};         // o que a tela de pedidos empresta
  let respostas = 0;       // pedidos com resposta esperando leitura
  let filme = null;        // a tela que anda (assets/tocador.js)
  let aberto = null;       // o guia que esta na tela
  let aparelho = null;     // 'pc' ou 'cel', quando a pessoa escolheu

  const ui = (k, d) => String(X.ui[k] || '').replace(/\{\{(\w+)\}\}/g, (m, n) => (d && d[n] != null ? d[n] : m));
  // [[chave]] e o nome do botao, lido do mesmo dicionario que a tela usa
  const semMarca = (s) => String(s).replace(/\[\[([a-z_.]+)\]\]/g, (m, k) => t(k));
  const rico = (s) => String(s).split(/(\[\[[a-z_.]+\]\])/).map(function (p) {
    const m = p.match(/^\[\[([a-z_.]+)\]\]$/);
    return m ? '<b class="aj-bt">' + esc(t(m[1])) + '</b>' : esc(p);
  }).join('');
  const parametro = (n) => new URLSearchParams(window.location.search).get(n);

  function vista() {
    if (parametro('pedidos')) return 'pedidos';
    return parametro('guia') || parametro('tela') ? 'guia' : 'capa';
  }
  function guiaDoEndereco() {
    const g = parametro('guia');
    if (g) return g;
    const tela = parametro('tela');
    return Object.keys(TODOS).find((k) => TODOS[k].telas.indexOf(tela) >= 0) || null;
  }

  function abas(qual) {
    if (!X) return '';
    return '<div class="abas aj-abas">' +
      '<a class="aba' + (qual === 'guias' ? ' ativa' : '') + '" data-ir href="./">' + esc(ui('aba_guias')) + '</a>' +
      '<a class="aba' + (qual === 'pedidos' ? ' ativa' : '') + '" data-ir href="?pedidos=1">' + esc(ui('aba_pedidos')) +
        (respostas ? '<span class="aj-bolinha">' + respostas + '</span>' : '') + '</a></div>';
  }

  // a foto do primeiro passo, para a capa
  function fotoDe(id) { const p = TODOS[id].passos[0]; return Tocador.fotoDe(Idioma.escolhido(), p[0], p[1], 'pc'); }

  // ── a capa ───────────────────────────────────────────────────────────────
  function linha(id) {
    return '<a data-ir href="?guia=' + id + '">' + esc(X.guias[id].t) + ico('seta', 15) + '</a>';
  }
  function capa() {
    const vistos = window.AJUDA_MAIS_VISTOS.map(function (id, i) {
      const f = fotoDe(id);
      return '<a class="aj-visto aj-entra" style="--i:' + i + '" data-ir href="?guia=' + id + '">' +
        '<span class="aj-mini">' + (f ? '<img src="' + f.foto + '" alt="" width="1600" height="1000">' + Tocador.marcaPronta(f, 'pc', 1) : '') + '</span>' +
        '<b>' + esc(X.guias[id].t) + '</b><span class="aj-n">' + esc(ui('passos', { n: TODOS[id].passos.length })) + '</span></a>';
    }).join('');
    const assuntos = window.AJUDA_ASSUNTOS.map(function (a, i) {
      return '<section class="aj-assunto aj-entra" id="assunto-' + a + '" style="--i:' + (i + 3) + '"><div class="aj-assunto-topo"><span class="aj-ico">' + ico(a, 21) + '</span>' +
        '<div><h3>' + esc(X.assuntos[a][0]) + '</h3><p>' + esc(X.assuntos[a][1]) + '</p></div></div><div class="aj-lista">' +
        Object.keys(TODOS).filter((id) => TODOS[id].g === a).map(linha).join('') + '</div></section>';
    }).join('');
    el('area').innerHTML = abas('guias') +
      '<div class="faixa-painel aj-capa"><h2>' + esc(ui('pergunta')) + '</h2><p>' + esc(ui('sub')) + '</p>' +
        '<label class="aj-busca">' + ico('lupa', 19) + '<input type="search" id="ajBusca" autocomplete="off" placeholder="' + esc(ui('busca')) + '" aria-label="' + esc(ui('busca')) + '"></label></div>' +
      '<div id="ajAchados" aria-live="polite"></div>' +
      '<div id="ajTudo"><div class="aj-titulo">' + esc(ui('mais_vistos')) + '</div><div class="aj-vistos">' + vistos + '</div>' +
      '<div class="aj-titulo">' + esc(ui('assuntos')) + '</div><div class="aj-assuntos">' + assuntos + '</div></div>' + fim('');
    el('ajBusca').addEventListener('input', function () { buscar(this.value); });
  }

  // ── a busca ──────────────────────────────────────────────────────────────
  function procurar(termo) {
    return AjudaBusca.procurar(termo, Object.keys(TODOS).map(function (id) {
      const g = X.guias[id];
      return { id: id, t: g.t, r: g.r, resto: semMarca([g.p, g.f, g.d, g.a, X.assuntos[TODOS[id].g][0]].join(' ')) };
    }));
  }
  function buscar(termo) {
    const vazio = termo.trim().length < 2;
    el('ajTudo').style.display = vazio ? '' : 'none';
    if (vazio) { el('ajAchados').innerHTML = ''; return; }
    const r = procurar(termo);
    el('ajAchados').innerHTML = r.length
      ? '<div class="aj-titulo">' + esc(ui('achou', { x: termo.trim() })) + '</div>' + r.map(function (x) {
          return '<a class="aj-achado" data-ir href="?guia=' + x.id + '"><b>' + esc(X.guias[x.id].t) + '</b><span>' + esc(X.guias[x.id].r) + '</span></a>';
        }).join('')
      : '<div class="tk-vazio"><h3>' + esc(ui('nada')) + '</h3><p>' + esc(ui('nada_sub')) + '</p></div>';
  }

  function fim() {
    return '<div class="aj-fim"><div><b>' + esc(ui('ainda')) + '</b><span>' + esc(ui('ainda_sub')) + '</span></div>' +
      '<button type="button" class="btn btn-principal" data-pedir>' + esc(ui('pedir')) + '</button></div>';
  }

  // ── o guia ───────────────────────────────────────────────────────────────
  function guia(id) {
    const g = TODOS[id]; const x = X.guias[id];
    if (!g || !x) {
      el('area').innerHTML = abas('guias') + '<div class="tk-vazio"><h3>' + esc(ui('sem_guia')) + '</h3><p>' + esc(ui('sem_guia_sub')) + '</p></div>' + fim();
      return;
    }
    const papel = Sessao.usuario().papel;
    const quem = g.quem === '*' ? ui('todos') : g.quem.map((p) => t('papel.' + p)).join(', ');
    const tela = g.telas[0];
    const abre = tela && ['levantamento', 'reunioes', 'respondiva', 'ajuda'].indexOf(tela) < 0 && (g.quem === '*' || g.quem.indexOf(papel) >= 0);
    const data = new Date(window.AJUDA_ATUALIZADA + 'T12:00:00-03:00').toLocaleDateString({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[Idioma.escolhido()], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
    const caixa = (tipo, titulo, texto) => (texto ? '<div class="aj-caixa ' + tipo + '">' + ico(tipo, 19) + '<span><b>' + esc(titulo) + '.</b> ' + rico(texto) + '</span></div>' : '');
    el('area').innerHTML = abas('guias') +
      '<div class="aj-trilha"><a data-ir href="./">' + esc(ui('voltar')) + '</a>' + ico('seta', 12) + '<span>' + esc(X.assuntos[g.g][0]) + '</span></div>' +
      '<div class="aj-cabeca"><h2 id="ajTitulo" tabindex="-1">' + esc(x.t) + '</h2><p>' + esc(x.r) + '</p></div>' +
      '<div class="aj-dados"><span>' + esc(ui('quem')) + ': ' + esc(quem) + '</span><span>' + esc(ui('atualizado', { dia: data })) + '</span>' +
        '<button type="button" class="btn btn-secundario" id="ajCopiar">' + ico('elo', 15) + '<span>' + esc(ui('copiar')) + '</span></button>' +
        (abre ? '<a class="btn btn-secundario" href="../' + (tela === 'inicio' ? '' : tela + '/') + '">' + esc(ui('abrir_tela')) + '</a>' : '') + '</div>' +
      '<div class="aj-duas" id="ajDuas">' +
        '<ol class="aj-passos">' + x.p.map(function (p, i) {
          return '<li><button type="button" class="aj-passo" data-passo="' + i + '"><span class="aj-num">' + (i + 1) + '</span><span><strong>' + esc(p[0]) + '</strong><span class="tx">' + rico(p[1]) + '</span></span></button></li>';
        }).join('') + '</ol>' +
        '<div class="aj-palco" id="ajPalco"></div></div>' +
      '<div class="aj-caixas">' + caixa('atencao', ui('atencao'), x.a) + caixa('dica', ui('dica'), x.d) + '</div>' +
      (x.f && x.f.length ? '<div class="aj-titulo">' + esc(ui('duvidas')) + '</div>' + x.f.map((f) =>
        '<details class="aj-duvida"><summary>' + esc(f[0]) + ico('desce', 17) + '</summary><p>' + rico(f[1]) + '</p></details>').join('') : '') +
      '<div class="aj-titulo">' + esc(ui('relacionados')) + '</div><div class="aj-assunto aj-lista">' + g.mais.map(linha).join('') + '</div>' + fim();
    document.title = x.t + ' · Lider Scale';
    filme = Tocador.montar(el('ajPalco'), {
      lingua: Idioma.escolhido(), so: g.so, aparelho: aparelho, lista: document.querySelector('.aj-passos'), teclado: true,
      passos: x.p.map((p, i) => ({ cena: g.passos[i][0], alvo: g.passos[i][1], titulo: p[0], html: rico(p[1]) })),
      coberto: () => !!document.querySelector('.gaveta.aberta'),
      aoTrocar: function (q) { if (!g.so) aparelho = q; el('ajDuas').classList.toggle('cel', q === 'cel'); },
    });
    aberto = id;
  }

  // ── quem escolhe o que desenhar ──────────────────────────────────────────
  function desenhar() {
    if (!X) return;
    if (filme) { filme.acabar(); filme = null; }
    document.title = t('aj.titulo') + ' · Lider Scale';
    const v = vista();
    if (v === 'pedidos') return ligado.pedidos();
    const id = v === 'guia' ? guiaDoEndereco() : null;
    /* tela sem guia proprio cai na capa, e nao num recado de erro */
    if (id) guia(id); else if (parametro('guia')) guia('?'); else capa();
  }
  function ir(endereco) {
    window.history.pushState({}, '', new URL(endereco, window.location.href).href);
    desenhar();
    window.scrollTo(0, 0);
    const h = el('ajTitulo'); if (h) h.focus({ preventScroll: true });
  }

  function clique(ev) {
    const alvo = (s) => ev.target.closest(s);
    const a = alvo('a[data-ir]');
    if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) { ev.preventDefault(); return ir(a.getAttribute('href') === './' ? window.location.pathname : a.getAttribute('href')); }
    if (alvo('[data-pedir]')) return ligado.pedir();
    if (alvo('#ajCopiar')) return copiar(alvo('#ajCopiar'));
    return undefined;
  }
  async function copiar(b) {
    const s = b.querySelector('span');
    /* o link copiado e o da pagina publica: quem recebe pode nao ter conta */
    const link = window.location.origin + window.AJUDA_ENDERECO(Idioma.escolhido(), aberto);
    try { await window.navigator.clipboard.writeText(link); s.textContent = ui('copiado'); } catch (e) { s.textContent = link; }
    setTimeout(function () { if (s.isConnected) s.textContent = ui('copiar'); }, 2600);
  }

  function carregar(arquivo) {
    return new Promise(function (ok, falha) {
      const s = document.createElement('script');
      s.src = arquivo; s.onload = ok; s.onerror = falha;
      document.head.appendChild(s);
    });
  }

  return {
    vista: vista, guiaDoEndereco: guiaDoEndereco, abas: abas, ir: ir,
    respondidos: function (n) {
      const mudou = n !== respostas; respostas = n;
      const a = mudou && X && document.querySelector('.aj-abas');
      if (a && vista() !== 'pedidos') a.outerHTML = abas('guias');
    },
    comecar: async function (o) {
      ligado = o;
      el('area').addEventListener('click', clique);
      window.addEventListener('popstate', desenhar);
      const l = Idioma.escolhido();
      try {
        await Promise.all([carregar('textos-' + l + '.js'), carregar('fotos-' + l + '.js')]);
        X = window.AJUDA_TEXTOS;
      } catch (e) {
        /* sem os guias, o suporte continua funcionando nesta mesma tela */
        el('area').innerHTML = caixa('erro', t('aj.sem_guias'));
        return;
      }
      desenhar();
    },
  };
}());
