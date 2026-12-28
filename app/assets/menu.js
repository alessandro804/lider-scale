// ═══════════════════════════════════════════════════════════════════════════
// O MENU LATERAL · um lugar so, para todas as telas
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★ SAIU DO index.html quando a segunda tela apareceu. Menu copiado em
//   cada arquivo significa que acrescentar uma tela exige editar todas as
//   outras, e a que ficar para tras mostra um menu diferente das demais.
//
// ★★★ A TELA ESCONDER O ITEM NAO E A PROTECAO: quem decide e o servidor, a
//   cada chamada. Isto aqui e so para a pessoa nao ver porta que nao abre.
'use strict';

const MENU = [
  { grupo: 'comercial' },
  { id:'inicio',        papeis:'*' },
  // ★★★ LEADS VEM ANTES DAS OPORTUNIDADES porque e de onde elas saem. O
  //   menu segue o caminho do dinheiro: procurar, conversar, propor, fechar.
  //   Quem abre o sistema pela manha e o SDR, e a primeira tela dele e esta.
  //
  //   ★★★★ O `id` manda em TRES coisas de uma vez: a URL (`/app/leads/`), o
  //   rotulo (`menu.leads` no idioma) e o icone (a chave no mapa la embaixo).
  //   Por isso o rename da tela e esta linha mais o icone, e nao uma troca de
  //   texto: mudar so o rotulo deixaria a URL dizendo `radar` para sempre.
  { id:'leads',         papeis:'*' },
  { id:'oportunidades', papeis:'*' },
  // ★★★ A Central fica em COMERCIAL e nao em PLATAFORMA: ela e do time que
  //   vende e entrega, nao do dono do sistema.
  { id:'central',       papeis:'*' },
  // ★★★★★ UM ITEM SO, desde a leva 43. Reunioes tinha entrada propria ao lado
  //   da Agenda, com a razao escrita de que "a agenda e o que vai acontecer e
  //   a reuniao e o que aconteceu". A razao estava certa e a conclusao nao:
  //   sao o mesmo fato em dois momentos, e duas entradas obrigavam a pessoa a
  //   saber em qual das duas procurar antes de procurar. Ele disse em 05/12:
  //   *"agenda e reunioes e a mesma coisa, elas devem estar unidas"*.
  //
  //   A tela de Reunioes continua existindo e continua sendo onde a IA
  //   trabalha: ela virou o DETALHE da agenda, aberta pelo calendario com
  //   `?id=` ou `?compromisso=`. Sair do menu nao e sumir.
  { id:'agenda',        papeis:'*' },
  { id:'propostas',     papeis:'*' },
  // ★★★ Contratos vem depois de propostas porque e o passo seguinte do
  //   caminho do dinheiro: proposta aceita, contrato assinado, sinal pago.
  { id:'contratos',     papeis:'*' },
  { grupo: 'configuracao' },
  { id:'catalogo',      papeis:['super_adm','dono','gestor'] },
  // ★★★ Closer tambem entra, e ve SO a propria comissao: quem vende tem
  //   direito de saber quanto ganhou sem pedir a ninguem. Quem garante o
  //   recorte e o servidor, nao este papel.
  { id:'comissoes',     papeis:'*' },
  // ★★★ Conexoes fica em CONFIGURACAO e e so do dono: conectar o WhatsApp da
  //   conta e decisao de quem responde por ela, nao de quem usa o canal.
  { id:'conexoes',      papeis:['super_adm','dono'] },
  // ★★★★★ RECEBIMENTO (leva 40) FICA AO LADO DE CONEXOES, e pelo mesmo
  //   motivo: as duas respondem "a que esta conta esta ligada". A diferenca
  //   e que o WhatsApp e de toda conta e o recebimento e de UMA, entao o
  //   item traz uma condicao, e nao so papel.
  // ★★★★ A CONDICAO EXISTE PARA O ITEM NAO SER PORTA PARA LUGAR NENHUM. Sem
  //   ela, todo dono de conta cliente veria "Recebimento" e levaria 403 ao
  //   clicar: item que recusa e pior que item ausente, porque a pessoa acha
  //   que perdeu um acesso que nunca teve.
  // ★★★ E ELA NAO E A TRANCA, e conforto. A tranca e o servidor, que exige
  //   dono E a marca na conta na entrada do roteador.
  { id:'recebimento',   papeis:['dono'],
    se: function (u) { return u && u.cuida_do_recebimento === true; } },
  // ★★★ Equipe e de quem ADMINISTRA a conta: dar e tirar acesso e decisao de
  //   quem responde por ela, pelo mesmo motivo das Conexoes logo acima.
  { id:'equipe',        papeis:['super_adm','dono'] },
  // ★★★ A ajuda fecha a lista, e e de todo mundo. Antes ela so existia dentro
  //   do painel da pessoa, onde quem esta perdido nao procura.
  { id:'ajuda',         papeis:'*' },
  { grupo: 'plataforma', papeis:['super_adm'] },
  // ★★★ a tela do dono da plataforma: quem usa o Scale, em que situacao, e
  //   o que da para mexer. Saiu do relogio na leva 16.
  { id:'contas',        papeis:['super_adm'] },
  { id:'planos',        papeis:['super_adm'], pronto: true },
  // ★★★★ SAIU DO RELOGIO NA LEVA 32: as tabelas `tickets` e `ticket_mensagens`
  //   existiam desde a quarta migracao, com indice para a fila, para a lista
  //   e para a conversa, e nunca receberam uma linha. O item ficou trinta e
  //   uma levas com relogio ao lado.
  { id:'tickets',       papeis:['super_adm'], pronto: true },
  // ★★★ a tela das mensagens que o sistema manda sozinho, por WhatsApp e por
  //   e-mail, com a resposta do canal. Saiu do relogio na leva 19.
  { id:'disparos',      papeis:['super_adm'] },
  { id:'saude',         papeis:['super_adm'], pronto: true },
  // ★★★★ A PRIMEIRA TELA DE PLATAFORMA QUE FICA PRONTA, e e esta por um
  //   motivo pratico: sem o certificado do banco la dentro, o Pix nao
  //   recebe, e ate agora o unico jeito de pôr o certificado no lugar era
  //   abrir terminal no servidor.
  // ★★★ `integracoes` SAIU DESTA LISTA na leva 40: ela estava marcada so
  //   para `super_adm`, e o super ADM nunca le esta lista (ele le a
  //   MENU_DO_SISTEMA, abaixo). Era item morto. A tela continua existindo,
  //   no menu dele.
];

