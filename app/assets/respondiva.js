// ═══════════════════════════════════════════════════════════════════════════
// RESPONDIVA · o modal de aviso e o convite fixo da tela de Leads
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ TUDO DEPENDE DE UM CAMPO SO, O `DESTINO`. Vazio, nenhum dos dois
//   avisos aparece para ninguem: anunciar uma integracao com um botao que nao
//   leva a lugar nenhum e pior do que nao anunciar. Para ligar, basta escrever
//   aqui o endereco onde a integracao e feita. Aceita endereco completo
//   (https://...), que abre em outra aba, ou uma tela do proprio painel
//   contada a partir da raiz do site (/app/...), que abre na mesma.
//   Endereco previsto pela Respondiva, ainda fora do ar em 28/12:
//   https://respondiva.com/app/liderscale/
//
// ★★★★ O CONVITE NAO USA A CLASSE `.aviso`, de proposito: o `aviso.js` leva a
//   tela ate a primeira `.aviso` que nasce depois de um clique, e a tela de
//   Leads redesenha tudo a cada acao. Com aquela classe, este convite tomaria
//   o lugar da resposta verdadeira ao clique.
'use strict';
(function () {
  const DESTINO = '';

  /* ★★★ So quem decide pela conta: closer e SDR nao fazem a integracao, e o
     dono do sistema nao trabalha lista. */
  const PAPEIS = ['dono', 'gestor'];

  /* conversa: o balao de mensagem, o mesmo desenho dos tickets */
  const CONVERSA = '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>';
  /* certo: o visto de cada linha do modal */
  const CERTO = '<path d="M20 6L9 17l-5-5"></path>';

  function icone(caminho, tam) {
    return '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + caminho + '</svg>';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function vale() {
    return !!DESTINO && PAPEIS.indexOf((Sessao.usuario() || {}).papel) >= 0;
  }

  /* ★★★★ QUEM JA LIGOU NAO RECEBE CONVITE. A pergunta sai uma vez por tela, e a
     falha dela conta como "nao ligada": sem resposta, o convite fica. */
  let ligada = false;
  const pergunta = vale()
    ? chamar('/respondiva/situacao').then(function (r) { ligada = r.ligada === true; }, function () {})
    : Promise.resolve();
  pergunta.then(function () {
    const atual = document.getElementById('conviteRespondiva');
    if (ligada && atual) atual.outerHTML = convite();
  });

  function botao(id) {
    const fora = /^https:/i.test(DESTINO);
    return '<a class="btn btn-principal" id="' + id + '" href="' + esc(DESTINO) + '"' +
      (fora ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t('resp.botao')) + '</a>';
  }

  /* O convite fixo da tela de Leads. Nao tem botao de fechar. */
  function convite() {
    if (!vale()) return '';
    if (ligada) {
      return '<div class="convite" id="conviteRespondiva">' +
        '<span class="convite-ico">' + icone(CERTO, 18) + '</span>' +
        '<div class="convite-txt"><strong>' + esc(t('resp.ligada')) + '</strong></div>' +
        '<a class="btn btn-secundario" id="btnVerRespondiva" href="/app/respondiva/">' +
        esc(t('resp.ver')) + '</a></div>';
    }
    return '<div class="convite" id="conviteRespondiva">' +
      '<span class="convite-ico">' + icone(CONVERSA, 18) + '</span>' +
      '<div class="convite-txt"><strong>' + esc(t('resp.convite')) + '</strong>' +
      '<span>' + esc(t('resp.convite_sub')) + '</span></div>' +
      botao('btnConviteRespondiva') + '</div>';
  }

  /* ★★★ O modal aparece ate a pessoa fechar ou seguir, e depois nunca mais
     neste navegador. A marca e gravada ao FECHAR, e nao ao abrir: se um modal
     obrigatorio (telefone, assinatura) cobrir este, ele volta na proxima. */
  function chaveDoVisto() { return 'scale_aviso_respondiva_' + (Sessao.usuario() || {}).id; }

  async function abrirModal() {
    await pergunta;
    if (!vale() || ligada || localStorage.getItem(chaveDoVisto())) return;

    const fundo = document.createElement('div');
    fundo.className = 'gaveta aberta';
    fundo.id = 'modalRespondiva';
    fundo.setAttribute('role', 'dialog');
    fundo.setAttribute('aria-modal', 'true');
    fundo.setAttribute('aria-labelledby', 'respTitulo');
    fundo.innerHTML = '<div class="gaveta-folha">' +
      '<span class="convite-ico">' + icone(CONVERSA, 22) + '</span>' +
      '<h2 id="respTitulo">' + esc(t('resp.titulo')) + '</h2>' +
      '<div class="sub">' + esc(t('resp.sub')) + '</div>' +
      '<ul class="convite-lista">' + ['resp.p1', 'resp.p2', 'resp.p3'].map(function (k) {
        return '<li>' + icone(CERTO, 16) + '<span>' + esc(t(k)) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="pe"><button class="btn btn-secundario" id="btnRespDepois">' +
      esc(t('resp.depois')) + '</button>' + botao('btnRespIntegrar') + '</div></div>';

    function fechar() {
      localStorage.setItem(chaveDoVisto(), '1');
      document.removeEventListener('keydown', noEscape);
      fundo.remove();
    }
    function noEscape(ev) { if (ev.key === 'Escape') fechar(); }

    document.body.appendChild(fundo);
    fundo.addEventListener('click', function (ev) { if (ev.target === fundo) fechar(); });
    document.addEventListener('keydown', noEscape);
    document.getElementById('btnRespDepois').addEventListener('click', fechar);
    document.getElementById('btnRespIntegrar').addEventListener('click', fechar);
    document.getElementById('btnRespDepois').focus();
  }

  window.Respondiva = { convite: convite, abrirModal: abrirModal };
}());
