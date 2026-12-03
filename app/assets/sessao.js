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
};

// ── chamada a API, com o erro ja tratado ───────────────────────────────────
// ★★★ 401 em qualquer lugar significa sessao vencida: limpa e volta ao login
//   sem perguntar, porque nao ha o que a pessoa possa fazer na tela atual.
async function chamar(caminho, opcoes) {
  // ★★★★★ FALHA DE REDE NAO PODE SUBIR CRUA ATE A TELA. Sem este try, o
  //   navegador joga "TypeError: Failed to fetch" na caixa de erro: ingles,
  //   linguagem de programador, e nada que diga a pessoa o que fazer. Vale
  //   para quando o sistema esta fora e tambem para quando e a internet dela.
  //
  // ★★★ O TEMPO LIMITE E DAQUI, nao do navegador. Sem ele, uma chamada pode
  //   ficar pendurada por minutos com o botao travado em "Entrando", e a
  //   pessoa nao sabe se espera ou se desistiu.
  let r;
  try {
    const corta = new AbortController();
    const relogio = setTimeout(() => corta.abort(), 20000);
    try {
      r = await fetch(API + caminho, Object.assign({
        headers: { 'Content-Type': 'application/json' },
        signal: corta.signal,
      }, opcoes || {}));
    } finally { clearTimeout(relogio); }
  } catch (falha) {
    const e = new Error(
      falha && falha.name === 'AbortError'
        ? 'O sistema demorou demais para responder. Tente de novo em instantes.'
        : 'Nao foi possivel falar com o sistema. Confira sua conexao com a internet e tente de novo em instantes.'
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

  if (!r.ok || (dados && dados.ok === false)) {
    const e = new Error((dados && dados.erro) || 'Nao foi possivel concluir agora. Tente de novo em instantes.');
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
      'position:fixed;inset:0;z-index:9999;background:rgba(10,12,18,.72);' +
      'display:flex;align-items:center;justify-content:center;padding:18px;' +
      'backdrop-filter:blur(3px)';

    const campo = (id, rotulo, dica, tipo) =>
      '<div style="margin-bottom:13px">' +
        '<label for="' + id + '" style="display:block;font-size:12.5px;font-weight:600;margin-bottom:5px">' +
          T(rotulo) + '</label>' +
        '<input id="' + id + '" type="' + (tipo || 'text') + '" placeholder="' + T(dica) + '"' +
          (tipo === 'tel' ? ' inputmode="numeric"' : '') +
          ' style="width:100%;box-sizing:border-box;padding:10px 12px;font-size:14px;' +
          'font-family:inherit;border:1px solid var(--borda,#2a2f3a);border-radius:9px;' +
          'background:var(--fundo,#12141b);color:var(--tinta,#e8eaf0)">' +
      '</div>';

    fundo.innerHTML =
      '<div style="background:var(--superficie,#171a22);border:1px solid var(--borda,#2a2f3a);' +
      'border-radius:16px;padding:26px;max-width:430px;width:100%;box-shadow:0 18px 50px rgba(0,0,0,.45)">' +
        '<h2 style="margin:0 0 8px;font-size:19px;font-weight:700">' + T('oc.titulo') + '</h2>' +
        '<p style="margin:0 0 18px;font-size:13px;line-height:1.55;color:var(--tinta-3,#8b95a7)">' +
          T('oc.sub') + '</p>' +
        '<div id="ocErro"></div>' +
        (pede.empresa   ? campo('ocEmpresa', 'oc.empresa', 'oc.empresa_dica') : '') +
        (pede.documento ? campo('ocDocumento', 'oc.documento', 'oc.documento_dica') : '') +
        (pede.telefone  ? campo('ocTelefone', 'oc.telefone', 'oc.telefone_dica', 'tel') : '') +
        '<button id="ocSalvar" style="width:100%;margin-top:6px;padding:11px;font-size:14.5px;' +
          'font-weight:650;font-family:inherit;border:0;border-radius:9px;cursor:pointer;' +
          'background:var(--violeta,#7c5cff);color:#fff">' + T('oc.salvar') + '</button>' +
        '<div style="text-align:center;margin-top:14px">' +
          '<a href="#" id="ocSair" style="font-size:12.5px;color:var(--tinta-3,#8b95a7)">' +
            T('oc.sair') + '</a></div>' +
      '</div>';

    document.body.appendChild(fundo);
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
        'color:#fca5a5;border-radius:9px;padding:9px 11px;font-size:12.5px;margin-bottom:13px">' +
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
      }
      b.disabled = false;
      b.textContent = T('oc.salvar');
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
async function avisarSeFaltaCadastro() {
  try {
    const eu = await chamar('/auth/eu');
    const falta = (eu && eu.completar) || [];
    if (!falta.length) return;
    if (document.getElementById('ocFaixa')) return;

    const T = (c) => (window.Idioma ? window.Idioma.t(c) : c);
    const faixa = document.createElement('div');
    faixa.id = 'ocFaixa';
    faixa.style.cssText =
      'background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.35);' +
      'color:#fbbf24;border-radius:10px;padding:11px 14px;font-size:13px;' +
      'line-height:1.5;margin:0 24px 2px;display:flex;gap:10px;align-items:center;' +
      'flex-wrap:wrap';
    faixa.innerHTML =
      '<span style="flex:1 1 280px">' + T('oc.faixa') + '</span>' +
      '<a href="/app/completar/" style="font-weight:650;color:inherit;white-space:nowrap">' +
      T('oc.faixa_acao') + '</a>';

    // ★★★★★ A FAIXA VAI ANTES DA AREA, E NAO DENTRO DELA. Pus dentro primeiro
    //   e ela desapareceu: toda tela do painel desenha com
    //   `el('area').innerHTML = html` quando os dados chegam, e isso apaga
    //   tudo que alguem tenha posto ali antes. Como irma da area, nenhum
    //   redesenho a alcanca.
    const area = document.querySelector('main.area') || document.getElementById('area');
    if (area && area.parentNode) area.parentNode.insertBefore(faixa, area);
    else if (area) area.insertAdjacentElement('afterbegin', faixa);
  } catch (e) {
    // ★★★ aviso que nao apareceu nao pode derrubar a tela: ele e consequencia
    //   de uma consulta a mais, nao condicao de nada.
    console.warn('[cadastro] nao deu para conferir o cadastro: ' + (e && e.message));
  }
}

window.avisarSeFaltaCadastro = avisarSeFaltaCadastro;
window.Cadastro = Cadastro;
window.API = API;
window.GOOGLE_CLIENT_ID = GOOGLE_CLIENT_ID;
window.Sessao = Sessao;
window.chamar = chamar;
window.emReais = emReais;
