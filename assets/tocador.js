// ═══════════════════════════════════════════════════════════════════════════
// O TOCADOR · a tela do sistema que anda sozinha, passo a passo
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ UM SO, para a ajuda do painel, a ajuda publica e a pagina inicial. Nao
//   depende do login nem do resto do painel. O visual fica em tocador.css.
//
//   Tocador.montar(elemento, { lingua, passos: [{ cena, alvo, titulo, texto }] })
//
//   cena, alvo   as chaves de /app/ajuda/fotos-<lingua>.js, que ele mesmo
//                carrega quando o bloco chega perto da tela
//   html         no lugar de `texto`, quando quem chama ja tem o texto pronto
//   so           'pc' ou 'cel': um aparelho so      trocar: false  sem os botoes
//   aparelho     o que abre escolhido              aoTrocar(qual)
//   repetir      volta ao comeco quando acaba       legenda: 'sempre'
//   lista        elemento com botoes [data-passo], que acompanham o filme
//   teclado      as setas do teclado andam os passos (so um por pagina)
//
// ★★★★ DEVAGAR DE PROPOSITO: cada passo fica no minimo 6,5 segundos, e quem
//   mexe em qualquer controle para o filme e segue no proprio ritmo. Fora da
//   vista, ou com a aba escondida, ele espera. E a tela aparece sempre inteira.
'use strict';
window.Tocador = (function () {
  const FOTOS = '/app/ajuda/';
  const TEXTOS = {
    pt: { no_pc: 'No computador', no_cel: 'No celular', tocar: 'Tocar', pausar: 'Pausar', anterior: 'Passo anterior', proximo: 'Próximo passo', ampliar: 'Ver a tela em tamanho grande', fechar: 'Fechar', passo_de: 'Passo {{n}} de {{total}}', foto: 'Tela do sistema com o passo {{n}} marcado: {{x}}' },
    en: { no_pc: 'On a computer', no_cel: 'On a phone', tocar: 'Play', pausar: 'Pause', anterior: 'Previous step', proximo: 'Next step', ampliar: 'See the screen full size', fechar: 'Close', passo_de: 'Step {{n}} of {{total}}', foto: 'System screen with step {{n}} highlighted: {{x}}' },
    es: { no_pc: 'En la computadora', no_cel: 'En el celular', tocar: 'Reproducir', pausar: 'Pausar', anterior: 'Paso anterior', proximo: 'Paso siguiente', ampliar: 'Ver la pantalla en grande', fechar: 'Cerrar', passo_de: 'Paso {{n}} de {{total}}', foto: 'Pantalla del sistema con el paso {{n}} marcado: {{x}}' },
  };
  /* os icones: seta para os lados, tocar, pausar, ampliar e fechar */
  const ICO = {
    seta: '<path d="M9 18l6-6-6-6"></path>', volta: '<path d="M15 18l-6-6 6-6"></path>',
    tocar: '<path d="M7 4l13 8-13 8z" fill="currentColor"></path>', pausar: '<path d="M8 5v14"></path><path d="M16 5v14"></path>',
    ampliar: '<path d="M15 3h6v6"></path><path d="M9 21H3v-6"></path><path d="M21 3l-7 7"></path><path d="M3 21l7-7"></path>',
    fechar: '<path d="M18 6L6 18"></path><path d="M6 6l12 12"></path>',
  };
  const ico = (n) => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>';
  const MAO = '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" stroke="#1B1330" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l14 8-6.200 1.700L9.600 19z"></path></svg>';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const media = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  const calmo = () => media('(prefers-reduced-motion: reduce)');
  const estreito = () => media('(max-width: 760px)');

  // ── as fotos e a marca ───────────────────────────────────────────────────
  const pedidas = {};
  function carregarFotos(lingua) {
    const tem = window.AJUDA_FOTOS;
    if (!pedidas[lingua]) {
      pedidas[lingua] = tem ? Promise.resolve(tem) : new Promise(function (ok, falha) {
        const s = document.createElement('script');
        s.src = FOTOS + 'fotos-' + lingua + '.js';
        s.onload = function () { ok(window.AJUDA_FOTOS); };
        s.onerror = function () { delete pedidas[lingua]; falha(new Error('fotos')); };
        document.head.appendChild(s);
      });
    }
    return pedidas[lingua];
  }
  function fotoDe(lingua, cena, alvo, tam) {
    const c = (window.AJUDA_FOTOS || {})[cena] || {};
    const m = (c[tam] || c.cel || c.pc || {})[alvo];
    return m ? { foto: FOTOS + 'fotos/' + lingua + '/' + m[0] + '.webp', x: m[1], y: m[2], w: m[3], h: m[4] } : null;
  }
  /* ★★★ a marca tem folga em volta do alvo e nunca sai da tela, e o numero
     troca de lado quando o alvo encosta na beira */
  function vestirMarca(a, f, tam, n) {
    const fx = tam === 'cel' ? 1.6 : 0.6; const fy = tam === 'cel' ? 0.8 : 1;
    const x = Math.max(0.4, f.x - fx); const y = Math.max(0.4, f.y - fy);
    const w = Math.min(99.6, f.x + f.w + fx) - x; const h = Math.min(99.6, f.y + f.h + fy) - y;
    a.style.left = x + '%'; a.style.top = y + '%'; a.style.width = w + '%'; a.style.height = h + '%';
    const esquerda = x < (tam === 'cel' ? 6 : 2);
    a.className = 'aj-alvo' + (y < 4 ? ' cima' : '') + (esquerda ? ' beira' : '') + (esquerda && x + w > 95 ? ' beira-d' : '');
    a.innerHTML = '<i>' + n + '</i>';
  }
  function marcaPronta(f, tam, n) {
    const a = document.createElement('div');
    vestirMarca(a, f, tam, n);
    return a.outerHTML;
  }

  // ── o tocador ────────────────────────────────────────────────────────────
  function montar(raiz, o) {
    const lingua = TEXTOS[o.lingua] ? o.lingua : 'pt';
    const ui = (k, d) => TEXTOS[lingua][k].replace(/\{\{(\w+)\}\}/g, (m, n) => (d && d[n] != null ? d[n] : m));
    const passos = o.passos; const total = passos.length;
    const corpo = (p) => (p.html != null ? p.html : esc(p.texto));
    const palavras = (p) => { const d = document.createElement('div'); d.innerHTML = corpo(p); return (p.titulo + ' ' + d.textContent).trim().split(/\s+/).length; };
    const tempoDe = (p) => Math.max(6500, 3000 + palavras(p) * 330);
    const botaoIco = (acao, nome, icone) => '<button type="button" class="aj-ctl" data-acao="' + acao + '" aria-label="' + esc(nome) + '" title="' + esc(nome) + '">' + icone + '</button>';

    /* ★★★ quem ja deixou a primeira foto no HTML (para o Google, e para a pagina
       nao pular) ve ela ficar onde esta ate o filme comecar */
    const jaVeio = raiz.querySelector('img'); const primeira = jaVeio && new URL(jaVeio.currentSrc || jaVeio.src, window.location.href).pathname;
    raiz.classList.add('aj-tocador');
    if (o.legenda === 'sempre') raiz.classList.add('com-legenda');
    raiz.innerHTML =
      (o.so || o.trocar === false ? '' : '<div class="aj-aparelho">' + ['pc', 'cel'].map((q) =>
        '<button type="button" class="aj-qual" data-aparelho="' + q + '">' + esc(ui('no_' + q)) + '</button>').join('') + '</div>') +
      '<div class="aj-moldura"><button type="button" class="aj-vidro" data-acao="ampliar" aria-label="' + esc(ui('ampliar')) + '"><img alt=""><img alt=""><span class="aj-alvo" hidden></span><span class="aj-mao" hidden>' + MAO + '</span></button></div>' +
      '<div class="aj-controles">' + botaoIco('antes', ui('anterior'), ico('volta')) + botaoIco('tocar', ui('tocar'), ico('tocar')) + botaoIco('depois', ui('proximo'), ico('seta')) +
        '<div class="aj-trechos">' + passos.map((p, i) => '<button type="button" class="aj-trecho" data-passo="' + i + '" aria-label="' + esc(ui('passo_de', { n: i + 1, total: total })) + '"><span></span></button>').join('') + '</div>' +
        botaoIco('ampliar', ui('ampliar'), ico('ampliar')) + '</div>' +
      '<div class="aj-legenda"></div>';

    const um = (s) => raiz.querySelector(s);
    const moldura = um('.aj-moldura'); const vidro = um('.aj-vidro');
    const fotos = vidro.querySelectorAll('img'); const alvo = um('.aj-alvo'); const mao = um('.aj-mao');
    if (primeira) { fotos[0].src = primeira; fotos[0].classList.add('vendo'); }
    let tam = o.so || o.aparelho || (estreito() ? 'cel' : 'pc');
    let i = 0; let pronto = false; let tocando = !calmo(); let frente = 0; let vez = 0;
    let relogio = null; let falta = 0; let desde = 0; let naVista = true; let aVista = true; let lupa = null;

    const botao = function () {
      const b = um('[data-acao="tocar"]'); const n = ui(tocando ? 'pausar' : 'tocar');
      b.innerHTML = ico(tocando ? 'pausar' : 'tocar'); b.title = n; b.setAttribute('aria-label', n);
      raiz.classList.toggle('tocando', tocando);
    };
    const vestirAparelho = function () {
      moldura.className = 'aj-moldura ' + tam;
      raiz.querySelectorAll('[data-aparelho]').forEach(function (b) { const e = b.dataset.aparelho === tam; b.classList.toggle('ativa', e); b.setAttribute('aria-pressed', String(e)); });
      if (o.aoTrocar) o.aoTrocar(tam);
    };
    const parar = function () { clearTimeout(relogio); relogio = null; };
    const contar = function () {
      parar();
      raiz.classList.toggle('parado', !aVista);
      if (!tocando || !aVista || !pronto) return;
      desde = Date.now();
      relogio = setTimeout(function () {
        if (i + 1 < total) mostrar(i + 1); else if (o.repetir) mostrar(0); else { tocando = false; botao(); }
      }, falta);
    };
    function mostrar(n) {
      const p = passos[n]; const minha = ++vez;
      i = n; falta = tempoDe(p);
      raiz.style.setProperty('--tempo', falta + 'ms');
      if (o.lista) o.lista.querySelectorAll('[data-passo]').forEach(function (b, k) { b.classList.toggle('atual', k === n); if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      raiz.querySelectorAll('.aj-trecho').forEach(function (b, k) { b.classList.toggle('passou', k < n); b.classList.remove('agora'); if (k === n) { void b.offsetWidth; b.classList.add('agora'); } });
      um('.aj-legenda').innerHTML = '<small>' + esc(ui('passo_de', { n: n + 1, total: total })) + '</small><strong>' + esc(p.titulo) + '</strong><p>' + corpo(p) + '</p>';
      if (!pronto) return;
      const f = fotoDe(lingua, p.cena, p.alvo, tam);
      if (!f) { contar(); return; }
      const texto = ui('foto', { n: n + 1, x: p.titulo });
      const apontar = function () {
        if (minha !== vez) return;
        alvo.hidden = false; mao.hidden = false;
        vestirMarca(alvo, f, tam, n + 1);
        mao.style.left = (f.x + Math.min(f.w * 0.72, f.w - 1)) + '%'; mao.style.top = (f.y + Math.min(f.h * 0.6, tam === 'cel' ? 8 : 12)) + '%';
        mao.classList.remove('toca'); void mao.offsetWidth;
        setTimeout(function () { if (minha === vez) mao.classList.add('toca'); }, calmo() ? 0 : 1050);
      };
      if (fotos[frente].getAttribute('src') !== f.foto) {
        const nova = fotos[1 - frente];
        const entra = function () {
          if (minha !== vez) return;
          nova.classList.add('vendo'); fotos[frente].classList.remove('vendo'); fotos[frente].alt = ''; frente = 1 - frente;
          setTimeout(apontar, calmo() ? 0 : 260);
        };
        nova.alt = texto; nova.onload = entra; nova.onerror = entra; nova.src = f.foto;
      } else { fotos[frente].alt = texto; apontar(); }
      // a proxima ja vem vindo, para a troca nao piscar
      const depois = n + 1 < total && fotoDe(lingua, passos[n + 1].cena, passos[n + 1].alvo, tam);
      if (depois) { const pre = new window.Image(); pre.src = depois.foto; }
      contar();
    }
    const irPara = function (n) { tocando = false; botao(); mostrar(Math.max(0, Math.min(total - 1, n))); };
    const alternar = function () { tocando = !tocando; botao(); if (tocando) mostrar(i >= total - 1 ? 0 : i); else parar(); };
    const trocar = function (q) { tam = q; vestirAparelho(); mostrar(i); };

    // ── quando ele anda e quando espera ──
    const veem = function () {
      const v = document.visibilityState !== 'hidden' && !lupa && naVista && !(o.coberto && o.coberto());
      if (v === aVista) return;
      aVista = v;
      if (!v && relogio) falta = Math.max(800, falta - (Date.now() - desde));
      contar();
    };
    const buscarFotos = function () {
      carregarFotos(lingua).then(function () { if (!morto) { pronto = true; mostrar(i); } }, function () { raiz.classList.add('sem-foto'); });
    };
    let morto = false; let perto = null; let olho = null;
    if (typeof window.IntersectionObserver === 'function') {
      olho = new window.IntersectionObserver(function (l) { naVista = l[l.length - 1].isIntersecting; veem(); }, { threshold: 0.35 });
      olho.observe(vidro);
      perto = new window.IntersectionObserver(function (l) { if (l.some((e) => e.isIntersecting)) { perto.disconnect(); buscarFotos(); } }, { rootMargin: '500px 0px' });
      perto.observe(raiz);
    } else buscarFotos();
    document.addEventListener('visibilitychange', veem);

    // ── ampliar ──
    function ampliar() {
      const p = passos[i]; const f = pronto && fotoDe(lingua, p.cena, p.alvo, tam);
      if (!f || lupa) return;
      const volta = um('.aj-controles [data-acao="ampliar"]');
      const cel = tam === 'cel'; const razao = cel ? 390 / 800 : 1280 / 800;
      /* no computador a foto cabe inteira; no telefone a tela do computador abre
         larga e rola para o lado, senao ampliar nao ampliaria nada */
      const alto = window.innerHeight - 84; const largo = window.innerWidth - 36;
      let w = Math.min(largo, alto * razao);
      if (cel) w = Math.max(w, Math.min(largo, 390)); else if (largo < 760) w = 900;
      const d = document.createElement('div'); lupa = d;
      d.className = 'aj-lupa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', ui('ampliar'));
      d.innerHTML = '<button type="button" class="aj-ctl" aria-label="' + esc(ui('fechar')) + '">' + ico('fechar') + '</button>' +
        '<div class="aj-lupa-tela" style="width:' + Math.round(w) + 'px;height:' + Math.round(w / razao) + 'px"><img src="' + f.foto + '" alt="' + esc(ui('foto', { n: i + 1, x: p.titulo })) + '">' + marcaPronta(f, tam, i + 1) + '</div>';
      if (w > largo) { d.style.justifyContent = 'flex-start'; d.style.alignItems = 'flex-start'; }
      const sair = function () { d.remove(); lupa = null; document.removeEventListener('keydown', tecla, true); document.body.style.overflow = ''; volta.focus(); veem(); };
      const tecla = function (e) { if (e.key === 'Escape') { e.stopPropagation(); sair(); } if (e.key === 'Tab') e.preventDefault(); };
      d.addEventListener('click', sair);
      document.addEventListener('keydown', tecla, true);
      document.body.appendChild(d); document.body.style.overflow = 'hidden';
      d.querySelector('button').focus();
      if (w > largo) d.scrollLeft = Math.max(0, (f.x + f.w / 2) / 100 * w - largo / 2);
      veem();
    }

    // ── o que a pessoa aperta ──
    const clique = function (ev) {
      const p = ev.target.closest('[data-passo]'); const q = ev.target.closest('[data-aparelho]'); const a = ev.target.closest('[data-acao]');
      if (p) {
        irPara(Number(p.dataset.passo));
        /* com a lista embaixo da tela, tocar num passo leva os olhos para a tela */
        if (o.lista && o.lista.contains(p) && media('(max-width: 1080px)')) moldura.scrollIntoView({ block: 'start', behavior: calmo() ? 'auto' : 'smooth' });
      } else if (q) trocar(q.dataset.aparelho);
      else if (a) ({ antes: () => irPara(i - 1), depois: () => irPara(i + 1), tocar: alternar, ampliar: ampliar })[a.dataset.acao]();
    };
    raiz.addEventListener('click', clique);
    if (o.lista) o.lista.addEventListener('click', clique);
    const teclas = function (e) {
      if (e.defaultPrevented || lupa || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || (o.coberto && o.coberto())) return;
      if (e.key === 'ArrowRight') irPara(i + 1);
      if (e.key === 'ArrowLeft') irPara(i - 1);
    };
    if (o.teclado) document.addEventListener('keydown', teclas);

    botao(); vestirAparelho(); mostrar(0);
    return {
      irPara: irPara, alternar: alternar, veem: veem,
      passo: () => i, tocando: () => tocando,
      acabar: function () {
        morto = true; vez++; parar();
        if (olho) { olho.disconnect(); perto.disconnect(); }
        if (lupa) lupa.click();
        document.removeEventListener('visibilitychange', veem); document.removeEventListener('keydown', teclas);
        raiz.removeEventListener('click', clique); if (o.lista) o.lista.removeEventListener('click', clique);
      },
    };
  }

  return { montar: montar, fotoDe: fotoDe, marcaPronta: marcaPronta, carregarFotos: carregarFotos };
}());
