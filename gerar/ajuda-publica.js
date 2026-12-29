// ═══════════════════════════════════════════════════════════════════════════
// GERAR · as paginas publicas da ajuda
// ═══════════════════════════════════════════════════════════════════════════
//   node gerar/ajuda-publica.js            escreve
//   node gerar/ajuda-publica.js --conferir diz se alguma esta velha
//
// ★★★★★ PAGINA PUBLICA NAO SE EDITA NA MAO. O guia, o texto e a foto sao os
//   mesmos do painel (app/ajuda/): mudou la, roda este arquivo. A suite
//   qa_a_ajuda_publica_abre_sem_login.js reprova pagina velha.
// ★★★★ UMA PAGINA POR GUIA, com o texto dentro do HTML, e nao desenhado por
//   script: e o que faz cada guia ser achado na busca e abrir pelo link.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pasta = path.join(__dirname, '..');
const SITE = 'https://liderscale.com';
const LINGUAS = ['pt', 'en', 'es'];
const HTML = { pt: 'pt-BR', en: 'en', es: 'es' };
const PUBLICADA = '2026-12-29';   // o dia em que as paginas nasceram

const ler = (...p) => fs.readFileSync(path.join(pasta, ...p), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── o que o painel ja tem ──────────────────────────────────────────────────
const janela = {};
const carregar = (arq) => new Function('window', ler('app', 'ajuda', arq))(janela);
carregar('guias.js');
const GUIAS = janela.AJUDA_GUIAS;
const endereco = janela.AJUDA_ENDERECO;
const X = {}; const F = {};
for (const l of LINGUAS) { carregar('textos-' + l + '.js'); X[l] = janela.AJUDA_TEXTOS; carregar('fotos-' + l + '.js'); F[l] = janela.AJUDA_FOTOS; }
const DIC = new Function('window', 'document', 'navigator', 'localStorage', ler('app', 'assets', 'idioma.js') + '\n;return TEXTOS;')({}, {}, {}, {});
const botao = (l, k) => DIC[l][k] || DIC.pt[k];
const semMarca = (l, s) => String(s).replace(/\[\[([a-z_.]+)\]\]/g, (m, k) => botao(l, k));
const rico = (l, s) => esc(s).replace(/\[\[([a-z_.]+)\]\]/g, (m, k) => '<b class="aj-bt">' + esc(botao(l, k)) + '</b>');
const versao = (arq) => crypto.createHash('sha1').update(ler(...arq.split('/').filter(Boolean))).digest('hex').slice(0, 8);
// ★★★ o que e de todas as paginas leva a mesma versao delas, escrita a mao: mexer
//   no visual do site nao pode reprovar a ajuda
const DE_TODOS = { '/assets/site-scale.css': '20261228-legal', '/assets/origem.js': '20261229-origem', '/assets/medir.js': '20261229-origem' };
const comVersao = (arq) => arq + '?v=' + (DE_TODOS[arq] || versao(arq));

// ── o que so a pagina publica diz ──────────────────────────────────────────
const T = {
  pt: { inicio: 'Início', ajuda: 'Ajuda', voce: 'Você está em', entrar: 'Entrar', criar: 'Criar conta grátis', criar_curto: 'Criar conta', tenho: 'Já tenho conta', casa: '/', local: 'pt_BR',
    capa_titulo: 'Ajuda do Lider Scale: guias passo a passo', capa_desc: 'Veja na prática como achar Leads, montar propostas, cobrar o sinal, assinar contratos e pagar comissões no Lider Scale. Guias com a tela de verdade.',
    h1: 'Como podemos ajudar?', nada_sub: 'Tente outra palavra, ou procure pelo assunto na lista.', sufixo: ' | Ajuda Lider Scale', passo_a_passo: 'Passo a passo',
    faca: 'Faça isto na sua conta', experimente: 'Use o sistema inteiro por 7 dias', chamada: 'Crie a conta e experimente o plano completo por 7 dias, sem cartão de crédito.',
    cliente: 'Já usa o Lider Scale?', cliente_sub: 'Entre na sua conta para pedir ajuda ao suporte e acompanhar a resposta.', cliente_bt: 'Pedir ajuda ao suporte',
    direitos: 'Todos os direitos reservados.', termos: ['Termos de Uso', '/termos/'], privacidade: ['Política de Privacidade', '/privacidade/'], pais: 'Brasil', og: 'Lider Scale: do aperto de mão ao dinheiro na conta' },
  en: { inicio: 'Home', ajuda: 'Help', voce: 'You are in', entrar: 'Log in', criar: 'Create a free account', criar_curto: 'Create account', tenho: 'I already have an account', casa: '/en/', local: 'en_US',
    capa_titulo: 'Lider Scale help: step-by-step guides', capa_desc: 'See in practice how to find Leads, build proposals, charge the deposit, sign contracts and pay commissions in Lider Scale. Guides with the real screens.',
    h1: 'How can we help?', nada_sub: 'Try another word, or look for the topic in the list.', sufixo: ' | Lider Scale Help', passo_a_passo: 'Step by step',
    faca: 'Do this in your own account', experimente: 'Use the whole system for 7 days', chamada: 'Create your account and try the full plan for 7 days, no credit card.',
    cliente: 'Already using Lider Scale?', cliente_sub: 'Log in to your account to ask support for help and follow the answer.', cliente_bt: 'Ask support for help',
    direitos: 'All rights reserved.', termos: ['Terms of Use', '/en/terms/'], privacidade: ['Privacy Policy', '/en/privacy/'], pais: 'Brazil', og: 'Lider Scale: from the handshake to money in the bank' },
  es: { inicio: 'Inicio', ajuda: 'Ayuda', voce: 'Estás en', entrar: 'Entrar', criar: 'Crear cuenta gratis', criar_curto: 'Crear cuenta', tenho: 'Ya tengo cuenta', casa: '/es/', local: 'es_ES',
    capa_titulo: 'Ayuda de Lider Scale: guías paso a paso', capa_desc: 'Mira en la práctica cómo encontrar Leads, armar propuestas, cobrar el anticipo, firmar contratos y pagar comisiones en Lider Scale. Guías con la pantalla real.',
    h1: '¿Cómo podemos ayudar?', nada_sub: 'Prueba con otra palabra, o busca el tema en la lista.', sufixo: ' | Ayuda Lider Scale', passo_a_passo: 'Paso a paso',
    faca: 'Hazlo en tu propia cuenta', experimente: 'Usa todo el sistema durante 7 días', chamada: 'Crea tu cuenta y prueba el plan completo durante 7 días, sin tarjeta de crédito.',
    cliente: '¿Ya usas Lider Scale?', cliente_sub: 'Entra en tu cuenta para pedir ayuda a soporte y seguir la respuesta.', cliente_bt: 'Pedir ayuda a soporte',
    direitos: 'Todos los derechos reservados.', termos: ['Términos de Uso', '/es/terminos/'], privacidade: ['Política de Privacidad', '/es/privacidad/'], pais: 'Brasil', og: 'Lider Scale: del apretón de manos al dinero en la cuenta' },
};
const CRIAR = '/app/login/?criar=1';

/* os icones: foguete, alvo, documento assinado, calendario, controles, lupa, seta, mais, lampada e triangulo de aviso */
const ICO = {
  comecar: '<path d="M5 15c-1.5 1.3-2 5-2 5s3.700-.5 5-2c.7-.8.7-2.100-.1-2.900a2.200 2.200 0 0 0-2.900-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-4A12.900 12.900 0 0 1 22 2c0 2.700-.8 7.500-6 11a22.400 22.400 0 0 1-4 2z"/>',
  prospectar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12l6.500-5"/>',
  vender: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 14l3 3 5-5"/>',
  atender: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  administrar: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.300-4.300"/>', seta: '<path d="M9 18l6-6-6-6"/>', mais: '<path d="M12 5v14M5 12h14"/>',
  dica: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.700c.6.5 1 1.300 1 2.300h6c0-1 .4-1.800 1-2.300A7 7 0 0 0 12 2z"/>',
  atencao: '<path d="M10.300 3.900L1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
};
const ico = (n, t) => '<svg width="' + (t || 18) + '" height="' + (t || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>';

function fotoDe(l, id, i, tam) {
  const [cena, alvo] = GUIAS[id].passos[i];
  const m = F[l][cena][tam][alvo];
  return '/app/ajuda/fotos/' + l + '/' + m[0] + '.webp';
}
function dia(l) {
  return new Date(janela.AJUDA_ATUALIZADA + 'T12:00:00-03:00').toLocaleDateString({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
}

// ── a moldura das duas paginas ─────────────────────────────────────────────
function pagina(l, id, p) {
  const u = T[l]; const daqui = endereco(l, id);
  const linguas = '<nav class="linguas" aria-label="' + u.voce + '">' + LINGUAS.map((q) => '<a href="' + endereco(q, id) + '" data-lingua="' + q + '"' + (q === l ? ' aria-current="true"' : '') + '>' + q.toUpperCase() + '</a>').join('') + '</nav>';
  const og = SITE + '/assets/og-' + l + '.png';
  return '<!DOCTYPE html><html lang="' + HTML[l] + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(p.titulo) + '</title><meta name="description" content="' + esc(p.desc) + '"><link rel="canonical" href="' + SITE + daqui + '">\n' +
    '<meta property="og:type" content="article"><meta property="og:locale" content="' + u.local + '"><meta property="og:title" content="' + esc(p.titulo) + '"><meta property="og:description" content="' + esc(p.desc) + '"><meta property="og:url" content="' + SITE + daqui + '"><meta property="og:site_name" content="Lider Scale"><meta property="og:image" content="' + og + '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' + esc(u.og) + '"><meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="robots" content="index,follow,max-image-preview:large"><link rel="icon" href="/assets/favicon.png" type="image/png"><link rel="apple-touch-icon" href="/assets/favicon.png"><meta name="theme-color" content="#fafaf9">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">\n' +
    ['/assets/site-scale.css', '/assets/tocador.css', '/assets/ajuda-publica.css'].map((a) => '<link rel="stylesheet" href="' + comVersao(a) + '">').join('') + '\n' +
    LINGUAS.map((q) => '<link rel="alternate" hreflang="' + (q === 'pt' ? 'pt-BR' : q) + '" href="' + SITE + endereco(q, id) + '">').join('') + '<link rel="alternate" hreflang="x-default" href="' + SITE + endereco('en', id) + '">\n' +
    '<script src="' + comVersao('/assets/origem.js') + '"></script>\n' +
    '<script type="application/ld+json">' + JSON.stringify(p.dados).replace(/</g, '\\u003c') + '</script></head>\n' +
    '<body class="corpo-legal corpo-ajuda" data-lingua="' + l + '"><header class="topo" id="topo"><div class="wrap topo-linha"><a class="marca" href="' + u.casa + '"><img src="/assets/marca-scale.png" alt="" width="30" height="30"> <span class="notranslate">Lider Scale</span></a>' +
    '<div class="topo-dir"><a class="topo-discreto" href="' + endereco(l) + '">' + u.ajuda + '</a> <a class="topo-discreto" href="/app/login/">' + u.entrar + '</a>' + linguas + '<a class="btn btn-marca" href="' + CRIAR + '">' + u.criar_curto + '</a></div></div></header>\n<main>' + p.corpo +
    '<section class="fecho"><div class="wrap fecho-conteudo"><h2>' + esc(p.chamada) + '</h2><p>' + esc(u.chamada) + '</p><div class="fecho-botoes"><a class="btn btn-marca btn-g" href="' + CRIAR + '">' + u.criar + '</a> <a class="btn btn-linha btn-g" href="/app/login/">' + u.tenho + '</a></div></div></section></main>\n' +
    '<footer class="rodape"><div class="wrap"><p class="rodape-tese">' + u.direitos + '</p><nav class="rodape-links rodape-links-linha"><a href="' + u.casa + '">' + u.inicio + '</a> <a href="' + endereco(l) + '">' + u.ajuda + '</a> <a href="' + u.termos[1] + '">' + u.termos[0] + '</a> <a href="' + u.privacidade[1] + '">' + u.privacidade[0] + '</a> <button type="button" data-medir hidden>Cookies</button> <a href="/app/login/">' + u.entrar + '</a></nav>' +
    '<div class="aj-rodape-linguas">' + linguas + '</div><p class="rodape-pe rodape-pe-legal">Lider Commerce LTDA, Nova Serrana, Minas Gerais, ' + u.pais + '.</p></div></footer>\n' +
    p.scripts.concat('/assets/ajuda-publica.js', '/assets/medir.js').map((a) => '<script src="' + comVersao(a) + '" defer></script>').join('') + '</body></html>\n';
}
const migalhas = (l, lista) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: lista.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: SITE + x[1] })) });
const suporte = (l) => '<div class="aj-suporte"><div><b>' + esc(T[l].cliente) + '</b><span>' + esc(T[l].cliente_sub) + '</span></div><a class="btn btn-linha" href="/app/ajuda/?pedidos=1">' + esc(T[l].cliente_bt) + '</a></div>';
const cartao = (l, id, extra) => '<a class="aj-visto" href="' + endereco(l, id) + '"' + (extra || '') + '><span class="aj-mini' + (GUIAS[id].so ? ' cel' : '') + '"><img src="' + fotoDe(l, id, 0, GUIAS[id].so || 'pc') + '" alt="" loading="lazy" width="1280" height="800"></span><b>' + esc(X[l].guias[id].t) + '</b><span>' + esc(X[l].guias[id].r) + '</span></a>';

