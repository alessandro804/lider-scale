// De onde a pessoa veio: o anuncio ou o site que a trouxe ate liderscale.com.
//
// ★★★★★ A MARCA SO EXISTE NO ENDERECO DA PRIMEIRA PAGINA, e o cadastro acontece
//   varias paginas depois. Este arquivo guarda a marca ate la. Ele vem ANTES de
//   qualquer outro script: a pagina inicial troca de idioma sozinha, e na troca
//   o site de onde a pessoa veio se perde.
// ★★★★ A MARCA FICA SO NESTA ABA. Passar para 30 dias neste navegador depende do
//   "Aceitar" da caixa de cookies (medir.js), e "Recusar" apaga os 30 dias.
// ★★★★ NADA SAI DAQUI SOZINHO: quem envia e o cadastro, junto com a conta nova.
//   Em /p/ e /c/, que sao do cliente final, este arquivo nao entra.
// ★★★ ANUNCIO VALE MAIS QUE VISITA COMUM: um anuncio novo troca o que havia; um
//   link qualquer, ou a volta digitando o endereco, nao apaga o anuncio.
'use strict';
(function () {
  const CHAVE = 'liderscale_origem_v1', PERMISSAO = 'liderscale_origem_30_dias', PRAZO = 30 * 86400000;
  const MARCAS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  // navegador que nao deixa guardar nao pode derrubar a pagina
  const tentar = (f) => { try { return f(); } catch (e) { return null; } };

  function ler() {
    const daAba = tentar(() => JSON.parse(sessionStorage.getItem(CHAVE)));
    if (daAba) return daAba;
    const g = tentar(() => JSON.parse(localStorage.getItem(CHAVE)));
    if (g && g.ate > Date.now()) return g.marca;
    if (g) tentar(() => localStorage.removeItem(CHAVE));
    return null;
  }
  function gravar(marca) {
    tentar(() => sessionStorage.setItem(CHAVE, JSON.stringify(marca)));
    if (tentar(() => localStorage.getItem(PERMISSAO)) === 'sim') {
      tentar(() => localStorage.setItem(CHAVE, JSON.stringify({ marca, ate: Date.now() + PRAZO })));
    }
  }

  const veio = tentar(() => new URL(document.referrer).hostname) || '';
  // a janela de entrada do Google nao e um lugar de onde se vem
  const site = veio === 'accounts.google.com' ? '' : veio;
  const interno = site === location.hostname;

  function doAnuncio() {
    const p = new URLSearchParams(location.search), m = {};
    MARCAS.forEach((k) => { const v = (p.get(k) || '').trim().slice(0, 200); if (v) m[k] = v; });
    const pago = [['gclid', 'google'], ['gbraid', 'google'], ['wbraid', 'google'], ['gad_campaignid', 'google'], ['msclkid', 'bing'], ['ttclid', 'tiktok']].find(([k]) => p.get(k));
    if (!m.utm_source && !m.utm_campaign && !pago) return null;
    if (pago) {
      m.utm_source = m.utm_source || pago[1];
      m.utm_medium = m.utm_medium || 'cpc';
      // sem nome de campanha, o Google ainda manda o numero dela
      if (!m.utm_campaign && p.get('gad_campaignid')) m.utm_campaign = p.get('gad_campaignid').slice(0, 200);
    }
    if (!m.utm_source && site && !interno) m.utm_source = site;
    return m;
  }

  const anuncio = doAnuncio(), havia = ler();
  if (anuncio) gravar(anuncio);
  else if (!interno && (!havia || havia.utm_source === 'direto')) {
    // o Facebook e o Instagram marcam todo link deles, pago ou nao, com fbclid
    const fonte = site || (new URLSearchParams(location.search).get('fbclid') ? 'facebook' : '');
    if (fonte) gravar({ utm_source: fonte, utm_medium: 'referral' });
    else if (!havia) gravar({ utm_source: 'direto' });
  }
  // ★★★ pagina nossa, sem marca guardada (link aberto em outra aba): nao se sabe
  //   de onde veio, e nao se inventa "direto".

  window.Origem = {
    ler,
    lembrar(sim) {
      tentar(() => localStorage.setItem(PERMISSAO, sim ? 'sim' : 'nao'));
      if (!sim) { tentar(() => localStorage.removeItem(CHAVE)); return; }
      const marca = ler();
      if (marca) gravar(marca);
    },
    esquecer() {
      tentar(() => sessionStorage.removeItem(CHAVE));
      tentar(() => localStorage.removeItem(CHAVE));
    },
  };
})();