// ════════════════════════════════════════════════════════════════════════
// O MENU DO DONO DO SISTEMA · outro menu, e nao o mesmo com itens escondidos
// ════════════════════════════════════════════════════════════════════════
// ★★★★★ DECISAO DELE, EM 03/12: *"o de super ADM ele nao precisa de ver nada
//   voltado ao trabalho em si, apenas a administracao do sistema"*. Ate a
//   leva 33 ele via os dezoito itens, e pior: as telas de trabalho mostravam
//   os negocios de TODAS as contas de TODOS os clientes, porque o escopo
//   dele devolvia `1=1`. O recorte foi consertado no `escopo.js`; isto aqui e
//   a outra metade, a tela.
//
// ★★★★ DOIS MENUS, E NAO UM COM `papeis` EM CADA ITEM. Escondendo item por
//   item, a lista continuaria sendo a do vendedor com buracos, e todo item
//   novo nasceria visivel para ele ate alguem lembrar de excluir. Com uma
//   lista propria, item novo de trabalho nao aparece para ele nunca, sem
//   ninguem lembrar de nada: e a mesma forma da lista de LIBERADOS do portao,
//   onde rota nova nasce protegida.
//
// ★★★ O `sistema` e o Inicio dele, e vem primeiro: quem abre o sistema pela
//   manha quer saber como vao os clientes, e e essa a primeira tela.
const MENU_DO_SISTEMA = [
  { id: 'sistema',      papeis: ['super_adm'] },
  { grupo: 'plataforma', papeis: ['super_adm'] },
  { id: 'contas',       papeis: ['super_adm'] },
  { id: 'planos',       papeis: ['super_adm'] },
  { id: 'tickets',      papeis: ['super_adm'] },
  { id: 'disparos',     papeis: ['super_adm'] },
  { id: 'saude',        papeis: ['super_adm'] },
  { id: 'integracoes',  papeis: ['super_adm'] },
];