// ── a capa ─────────────────────────────────────────────────────────────────
function capa(l) {
  const u = T[l]; const ui = X[l].ui;
  const corpo =
    '<section class="aj-capa"><div class="wrap"><nav class="migalha" aria-label="' + u.voce + '"><a href="' + u.casa + '">' + u.inicio + '</a> <span aria-hidden="true">/</span> <span aria-current="page">' + u.ajuda + '</span></nav>' +
      '<h1>' + esc(u.h1) + '</h1><p class="hero-tese">' + esc(ui.sub) + '</p>' +
      '<label class="aj-busca" hidden>' + ico('lupa', 20) + '<input type="search" autocomplete="off" placeholder="' + esc(ui.busca) + '" aria-label="' + esc(ui.busca) + '"></label></div></section>' +
    '<div class="wrap aj-area"><div class="aj-achados" aria-live="polite" data-achou="' + esc(ui.achou) + '" data-nada="' + esc(ui.nada) + '" data-nada-sub="' + esc(u.nada_sub) + '"></div>' +
      '<div class="aj-tudo"><h2>' + esc(ui.mais_vistos) + '</h2><div class="aj-vistos">' + janela.AJUDA_MAIS_VISTOS.map((id) => cartao(l, id)).join('') + '</div>' +
      '<h2>' + esc(ui.assuntos) + '</h2><div class="aj-assuntos">' + janela.AJUDA_ASSUNTOS.map((a) =>
        '<section class="aj-assunto"><div class="aj-assunto-topo"><span class="recurso-icone">' + ico(a, 21) + '</span><div><h3>' + esc(X[l].assuntos[a][0]) + '</h3><p>' + esc(X[l].assuntos[a][1]) + '</p></div></div><ul>' +
        Object.keys(GUIAS).filter((id) => GUIAS[id].g === a).map((id) => '<li><a href="' + endereco(l, id) + '">' + esc(X[l].guias[id].t) + ico('seta', 15) + '</a></li>').join('') + '</ul></section>').join('') + '</div></div>' + suporte(l) + '</div>';
  return pagina(l, null, { titulo: u.capa_titulo, desc: u.capa_desc, corpo: corpo, chamada: u.experimente, scripts: ['/app/ajuda/busca.js'], dados: [migalhas(l, [[u.inicio, u.casa], [u.ajuda, endereco(l)]]),
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: u.capa_titulo, description: u.capa_desc, url: SITE + endereco(l), inLanguage: HTML[l], hasPart: Object.keys(GUIAS).map((id) => ({ '@type': 'HowTo', name: X[l].guias[id].t, url: SITE + endereco(l, id) })) }] });
}

