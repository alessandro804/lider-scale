// ═══════════════════════════════════════════════════════════════════════════
// SESSAO · o token, e o fetch que o carrega sozinho
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O `fetch` GLOBAL E INTERCEPTADO, mesmo padrao do painel do Lider 10.
//   A alternativa seria um wrapper com nome, lembrado em cada uma das
//   centenas de chamadas que este sistema vai ter. A primeira que alguem
//   esquecer sai sem token e volta 401, e o erro aparece longe da causa.
//   Interceptando, nao ha o que esquecer.
//
// ★★★★ SO INJETA NO NOSSO DOMINIO. Um interceptador que carimba o token em
//   toda chamada manda a credencial para qualquer endereco que a pagina
//   chamar, inclusive um de terceiro.
'use strict';

const API = 'https://api.scale.lidercommerce.com.br';

// ★★★ O client_id do Google NAO e segredo: ele aparece no proprio HTML de
//   qualquer site que use entrada pelo Google. O que e segredo e o client
//   secret, e esse nunca sai do servidor.
const GOOGLE_CLIENT_ID = '698085493925-3m2mjl8j0c4pk2vqlhh753l65movkhl1.apps.googleusercontent.com';
const CHAVE_TOKEN = 'scale_token';
const CHAVE_USUARIO = 'scale_usuario';

(function interceptarFetch(){
  const original = window.fetch;
  window.fetch = function (entrada, opcoes) {
    opcoes = opcoes || {};
    const url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
    if (url.indexOf(API) === 0) {
      const t = localStorage.getItem(CHAVE_TOKEN);
      if (t) {
        const h = new Headers(opcoes.headers || (entrada && entrada.headers) || {});
        if (!h.has('Authorization')) h.set('Authorization', 'Bearer ' + t);
        opcoes = Object.assign({}, opcoes, { headers: h });
      }
    }
    return original.call(this, entrada, opcoes);
  };
})();

const Sessao = {
  guardar(token, usuario) {
    localStorage.setItem(CHAVE_TOKEN, token);
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario || {}));
  },
  token() { return localStorage.getItem(CHAVE_TOKEN); },
  usuario() {
    try { return JSON.parse(localStorage.getItem(CHAVE_USUARIO) || '{}'); }
    catch (e) { return {}; }
  },
  limpar() {
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_USUARIO);
  },
  // ★★★ Manda para o login quem nao tem token. Usado no topo de toda tela
  //   que exige sessao, antes de desenhar qualquer coisa.
  exigir() {
    if (!this.token()) { window.location.href = '/app/login/'; return false; }
    return true;
  },
  // ★★★★ A VOLTA DEPOIS DO LOGIN, so para quem chegou de fora com um pedido na
  //   mao (a ligacao com a Respondiva, ou os pedidos ao suporte). Sem isto o
  //   login leva para o Inicio e o pedido se perde. So vale um endereco DESTAS telas, por quinze minutos e
  //   nesta aba: guardar qualquer endereco faria do nosso login um trampolim.
  guardarVolta() {
    sessionStorage.setItem('scale_volta', JSON.stringify({
      para: window.location.pathname + window.location.search, ate: Date.now() + 900000 }));
  },
  esquecerVolta() { sessionStorage.removeItem('scale_volta'); },
  depoisDoLogin(padrao) {
    let v = null;
    try { v = JSON.parse(sessionStorage.getItem('scale_volta') || 'null'); } catch (e) { v = null; }
    const vale = v && v.ate > Date.now() && /^\/app\/(respondiva\/\?|ajuda\/\?pedidos=1$)/.test(String(v.para));
    return vale ? v.para : padrao;
  },
};

// ── chamada a API, com o erro ja tratado ───────────────────────────────────
// ★★★ 401 em qualquer lugar significa sessao vencida: limpa e volta ao login
//   sem perguntar, porque nao ha o que a pessoa possa fazer na tela atual.
/* ★★★★★ O TETO DE QUEM ESPERA A IA (leva 78). Fica aqui, e nao solto em
   cada tela, porque o numero tem de ser o MESMO em todas: o closer que
   estima pelo levantamento e o que estima pela reuniao esperam a mesma
   coisa, e descobrir isso tela a tela e como o front acumula divergencia.

   ★★★★ Ele e maior do que o teto do servidor de proposito: assim quem
   desiste primeiro e o SERVIDOR, que sabe dizer por que (a IA nao respondeu,
   o provedor recusou, a resposta veio cortada). O navegador desistindo antes
   troca um motivo de verdade por "demorou demais". */
const TEMPO_IA = 210000;

/* ★★★ os modais desta folha chegam com o mesmo movimento dos do painel, e
   rolam quando o celular e baixo: centralizado sem rolagem, o topo e o botao
   ficavam os dois fora da tela com o teclado aberto. */