const ICONES = {
  ajuda:'<circle cx="12" cy="12" r="10"></circle><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path>',
  sistema:'<path d="M3 3h7v7H3z"></path><path d="M14 3h7v7h-7z"></path><path d="M14 14h7v7h-7z"></path><path d="M3 14h7v7H3z"></path>',
  inicio:'<path d="M3 11l9-8 9 8"></path><path d="M5 10v10h14V10"></path>',
  oportunidades:'<path d="M3 6h18"></path><path d="M7 12h10"></path><path d="M10 18h4"></path>',
  /* leads: o antigo icone do Radar, mantido: a tela e a mesma, o nome e que mudou */
  leads:'<circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4.5"></circle><path d="M12 12l6.5-5"></path>',
  propostas:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path>',
  contratos:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path><path d="M8 16c1.5-2 3-2 4 0s2.5 2 4 0"></path>',
  catalogo:'<path d="M20 7H4"></path><path d="M20 12H4"></path><path d="M20 17H4"></path>',
  comissoes:'<path d="M12 1v22"></path><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>',
  conexoes:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"></path>',
  equipe:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>',
  recebimento:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="M7 10l5 5 5-5"></path><path d="M12 15V3"></path>',
  contas:'<path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path><path d="M9 21v-6h6v6"></path>',
  planos:'<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><path d="M7 7h.01"></path>',
  tickets:'<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>',
  disparos:'<path d="M22 2L11 13"></path><path d="M22 2l-7 20-4-9-9-4 20-7z"></path>',
  agenda:'<rect x="3" y="4" width="18" height="18" rx="2"></rect><path d="M16 2v4"></path><path d="M8 2v4"></path><path d="M3 10h18"></path>',
  reunioes:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
  central:'<path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>',
  saude:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>',
  integracoes:'<path d="M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8z"></path><path d="M15.5 7.5l3 3L22 7l-3-3"></path>',
};

// ★★★★ O NOME E TEXTO DE QUEM DIGITOU, e desde que cada um muda o proprio ele
//   nao entra no HTML sem passar por aqui.
const limpoNoMenu = (x) => String(x == null ? '' : x)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const iniciaisDe = (nome) => limpoNoMenu(String(nome || '').trim().split(/\s+/).slice(0, 2)
  .map((p) => Array.from(p)[0] || '').join('').toUpperCase() || '?');

// ═══════════════════════════════════════════════════════════════════════════
// O PAINEL DA PESSOA · um conteudo so, usado no topo e no pe
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★ ELE ABRE EM DOIS LUGARES e tem de ser identico nos dois. Escrito duas
//   vezes, basta acrescentar um item num deles para os dois passarem a
//   mostrar coisas diferentes conforme onde a pessoa clicou, e ninguem
//   entende por que.
function gotaDaPessoa() {
  const u = Sessao.usuario();
  const nome = limpoNoMenu(u.nome || 'Usuario');
  const papelCru = u.papel || 'closer';
  const papel = t('papel.' + papelCru);

  // ★★★ os itens que ainda nao existem aparecem apagados, nunca clicaveis.
  //   Item que leva a lugar nenhum ensina a pessoa a desconfiar do menu.
  // ★★★★ "Dados da empresa" SAIU DO RELOGIO na leva 21: ela e a tela onde o
  //   CPF/CNPJ e preenchido depois, porque so o telefone tranca a entrada. Ela
  //   ja existia como tela de onboarding e passou a servir aos dois casos, em
  //   vez de nascer uma tela paralela com o mesmo formulario.
  // icone: pessoa
  const meuNome =
    '<button type="button" class="gota-item" data-meu-nome="1">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>' +
      t('pessoa.nome') + '</button>';

  const meus =
    // ★★★ caminho ABSOLUTO: `base` e calculado dentro de `Menu.montar`, e esta
    //   funcao e outra. Usar `base` aqui seria um ReferenceError que mataria a
    //   gota do usuario inteira.
    '<a class="gota-item" href="/app/completar/">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path>' +
        '<path d="M9 21v-6h6v6"></path></svg>' +
      t('pessoa.dados') + '</a>';

  // ★★★ de todos os papeis: a senha que vaza pode ser a de qualquer um
  const seguranca =
    '<a class="gota-item" href="/app/seguranca/">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>' +
      t('pessoa.seguranca') + '</a>';

  // ★★★★ A AJUDA SAIU DO RELOGIO NA LEVA 32, e ela era promessa dupla: o item
  //   apagado aqui e a tela de Tickets no menu do super ADM. Uma precisa da
  //   outra para existir, porque pedido que ninguem atende e pior que nao ter
  //   onde pedir.
  const ajuda =
    '<a class="gota-item" href="/app/ajuda/">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="12" cy="12" r="10"></circle>' +
        '<path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"></path>' +
        '<path d="M12 17h.01"></path></svg>' +
      t('pessoa.ajuda') + '</a>';

  // ★★★★★ O PLANO SAIU DO RELOGIO NA LEVA 33, e com ele acabou a ultima
  //   promessa apagada do sistema. O item estava aqui desde a leva 14,
  //   prometendo "Planos" com um relogio ao lado: a tabela de planos existia
  //   desde a primeira migracao, a tela do super ADM nasceu na leva 28, e o
  //   cliente nunca teve onde ver o plano que paga, nem como trocar.
  //
  // ★★★★ SO QUEM DECIDE DINHEIRO VE O ITEM, e e a mesma regra da faixa de
  //   validade da leva 27: a rota que mostra o valor e do dono e do super
  //   ADM, por papel. Desenhar o item para um closer seria desenhar uma porta
  //   que responde 403, e porta que nao abre ensina a desconfiar do menu.
  //
  // ★★★ A LISTA DE ITENS APAGADOS FOI EMBORA INTEIRA junto com o item: array
  //   vazio que ninguem preenche e o lugar onde a proxima promessa apagada
  //   aparece sem ninguem decidir isso. E o nome dela nao se escreve aqui de
  //   proposito: a conferencia que cobra o fim da lista le o ARQUIVO, e um
  //   exemplo escrito em comentario responde por codigo que nao existe mais.
  //   Mesma licao da leva 28, quando um comentario meu citou um `el` com nome
  //   errado e a suite acusou, com razao.
  const plano = (papelCru === 'dono' || papelCru === 'super_adm')
    ? '<a class="gota-item" href="/app/assinatura/">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7z"></path></svg>' +
        t('pessoa.planos') + '</a>'
    : '';

  return '<div class="gota-quem">' + nome + '</div>' +
    '<div class="gota-email">' + limpoNoMenu(u.email) + '</div>' +
    '<div class="gota-papel">' + papel + '</div>' +
    '<div class="gota-risca"></div>' +
    meuNome +
    meus +
    plano +
    seguranca +
    ajuda +
    '<div class="gota-risca"></div>' +
    '<button class="gota-item sair" data-sair="1">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><path d="M16 17l5-5-5-5"></path><path d="M21 12H9"></path></svg>' +
      t('menu.sair') + '</button>';
}