// ── o guia ─────────────────────────────────────────────────────────────────
function guia(l, id) {
  const u = T[l]; const ui = X[l].ui; const g = GUIAS[id]; const x = X[l].guias[id];
  const quem = g.quem === '*' ? ui.todos : g.quem.map((p) => botao(l, 'papel.' + p)).join(', ');
  const caixa = (tipo, nome, texto) => (texto ? '<div class="aj-caixa ' + tipo + '">' + ico(tipo, 20) + '<p><b>' + esc(nome) + '.</b> ' + rico(l, texto) + '</p></div>' : '');
  const primeira = '<div class="aj-moldura ' + (g.so || 'auto') + '"><div class="aj-vidro">' + (g.so
    ? '<img class="vendo" src="' + fotoDe(l, id, 0, g.so) + '" alt="' + esc(x.t) + '">'
    : '<picture><source media="(max-width: 760px)" srcset="' + fotoDe(l, id, 0, 'cel') + '"><img class="vendo" src="' + fotoDe(l, id, 0, 'pc') + '" alt="' + esc(x.t) + '"></picture>') + '</div></div>';
  const corpo =
    '<div class="wrap aj-area aj-guia"><nav class="migalha" aria-label="' + u.voce + '"><a href="' + u.casa + '">' + u.inicio + '</a> <span aria-hidden="true">/</span> <a href="' + endereco(l) + '">' + u.ajuda + '</a> <span aria-hidden="true">/</span> <span aria-current="page">' + esc(x.t) + '</span></nav>' +
      '<span class="etiqueta">' + esc(X[l].assuntos[g.g][0]) + '</span><h1>' + esc(x.t) + '</h1><p class="hero-tese">' + esc(x.r) + '</p>' +
      '<p class="aj-dados">' + esc(ui.quem) + ': ' + esc(quem) + ' <span aria-hidden="true">·</span> ' + esc(ui.atualizado.replace('{{dia}}', dia(l))) + '</p>' +
      '<h2 class="so-leitor">' + esc(u.passo_a_passo) + '</h2><div class="aj-duas"><ol class="aj-passos">' + x.p.map((p, i) =>
        '<li><button type="button" class="aj-passo" data-passo="' + i + '" data-cena="' + g.passos[i][0] + '" data-alvo="' + g.passos[i][1] + '"><span class="aj-num">' + (i + 1) + '</span><span><strong>' + esc(p[0]) + '</strong><span class="tx">' + rico(l, p[1]) + '</span></span></button></li>').join('') + '</ol>' +
        '<div class="aj-palco"' + (g.so ? ' data-so="' + g.so + '"' : '') + '>' + primeira + '</div></div>' +
      '<div class="aj-caixas">' + caixa('atencao', ui.atencao, x.a) + caixa('dica', ui.dica, x.d) + '</div>' +
      (x.f && x.f.length ? '<h2>' + esc(ui.duvidas) + '</h2><div class="faq">' + x.f.map((f) => '<details><summary>' + esc(f[0]) + ico('mais', 19) + '</summary><p>' + rico(l, f[1]) + '</p></details>').join('') + '</div>' : '') +
      '<h2>' + esc(ui.relacionados) + '</h2><div class="aj-vistos">' + g.mais.map((m) => cartao(l, m)).join('') + '</div>' + suporte(l) + '</div>';
  const limpo = (s) => semMarca(l, s);
  const dados = [migalhas(l, [[u.inicio, u.casa], [u.ajuda, endereco(l)], [x.t, endereco(l, id)]]),
    { '@context': 'https://schema.org', '@type': 'HowTo', name: x.t, description: x.r, inLanguage: HTML[l], image: SITE + fotoDe(l, id, 0, g.so || 'pc'),
      step: x.p.map((p, i) => ({ '@type': 'HowToStep', position: i + 1, name: p[0], text: limpo(p[1]), image: SITE + fotoDe(l, id, i, g.so || 'pc') })) }];
  if (x.f && x.f.length) dados.push({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: HTML[l], mainEntity: x.f.map((f) => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: limpo(f[1]) } })) });
  return pagina(l, id, { titulo: x.t + u.sufixo, desc: x.r, corpo: corpo, chamada: u.faca, scripts: ['/assets/tocador.js'], dados: dados });
}