function chegarModal(fundo) {
  const folha = fundo.firstElementChild;
  if (!folha) return;
  fundo.style.overflowY = 'auto';
  fundo.style.alignItems = 'flex-start';
  folha.style.margin = 'auto';
  if (typeof folha.animate !== 'function') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  folha.animate([{ transform: 'translateY(26px) scale(.97)' }, { transform: 'none' }],
    { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

async function chamar(caminho, opcoes) {
  // ★★★★★ FALHA DE REDE NAO PODE SUBIR CRUA ATE A TELA. Sem este try, o
  //   navegador joga "TypeError: Failed to fetch" na caixa de erro: ingles,
  //   linguagem de programador, e nada que diga a pessoa o que fazer. Vale
  //   para quando o sistema esta fora e tambem para quando e a internet dela.
  //
  // ★★★ O TEMPO LIMITE E DAQUI, nao do navegador. Sem ele, uma chamada pode
  //   ficar pendurada por minutos com o botao travado em "Entrando", e a
  //   pessoa nao sabe se espera ou se desistiu.
  // ★★★★★ OPCOES TEM DE SER OBJETO, E ISTO RECUSA EM ALTO E BOM SOM. Escrito
  //   `chamar('/x', 'PUT', corpo)`, o `'PUT'` cai aqui, o `Object.assign`
  //   espalha as LETRAS dele ({0:'P',1:'U',2:'T'}), o navegador nao entende
  //   nenhuma, o terceiro argumento some, e o pedido sai como GET. Nada
  //   estoura: a tela escreve "salvo" e nada foi salvo.
  //
  //   Foi assim que quatro acoes ficaram mortas no navegador, das levas 35,
  //   37 e 38, sem ninguem perceber. Quem conserta de verdade e a conferencia
  //   estatica da varredura do front, que pega antes de subir; isto aqui e a
  //   rede embaixo, para o dia em que alguem escrever a quinta.
  if (opcoes != null && (typeof opcoes !== 'object' || Array.isArray(opcoes))) {
    console.error('[chamar] as opcoes precisam ser um objeto, e vieram como '
      + (Array.isArray(opcoes) ? 'lista' : typeof opcoes)
      + '. Use chamar(caminho, { method, body }).');
    throw new Error('Não foi possível completar esta ação. Tente de novo em instantes.');
  }

  /* ★★★★★ VINTE SEGUNDOS SERVE PARA CRUD, E NAO PARA A IA (leva 78). Ele
     viu "O sistema demorou demais para responder" ao estimar um projeto, e o
     corte era NOSSO, aqui: todo pedido morria aos 20 segundos, inclusive o
     que espera um modelo escrever modulos, premissas, riscos, perguntas,
     faixa e bonus.

     ★★★★★ E O PIOR NAO ERA O ERRO: o servidor CONTINUAVA trabalhando e
     gravava a estimativa depois que o navegador ja tinha desistido. O
     closer via um erro, clicava de novo, e nascia uma segunda estimativa
     para a mesma oportunidade. Com o bonus congelado desde a leva 77, o
     bonus da estimativa invisivel e o que vale.

     ★★★★ Entao o teto passa a ser POR CHAMADA. O padrao continua curto, que
     e o certo para salvar um campo: pedido que trava segurando a tela e tao
     ruim quanto pedido cortado cedo. Quem espera a IA pede o seu proprio. */
  /* ★★★★★ O MOVIMENTO DE ESPERA MORA AQUI (leva 126), e por isso toda tela tem.
     `quieto` e para quem ja desenha a propria espera, ou pergunta sozinho de
     tempos em tempos: esse nao pode por um cartao na frente de quem trabalha. */
  const chegou = window.Espera && !(opcoes && opcoes.quieto) ? window.Espera.comecar() : null;
  let r;
  try {
    const corta = new AbortController();
    const tempo = Math.max(1000, Number(opcoes && opcoes.tempo) || 20000);
    const relogio = setTimeout(() => corta.abort(), tempo);
    try {
      /* ★★★ `tempo` e nosso e nao do `fetch`: passado adiante, ele viraria
         uma chave desconhecida no pedido. Sai aqui. */
      const limpas = Object.assign({}, opcoes || {});
      delete limpas.tempo;
      delete limpas.quieto;
      r = await fetch(API + caminho, Object.assign({
        headers: { 'Content-Type': 'application/json' },
        signal: corta.signal,
      }, limpas));
    } finally { clearTimeout(relogio); if (chegou) chegou(); }
  } catch (falha) {
    const e = new Error(
      falha && falha.name === 'AbortError'
        ? 'O sistema demorou demais para responder. Tente de novo em instantes.'
        : 'Não foi possível falar com o sistema. Confira sua conexão com a internet e tente de novo em instantes.'
    );
    e.rede = true;
    // o detalhe tecnico fica no console, para quem for investigar
    console.error('[rede] ' + caminho + ': ' + (falha && falha.message ? falha.message : falha));
    throw e;
  }

  if (r.status === 401 && !String(caminho).startsWith('/auth/entrar')) {
    Sessao.limpar();
    window.location.href = '/app/login/';
    throw new Error('sessao');
  }

  let dados = null;
  try { dados = await r.json(); } catch (e) { dados = null; }

  // ★★★★★ CADASTRO INCOMPLETO E TRATADO AQUI, UMA VEZ, PARA TODAS AS TELAS.
  //   O servidor recusa as rotas de trabalho com 403 e o campo `completar`
  //   dizendo o que falta (leva 20). Tratar isso em cada tela seria pedir
  //   que quem escreve a proxima tela lembre da regra; aqui a tela nova
  //   nasce protegida sem uma linha.
  //
  // ★★★★ E ISSO SOBREVIVE AO F5, que era o buraco antigo: a protecao era uma
  //   linha de JavaScript na tela inicial, e bastava digitar outra URL. Agora
  //   a primeira chamada de dados de QUALQUER tela leva 403, e o modal abre
  //   de novo, porque a recusa vem do servidor e nao da memoria do navegador.
  //
  //   `/cadastro/completar` fica de fora de proposito: e a propria rota que
  //   resolve, e abrir o modal por causa do erro dela entraria em laco.
  if (r.status === 403 && dados && Array.isArray(dados.completar) && dados.completar.length
      && String(caminho).indexOf('/cadastro/completar') < 0) {
    if (window.Cadastro && window.Cadastro.exigir) window.Cadastro.exigir(dados.completar);
  }

  // ★★★★★ A CONTA VENCIDA (leva 25) ENTRA PELO MESMO LUGAR, e nenhuma tela
  //   precisa saber dela: o servidor manda `conta_vencida` junto da recusa e
  //   o modal abre aqui. Tela nova nasce protegida sem escrever uma linha,
  //   que foi o que a leva 20 estabeleceu.
  //
  // ★★★★ E ELE GANHA DO MODAL DO CADASTRO porque o portao pergunta nesta
  //   ordem: vencida primeiro. Abrir o pedido do telefone para quem expirou
  //   mandaria a pessoa preencher um campo e continuar trancada.
  if (r.status === 403 && dados && dados.conta_vencida) {
    if (window.Vencida && window.Vencida.avisar) window.Vencida.avisar(dados);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // ★★★★★ O CPF/CNPJ PEDIDO NO MEIO DA TAREFA, E A ACAO REPETIDA SOZINHA.
  //   Decisao dele (leva 21): so o telefone tranca a entrada, e o documento e
  //   pedido quando um papel sai para o cliente. Para isso nao virar um
  //   empurra-empurra, o fluxo tem de ser invisivel: a pessoa clica em
  //   "Baixar PDF", preenche o CNPJ, e o PDF baixa. Sem voltar, sem clicar de
  //   novo, sem descobrir onde fica a tela de cadastro.
  //
  //   E por isso que isto mora no `chamar()`: ele e o unico lugar que sabe
  //   QUAL chamada estava sendo feita e consegue refaze-la. Uma tela nova
  //   ganha esse comportamento sem escrever uma linha.
  //
  // ★★★★ `naoRepetir` EVITA O LACO: se a chamada repetida tambem devolver
  //   `pedir_documento`, algo esta errado do outro lado, e insistir abriria o
  //   pedido para sempre. Uma repeticao e ajuda; duas e defeito.
  if (r.status === 403 && dados && dados.pedir_documento
      && !(opcoes && opcoes.naoRepetir)
      && String(caminho).indexOf('/cadastro/completar') < 0) {
    const vinculou = window.Documento && window.Documento.pedir
      ? await window.Documento.pedir()
      : false;
    if (vinculou) {
      return await chamar(caminho, Object.assign({}, opcoes || {}, { naoRepetir: true }));
    }
    // ★★★ desistiu: o erro segue o caminho normal, e a tela mostra a frase do
    //   servidor, que ja diz o que fazer.
  }

  // ═════════════════════════════════════════════════════════════════════════
  // ★★★★★ O MESMO DESENHO, AGORA PARA O DOCUMENTO DO CLIENTE (leva 98). O de
  //   cima e o CNPJ da CASA, pedido uma vez por conta. Este e o CPF ou CNPJ de
  //   QUEM VAI ASSINAR, e muda a cada negocio.
  //
  //   Mora aqui pela razao de sempre: `chamar()` e o unico que sabe qual
  //   chamada foi recusada e consegue refaze-la. Enviar contrato, baixar o PDF
  //   e fechar a proposta recusam pelo mesmo motivo, e nenhuma das tres telas
  //   escreve uma linha para ganhar o pedido de um campo.
  //
  // ★★★★★ E SO ABRE QUANDO UM CAMPO RESOLVE. O servidor manda
  //   `pedir_documento_cliente` apenas nesse caso; quando o texto tem mais de
  //   uma lacuna, preencher o documento nao destrava, e abrir o pedido ali
  //   seria fazer a pessoa digitar para continuar barrada. Nesses casos o erro
  //   segue o caminho normal e a tela mostra a frase, que diz para abrir o
  //   contrato e consertar o texto.
  //
  // ★★★★ O ALVO VEM DA RESPOSTA, nao do caminho: no fechamento da proposta o
  //   contrato e desfeito junto com a transacao, entao quem recebe o numero e
  //   a oportunidade. O contrato, quando existe, e o alvo melhor, porque o
  //   PATCH dele ainda fecha a lacuna do texto.
  if (r.status === 409 && dados && dados.pedir_documento_cliente
      && !(opcoes && opcoes.naoRepetir)) {
    const alvo = dados.contrato_id
      ? { caminho: '/contratos/' + dados.contrato_id }
      : (dados.oportunidade_id ? { caminho: '/oportunidades/' + dados.oportunidade_id } : null);
    if (alvo && window.DocumentoDoCliente && window.DocumentoDoCliente.pedir) {
      const vinculou = await window.DocumentoDoCliente.pedir(alvo.caminho);
      if (vinculou) {
        return await chamar(caminho, Object.assign({}, opcoes || {}, { naoRepetir: true }));
      }
    }
  }

  if (!r.ok || (dados && dados.ok === false)) {
    const e = new Error((dados && dados.erro) || 'Não foi possível concluir agora. Tente de novo em instantes.');
    e.status = r.status;
    /* ★★★★ O CORPO DA RESPOSTA VAI JUNTO COM O ERRO, e isto apareceu na leva
       7: a rota do Radar devolve `guarda`, dizendo QUAL das tres guardas
       barrou o disparo, e a tela precisa disso para falar na lingua de quem
       esta lendo. Sem este campo, so sobrava a frase do servidor, que e
       sempre em portugues, e ela aparecia inteira numa tela em ingles.
       Nenhuma tela que ja existe muda de comportamento: quem so le
       `e.message` continua lendo a mesma coisa. */
    e.dados = dados || null;
    throw e;
  }
  return dados;
}

// ── formatacao de dinheiro, em centavos ────────────────────────────────────
function emReais(centavos) {
  return 'R$ ' + (Number(centavos || 0) / 100)
    .toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ★★★★★ OS DOIS SENTIDOS MORAM JUNTOS, E AQUI, e isto nao e organizacao: era
//   o `paraCampo` do catalogo e o do painel de planos, cada um escrito de novo
//   na sua tela. Na leva 35 a gaveta da proposta passou a ter campo de preco
//   tambem, e a terceira copia seria a hora em que uma delas passaria a tratar
//   "1.500" diferente das outras duas.
//
// ★★★★ `centavosDoCampo` DEVOLVE NULO PARA O QUE NAO E NUMERO, e nunca zero: o
//   campo em branco e o campo com "abacaxi" nao sao R$ 0,00. Devolvendo zero,
//   um erro de digitacao viraria proposta de graca, e o servidor recusaria sem
//   a tela ter avisado nada antes.
//
// ★★★ Dinheiro de verdade quem converte e o servidor, pelo `emCentavos` do
//   `dinheiro.js`. Isto aqui serve para a TELA somar e mostrar antes de
//   mandar, e as duas leituras precisam concordar: "1.234,56" e "1234.56".
function paraCampo(centavos) {
  return (Number(centavos || 0) / 100)
    .toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function centavosDoCampo(valor) {
  if (valor === null || valor === undefined) return null;
  const cru = String(valor).trim().replace(/[R$\s]/g, '');
  if (!cru) return null;
  const normal = cru.indexOf(',') >= 0 ? cru.replace(/\./g, '').replace(',', '.') : cru;
  const n = Number(normal);
  if (!isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

// ═══════════════════════════════════════════════════════════════════════════
// O MODAL QUE NAO FECHA · o cadastro que falta
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ELE NAO FECHA DE MANEIRA NENHUMA: nao tem X, nao fecha no Escape,
//   nao fecha clicando fora. E o padrao do Lider 10, e a razao e simples: a
//   conta sem esses dados nao consegue emitir proposta nem contrato, entao
//   deixar a pessoa seguir seria deixar ela trabalhar meia hora para descobrir
//   no fim que nao da.
//
// ★★★★ O QUE ELE TEM E UMA SAIDA HONESTA: "entrar com outra conta". Sem isso,
//   quem entrou na conta errada ficaria preso numa tela que exige dados de
//   uma empresa que nao e dele, sem nem conseguir sair. Nao fechar e diferente
//   de nao ter saida.
//
// ★★★ Ele mora NESTE arquivo, e nao numa tela: toda tela do painel carrega o
//   `sessao.js`, e e o `chamar()` logo acima que o chama. Nenhuma tela precisa
//   saber que ele existe.
const Cadastro = {
  aberto: false,

  exigir(falta) {
    if (this.aberto) return;
    this.aberto = true;

    const T = (c, p) => (window.Idioma ? window.Idioma.t(c) : (p || c));
    const pede = {
      empresa:   falta.indexOf('empresa') >= 0,
      documento: falta.indexOf('documento') >= 0,
      telefone:  falta.indexOf('telefone') >= 0,
    };

    const fundo = document.createElement('div');
    fundo.id = 'ocFundo';
    fundo.setAttribute('role', 'dialog');
    fundo.setAttribute('aria-modal', 'true');
    // ★★★ o estilo vai inline porque este arquivo e carregado tambem por
    //   telas que nao trazem a folha do painel, e um modal sem estilo e um
    //   monte de texto solto no alto da pagina.
    fundo.style.cssText =
      'position:fixed;inset:0;z-index:9999;background:rgba(6,3,13,.72);' +
      'display:flex;align-items:center;justify-content:center;padding:18px;' +
      'backdrop-filter:blur(3px)';

    const campo = (id, rotulo, dica, tipo) =>
      '<div style="margin-bottom:13px">' +
        '<label for="' + id + '" style="display:block;font-size:12.5px;font-weight:600;margin-bottom:5px">' +
          T(rotulo) + '</label>' +
        '<input id="' + id + '" type="' + (tipo || 'text') + '" placeholder="' + T(dica) + '"' +
          (tipo === 'tel' ? ' inputmode="numeric"' : '') +
          ' style="width:100%;box-sizing:border-box;padding:11px 13px;font-size:16px;' +
          'font-family:inherit;border:1px solid var(--borda,#2a2f3a);border-radius:12px;' +
          'background:var(--fundo,#12141b);color:var(--tinta,#e8eaf0)">' +
      '</div>';

    fundo.innerHTML =
      '<div style="background:var(--superficie,#171a22);border:1px solid var(--borda,#2a2f3a);' +
      'border-radius:22px;padding:28px 26px;max-width:430px;width:100%;box-shadow:0 40px 90px -20px rgba(0,0,0,.9)">' +
        '<h2 style="margin:0 0 8px;font-size:19px;font-weight:700">' + T('oc.titulo') + '</h2>' +
        '<p style="margin:0 0 18px;font-size:13px;line-height:1.55;color:var(--tinta-3,#8b95a7)">' +
          T('oc.sub') + '</p>' +
        '<div id="ocErro"></div>' +
        (pede.empresa   ? campo('ocEmpresa', 'oc.empresa', 'oc.empresa_dica') : '') +
        (pede.documento ? campo('ocDocumento', 'oc.documento', 'oc.documento_dica') : '') +
        (pede.telefone  ? campo('ocTelefone', 'oc.telefone', 'oc.telefone_dica', 'tel') : '') +
        '<button id="ocSalvar" style="width:100%;margin-top:6px;padding:11px;font-size:14.5px;' +
          'font-weight:650;font-family:inherit;border:0;border-radius:12px;cursor:pointer;' +
          'min-height:46px;background:linear-gradient(180deg,#8A47FF,#782CFB);box-shadow:inset 0 1px 0 rgba(255,255,255,.18);color:#fff">' + T('oc.salvar') + '</button>' +
        '<div style="text-align:center;margin-top:14px">' +
          '<a href="#" id="ocSair" style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
            T('oc.sair') + '</a></div>' +
      '</div>';

    document.body.appendChild(fundo);
    chegarModal(fundo);
    // ★★★ a rolagem do fundo e travada: rolar uma tela que nao se pode usar
    //   da a impressao de que o modal e um aviso que se ignora.
    document.body.style.overflow = 'hidden';

    const primeiro = fundo.querySelector('input');
    if (primeiro) primeiro.focus();

    // ★★★★ A MASCARA DO TELEFONE, igual a do cadastro: ela so arruma o que a
    //   pessoa ve, e o servidor recebe os digitos.
    const tel = document.getElementById('ocTelefone');
    if (tel) {
      tel.addEventListener('input', function () {
        let v = this.value.replace(/\D/g, '').slice(0, 11);
        if (v.length > 6)      v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
        else if (v.length > 2) v = '(' + v.slice(0, 2) + ') ' + v.slice(2);
        else if (v.length > 0) v = '(' + v;
        this.value = v;
      });
    }

    const erro = (texto) => {
      document.getElementById('ocErro').innerHTML =
        '<div style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);' +
        'color:#fca5a5;border-radius:12px;padding:9px 11px;font-size:12.5px;margin-bottom:13px">' +
        String(texto) + '</div>';
    };

    document.getElementById('ocSalvar').addEventListener('click', async function () {
      const b = this;
      const corpo = {};
      if (pede.empresa) {
        corpo.empresa = (document.getElementById('ocEmpresa').value || '').trim();
        if (!corpo.empresa) return erro(T('oc.falta_empresa'));
      }
      if (pede.documento) {
        corpo.documento = (document.getElementById('ocDocumento').value || '').trim();
        if (!corpo.documento) return erro(T('oc.falta_documento'));
      }
      if (pede.telefone) {
        corpo.telefone = (document.getElementById('ocTelefone').value || '').trim();
        if (!corpo.telefone) return erro(T('oc.falta_telefone'));
      }
      // ★★★ a rota pede os tres de uma vez, entao o que nao falta vai com o
      //   que o servidor ja tem: ela compara e nao reclama do que nao mudou.
      b.disabled = true;
      b.textContent = T('oc.salvando');
      try {
        const eu = await chamar('/auth/eu');
        const atual = (eu && eu.conta) || {};
        await chamar('/cadastro/completar', {
          method: 'POST',
          body: JSON.stringify({
            empresa:   corpo.empresa   || atual.nome || '',
            documento: corpo.documento || atual.documento || '',
            telefone:  corpo.telefone  || atual.telefone || '',
          }),
        });
        // ★★★★ RECARREGA, e nao so fecha: a tela atras do modal foi desenhada
        //   com as chamadas recusadas, entao ela esta vazia ou com erro.
        //   Fechar o modal mostraria uma tela quebrada que ja nao tem motivo
        //   para estar quebrada.
        window.location.reload();
        return;
      } catch (e) {
        erro(e.message);
      } finally {
        /* ★★★ `finally`, e nao linha solta depois do `catch`: o `return` do
           `try` pulava a restauracao e o botao morria (leva 81, ver equipe/). */
        b.disabled = false;
        b.textContent = T('oc.salvar');
      }
    });

    document.getElementById('ocSair').addEventListener('click', function (ev) {
      ev.preventDefault();
      Sessao.limpar();
      window.location.href = '/app/login/';
    });

    // ★★★★★ NAO FECHA NO ESCAPE, e isto e explicito e nao esquecimento: sem
    //   esta linha o navegador nao fecha nada, mas qualquer `keydown` que uma
    //   tela registre para Escape continuaria rodando ATRAS do modal, fechando
    //   gavetas e disparando acoes que a pessoa nao esta vendo.
    fundo.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); }
    });
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// O PEDIDO DO CPF/CNPJ · um campo, no meio da tarefa
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTE FECHA, E O DO TELEFONE NAO, e a diferenca nao e descuido: o do
//   telefone aparece para quem NAO PODE USAR o sistema, e deixar fechar seria
//   deixar a pessoa vagar por telas que recusam tudo. Este aparece para quem
//   esta no meio de uma tarefa e pode muito bem decidir que gera o documento
//   depois. Trancar alguem que estava trabalhando por causa de um campo seria
//   punir quem esta usando o sistema.
//
// ★★★★ ELE DEVOLVE `true` SE VINCULOU, e e por isso que o `chamar()` consegue
//   repetir a acao: a promessa so resolve quando a pessoa termina, de um jeito
//   ou de outro.
const Documento = {
  aberto: false,

  pedir() {
    if (this.aberto) return Promise.resolve(false);
    this.aberto = true;
    const T = (c) => (window.Idioma ? window.Idioma.t(c) : c);

    return new Promise((resolve) => {
      const fechar = (vinculou) => {
        this.aberto = false;
        const f = document.getElementById('docFundo');
        if (f) f.remove();
        document.body.style.overflow = '';
        resolve(vinculou);
      };

      const fundo = document.createElement('div');
      fundo.id = 'docFundo';
      fundo.setAttribute('role', 'dialog');
      fundo.setAttribute('aria-modal', 'true');
      fundo.style.cssText =
        'position:fixed;inset:0;z-index:9998;background:rgba(6,3,13,.72);' +
        'display:flex;align-items:center;justify-content:center;padding:18px;' +
        'backdrop-filter:blur(3px)';
      fundo.innerHTML =
        '<div style="background:var(--superficie,#171a22);border:1px solid var(--borda,#2a2f3a);' +
        'border-radius:22px;padding:28px 26px;max-width:420px;width:100%;box-shadow:0 40px 90px -20px rgba(0,0,0,.9)">' +
          '<h2 style="margin:0 0 8px;font-size:19px;font-weight:700">' + T('doc.titulo') + '</h2>' +
          '<p style="margin:0 0 18px;font-size:13px;line-height:1.55;color:var(--tinta-3,#8b95a7)">' +
            T('doc.sub') + '</p>' +
          '<div id="docErro"></div>' +
          '<div style="margin-bottom:14px">' +
            '<label for="docCampo" style="display:block;font-size:12.5px;font-weight:600;margin-bottom:5px">' +
              T('doc.campo') + '</label>' +
            '<input id="docCampo" type="text" inputmode="numeric" placeholder="' + T('doc.campo_dica') + '"' +
            ' style="width:100%;box-sizing:border-box;padding:10px 12px;font-size:15px;' +
            'font-family:inherit;border:1px solid var(--borda,#2a2f3a);border-radius:12px;' +
            'background:var(--fundo,#12141b);color:var(--tinta,#e8eaf0)">' +
          '</div>' +
          '<button id="docSalvar" style="width:100%;padding:11px;font-size:14.5px;font-weight:650;' +
            'font-family:inherit;border:0;border-radius:12px;cursor:pointer;' +
            'min-height:46px;background:linear-gradient(180deg,#8A47FF,#782CFB);box-shadow:inset 0 1px 0 rgba(255,255,255,.18);color:#fff">' + T('doc.salvar') + '</button>' +
          '<div style="text-align:center;margin-top:13px">' +
            '<a href="#" id="docDepois" style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
              T('doc.depois') + '</a></div>' +
        '</div>';

      document.body.appendChild(fundo);
    chegarModal(fundo);
      document.body.style.overflow = 'hidden';
      const campo = document.getElementById('docCampo');
      campo.focus();

      // ★★★ a mascara arruma o que a pessoa ve, e muda de forma entre CPF e
      //   CNPJ conforme ela digita: onze digitos e CPF, catorze e CNPJ.
      campo.addEventListener('input', function () {
        let v = this.value.replace(/\D/g, '').slice(0, 14);
        if (v.length <= 11) {
          v = v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2')
               .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        } else {
          v = v.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
               .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
        }
        this.value = v;
      });

      const erro = (texto) => {
        document.getElementById('docErro').innerHTML =
          '<div style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);' +
          'color:#fca5a5;border-radius:12px;padding:9px 11px;font-size:12.5px;margin-bottom:13px">' +
          String(texto) + '</div>';
      };

      document.getElementById('docSalvar').addEventListener('click', async function () {
        const b = this;
        const valor = (campo.value || '').replace(/\D/g, '');
        if (valor.length !== 11 && valor.length !== 14) return erro(T('doc.tamanho'));
        b.disabled = true;
        b.textContent = T('doc.salvando');
        try {
          // ★★★★ MANDA SO O DOCUMENTO: a rota mantem o que nao vem, entao o
          //   telefone e o nome da empresa nao correm risco de ser apagados
          //   por uma chamada que nao era sobre eles.
          await chamar('/cadastro/completar', {
            method: 'POST', body: JSON.stringify({ documento: valor }),
          });
          fechar(true);
          return;
        } catch (e) {
          erro(e.message);
        } finally {
          /* ★★★ `finally`, e nao linha solta depois do `catch`: o `return` do
             `try` pulava a restauracao e o botao morria (leva 81, ver equipe/). */
          b.disabled = false;
          b.textContent = T('doc.salvar');
        }
      });

      document.getElementById('docDepois').addEventListener('click', function (ev) {
        ev.preventDefault();
        fechar(false);
      });
      // ★★★ este FECHA no Escape e no clique fora, ao contrario do do
      //   telefone: quem esta trabalhando pode decidir fazer isso depois.
      fundo.addEventListener('click', function (ev) { if (ev.target === fundo) fechar(false); });
      fundo.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fechar(false); });
    });
  },
};

window.Documento = Documento;

// ═══════════════════════════════════════════════════════════════════════════
// O CPF OU CNPJ DE QUEM VAI ASSINAR
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ IRMAO DO `Documento`, E NAO O MESMO: aquele pede o documento da CASA,
//   uma vez por conta, e grava em `contas`. Este pede o de QUEM VAI ASSINAR, e
//   muda a cada negocio. Juntar os dois num modal com dois campos foi tentado
//   no papel e nao se sustenta: o da casa e perguntado uma vez na vida da
//   conta, este toda vez que um negocio chega sem cadastro completo.
//
// ★★★★★ ELE NAO RECARREGA A TELA, e e aqui que ele mais difere do irmao. O
//   `Documento` recarrega porque a tela atras dele foi desenhada com chamadas
//   recusadas e esta vazia. Aqui a tela esta inteira: o que foi recusado foi UMA
//   acao, e quem chamou vai refazer ela sozinho assim que este modal resolver
//   `true`. Recarregar jogaria fora o clique da pessoa e ela teria de procurar
//   onde estava.
const DocumentoDoCliente = {
  aberto: false,

  pedir(caminhoDoAlvo) {
    if (this.aberto) return Promise.resolve(false);
    this.aberto = true;
    const T = (c) => (window.Idioma ? window.Idioma.t(c) : c);

    return new Promise((resolve) => {
      const fechar = (gravou) => {
        this.aberto = false;
        const f = document.getElementById('doccFundo');
        if (f) f.remove();
        document.body.style.overflow = '';
        resolve(gravou);
      };

      const fundo = document.createElement('div');
      fundo.id = 'doccFundo';
      fundo.setAttribute('role', 'dialog');
      fundo.setAttribute('aria-modal', 'true');
      fundo.style.cssText =
        'position:fixed;inset:0;z-index:9998;background:rgba(6,3,13,.72);' +
        'display:flex;align-items:center;justify-content:center;padding:18px;' +
        'backdrop-filter:blur(3px)';
      fundo.innerHTML =
        '<div style="background:var(--superficie,#171a22);border:1px solid var(--borda,#2a2f3a);' +
        'border-radius:22px;padding:28px 26px;max-width:420px;width:100%;box-shadow:0 40px 90px -20px rgba(0,0,0,.9)">' +
          '<h2 style="margin:0 0 8px;font-size:19px;font-weight:700">' + T('docc.titulo') + '</h2>' +
          '<p style="margin:0 0 18px;font-size:13px;line-height:1.55;color:var(--tinta-3,#8b95a7)">' +
            T('docc.sub') + '</p>' +
          /* ★★★ a caixa do erro vem ANTES do campo, e vazia: erro embaixo do
             botao fica fora da vista de quem acabou de clicar nele. */
          '<div id="doccErro"></div>' +
          '<div style="margin-bottom:14px">' +
            '<label for="doccCampo" style="display:block;font-size:12.5px;font-weight:600;margin-bottom:5px">' +
              T('docc.campo') + '</label>' +
            '<input id="doccCampo" type="text" inputmode="numeric" placeholder="' + T('docc.campo_dica') + '"' +
            ' style="width:100%;box-sizing:border-box;padding:10px 12px;font-size:15px;' +
            'font-family:inherit;border:1px solid var(--borda,#2a2f3a);border-radius:12px;' +
            'background:var(--fundo,#12141b);color:var(--tinta,#e8eaf0)">' +
          '</div>' +
          '<button id="doccSalvar" style="width:100%;padding:11px;font-size:14.5px;font-weight:650;' +
            'font-family:inherit;border:0;border-radius:12px;cursor:pointer;' +
            'min-height:46px;background:linear-gradient(180deg,#8A47FF,#782CFB);box-shadow:inset 0 1px 0 rgba(255,255,255,.18);color:#fff">' + T('docc.salvar') + '</button>' +
          '<div style="text-align:center;margin-top:13px">' +
            '<a href="#" id="doccDepois" style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
              T('docc.depois') + '</a></div>' +
        '</div>';

      document.body.appendChild(fundo);
    chegarModal(fundo);
      document.body.style.overflow = 'hidden';
      const campo = document.getElementById('doccCampo');
      campo.focus();

      // ★★★ a mascara muda de forma entre CPF e CNPJ conforme a pessoa digita,
      //   mesma regra do modal da casa: onze digitos e CPF, catorze e CNPJ.
      campo.addEventListener('input', function () {
        let v = this.value.replace(/\D/g, '').slice(0, 14);
        if (v.length <= 11) {
          v = v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2')
               .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        } else {
          v = v.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
               .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
        }
        this.value = v;
      });

      const erro = (texto) => {
        document.getElementById('doccErro').innerHTML =
          '<div style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);' +
          'color:#fca5a5;border-radius:12px;padding:9px 11px;font-size:12.5px;margin-bottom:13px">' +
          String(texto) + '</div>';
      };

      const salvar = async function () {
        const b = document.getElementById('doccSalvar');
        const numeros = (campo.value || '').replace(/\D/g, '');
        /* ★★★★ A CONFERENCIA DE TAMANHO E AQUI, antes de gastar uma ida ao
           servidor: quem digitou nove numeros ja sabe que falta, e esperar a
           resposta para ouvir isso e lento sem motivo. Os digitos, quem confere
           e o servidor, que e o unico lugar onde essa regra tem de morar. */
        if (numeros.length !== 11 && numeros.length !== 14) return erro(T('docc.tamanho'));

        b.disabled = true;
        b.textContent = T('docc.salvando');
        document.getElementById('doccErro').innerHTML = '';
        try {
          /* ★★★★ `naoRepetir` NA GRAVACAO, e nao por precaucao: sem ele, uma
             recusa desta chamada cairia no mesmo tratamento do `chamar()` e
             abriria outro modal por cima deste. */
          await chamar(caminhoDoAlvo, {
            method: 'PATCH',
            body: JSON.stringify({ cliente_documento: numeros }),
            naoRepetir: true,
          });
          fechar(true);
          return;
        } catch (e) {
          erro(e.message);
        } finally {
          /* ★★★ `finally`, e nao linha solta depois do `catch`: o `return` do
             `try` pulava a restauracao e o botao morria (licao da leva 81). */
          b.disabled = false;
          b.textContent = T('docc.salvar');
        }
      };

      document.getElementById('doccSalvar').addEventListener('click', salvar);
      campo.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); salvar(); }
      });

      document.getElementById('doccDepois').addEventListener('click', function (ev) {
        ev.preventDefault();
        fechar(false);
      });

      /* ★★★★ ESTE FECHA NO ESCAPE, AO CONTRARIO DO IRMAO. O modal da casa nao
         fecha porque sem o documento da conta nao se trabalha: ele e a porta.
         Este interrompe UMA acao, e a pessoa pode querer sair dela para olhar
         outra coisa antes de responder. Prender alguem numa caixa por causa de
         um clique seria castigo. */
      fundo.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') fechar(false);
      });
      fundo.addEventListener('click', function (ev) {
        if (ev.target === fundo) fechar(false);
      });
    });
  },
};

