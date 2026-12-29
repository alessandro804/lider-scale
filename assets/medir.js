// A medicao de visitas (Google Analytics) das paginas publicas de liderscale.com.
//
// ★★★★★ NADA VAI PARA O GOOGLE ANTES DO SIM. Sem resposta, ou com "Recusar", o
//   arquivo dele nem e baixado.
// ★★★★★ SO O CAMINHO DA PAGINA SAI DAQUI. Do `?` passam apenas as marcas de
//   campanha. Nunca mandar nome, telefone, e-mail nem conteudo num evento.
// ★★★★★ ESTE ARQUIVO NAO ENTRA em /app/ (telas internas), nem em /p/ e /c/, que sao
//   a proposta e o contrato do cliente, com o token no endereco. A suite
//   qa_a_medicao_so_depois_do_sim.js cobra isso.
'use strict';
(function () {
  const ID = 'G-ZQ8TS1D4CC';   // o fluxo de liderscale.com no Google Analytics, que e publico
  const CHAVE = 'liderscale_medicao', CAMPANHA = /^(utm_\w+|gclid|gbraid|wbraid)$/;
  if (location.hostname !== 'liderscale.com') return;

  const TEXTOS = {
    pt: { nome: 'Cookies', pergunta: 'Podemos usar o Google Analytics para saber quantas pessoas visitam o site e quais páginas abrem, e lembrar por 30 dias de onde você veio?', nao: 'Recusar', sim: 'Aceitar', privacidade: 'Política de Privacidade', link: '/privacidade/#s10' },
    en: { nome: 'Cookies', pergunta: 'May we use Google Analytics to learn how many people visit the site and which pages they open, and remember for 30 days where you came from?', nao: 'Decline', sim: 'Accept', privacidade: 'Privacy Policy', link: '/en/privacy/#s10' },
    es: { nome: 'Cookies', pergunta: '¿Podemos usar Google Analytics para saber cuántas personas visitan el sitio y qué páginas abren, y recordar por 30 días de dónde vino usted?', nao: 'Rechazar', sim: 'Aceptar', privacidade: 'Política de Privacidad', link: '/es/privacidad/#s10' }
  };
  const T = TEXTOS[document.documentElement.lang.slice(0, 2)] || TEXTOS.pt;

  let resposta = null;   // vale nesta pagina mesmo se o navegador nao deixar guardar
  try { resposta = localStorage.getItem(CHAVE); } catch (e) { /* pergunta de novo na proxima */ }
  const guardar = (v) => { resposta = v; try { localStorage.setItem(CHAVE, v); } catch (e) { /* idem */ } };

  const limpo = (endereco) => {
    const u = new URL(endereco), fica = [...u.searchParams].filter(([k]) => CAMPANHA.test(k));
    return u.origin + u.pathname + (fica.length ? '?' + new URLSearchParams(fica) : '');
  };

  let ligado = false;
  function gtag() { window.dataLayer.push(arguments); }
  function ligar() {
    window['ga-disable-' + ID] = false;
    if (ligado) return;
    ligado = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    let veio = '';
    try { veio = document.referrer && limpo(document.referrer); } catch (e) { /* sem origem */ }
    // ★★★★★ POR `set`, E ANTES DO `config`: so no `config`, o Google mandava o endereco inteiro
    gtag('set', { page_location: limpo(location.href), page_referrer: veio });
    gtag('js', new Date());
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 34128000 });
    const x = document.createElement('script'); x.async = true; x.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.append(x);
  }
  function desligar() {
    window['ga-disable-' + ID] = true;
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n))
      .forEach((n) => ['', ';domain=' + location.hostname].forEach((d) => { document.cookie = n + '=;path=/;max-age=0' + d; }));
  }

  let caixa = null;
  function perguntar() {
    if (caixa) caixa.remove();
    const botao = (texto, valor, acao) => Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-linha', textContent: texto, onclick: () => { guardar(valor); if (window.Origem) window.Origem.lembrar(valor === 'sim'); acao(); caixa.remove(); caixa = null; } });
    const p = document.createElement('p'), linha = document.createElement('div');
    p.append(T.pergunta + ' ', Object.assign(document.createElement('a'), { href: T.link, textContent: T.privacidade }));
    linha.append(botao(T.nao, 'nao', desligar), botao(T.sim, 'sim', ligar));
    caixa = document.createElement('section'); caixa.className = 'medir'; caixa.setAttribute('aria-label', T.nome);
    caixa.append(p, linha);
    // logo depois do topo no HTML: quem usa teclado ou leitor de tela chega nela cedo
    document.getElementById('topo').after(caixa);
  }

  document.querySelectorAll('[data-medir]').forEach((b) => { b.hidden = false; b.addEventListener('click', () => { perguntar(); caixa.querySelector('button').focus(); }); });
  if (resposta === 'sim') ligar();
  else if (resposta !== 'nao') perguntar();

  document.addEventListener('click', (e) => {
    const l = e.target.closest('a[href]');
    if (!l || !ligado || resposta !== 'sim') return;
    if (l.pathname.startsWith('/app/') && l.hostname === location.hostname) gtag('event', 'clicou_entrar', { transport_type: 'beacon' });
    else if (l.hostname === 'wa.me') gtag('event', 'clicou_whatsapp', { transport_type: 'beacon' });
  });
})();