const Menu = {
  montar(atual) {
    // ★★★★★ TODA TELA DO PAINEL PASSA POR AQUI, e por isso o idioma e aplicado
    //   neste ponto, uma vez, no lugar de uma chamada repetida em quinze
    //   arquivos. As telas do painel montam o HTML por JavaScript e chamam
    //   `t()` enquanto escrevem, mas o pedaco ESTATICO delas (um `select` que
    //   so tem as opcoes montadas, um `aria-label` no HTML) ficava de fora.
    //
    //   Foi assim que o `aria-label="Mes"` do painel passou dezessete levas
    //   preso em portugues, com a chave `pnl.mes` ja traduzida no dicionario,
    //   esperando alguem usar. Um leitor de tela em ingles anunciava "Mes".
    if (window.Idioma && window.Idioma.aplicar) window.Idioma.aplicar();

    // ★★★ as faixas ambares de aviso: conta incompleta (hoje, so o super
    //   ADM a ve) e validade acabando. Quem ja esta travado ve o modal, que
    //   vem do `chamar()`. Nao espera a resposta: a tela nao depende disso.
    if (window.avisarOQuePrecisa) window.avisarOQuePrecisa();

    const papel = (Sessao.usuario().papel) || 'closer';
    // ★★★ a lista e escolhida pelo papel, e nao filtrada: o dono do sistema tem
    //   a dele, com a administracao e nada de trabalho.
    const lista = papel === 'super_adm' ? MENU_DO_SISTEMA : MENU;
    // ★★★★ A VOLTA ATE /app/ E CONTADA, nao chutada. A versao anterior
    //   assumia um nivel so, e em /app/oportunidades/nova/ a logo e todos os
    //   links do menu apontavam um nivel acima do que deviam: a imagem some
    //   e os itens levam para lugar nenhum. Peguei olhando a tela, porque
    //   imagem quebrada nao da erro no console nem falha em teste de rota.
    const partes = (window.location.pathname.split('/app/')[1] || '').split('/').filter(Boolean);
    // ★★ o ultimo pedaco com ponto e um arquivo, nao uma pasta: /app/index.html
    //   esta na raiz do app, e contar o arquivo mandaria um nivel a mais.
    if (partes.length && partes[partes.length - 1].indexOf('.') >= 0) partes.pop();
    const base = '../'.repeat(partes.length);
    let html = '';
    for (const it of lista) {
      if (it.grupo) {
        if (it.papeis && it.papeis.indexOf(papel) < 0) continue;
        html += '<div class="sb-grupo">' + t('menu.' + it.grupo) + '</div>';
        continue;
      }
      if (it.papeis !== '*' && it.papeis.indexOf(papel) < 0) continue;
      // ★★★★ A CONDICAO DO ITEM, quando ele tem uma (leva 40). Vem depois do
      //   papel de proposito: papel primeiro, porque e o que manda, e a
      //   condicao so afina dentro do papel que ja passou.
      if (it.se && !it.se(Sessao.usuario() || {})) continue;

      const icone = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[it.id] || '') + '</svg>';

      // ★★★★ TELA QUE AINDA NAO EXISTE NAO VIRA LINK. Link para pagina que
      //   nao foi publicada leva a um 404 do proprio GitHub, em ingles e sem
      //   nada do sistema na tela: a pessoa acha que quebrou tudo. Apagado e
      //   com a palavra "em breve" ela entende que e so o que falta chegar.
      if (it.pronto === false) {
        // ★★★★ ICONE, NAO ETIQUETA DE TEXTO. "em breve" cabia na largura da
        //   lateral; "coming soon" e "proximamente" nao, e o item era
        //   cortado em duas das tres linguas. Largura fixa com texto
        //   traduzivel dentro so funciona ate alguem traduzir. O `title`
        //   conta o que o icone quer dizer, no idioma de quem le.
        html += '<div class="sb-item sb-em-breve" title="' + t('menu.embreve') + '">' +
                '<span class="sb-ico">' + icone + '</span>' +
                '<span class="sb-txt">' + t('menu.' + it.id) + '</span>' +
                '<svg class="sb-breve" width="13" height="13" viewBox="0 0 24 24" fill="none" ' +
                'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<circle cx="12" cy="12" r="10"></circle><path d="M12 7v5l3 2"></path></svg></div>';
        continue;
      }

      // ★★★ `inicio` e a raiz de `/app/`; o `sistema` e uma tela como as
      //   outras, e e o Inicio de quem administra o sistema.
      const destino = it.id === 'inicio' ? base : base + it.id + '/';
      html += '<a href="' + destino + '" class="sb-item' + (it.id === atual ? ' ativo' : '') + '">' +
        '<span class="sb-ico">' + icone + '</span>' +
        '<span class="sb-txt">' + t('menu.' + it.id) + '</span></a>';
    }

    const u = Sessao.usuario();
    const nome = limpoNoMenu(u.nome || 'Usuario');
    const iniciais = iniciaisDe(u.nome || 'Usuario');
    const papelNaTela = t('papel.' + (u.papel || 'closer'));

    document.getElementById('sidebar').innerHTML =
      '<div class="sb-marca"><img src="' + base + 'assets/logo-128.png" alt="">' +
        '<span>Lider <i>Scale</i></span></div>' +
      '<nav class="sb-menu">' + html + '</nav>' +
      '<div class="sb-rodape">' +
        '<div class="canto canto-pe">' +
          '<button class="sb-pessoa" id="btnPessoaPe">' +
            '<span class="bolha">' + iniciais + '</span>' +
            '<span class="sb-pessoa-txt"><span class="quem">' + nome + '</span>' +
            '<span class="papel">' + papelNaTela + '</span></span>' +
          '</button>' +
          '<div class="gota gota-larga gota-acima" id="gotaPessoaPe">' + gotaDaPessoa() + '</div>' +
        '</div>' +
      '</div>';

    // ═══════════════════════════════════════════════════════════════════
    // A BARRA DE BAIXO, NO CELULAR (leva 55)
    // ═══════════════════════════════════════════════════════════════════
    // ★★★★★ ELA SAI DA MESMA LISTA, e isso nao e economia de codigo: uma
    //   segunda lista com os itens do celular divergiria da lateral no dia
    //   em que uma tela nova entrasse numa e nao na outra, e a pessoa teria
    //   dois menus diferentes no mesmo sistema conforme o tamanho da tela.
    //   Aqui sao os QUATRO PRIMEIROS itens que esta pessoa ve, e o quinto
    //   lugar e o "Mais", que abre a lateral inteira.
    //
    // ★★★★ Quatro, e nao cinco ou seis: num aparelho de 390px cada lugar
    //   fica com 78px, e o rotulo de tres deles ja e justo nesse espaco. O
    //   quinto item empurraria todos para 65px e cortaria o texto.
    //
    // ★★★ A ORDEM E A DO MENU, que ja foi decidida uma vez e esta escrita la
    //   em cima: o caminho do dinheiro, procurar, conversar, propor, fechar.
    //   Os quatro primeiros do comercial sao Inicio, Radar, Oportunidades e
    //   Central, e e com eles que o dia comeca.
    const curto = function (id) {
      const k = 'menu.pe.' + id;
      const v = t(k);
      return v === k ? t('menu.' + id) : v;
    };
    const iconeDe = function (id, tam) {
      return '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" fill="none" ' +
        'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        (ICONES[id] || '') + '</svg>';
    };
    // ★★★ item que ainda nao existe NAO entra: um lugar da barra de baixo que
    //   nao leva a lugar nenhum custa um quinto da navegacao do celular.
    const noPe = lista.filter(function (it) {
      if (it.grupo || it.pronto === false) return false;
      if (it.papeis !== '*' && it.papeis.indexOf(papel) < 0) return false;
      if (it.se && !it.se(Sessao.usuario() || {})) return false;
      return true;
    }).slice(0, 4);

    let pe = '';
    for (const it of noPe) {
      const destino = it.id === 'inicio' ? base : base + it.id + '/';
      pe += '<a href="' + destino + '" class="pe-item' + (it.id === atual ? ' ativo' : '') + '">' +
        iconeDe(it.id, 20) + '<span class="pe-txt">' + curto(it.id) + '</span></a>';
    }
    pe += '<button class="pe-item" id="btnMais" aria-label="' + t('menu.mais') + '">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 7h16"></path><path d="M4 12h16"></path><path d="M4 17h16"></path></svg>' +
      '<span class="pe-txt">' + t('menu.mais') + '</span></button>';

    let barraPe = document.querySelector('.barra-pe');
    if (!barraPe) {
      barraPe = document.createElement('nav');
      barraPe.className = 'barra-pe';
      document.body.appendChild(barraPe);
    }
    barraPe.innerHTML = pe;

    let fundo = document.querySelector('.sb-fundo');
    if (!fundo) {
      fundo = document.createElement('div');
      fundo.className = 'sb-fundo';
      document.body.appendChild(fundo);
    }

    /* ★★★★ ABRIR E FECHAR MEXEM NOS DOIS JUNTOS, numa funcao so: enquanto
       eram duas linhas soltas, dava para a lateral ficar aberta com o fundo
       apagado, e o toque fora nao fechava mais nada. */
    const lateral = document.getElementById('sidebar');
    const mostrarMenu = function (abrir) {
      lateral.classList.toggle('aberta', abrir);
      fundo.classList.toggle('aberto', abrir);
    };
    document.getElementById('btnMais').addEventListener('click', function (e) {
      e.stopPropagation();
      mostrarMenu(!lateral.classList.contains('aberta'));
    });
    fundo.addEventListener('click', function () { mostrarMenu(false); });
    /* ★★★ tocar num item da lateral fecha: na tela que ja esta aberta o link
       nao navega para lugar nenhum, e sem isto a lateral ficaria por cima do
       que a pessoa queria ver. */
    lateral.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { mostrarMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') mostrarMenu(false);
    });

    // ═══════════════════════════════════════════════════════════════════
    // O CANTO SUPERIOR DIREITO · globo e pessoa, como no Lider 10
    // ═══════════════════════════════════════════════════════════════════
    // ★★★★ O MESMO CANTO EM TODA TELA. Controle que muda de lugar conforme
    //   a pagina obriga a pessoa a procurar de novo a cada tela; o canto
    //   superior direito e onde a mao ja vai sozinha.
    const topoDir = document.querySelector('.topo-dir');
    // ★★★★★ ACRESCENTA, NAO SUBSTITUI, E ISSO FOI UM BUG DE VERDADE.
    //   Enquanto esta linha era `topoDir.innerHTML = ...`, o menu APAGAVA o
    //   que a propria tela tinha posto ali. A tela de Oportunidades declara
    //   o botao "Nova oportunidade" dentro de `.topo-dir`; o menu montava
    //   depois e levava o botao junto. A linha seguinte do script da tela
    //   escrevia nesse botao, que ja nao existia, e morria com
    //   `Cannot set properties of null`. Dali para baixo NADA rodava: a
    //   lista nunca era buscada e a tela ficava no esqueleto para sempre,
    //   sem nem uma mensagem de erro, porque quem mostraria o erro tambem
    //   nao chegou a rodar.
    //
    //   A tela nao podia saber disso: do ponto de vista dela, o botao estava
    //   no HTML. Entao o conserto e aqui, onde o estrago nascia, e nao na
    //   tela que foi vitima dele.
    // ★★★ O GUIA DESTA TELA, a um clique. So no computador: no celular o topo
    //   ja esta cheio, e a ajuda mora no menu. O dono do sistema nao ve, porque
    //   as telas dele nao tem guia publico. O icone e o livro aberto.
    const tela = partes[0] || 'inicio';
    const guiaDaTela = papel === 'super_adm' || tela === 'ajuda' ? '' :
      '<a class="canto-btn guia-da-tela" id="btnGuia" href="' + base + 'ajuda/?tela=' + encodeURIComponent(tela) + '" ' +
        'title="' + t('menu.guia') + '" aria-label="' + t('menu.guia') + '">' +
        '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"></path><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"></path></svg></a>';
    if (topoDir && !document.getElementById('btnGlobo')) {
      topoDir.insertAdjacentHTML('beforeend',
        guiaDaTela +
        '<div class="canto">' +
          '<button class="canto-btn" id="btnGlobo" title="' + t('menu.idioma') + '" aria-label="' + t('menu.idioma') + '">' +
            '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="12" r="10"></circle>' +
              '<path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path>' +
              '<path d="M2 12h20"></path>' +
            '</svg>' +
          '</button>' +
          '<div class="gota" id="gotaIdioma">' +
            '<div class="gota-titulo">' + t('menu.idioma') + '</div>' +
            Idioma.IDIOMAS.map(function (i) {
              return '<button class="gota-item' + (i.id === Idioma.escolhido() ? ' atual' : '') +
                '" data-lang="' + i.id + '">' +
                '<span class="gota-sigla">' + i.bandeira + '</span>' + i.nome +
                (i.id === Idioma.escolhido()
                  ? '<svg class="gota-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 6L9 17l-5-5"></path></svg>'
                  : '') +
                '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="canto">' +
          '<button class="canto-pessoa" id="btnPessoa" aria-label="' + nome + '">' +
            '<span class="bolha">' + iniciais + '</span>' +
          '</button>' +
          '<div class="gota gota-larga" id="gotaPessoa">' + gotaDaPessoa() + '</div>' +
        '</div>');

      // ★★★ so uma gota aberta por vez, e clique fora fecha. Duas abertas ao
      //   mesmo tempo se sobrepoem, e gota que nao fecha vira obstaculo.
      function fecharGotas(menos) {
        document.querySelectorAll('.gota').forEach(function (g) {
          if (g !== menos) g.classList.remove('aberta');
        });
      }
      function ligarGota(botao, gota) {
        document.getElementById(botao).addEventListener('click', function (e) {
          e.stopPropagation();
          const g = document.getElementById(gota);
          const estava = g.classList.contains('aberta');
          fecharGotas();
          if (!estava) g.classList.add('aberta');
        });
      }
      ligarGota('btnGlobo', 'gotaIdioma');
      ligarGota('btnPessoa', 'gotaPessoa');
      ligarGota('btnPessoaPe', 'gotaPessoaPe');
      document.addEventListener('click', () => fecharGotas());
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharGotas(); });
      document.querySelectorAll('.gota').forEach(function (g) {
        g.addEventListener('click', (e) => e.stopPropagation());
      });

      document.querySelectorAll('#gotaIdioma .gota-item').forEach(function (b) {
        b.addEventListener('click', () => Idioma.trocar(b.dataset.lang));
      });
      document.querySelectorAll('[data-sair]').forEach((b) => b.addEventListener('click', sair));
      document.querySelectorAll('[data-meu-nome]').forEach((b) => b.addEventListener('click', function () {
        fecharGotas();
        mostrarMenu(false);
        Menu.meuNome();
      }));
    }

    // ★★★★ a casca dos modais e a chegada da tela entram por aqui, e nao por
    //   uma linha em cada uma das telas: tela nova ja nasce com elas.
    if (!document.getElementById('scriptCamadas')) {
      const c = document.createElement('script');
      c.id = 'scriptCamadas';
      c.src = base + 'assets/camadas.js';
      document.body.appendChild(c);
    }

    async function sair() {
      try { await chamar('/auth/sair', { method: 'POST' }); } catch (e) {}
      Sessao.limpar();
      window.location.href = base + 'login/';
    }

  },
  // ═══════════════════════════════════════════════════════════════════════
  // O MEU NOME · cada um muda o proprio, de qualquer tela
  // ═══════════════════════════════════════════════════════════════════════
  // ★★★★ A JANELA DIZ ONDE O NOME APARECE. Quem prospecta se apresenta com ele
  //   no WhatsApp, e ali sai so o primeiro nome.
  meuNome() {
    let g = document.getElementById('gavetaMeuNome');
    if (!g) {
      g = document.createElement('div');
      g.className = 'gaveta';
      g.id = 'gavetaMeuNome';
      g.innerHTML = '<div class="gaveta-folha"><h2>' + t('pessoa.nome') + '</h2>' +
        '<div class="sub">' + t('mn.sub') + '</div><div id="mnAviso"></div>' +
        '<div class="campo"><label for="mnNome">' + t('mn.campo') + '</label>' +
          '<input id="mnNome" type="text" maxlength="120" autocomplete="name">' +
          '<div class="ajuda">' + t('mn.dica') + '</div></div>' +
        '<div class="pe"><button type="button" class="btn btn-secundario" id="mnFechar">' + t('eq.fechar') + '</button>' +
          '<button type="button" class="btn btn-principal" id="mnSalvar">' + t('eq.salvar') + '</button></div></div>';
      document.body.appendChild(g);
      const fechar = function () { g.classList.remove('aberta'); };
      g.addEventListener('click', function (ev) { if (ev.target === g) fechar(); });
      document.getElementById('mnFechar').addEventListener('click', fechar);

      const botao = document.getElementById('mnSalvar');
      const campo = document.getElementById('mnNome');
      const salvar = async function () {
        if (botao.disabled) return;
        botao.disabled = true;
        botao.textContent = t('eq.salvando');
        Menu.avisoDoNome('', '');
        try {
          const r = await chamar('/auth/eu', { method: 'PATCH', body: JSON.stringify({ nome: campo.value }) });
          Menu.nomeNovo(r.nome);
          campo.value = r.nome;
          Menu.avisoDoNome('certo', Menu.fraseDoNome(r.mensagens));
          botao.style.display = 'none';
          if (window.Camadas) window.Camadas.esquecer(g);
        } catch (e) {
          Menu.avisoDoNome('erro', e.message);
        } finally {
          botao.disabled = false;
          botao.textContent = t('eq.salvar');
        }
      };
      botao.addEventListener('click', salvar);
      campo.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); salvar(); } });
      // mexeu de novo depois de salvar: o botao volta
      campo.addEventListener('input', function () { botao.style.display = ''; });
    }
    Menu.avisoDoNome('', '');
    document.getElementById('mnSalvar').style.display = '';
    document.getElementById('mnNome').value = Sessao.usuario().nome || '';
    g.classList.add('aberta');
  },
  // icones: alerta e certo
  avisoDoNome(tom, texto) {
    document.getElementById('mnAviso').innerHTML = !texto ? '' :
      '<div class="aviso aviso-' + tom + '" role="' + (tom === 'erro' ? 'alert' : 'status') + '">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto">' +
      (tom === 'certo' ? '<path d="M20 6L9 17l-5-5"></path>' : '<circle cx="12" cy="12" r="10"></circle><path d="M12 8v5"></path><path d="M12 16h.01"></path>') +
      '</svg><span>' + limpoNoMenu(texto) + '</span></div>';
  },
  fraseDoNome(mensagens) {
    return t('mn.salvo') + (mensagens > 0 ? ' ' + tn('mn.agendadas', { n: mensagens }) : '');
  },
  /* o nome guardado e o que ja esta desenhado mudam juntos, sem recarregar */
  nomeNovo(nome) {
    const u = Sessao.usuario();
    if (!nome || u.nome === nome) return;
    u.nome = nome;
    Sessao.guardar(Sessao.token(), u);
    document.querySelectorAll('.gota-quem, .sb-pessoa .quem').forEach(function (e) { e.textContent = nome; });
    document.querySelectorAll('.sb-pessoa .bolha, .canto-pessoa .bolha').forEach(function (e) { e.innerHTML = iniciaisDe(nome); });
    const topo = document.getElementById('btnPessoa');
    if (topo) topo.setAttribute('aria-label', nome);
    window.dispatchEvent(new CustomEvent('nome-mudou', { detail: { nome: nome } }));
  },

  /* a faixa do topo da tela, igual em todas: o nome e uma frase do que ha ali */
  faixa(titulo, texto) {
    const limpo = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<div class="faixa-painel"><h2>' + limpo(titulo) + '</h2><p>' + limpo(texto) + '</p></div>';
  },

  /* ★★★★ OS NUMEROS SOBEM ATE O VALOR, uma vez por visita. O texto certo ja
     esta na tela antes de comecar e volta letra por letra no fim: se a
     animacao nao rodar, ninguem perde nada. */
  contar() {
    if (this.contou) return;
    this.contou = true;
    if (typeof window.requestAnimationFrame !== 'function' || !window.matchMedia ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const alvos = Array.from(document.querySelectorAll('.metrica .val')).map(function (e) {
      const certo = e.textContent;
      const m = certo.match(/[\d.]*\d(,\d+)?/);
      if (!m) return null;
      const casas = m[1] ? m[1].length - 1 : 0;
      return { e: e, certo: certo, de: m[0], casas: casas, v: Number(m[0].replace(/\./g, '').replace(',', '.')) };
    }).filter(function (x) { return x && x.v > 0; });
    const t0 = window.performance.now();
    (function passo(agora){
      const p = Math.min(1, Math.max(0, (agora - t0) / 750));
      const curva = 1 - Math.pow(1 - p, 3);
      alvos.forEach(function (x) {
        x.e.textContent = p === 1 ? x.certo : x.certo.replace(x.de,
          (x.v * curva).toLocaleString('pt-BR', { minimumFractionDigits: x.casas, maximumFractionDigits: x.casas }));
      });
      if (p < 1) window.requestAnimationFrame(passo);
    }(t0));
  },
};

window.Menu = Menu;