window.DocumentoDoCliente = DocumentoDoCliente;

// ═══════════════════════════════════════════════════════════════════════════
// A CONTA VENCIDA · o que aparece quando a cortesia acabou de verdade
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ESTE MODAL NAO FECHA, pelo mesmo motivo do modal do telefone: quem
//   esta vencido NAO PODE usar o sistema, e deixar fechar seria deixar a
//   pessoa vagar por telas que recusam tudo. Ele tem saida, que e entrar com
//   outra conta: nao fechar e diferente de nao ter saida.
//
// ★★★★★ E ELE ABRE PELO GANHO, nao pelo bloqueio, que e a regra de 20/11.
//   A primeira frase e a mesma promessa que o WhatsApp da leva 22 fez quando
//   a cortesia acabou ("seus dados continuam guardados e voltam assim que a
//   assinatura for ativada"): duas promessas diferentes sobre o mesmo dado, e
//   uma delas esta mentindo.
//
// ★★★★ O CAMINHO DE VOLTA VEM DO SERVIDOR, no campo `falar_com`. Hoje nao
//   existe forma de a conta pagar sozinha, entao o caminho e falar com a
//   Lider Commerce, e o endereco mora numa variavel do backend: mudar o canal
//   de contato nao pede deploy do front, e o numero fica num lugar so.
//   Sem o campo, o botao nao aparece e o texto continua explicando.
const Vencida = {
  aberto: false,

  // ★★★★★ O MESMO MODAL SERVE AOS DOIS MOMENTOS, e a diferenca e UM campo.
  //   Na leva 26 ele existia so para a conta JA travada, e por isso nao
  //   fechava. A leva 27 avisa ANTES de travar, e quem ainda nao esta travado
  //   nao pode ser preso numa tela: ali o modal fecha, nao tranca a rolagem e
  //   sai pelo Escape.
  //
  //   Nao fiz um segundo modal ao lado. O que a pessoa precisa ver e decidir
  //   e identico nos dois casos (quanto e, por que e esse valor, e um botao
  //   que abre a cobranca), e duas copias disso seria uma delas ficando para
  //   tras no primeiro conserto.
  avisar(dados, opcoes) {
    if (this.aberto) return;
    this.aberto = true;

    const T = (c, p) => (window.Idioma ? window.Idioma.t(c) : (p || c));
    const d = (dados && dados.conta_vencida) || {};
    const fechavel = !!(opcoes && opcoes.fechavel);
    // ★★★ o papel vem da sessao, e nao da recusa: a recusa fala da CONTA, e
    //   quem pode escolher plano e uma pergunta sobre a PESSOA.
    const papelAqui = (Sessao.usuario() || {}).papel || '';
    const podeVerPlano = papelAqui === 'dono' || papelAqui === 'super_adm';
    this.fechavel = fechavel;

    const fundo = document.createElement('div');
    fundo.id = 'vcFundo';
    fundo.setAttribute('role', 'dialog');
    fundo.setAttribute('aria-modal', 'true');
    fundo.style.cssText =
      'position:fixed;inset:0;z-index:9999;background:rgba(6,3,13,.72);' +
      'display:flex;align-items:center;justify-content:center;padding:18px;' +
      'backdrop-filter:blur(3px)';

    fundo.innerHTML =
      '<div style="background:var(--superficie,#171a22);border:1px solid var(--borda,#2a2f3a);' +
      'border-radius:22px;padding:28px 26px;max-width:430px;width:100%;box-shadow:0 40px 90px -20px rgba(0,0,0,.9)">' +
        '<h2 style="margin:0 0 8px;font-size:19px;font-weight:700">' +
          T(fechavel ? 'vc.titulo_antes' : 'vc.titulo') + '</h2>' +
        '<p style="margin:0 0 10px;font-size:13.5px;line-height:1.6">' +
          T(fechavel ? 'vc.guardado_antes' : 'vc.guardado') + '</p>' +
        '<p style="margin:0 0 18px;font-size:13px;line-height:1.55;color:var(--tinta-3,#8b95a7)">' +
          T(fechavel ? 'vc.sub_antes' : 'vc.sub') + '</p>' +
        // ★★★★★ O CAMINHO DE PAGAR NASCE AQUI (leva 26), e o botao so aparece
        //   depois de o valor chegar: botao de pagar que mostra "R$ 0,00" ou
        //   nada enquanto carrega e botao em que ninguem clica.
        '<div id="vcValor" style="margin:0 0 16px"></div>' +
        '<div id="vcAcao"></div>' +
        // ★★★★★ O CAMINHO PARA A TELA DO PLANO (leva 33), E ELE NAO E ENFEITE:
        //   este modal NAO FECHA e cobre a tela inteira com a rolagem
        //   travada, entao a gota do nome fica inalcancavel. Sem este link, a
        //   tela onde se escolhe o plano seria inalcancavel exatamente para
        //   quem mais precisa dela: a conta vencida, que e quem esta
        //   escolhendo plano. E a licao da leva 26 outra vez: bloqueio novo
        //   pede a porta de saida na mesma leva, e aqui a porta ja existia
        //   sem nada apontando para ela.
        //
        // ★★★★ SO DONO E SUPER ADM, pelo mesmo motivo do item na gota e da faixa
        //   de validade: a tela do plano e por papel. O modal aparece para
        //   TODA a conta quando ela vence, closer incluido, e mandar um
        //   vendedor para uma tela que responde 403 seria trocar um beco sem
        //   saida por outro.
        (podeVerPlano
          ? '<div style="text-align:center;margin-top:13px">' +
            '<a id="vcPlanos" href="/app/assinatura/"' +
            ' style="font-size:13px;font-weight:600;color:var(--violeta,#7c5cff)">' +
            T('vc.ver_planos') + '</a></div>'
          : '') +
        (d.falar_com
          ? '<div style="text-align:center;margin-top:12px">' +
            '<a id="vcFalar" href="' + String(d.falar_com).replace(/"/g, '&quot;') + '"' +
            ' target="_blank" rel="noopener"' +
            ' style="font-size:13px;font-weight:600;color:var(--violeta,#7c5cff)">' +
            T('vc.falar') + '</a></div>'
          : '') +
        '<div style="text-align:center;margin-top:14px">' +
          '<a href="#" id="vcSair" style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
            T(fechavel ? 'vc.depois' : 'vc.sair') + '</a></div>' +
      '</div>';

    document.body.appendChild(fundo);
    chegarModal(fundo);
    // ★★★ Travar a rolagem de quem NAO esta travado seria mentir com o corpo
    //   da pagina: a conta dele funciona, e a tela de tras e dele.
    if (!fechavel) document.body.style.overflow = 'hidden';

    // ★★★ O valor vem depois, numa chamada so, e a rota esta liberada no
    //   portao de proposito: sem isso esta leva seria uma porta trancada por
    //   fora. Falhar aqui nao tira o modal do ar: o texto e o "falar com a
    //   gente" continuam servindo.
    this.carregarValor();

    const eu = this;
    document.getElementById('vcSair').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (fechavel) { eu.fechar(); return; }
      Sessao.limpar();
      window.location.href = '/app/login/';
    });

    // ★★★ O Escape nunca ATRAVESSA, e e por isto que ele e tratado mesmo
    //   quando nao fecha nada: sem esta linha, um `keydown` que a tela de
    //   tras registrou continuaria rodando atras do modal. Travado, ele para
    //   aqui e morre; fechavel, ele fecha.
    fundo.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      if (fechavel) eu.fechar();
    });
  },

  fechar() {
    const fundo = document.getElementById('vcFundo');
    if (fundo && fundo.parentNode) fundo.parentNode.removeChild(fundo);
    document.body.style.overflow = '';
    this.aberto = false;
  },

  // ───────────────────────────────────────────────────────────────────────
  // O VALOR, E O BOTAO QUE ABRE A COBRANCA
  // ───────────────────────────────────────────────────────────────────────
  // ★★★★ O VALOR E MOSTRADO POR PARTES quando ele nao e so a mensalidade.
  //   R$ 3.500 para quem esperava R$ 1.500 sem uma linha de explicacao e um
  //   motivo para a pessoa fechar a tela e ligar reclamando: a implantacao
  //   entra uma vez, e o texto diz isso.
  async carregarValor() {
    const T = (c, p) => (window.Idioma ? window.Idioma.t(c) : (p || c));
    const caixaValor = document.getElementById('vcValor');
    const caixaAcao = document.getElementById('vcAcao');
    if (!caixaValor || !caixaAcao) return;

    let d = null;
    try { d = await chamar('/assinatura'); }
    catch (e) {
      caixaValor.innerHTML = '<div style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
        T('vc.sem_valor') + '</div>';
      return;
    }

    const v = d && d.valor;
    if (!v || !v.total_centavos) {
      caixaValor.innerHTML = '<div style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
        T('vc.sem_valor') + '</div>';
      return;
    }

    const porCiclo = (d.plano && String(d.plano.ciclo) === 'anual') ? T('vc.por_ano') : T('vc.por_mes');
    const notas = [];
    if (v.setup_centavos > 0) notas.push(T('vc.inclui_setup'));
    if (v.pessoas_a_mais > 0) {
      notas.push(T('vc.inclui_pessoas')
        .replace('{{n}}', v.pessoas_a_mais).replace('{{inclusos}}', v.inclusos));
    }

    caixaValor.innerHTML =
      '<div style="display:flex;align-items:baseline;gap:7px;flex-wrap:wrap">' +
        '<b style="font-size:24px;font-weight:700">' + emReais(v.total_centavos) + '</b>' +
        '<span style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' + porCiclo + '</span>' +
      '</div>' +
      (notas.length
        ? '<div style="font-size:12px;line-height:1.5;color:var(--tinta-3,#8b95a7);margin-top:5px">' +
          notas.join(' ') + '</div>'
        : '');

    const jaTem = !!(d.cobranca && d.cobranca.link_pagamento);
    caixaAcao.innerHTML =
      '<button id="vcPagar" style="width:100%;padding:11px;font-size:14.5px;' +
      'font-weight:650;font-family:inherit;border:0;border-radius:12px;cursor:pointer;' +
      'min-height:46px;background:linear-gradient(180deg,#8A47FF,#782CFB);box-shadow:inset 0 1px 0 rgba(255,255,255,.18);color:#fff">' +
      T(jaTem ? 'vc.abrir_pagamento' : 'vc.ativar') + '</button>' +
      '<div id="vcErro"></div>';

    document.getElementById('vcPagar').addEventListener('click', async function () {
      const b = this;
      const antes = b.textContent;
      b.disabled = true;
      b.textContent = T('vc.abrindo');
      document.getElementById('vcErro').innerHTML = '';
      try {
        const r = await chamar('/assinatura/cobrar', { method: 'POST' });
        // ★★★ O pedido do CPF/CNPJ pode ter aparecido no meio (leva 21) e ele
        //   devolve a rolagem ao fechar: como este modal nao fecha, a
        //   rolagem volta a ser travada aqui.
        if (!Vencida.fechavel) document.body.style.overflow = 'hidden';
        if (r && r.cobranca && r.cobranca.link_pagamento) {
          window.open(r.cobranca.link_pagamento, '_blank', 'noopener');
          b.textContent = T('vc.abrir_pagamento');
          b.disabled = false;
          return;
        }
        throw new Error(T('vc.sem_valor'));
      } catch (e) {
        if (!Vencida.fechavel) document.body.style.overflow = 'hidden';
        document.getElementById('vcErro').innerHTML =
          '<div style="background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);' +
          'color:#fca5a5;border-radius:12px;padding:9px 11px;font-size:12.5px;margin-top:11px">' +
          String(e.message || e) + '</div>';
        b.disabled = false;
        b.textContent = antes;
      }
    });
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// O AVISO PARA QUEM PASSA
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ELE EXISTE POR UM ACHADO QUE QUASE PASSOU: a conta 1, a da Lider
//   Commerce, nasce na migracao 001 **sem documento e sem telefone**. O super
//   ADM nao e travado pelo portao, de proposito, para poder consertar o
//   sistema. Resultado: o dono do sistema seria a UNICA pessoa que nao
//   descobriria que a conta esta incompleta, e descobriria pelo time dele
//   levando 403 em tudo.
//
// ★★★★ ELE NAO E O MODAL: e uma faixa que a pessoa pode ignorar e que nao
//   tranca nada, porque quem a ve nao esta travado. Travar o super ADM seria
//   trancar a saida de incendio; nao avisar seria pior ainda.
//
// ★★★ Nenhuma tela chama isto: o `Menu.montar` chama, e toda tela do painel
//   monta o menu.
// ★★★★★ UMA CHAMADA, DOIS AVISOS (leva 27). Quando o aviso de validade
//   nasceu, a tentacao era uma funcao nova ao lado desta, com um
//   `/auth/eu` proprio: duas consultas iguais em toda tela do painel, para
//   responder perguntas que a mesma resposta ja trazia. Aqui a resposta e
//   lida uma vez e cada aviso decide se aparece.
// ★★★★★ A MARCA DO RECEBIMENTO E RENOVADA AQUI (leva 40), e nao numa chamada
//   propria. O menu desenha o item de Recebimento a partir do usuario
//   guardado, que foi escrito no login; se ele mudar depois disso, sem isto o
//   item ficaria errado ate a pessoa sair e entrar.
//
// ★★★★ ELE VALE NA TELA SEGUINTE, E NAO NESTA, de proposito. O menu ja esta
//   desenhado quando esta resposta chega, e redesenhar a lateral com a tela
//   montada faria o menu piscar em TODA tela do painel para corrigir algo
//   que muda uma vez na vida do sistema. Quem acabou de ganhar a marca entra
//   logo depois com sessao nova, porque a ferramenta que nomeia o
//   administrador encerra as sessoes dele.
//
// ★★★ E NAO E PROTECAO: a tranca do recebimento e o servidor, que confere
//   dono E a marca da conta na entrada do roteador. Isto so decide o que
//   aparece na lista.
function marcarRecebimento(eu) {
  try {
    const u = Sessao.usuario() || {};
    const agora = !!(eu && eu.usuario && eu.usuario.cuida_do_recebimento);
    if (!!u.cuida_do_recebimento === agora) return;
    u.cuida_do_recebimento = agora;
    Sessao.guardar(Sessao.token(), u);
  } catch (e) {
    console.warn('[menu] nao deu para renovar a marca do recebimento');
  }
}

async function avisarOQuePrecisa() {
  try {
    const eu = await chamar('/auth/eu');
    marcarRecebimento(eu);
    // ★★★ o dono pode ter corrigido o nome desta pessoa na tela de Equipe
    if (window.Menu && window.Menu.nomeNovo && eu && eu.usuario) window.Menu.nomeNovo(eu.usuario.nome);
    faixaDoCadastro(eu);
    faixaDaValidade(eu);
  } catch (e) {
    // ★★★ aviso que nao apareceu nao pode derrubar a tela: ele e consequencia
    //   de uma consulta a mais, nao condicao de nada.
    console.warn('[avisos] nao deu para conferir a conta: ' + (e && e.message));
  }
}

// ★★★★ O DESENHO DA FAIXA E UM SO, e os dois avisos passam por aqui. Cor,
//   borda, espacamento e o lugar na pagina sao decisao de uma faixa de aviso,
//   nao de um aviso especifico, e manter duas copias disso seria garantir que
//   um dia as duas fiquem diferentes sem ninguem ter decidido isso.
//
// ★★★★★ A FAIXA VAI ANTES DA AREA, E NAO DENTRO DELA. Pus dentro primeiro e
//   ela desapareceu: toda tela do painel desenha com
//   `el('area').innerHTML = html` quando os dados chegam, e isso apaga tudo
//   que alguem tenha posto ali antes. Como irma da area, nenhum redesenho a
//   alcanca.
function faixaAmbar(id, texto, rotulo, href, aoClicar) {
  if (document.getElementById(id)) return null;

  const faixa = document.createElement('div');
  faixa.id = id;
  faixa.style.cssText =
    'background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.35);' +
    'color:#fbbf24;border-radius:10px;padding:11px 14px;font-size:13px;' +
    'line-height:1.5;margin:0 24px 2px;display:flex;gap:10px;align-items:center;' +
    'flex-wrap:wrap';
  faixa.innerHTML =
    '<span style="flex:1 1 280px">' + texto + '</span>' +
    '<a href="' + (href || '#') + '" style="font-weight:650;color:inherit;' +
    'white-space:nowrap">' + rotulo + '</a>';

  if (aoClicar) {
    faixa.querySelector('a').addEventListener('click', function (ev) {
      ev.preventDefault();
      aoClicar();
    });
  }

  const area = document.querySelector('main.area') || document.getElementById('area');
  if (area && area.parentNode) area.parentNode.insertBefore(faixa, area);
  else if (area) area.insertAdjacentElement('afterbegin', faixa);
  return faixa;
}

function faixaDoCadastro(eu) {
  const falta = (eu && eu.completar) || [];
  if (!falta.length) return;
  const T = (c) => (window.Idioma ? window.Idioma.t(c) : c);
  faixaAmbar('ocFaixa', T('oc.faixa'), T('oc.faixa_acao'), '/app/completar/', null);
}

// ═══════════════════════════════════════════════════════════════════════════
// A VALIDADE ESTA ACABANDO
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ O AVISO POR WHATSAPP SOZINHO NAO FECHA A LEVA 27. Ele diz "e so
//   renovar pelo sistema", e so vale enquanto isso for verdade: antes desta
//   faixa, quem quisesse pagar ANTES de travar nao tinha onde clicar, porque
//   o modal de pagar so aparecia depois do bloqueio. Mandar aviso para uma
//   porta que ainda nao abriu e pior que nao avisar.
//
// ★★★★ CINCO DIAS NA TELA, TRES NO WHATSAPP, de proposito. A tela nao
//   interrompe ninguem e nao custa envio: pega quem entrou um pouco mais
//   cedo. A mensagem chega sem ser chamada, e por isso sai mais perto.
//
// ★★★ SO DONO E SUPER ADM VEEM, porque a rota que mostra o valor e deles: a
//   faixa para um vendedor seria um aviso que ele nao pode resolver, e um
//   botao que devolveria recusa de permissao.
const AVISA_FALTANDO_DIAS = 5;

function faixaDaValidade(eu) {
  const v = eu && eu.validade;
  if (!v || !v.situacao || v.dias == null) return;
  if (v.situacao !== 'assinante' && v.situacao !== 'cortesia') return;
  if (Number(v.dias) > AVISA_FALTANDO_DIAS) return;

  const papel = (eu.usuario && eu.usuario.papel) || '';
  if (papel !== 'dono' && papel !== 'super_adm') return;

  const T = (c) => (window.Idioma ? window.Idioma.t(c) : c);
  const cortesia = v.situacao === 'cortesia';
  const dias = Math.max(0, Number(v.dias));

  // ★★★ "termina hoje" tem frase propria: "termina em 0 dias" e a maneira
  //   mais rapida de uma tela parecer quebrada.
  const chave = cortesia
    ? (dias === 0 ? 'vd.cortesia_hoje' : 'vd.cortesia')
    : (dias === 0 ? 'vd.assina_hoje' : 'vd.assina');

  faixaAmbar('vdFaixa',
    T(chave).replace('{{n}}', String(dias)),
    T(cortesia ? 'vd.acao_cortesia' : 'vd.acao'),
    '#',
    function () { Vencida.avisar({}, { fechavel: true }); });
}

window.avisarOQuePrecisa = avisarOQuePrecisa;
window.faixaAmbar = faixaAmbar;
window.Cadastro = Cadastro;
window.Vencida = Vencida;
window.API = API;
window.GOOGLE_CLIENT_ID = GOOGLE_CLIENT_ID;
window.Sessao = Sessao;
window.chamar = chamar;
window.TEMPO_IA = TEMPO_IA;
window.emReais = emReais;
window.paraCampo = paraCampo;
window.centavosDoCampo = centavosDoCampo;