// ── o que se escreve ───────────────────────────────────────────────────────
const saida = {};
const naPasta = (end) => end.slice(1) + 'index.html';
for (const l of LINGUAS) {
  saida[naPasta(endereco(l))] = capa(l);
  for (const id of Object.keys(GUIAS)) saida[naPasta(endereco(l, id))] = guia(l, id);
  // a busca da capa le daqui, so quando a pessoa vai escrever
  saida[endereco(l).slice(1) + 'guias.json'] = JSON.stringify(Object.keys(GUIAS).map(function (id) {
    const g = X[l].guias[id];
    return { id: id, u: endereco(l, id), t: g.t, r: g.r, resto: semMarca(l, [g.p, g.f, g.d, g.a, X[l].assuntos[GUIAS[id].g][0]].join(' ')) };
  })) + '\n';
}
// ★★★ o sitemap e de outras maos: aqui so se troca o proprio trecho
function trecho(arq, abre, fecha, antes, miolo) {
  let s = ler(arq); const a = s.indexOf(abre);
  if (a >= 0) s = s.slice(0, a) + s.slice(s.indexOf(fecha) + fecha.length + 1);
  const onde = s.indexOf(antes);
  if (onde < 0) throw new Error(arq + ' sem o lugar da ajuda: ' + antes);
  return s.slice(0, onde) + abre + '\n' + miolo + fecha + '\n' + s.slice(onde);
}
const quando = janela.AJUDA_ATUALIZADA > PUBLICADA ? janela.AJUDA_ATUALIZADA : PUBLICADA;
saida['sitemap.xml'] = trecho('sitemap.xml', '  <!-- ajuda: feito por gerar/ajuda-publica.js -->', '  <!-- fim da ajuda -->', '</urlset>',
  LINGUAS.map((l) => [null].concat(Object.keys(GUIAS)).map((id) => '  <url>\n    <loc>' + SITE + endereco(l, id) + '</loc>\n    <lastmod>' + quando + '</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>' + (id ? '0.6' : '0.8') + '</priority>\n' +
    LINGUAS.map((q) => '    <xhtml:link rel="alternate" hreflang="' + (q === 'pt' ? 'pt-BR' : q) + '" href="' + SITE + endereco(q, id) + '"/>\n').join('') + '    <xhtml:link rel="alternate" hreflang="x-default" href="' + SITE + endereco('en', id) + '"/>\n  </url>\n').join('')).join(''));

