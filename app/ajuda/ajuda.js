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
    seta: '<path d="M9 18l6-6-6-6"></path>', volta: '<path d="M15 18l-6-6 6-6"></path>', desce: '<path d="M6 9l6 6 6-6"></path>',
    tocar: '<path d="M7 4l13 8-13 8z" fill="currentColor"></path>', pausar: '<path d="M8 5v14"></path><path d="M16 5v14"></path>',
    ampliar: '<path d="M15 3h6v6"></path><path d="M9 21H3v-6"></path><path d="M21 3l-7 7"></path><path d="M3 21l7-7"></path>',
    fechar: '<path d="M18 6L6 18"></path><path d="M6 6l12 12"></path>',
    elo: '<path d="M10 13a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7l-1.700 1.700"></path><path d="M14 11a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7l1.700-1.700"></path>',
    dica: '<path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.700c.600.500 1 1.300 1 2.300h6c0-1 .400-1.800 1-2.300A7 7 0 0 0 12 2z"></path>',
    atencao: '<path d="M10.300 3.900L1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z"></path><path d="M12 9v4"></path><path d="M12 17h.010"></path>',
  };
  const ico = (n, t) => '<svg width="' + (t || 18) + '" height="' + (t || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>';
  const MAO = '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" stroke="#1B1330" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l14 8-6.200 1.700L9.600 19z"></path></svg>';

  let X = null;            // os textos da lingua
  let ligado = {};         // o que a tela de pedidos empresta
  let respostas = 0;       // pedidos com resposta esperando leitura
  let filme = null;        // o guia que esta passando
  let aparelho = null;     // 'pc' ou 'cel', quando a pessoa escolheu

  const ui = (k, d) => String(X.ui[k] || '').replace(/\{\{(\w+)\}\}/g, (m, n) => (d && d[n] != null ? d[n] : m));
  // [[chave]] e o nome do botao, lido do mesmo dicionario que a tela usa
  const semMarca = (s) => String(s).replace(/\[\[([a-z_.]+)\]\]/g, (m, k) => t(k));
  const rico = (s) => String(s).split(/(\[\[[a-z_.]+\]\])/).map(function (p) {
    const m = p.match(/^\[\[([a-z_.]+)\]\]$/);
    return m ? '<b class="aj-bt">' + esc(t(m[1])) + '</b>' : esc(p);
  }).join('');
  const parametro = (n) => new URLSearchParams(window.location.search).get(n);
  const calmo = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const naMao = () => !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches);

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

  // ── as fotos ─────────────────────────────────────────────────────────────
  function fotoDe(id, i, tam) {
    const g = TODOS[id];
    const par = g.passos[i];
    const cena = (window.AJUDA_FOTOS || {})[par[0]] || {};
    const m = (cena[tam] || cena.cel || cena.pc || {})[par[1]];
    if (!m) return null;
    return { foto: 'fotos/' + Idioma.escolhido() + '/' + m[0] + '.webp', x: m[1], y: m[2], w: m[3], h: m[4] };
  }
  /* ★★★ a marca tem folga em volta do alvo e nunca sai da tela, e o numero
     troca de lado quando o alvo encosta na beira */
  function caixaDaMarca(f, tam) {
    const fx = tam === 'cel' ? 1.6 : 0.6;
    const fy = tam === 'cel' ? 0.8 : 1;
    const x = Math.max(0.4, f.x - fx); const y = Math.max(0.4, f.y - fy);
    return { x: x, y: y, w: Math.min(99.6, f.x + f.w + fx) - x, h: Math.min(99.6, f.y + f.h + fy) - y };
  }
  function vestirMarca(a, f, tam, n) {
    const c = caixaDaMarca(f, tam);
    a.style.left = c.x + '%'; a.style.top = c.y + '%'; a.style.width = c.w + '%'; a.style.height = c.h + '%';
    const esquerda = c.x < (tam === 'cel' ? 6 : 2);
    a.className = 'aj-alvo' + (c.y < 4 ? ' cima' : '') + (esquerda ? ' beira' : '') + (esquerda && c.x + c.w > 95 ? ' beira-d' : '');
    a.innerHTML = '<i>' + n + '</i>';
  }
  function marcaPronta(f, tam, n) {
    const a = document.createElement('div');
    vestirMarca(a, f, tam, n);
    return a.outerHTML;
  }

  // ── a capa ───────────────────────────────────────────────────────────────
  function linha(id) {
    return '<a data-ir href="?guia=' + id + '">' + esc(X.guias[id].t) + ico('seta', 15) + '</a>';
  }
  function capa() {
    const vistos = window.AJUDA_MAIS_VISTOS.map(function (id, i) {
      const f = fotoDe(id, 0, 'pc');
      return '<a class="aj-visto aj-entra" style="--i:' + i + '" data-ir href="?guia=' + id + '">' +
        '<span class="aj-mini">' + (f ? '<img src="' + f.foto + '" alt="" width="1600" height="1000">' + marcaPronta(f, 'pc', 1) : '') + '</span>' +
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
  const limpo = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* ★★★ A PESSOA ESCREVE FRASE, E NAO TERMO: "como mando mensagem". Palavra de
     ligacao sai da conta, e o fim da palavra tambem, para "mando" achar "mandar". */
  const LIGACAO = ('como que para por uma uns com sem dos das nos nas meu minha meus minhas seu sua faco fazer quero preciso posso onde qual quando ' +
    'how the can and for with what where when does want need from into our your ' +
    'puedo hacer hago quiero necesito donde cual cuando los las del una mis').split(' ');
  function procurar(termo) {
    const palavras = limpo(termo).split(/[^a-z0-9]+/).filter((p) => p.length > 2 && LIGACAO.indexOf(p) < 0)
      .map((p) => (p.length > 7 ? p.slice(0, -3) : p.length > 4 ? p.slice(0, -1) : p));
    if (!palavras.length) return [];
    return Object.keys(TODOS).map(function (id) {
      const g = X.guias[id];
      const titulo = limpo(g.t); const resumo = limpo(g.r);
      const resto = limpo(semMarca([g.p, g.f, g.d, g.a, X.assuntos[TODOS[id].g][0]].join(' ')));
      let pontos = 0;
      for (const p of palavras) {
        const v = titulo.includes(p) ? 9 : resumo.includes(p) ? 4 : resto.includes(p) ? 1 : 0;
        pontos += v || -3;
      }
      return { id: id, pontos: pontos };
    }).filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos).slice(0, 8);
  }
  function buscar(termo) {
    const vazio = limpo(termo).trim().length < 2;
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
    const tam = g.so || aparelho || (naMao() ? 'cel' : 'pc');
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
        '<div class="aj-palco">' + (g.so ? '' : '<div class="aj-aparelho abas">' + ['pc', 'cel'].map((q) =>
            '<button type="button" class="aba" data-aparelho="' + q + '">' + esc(ui('no_' + q)) + '</button>').join('') + '</div>') +
          '<div class="aj-moldura" id="ajMoldura"><button type="button" class="aj-vidro" id="ajVidro" aria-label="' + esc(ui('ampliar')) + '"><img alt=""><img alt=""><div class="aj-alvo"></div><div class="aj-mao">' + MAO + '</div></button></div>' +
          '<div class="aj-controles">' +
            '<button type="button" class="canto-btn" id="ajAntes" aria-label="' + esc(ui('anterior')) + '" title="' + esc(ui('anterior')) + '">' + ico('volta') + '</button>' +
            '<button type="button" class="canto-btn" id="ajTocar"></button>' +
            '<button type="button" class="canto-btn" id="ajDepois" aria-label="' + esc(ui('proximo')) + '" title="' + esc(ui('proximo')) + '">' + ico('seta') + '</button>' +
            '<div class="aj-trechos">' + x.p.map((p, i) => '<button type="button" class="aj-trecho" data-passo="' + i + '" aria-label="' + esc(ui('passo_de', { n: i + 1, total: x.p.length })) + '"><span></span></button>').join('') + '</div>' +
            '<button type="button" class="canto-btn" id="ajAmpliar" aria-label="' + esc(ui('ampliar')) + '" title="' + esc(ui('ampliar')) + '">' + ico('ampliar') + '</button></div>' +
          '<div class="aj-legenda" id="ajLegenda"></div></div></div>' +
      '<div class="aj-caixas">' + caixa('atencao', ui('atencao'), x.a) + caixa('dica', ui('dica'), x.d) + '</div>' +
      (x.f && x.f.length ? '<div class="aj-titulo">' + esc(ui('duvidas')) + '</div>' + x.f.map((f) =>
        '<details class="aj-duvida"><summary>' + esc(f[0]) + ico('desce', 17) + '</summary><p>' + rico(f[1]) + '</p></details>').join('') : '') +
      '<div class="aj-titulo">' + esc(ui('relacionados')) + '</div><div class="aj-assunto aj-lista">' + g.mais.map(linha).join('') + '</div>' + fim();
    document.title = x.t + ' · Lider Scale';
    comecarFilme(id, tam);
  }

  // ── a tela que anda ──────────────────────────────────────────────────────
  /* ★★★★ DEVAGAR DE PROPOSITO: o tempo de cada passo sai do tamanho do texto
     dele, e quem mexe em qualquer controle para o filme e segue no proprio
     ritmo. Fora da vista, ou com a aba escondida, ele espera. */
  function tempoDe(p) { return Math.max(6500, 3000 + semMarca(p[0] + ' ' + p[1]).split(/\s+/).length * 330); }
  function comecarFilme(id, tam) {
    if (filme) filme.acabar();
    const passos = X.guias[id].p;
    const duas = el('ajDuas'); const vidro = el('ajVidro');
    const fotos = vidro.querySelectorAll('img'); const alvo = vidro.querySelector('.aj-alvo'); const mao = vidro.querySelector('.aj-mao');
    let i = -1; let tocando = false; let frente = 0; let relogio = null; let falta = 0; let desde = 0; let aVista = true; let vez = 0;

    duas.classList.toggle('cel', tam === 'cel');
    el('ajMoldura').className = 'aj-moldura ' + tam;
    document.querySelectorAll('[data-aparelho]').forEach((b) => b.classList.toggle('ativa', b.dataset.aparelho === tam));

    const botao = function () {
      const b = el('ajTocar'); const n = ui(tocando ? 'pausar' : 'tocar');
      b.innerHTML = ico(tocando ? 'pausar' : 'tocar'); b.title = n; b.setAttribute('aria-label', n);
      duas.classList.toggle('tocando', tocando);
    };
    const parar = function () { clearTimeout(relogio); relogio = null; };
    const contar = function () {
      parar();
      duas.classList.toggle('parado', !aVista);
      if (!tocando || !aVista) return;
      desde = Date.now();
      relogio = setTimeout(function () {
        if (i + 1 < passos.length) mostrar(i + 1); else { tocando = false; botao(); }
      }, falta);
    };
    function mostrar(n) {
      const f = fotoDe(id, n, tam);
      i = n; const minha = ++vez;
      falta = tempoDe(passos[n]);
      duas.style.setProperty('--tempo', falta + 'ms');
      document.querySelectorAll('.aj-passo').forEach(function (b, k) { b.classList.toggle('atual', k === n); if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      document.querySelectorAll('.aj-trecho').forEach(function (b, k) { b.classList.toggle('passou', k < n); b.classList.remove('agora'); if (k === n) { void b.offsetWidth; b.classList.add('agora'); } });
      el('ajLegenda').innerHTML = '<small>' + esc(ui('passo_de', { n: n + 1, total: passos.length })) + '</small><strong>' + esc(passos[n][0]) + '</strong><p>' + rico(passos[n][1]) + '</p>';
      if (!f) return contar();
      const nova = fotos[frente].getAttribute('src') === f.foto ? null : fotos[1 - frente];
      const apontar = function () {
        if (minha !== vez) return;
        vestirMarca(alvo, f, tam, n + 1);
        mao.style.left = (f.x + Math.min(f.w * 0.72, f.w - 1)) + '%'; mao.style.top = (f.y + Math.min(f.h * 0.6, tam === 'cel' ? 8 : 12)) + '%';
        mao.classList.remove('toca'); void mao.offsetWidth;
        setTimeout(function () { if (minha === vez) mao.classList.add('toca'); }, calmo() ? 0 : 1050);
      };
      if (nova) {
        const entra = function () {
          if (minha !== vez) return;
          nova.classList.add('vendo'); fotos[frente].classList.remove('vendo'); fotos[frente].alt = ''; frente = 1 - frente;
          setTimeout(apontar, calmo() ? 0 : 260);
        };
        nova.alt = ui('foto', { n: n + 1, x: passos[n][0] });
        nova.onload = entra; nova.onerror = entra; nova.src = f.foto;
      } else { fotos[frente].alt = ui('foto', { n: n + 1, x: passos[n][0] }); apontar(); }
      // a proxima ja vem vindo, para a troca nao piscar
      const seguinte = n + 1 < passos.length && fotoDe(id, n + 1, tam);
      if (seguinte) { const pre = new window.Image(); pre.src = seguinte.foto; }
      contar();
    }
    const irPara = function (n) { tocando = false; botao(); mostrar(Math.max(0, Math.min(passos.length - 1, n))); };

    let olho = null;
    const veem = function () { const v = document.visibilityState !== 'hidden' && !document.querySelector('.aj-lupa, .gaveta.aberta') && naVista; if (v === aVista) return; aVista = v; if (!v && relogio) falta = Math.max(800, falta - (Date.now() - desde)); contar(); };
    let naVista = true;
    if (typeof window.IntersectionObserver === 'function') {
      olho = new window.IntersectionObserver(function (l) { naVista = l[l.length - 1].isIntersecting; veem(); }, { threshold: 0.35 });
      olho.observe(vidro);
    }
    document.addEventListener('visibilitychange', veem);
    const teclas = function (e) {
      if (e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || document.querySelector('.gaveta.aberta')) return;
      if (e.key === 'ArrowRight') irPara(i + 1);
      if (e.key === 'ArrowLeft') irPara(i - 1);
    };
    document.addEventListener('keydown', teclas);

    filme = {
      id: id, irPara: irPara, passo: () => i, tocando: () => tocando, veem: veem, tam: tam,
      alternar: function () { tocando = !tocando; botao(); if (tocando) mostrar(i >= passos.length - 1 ? 0 : i); else parar(); },
      acabar: function () { vez++; parar(); if (olho) olho.disconnect(); document.removeEventListener('visibilitychange', veem); document.removeEventListener('keydown', teclas); filme = null; },
    };
    tocando = !calmo();
    botao();
    mostrar(0);
  }

  // ── ampliar ──────────────────────────────────────────────────────────────
  function ampliar() {
    if (!filme) return;
    const f = fotoDe(filme.id, filme.passo(), filme.tam);
    if (!f) return;
    const volta = document.activeElement;
    const cel = filme.tam === 'cel';
    const razao = cel ? 390 / 800 : 1280 / 800;
    /* no computador a foto cabe inteira; no telefone a tela do computador abre
       larga e rola para o lado, senao ampliar nao ampliaria nada */
    const alto = window.innerHeight - 84; const largo = window.innerWidth - 36;
    let w = Math.min(largo, alto * razao);
    if (cel) w = Math.max(w, Math.min(largo, 390)); else if (largo < 760) w = 900;
    const d = document.createElement('div');
    d.className = 'aj-lupa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', ui('ampliar'));
    d.innerHTML = '<button type="button" class="canto-btn" aria-label="' + esc(ui('fechar')) + '">' + ico('fechar') + '</button>' +
      '<div class="aj-lupa-tela" style="width:' + Math.round(w) + 'px;height:' + Math.round(w / razao) + 'px"><img src="' + f.foto + '" alt="' + esc(ui('foto', { n: filme.passo() + 1, x: X.guias[filme.id].p[filme.passo()][0] })) + '">' + marcaPronta(f, filme.tam, filme.passo() + 1) + '</div>';
    if (w > largo) { d.style.justifyContent = 'flex-start'; d.style.alignItems = 'flex-start'; }
    const sair = function () { d.remove(); document.removeEventListener('keydown', tecla, true); document.body.style.overflow = ''; if (volta && volta.focus) volta.focus(); if (filme) filme.veem(); };
    const tecla = function (e) { if (e.key === 'Escape') { e.stopPropagation(); sair(); } if (e.key === 'Tab') { e.preventDefault(); } };
    d.addEventListener('click', sair);
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(d); document.body.style.overflow = 'hidden';
    d.querySelector('button').focus();
    if (w > largo) d.scrollLeft = Math.max(0, (f.x + f.w / 2) / 100 * w - largo / 2);
    filme.veem();
  }

  // ── quem escolhe o que desenhar ──────────────────────────────────────────
  function desenhar() {
    if (!X) return;
    if (filme) filme.acabar();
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
    if (!filme) return undefined;
    const p = alvo('[data-passo]');
    if (p) {
      filme.irPara(Number(p.dataset.passo));
      /* com a lista embaixo da tela, tocar num passo leva os olhos para a tela */
      if (p.classList.contains('aj-passo') && window.matchMedia('(max-width: 1080px)').matches) el('ajMoldura').scrollIntoView({ block: 'start', behavior: calmo() ? 'auto' : 'smooth' });
      return undefined;
    }
    const q = alvo('[data-aparelho]');
    if (q) { aparelho = q.dataset.aparelho; const n = filme.passo(); const id = filme.id; const andava = filme.tocando(); comecarFilme(id, aparelho); filme.irPara(n); if (andava) filme.alternar(); return undefined; }
    if (alvo('#ajAntes')) return filme.irPara(filme.passo() - 1);
    if (alvo('#ajDepois')) return filme.irPara(filme.passo() + 1);
    if (alvo('#ajTocar')) return filme.alternar();
    if (alvo('#ajVidro') || alvo('#ajAmpliar')) return ampliar();
    return undefined;
  }
  async function copiar(b) {
    const s = b.querySelector('span');
    const link = window.location.origin + window.location.pathname + '?guia=' + filme.id;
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
    vista: vista, abas: abas, ir: ir,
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