const velhas = Object.keys(saida).filter((a) => !fs.existsSync(path.join(pasta, a)) || ler(a) !== saida[a]);
// guia que saiu da lista deixa pagina orfa, com texto velho no ar
const sobras = LINGUAS.map((l) => endereco(l).slice(1)).flatMap((d) => (fs.existsSync(path.join(pasta, d)) ? fs.readdirSync(path.join(pasta, d), { withFileTypes: true }).filter((x) => x.isDirectory() && !saida[d + x.name + '/index.html']).map((x) => d + x.name) : []));
if (process.argv.includes('--conferir')) {
  if (velhas.length || sobras.length) { console.log('VELHAS: ' + velhas.concat(sobras).slice(0, 6).join(', ') + ' (' + (velhas.length + sobras.length) + '). Rode: node gerar/ajuda-publica.js'); process.exit(1); }
  console.log('ajuda publica em dia: ' + Object.keys(saida).length + ' arquivos');
} else {
  for (const a of velhas) { fs.mkdirSync(path.dirname(path.join(pasta, a)), { recursive: true }); fs.writeFileSync(path.join(pasta, a), saida[a]); }
  console.log(velhas.length + ' arquivo(s) escritos' + (sobras.length ? '. Sobrou pagina sem guia, confira e apague: ' + sobras.join(', ') : ''));
}
