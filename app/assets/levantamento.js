/* ═══════════════════════════════════════════════════════════════════════════
   LEVANTAMENTO · MODULO COMPARTILHADO
   ═══════════════════════════════════════════════════════════════════════════
   ★★★★★ ISTO SAIU DE DENTRO DA TELA /app/levantamento/ NA LEVA 68, e o motivo
   foi ele, em 06/12, olhando a tela de Reunioes com o cliente na frente:
   *"cade os dados para preencher e assim gerar a apresentacao PDF? O Closer
   vai colocar os dados onde que ele vai perguntando ao cliente"*.

   As 16 perguntas existiam desde a leva 58, mas moravam numa tela que so a
   Agenda linkava: nao estavam no menu e nao havia porta nenhuma vindo da
   reuniao. O closer que estava NA reuniao nao chegava nelas.

   ★★★★★ UM CODIGO SO, USADO PELAS DUAS TELAS. Copiar as 500 linhas para
   dentro do card da reuniao criaria duas versoes que divergem na primeira
   correcao, e a que o closer usa seria justamente a que ninguem lembra de
   atualizar.

   ★★★★ UMA INSTANCIA POR VEZ, de proposito. So existe um card de reuniao
   aberto por vez, e guardar estado por instancia pagaria complexidade por um
   caso que nao acontece. Montar de novo troca de reuniao.

   DEPENDE DE: `chamar` (sessao.js), `t` e `Idioma` (idioma.js). Todo o resto
   e privado aqui dentro, inclusive `esc`, `icone`, `caixa` e `emReais`, que
   as telas tambem definem: depender das delas amarraria o modulo ao nome que
   cada uma escolheu.
   ═══════════════════════════════════════════════════════════════════════ */
'use strict';
window.Levantamento = (function () {

const CSS = `
/* ── o bloco de perguntas ─────────────────────────────────────────────── */
.bloco{
  background: var(--superficie); border:1px solid var(--borda);
  border-radius: var(--raio); padding:18px 20px; margin-bottom:14px;
}
.bloco > h2{ font-size:15px; font-weight:700; margin:0 0 3px; }
.bloco > .sub{ font-size:12.5px; color: var(--texto-3); margin:0 0 16px; }
.bloco .campo:last-child{ margin-bottom:0; }

/* ★★★ a pergunta que ainda nao foi respondida fica marcada, e em AMBAR e nao
   em vermelho: nao ha erro nenhum em uma pergunta que o cliente ainda nao
   quis responder, e vermelho neste sistema e so para erro. */
.campo.aberta label::after{
  content:''; display:inline-block; width:6px; height:6px; border-radius:50%;
  background: var(--ambar); margin-left:7px; vertical-align:middle; opacity:.8;
}

/* ── as respostas de escolher ─────────────────────────────────────────── */
.escolhas{ display:flex; gap:8px; flex-wrap:wrap; }
.escolha{
  background: var(--superficie-2); border:1px solid var(--borda); border-radius:99px;
  padding:8px 15px; font-size:13px; font-weight:600; color: var(--texto-2);
  cursor:pointer; font-family:inherit; transition: var(--transicao);
  min-height:38px;
}
.escolha:hover{ border-color: var(--borda-forte); color: var(--texto); }
.escolha.ativa{ background: var(--violeta-900); border-color: var(--violeta-400); color:#fff; }
.escolha:focus-visible{ outline:none; box-shadow: var(--brilho); }

/* ★★★★★ O QUE JA VEM NA ENTREGA, e de proposito NAO parece botao (leva
   83). Sem borda arredondada de pilula, sem fundo de superficie e sem
   cursor de mao: nada aqui convida a clicar, porque clicar nao faz nada.
   Web e Mobile eram botoes marcados e desligados, e ele clicou neles. */
.jaVem{ display:flex; gap:14px; flex-wrap:wrap; margin-bottom:9px; }
.selo-ok{
  display:inline-flex; align-items:center; gap:6px;
  font-size:13px; font-weight:600; color: var(--verde, #34d399);
  cursor:default;
}

/* ── o cabecalho que acompanha a reuniao ──────────────────────────────── */
.andamento{
  display:flex; align-items:center; gap:14px; flex-wrap:wrap;
  background: var(--superficie); border:1px solid var(--borda);
  border-left:2px solid var(--violeta); border-radius: var(--raio);
  padding:14px 18px; margin-bottom:16px;
}
.andamento .conta{ font-size:22px; font-weight:750; font-variant-numeric: tabular-nums; }
.andamento .dizer{ font-size:13px; color: var(--texto-2); line-height:1.5; }
.andamento .espaco{ flex:1 1 auto; }

/* ★★★★ O AVISO DE SALVAMENTO FICA GRUDADO NO ALTO, e nao no rodape: numa
   reuniao o closer rola a tela o tempo todo, e um aviso que mora no pe some
   justamente quando ele precisa saber que o que acabou de digitar pegou. */
.selo-salvo{
  position:sticky; top:8px; z-index:6; float:right;
  display:inline-flex; align-items:center; gap:7px;
  padding:6px 12px; border-radius:999px; font-size:12.5px; font-weight:600;
  border:1px solid var(--borda); background: var(--superficie-2); color: var(--texto-3);
  white-space:nowrap;
}
.selo-salvo.indo{ color: var(--violeta-200); border-color: var(--violeta-400); }
.selo-salvo.ruim{ color: var(--vermelho); border-color: var(--vermelho); }

.pe-acao{
  display:flex; gap:10px; flex-wrap:wrap; align-items:center;
  margin-top:18px; padding-top:16px; border-top:1px solid var(--borda);
}
.pe-acao .espaco{ flex:1 1 auto; }
@media (max-width: 620px){
  .pe-acao .espaco{ display:none; }
  .pe-acao .btn{ width:100%; justify-content:center; }
}

/* ── o orcamento que o cliente ve (leva 58) ───────────────────────────────
   ★★★★★ ELE ESCOLHEU O MODO CLIENTE: escopo, prazo e preco. Sem horas, sem
   valor da hora, sem margem. Virar a tela mostrando "180 h x R$ 180" e uma
   negociacao diferente de mostrar "R$ 32.400 em 8 semanas": a primeira
   convida o cliente a discutir as horas, que e a conta da nossa casa. O que
   esta por dentro continua a um clique, para o closer. */
.orcamento{
  background: linear-gradient(135deg, var(--violeta-800), var(--violeta-600));
  border:1px solid var(--violeta-700); border-radius: var(--raio-g);
  padding:24px 26px; margin:18px 0 14px;
}
.orcamento .rotulo{
  font-size:11.5px; font-weight:700; letter-spacing:.07em; text-transform:uppercase;
  color: var(--violeta-100); opacity:.85;
}
.orcamento .valor{
  font-size:40px; font-weight:800; letter-spacing:-.025em; color:#fff;
  font-variant-numeric: tabular-nums; line-height:1.1; margin:4px 0 2px;
}
.orcamento .prazo{ font-size:14px; color: var(--violeta-100); }
@media (max-width: 620px){ .orcamento .valor{ font-size:32px; } }

.entrega{ background: var(--superficie); border:1px solid var(--borda);
  border-radius: var(--raio); padding:18px 20px; margin-bottom:14px; }
.entrega h3{ font-size:14px; font-weight:700; margin:0 0 12px; }
.entrega ul{ margin:0; padding:0; list-style:none; }
.entrega li{
  font-size:14px; line-height:1.55; padding:9px 0 9px 20px; position:relative;
  border-bottom:1px solid var(--borda);
}
.entrega li:last-child{ border-bottom:0; }
.entrega li::before{
  content:''; position:absolute; left:3px; top:16px;
  width:6px; height:6px; border-radius:50%; background: var(--violeta-300);
}
.entrega li small{ display:block; color: var(--texto-3); font-size:12.5px; margin-top:2px; }

/* ★★★ a conta por dentro e do closer, e por isso ela nasce FECHADA e tem
   aparencia de ferramenta, nao de documento: ninguem vira a tela para o
   cliente com ela aberta sem querer. */
.pordentro{ border:1px solid var(--borda); border-radius: var(--raio-p); margin-bottom:14px; }
.pordentro > button{
  width:100%; text-align:left; background:none; border:0; cursor:pointer;
  padding:12px 16px; font-family:inherit; font-size:13px; font-weight:600;
  color: var(--texto-3); display:flex; align-items:center; gap:9px;
}
.pordentro > button:hover{ color: var(--texto); }
.pordentro .conta{ display:none; padding:0 16px 14px; }
.pordentro.aberta .conta{ display:block; }
.pordentro .linha{
  display:flex; justify-content:space-between; gap:12px;
  font-size:13px; padding:7px 0; border-top:1px solid var(--borda);
}
.pordentro .linha b{ font-variant-numeric: tabular-nums; }
/* ★★★ o estouro de faixa mora DENTRO da conta por dentro, que nasce fechada:
   o cliente nao precisa ver que a nossa tabela cobraria mais do que estamos
   cobrando dele. Ambar e nao vermelho: nada deu errado. */
.pordentro .estourou{ margin-top:10px; padding:11px 13px; border-radius: var(--raio-p);
  background: var(--ambar-leve); border:1px solid rgba(255,176,46,.3); }
.pordentro .estourou .d{ font-size:12.5px; color:#FFDFA8; margin-bottom:9px; line-height:1.5; }
/* ★★★ o passo fica DENTRO do card do investimento, encostado no prazo que
   falta: num aviso solto mais abaixo, o closer leria o "prazo a definir" e
   nao acharia o que fazer. */
.orcamento .prazo-passo{ margin-top:7px; font-size:12px; line-height:1.5;
  opacity:.82; max-width:46ch; }
/* ★★★★★ A BARRA DE PROGRESSO DA ESTIMATIVA (leva 78). Ele pediu depois de
   ver o erro de tempo: *"e preciso que tenha a barra de progresso"*. Um
   minuto de tela parada com um botao desabilitado, no meio de uma reuniao,
   faz qualquer pessoa achar que travou e clicar de novo. */
.estimando{ margin:14px 0; padding:15px 16px; border-radius: var(--raio-p);
  border:1px solid var(--borda); background: rgba(124,58,237,.06); }
.estimando .topo{ display:flex; align-items:center; justify-content:space-between;
  gap:10px; margin-bottom:10px; }
.estimando .topo b{ font-size:13.5px; font-weight:600; display:flex;
  align-items:center; gap:7px; }
.estimando .relogio{ font-size:12px; color: var(--tinta-3);
  font-variant-numeric: tabular-nums; }
.estimando .trilho{ height:6px; border-radius:999px; overflow:hidden;
  background: rgba(255,255,255,.08); }
.estimando .trilho i{ display:block; height:100%; border-radius:999px;
  background: linear-gradient(90deg, var(--violeta-escuro), var(--violeta));
  /* ★★★ a transicao acompanha o passo do relogio, senao a barra anda aos
     saltos de segundo em segundo e parece travada entre um e outro. */
  transition: width .9s linear; }
.estimando p{ margin:10px 0 0; font-size:12.5px; line-height:1.55;
  color: var(--tinta-2); }
.estimando p.demorou{ color:#FFDFA8; }
@media (prefers-reduced-motion: reduce){
  .estimando .trilho i{ transition:none; }
}
/* ★★★★★ O BONUS FICA FORA DA CONTA POR DENTRO, ao contrario do estouro de
   faixa: o estouro e numero da nossa casa e o cliente nao precisa ver, mas o
   bonus e exatamente o que o closer vai mostrar a ele. Esconder atras de um
   botao faria o closer esquecer que existe.
   ★★★ Violeta e nao ambar: nada aqui e aviso. */
/* ★★★★★ OS MODULOS LIGAVEIS (leva 82). Desligado fica RISCADO e apagado, e
   nao some: o cliente muda de ideia no meio da frase, e uma lista que encolhe
   faz o closer perder a conta do que ja tirou. */
.entrega .dica-modulos{ font-size:12px; color: var(--tinta-3); margin:-4px 0 10px; }
.entrega ul.ligaveis{ list-style:none; padding:0; margin:0; }
.entrega ul.ligaveis li{ display:flex; align-items:flex-start; gap:10px;
  padding:9px 0; border-bottom:1px solid var(--borda); }
.entrega ul.ligaveis li:last-child{ border-bottom:0; }
.entrega ul.ligaveis .texto{ flex:1 1 auto; min-width:0; }
.entrega ul.ligaveis .texto b{ display:block; font-size:13.5px; font-weight:600; }
.entrega ul.ligaveis .texto small{ display:block; font-size:12px; color: var(--tinta-3);
  margin-top:2px; line-height:1.45; }
.entrega ul.ligaveis .horas{ flex:0 0 auto; font-size:12px; color: var(--tinta-3);
  font-variant-numeric: tabular-nums; padding-top:2px; }
.entrega ul.ligaveis .liga{ flex:0 0 auto; width:26px; height:26px; border-radius:8px;
  border:1px solid var(--violeta); background: rgba(124,58,237,.14);
  color: var(--violeta-claro); display:flex; align-items:center; justify-content:center;
  cursor:pointer; padding:0; }
.entrega ul.ligaveis li.fora .liga{ border-color: var(--borda-forte);
  background:transparent; color: var(--tinta-3); }
.entrega ul.ligaveis li.fora .texto b{ text-decoration:line-through; color: var(--tinta-3); }
.entrega ul.ligaveis li.fora .texto small,
.entrega ul.ligaveis li.fora .horas{ opacity:.5; }
.bonus{ margin-top:14px; padding:14px 15px; border-radius: var(--raio-p);
  border:1px solid var(--violeta); background: rgba(124,58,237,.07); }
.bonus .r{ font-size:10.5px; letter-spacing:.9px; text-transform:uppercase;
  color: var(--violeta-claro); font-weight:700; margin-bottom:7px;
  display:flex; align-items:center; gap:6px; }
.bonus h4{ margin:0 0 5px; font-size:15px; line-height:1.35; }
.bonus p{ margin:0; font-size:13px; line-height:1.55; color: var(--tinta-2); }
.bonus .porque{ margin-top:10px; padding-top:10px; border-top:1px solid var(--borda);
  font-size:12.5px; line-height:1.5; color: var(--tinta-3); }
.bonus .porque b{ display:block; font-size:10.5px; letter-spacing:.8px;
  text-transform:uppercase; color: var(--tinta-3); margin-bottom:4px; }
.bonus .acoes{ display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; }
/* ★★★ aprovado, a caixa perde os botoes e ganha a linha que diz onde ele
   vai sair: o closer precisa saber que ja esta no papel, senao ele clica de
   novo ou pergunta ao cliente duas vezes. */
.bonus.posto{ background: rgba(124,58,237,.12); }
.bonus .onde{ margin-top:10px; font-size:12px; color: var(--violeta-claro);
  display:flex; align-items:center; gap:6px; }
`;

/* ★★★ o estilo entra uma vez so, na primeira montagem: a tela hospedeira nao
   precisa saber que ele existe nem lembrar de importar. */
let estiloPosto = false;
function porOEstilo() {
  if (estiloPosto) return;
  estiloPosto = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.appendChild(s);
}

const el = (id) => document.getElementById(id);
let ALVO = null;
let OPORTUNIDADE = 0;
let REUNIAO = 0;
/* ★★★ a hospedeira pode querer saber que algo mudou, para redesenhar o resto
   dela: o card da reuniao mostra o preco em outro lugar da tela. */
let aoMudar = function () {};



/* ═══════════════════════════════════════════════════════════════════════════
   LEVANTAMENTO · o que o closer preenche AO VIVO, com o cliente na frente
   ═══════════════════════════════════════════════════════════════════════════
   ★★★★★ ELE DISSE EM 06/12 ONDE ESTAVA O ERRO, e nao era a IA: *"para eu ter
   acesso a IA o projeto esta apenas apos finalizar a reuniao, e eu colocar o
   resumo de como foi; a ideia nao e essa, e do Closer no ATO DA REUNIAO, ao
   vivo ali com o cliente"*.

   O motor ja estava certo: a Livia quebra o escopo em modulos com horas e o
   preco sai da tabela. O que estava errado era a ENTRADA. A estimativa comia
   a nota escrita depois, e no print dele a nota era "Cliente gostou do
   projeto, mas disse que vai alinhar com o socio": um recado, nao um escopo.

   ★★★★★ NENHUM CAMPO E OBRIGATORIO, e isso e desenho e nao desleixo. Reuniao
   e conversa: o cliente desvia, volta, pula. Campo obrigatorio prenderia o
   closer numa pergunta que o cliente ainda nao quer responder, na frente
   dele. Quem cobra o que falta e o contador la em cima, e depois a propria
   Livia, que devolve as perguntas que faltam quando o escopo nao fecha.

   ★★★★ SALVA SOZINHO, CAMPO A CAMPO. Ninguem aperta "salvar" no meio de uma
   reuniao, e perder quarenta minutos de respostas porque a aba fechou seria
   a pior falha que esta tela pode ter. Salva ao sair do campo e tambem
   sozinho depois de uma pausa de digitacao, para quem nunca sai do campo.

   ★★★ O LEVANTAMENTO E DA OPORTUNIDADE, e nao da reuniao: a segunda conversa
   continua a primeira, em vez de comecar em branco e obrigar o closer a
   perguntar de novo, na frente do cliente, o que ele ja sabia. */

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;').replace(/'/g,'&#39;');


let lev = null;
let falta = [];
let deQuantas = 0;
let sugestao = {};
let erro = '';
let salvando = 0;
let salvoEm = null;
let falhouSalvar = '';
let estimativa = null;
let servicos = [];
let servicoEscolhido = '';
let estimando = false;
/* ★★★★★ QUANDO O PEDIDO COMECOU, para a barra andar com o relogio (leva
   78). Nao da para medir progresso de verdade: a resposta da IA chega
   inteira, de uma vez, e nao em pedacos que daria para contar. */
let estimarComecouEm = 0;
let relogioDaBarra = null;
let perguntasQueFaltam = null;
let erroDaEstimativa = '';
let porDentroAberto = false;
/* ★★★ os dois numeros do estouro de faixa, guardados fora da estimativa
   porque sao da ULTIMA resposta do servidor e nao do que esta gravado. */
let acimaDaFaixa = false;
let precoPorHora = 0;
/* ★★★ o piso entrou e segurou o preco: unico caso em que ele nao e a conta
   por hora (leva 77). */
let noPiso = false;
/* ★★★★★ A LEVA 107 TEM BANDEIRA PROPRIA, e nao e o `noPiso` com um `if` em
   cima. `noPiso` responde "o preco veio do piso e nao da hora", que o closer le
   DENTRO da conta por dentro, que nasce fechada por ser numero da nossa casa.
   Esta responde outra coisa: "o piso esta pagando mais que o proprio trabalho",
   e ela precisa aparecer com a conta FECHADA, porque o objetivo e o closer ver
   antes de mandar o papel. Duas perguntas diferentes, dois lugares diferentes. */
let pisoPagaMais = false;
let trabalhoCentavos = 0;

/* ★★★ os blocos sao a ORDEM DA CONVERSA, e nao a ordem das colunas no banco:
   quem e o cliente, o que doi, o que o sistema precisa ter, e so no fim
   prazo e dinheiro. Perguntar orcamento antes de entender o problema e a
   maneira mais rapida de ouvir um numero baixo. */
const BLOCOS = [
  { id:'quem', campos:[
    ['empresa','texto'], ['responsavel','texto'], ['cargo','texto'],
    ['contato','texto'], ['segmento','texto'],
  ]},
  { id:'dor', campos:[
    ['problema','area'], ['processos','area'], ['como_faz_hoje','area'],
  ]},
  { id:'sistema', campos:[
    ['funcionalidades','area'], ['usuarios_qtd','numero'], ['niveis_acesso','area'],
    ['plataforma','plataforma'], ['integracoes','area'],
    ['precisa_ia','simnao'], ['ia_para_que','area'], ['relatorios','area'],
  ]},
  { id:'negocio', campos:[
    /* ★★★★★ `prazo_desejado` SAIU DAQUI NA LEVA 70. Ele disse em 06/12: *"o
       prazo nem deveria ter isso nas perguntas do formulario, ja que eu
       preciso que voce mesmo estime o prazo com base em desenvolvimento
       normal de uma equipe com 2 colaboradores em tempo integral"*.

       Perguntar ao cliente quando ele quer e convidar uma resposta que vira
       promessa: ele diz "mes que vem", o numero entra no papel, e o prazo
       deixa de ser o que o trabalho leva. O prazo agora sai das horas
       divididas pela capacidade da equipe, e o que o cliente precisa para
       uma data continua cabendo em Outras observacoes. */
    /* ★★★★★ `orcamento_previsto` SAIU DAQUI NA LEVA 83, pelo mesmo motivo
       do prazo acima e dito por ele: *"isso aqui nao precisa de existir ou
       perguntar, ja que e nos que estamos passando o orcamento para o
       cliente"*.

       A pergunta nasceu numa epoca em que o orcamento vinha depois, por
       e-mail. Agora o preco sai ao vivo das horas e da faixa, na mesma
       reuniao: perguntar quanto ele pensava em gastar passou a ser pedir
       uma ancora contra o nosso proprio numero, e o closer que ouve
       "pensei em 20 mil" tem de defender 75.300 sem ter ganhado nada em
       troca.

       A coluna fica no banco, como a do prazo, porque apagar dado que
       clientes antigos ja deram seria perder historico. O que sai e a
       pergunta e a CONTAGEM. */
    ['suporte','simnao'], ['suporte_obs','area'],
  ]},
  /* ★★★★★ AS OBSERVACOES SAIRAM DE DENTRO DO BLOCO DA REVENDA (leva 70), e
     esse foi um erro caro: na leva 65 eu as deixei embaixo de "E se voce
     revender", e quem preenche para no titulo, porque o bloco anuncia outro
     assunto. Foi assim que "rede de 28 lojas, 28 CNPJs" nunca chegou a IA
     num orcamento de verdade, e ela encheu a lacuna com a premissa de um
     CNPJ so.

     ★★★★ BLOCO PROPRIO E ANTES DA REVENDA, porque e o campo que mais ajuda a
     IA: e nele que cabe tudo o que as quinze perguntas fixas nao previram. */
  { id:'observacoes', campos:[ ['observacoes','area'] ]},
  /* ★★★★★ A REVENDA E UM BLOCO PROPRIO, E E O ULTIMO (leva 65). Ele pediu
     para pontuar que o cliente pode revender o sistema para outras empresas
     com o mesmo problema, e deu a conta: 199 por mes com 100 clientes paga o
     projeto em poucos meses.

     ★★★★ OS DOIS NUMEROS SAO DO CLIENTE, perguntados na reuniao, e nao um
     palpite nosso. A apresentacao mostra a conta que ELE fez: numero de
     venda inventado por nos, num papel que vira contrato duas telas depois,
     e promessa de receita.

     ★★★ E a resposta decide tambem a faixa de infraestrutura que o papel
     mostra: sistema que vai ao mercado custa mais do que sistema interno. */
  { id:'revenda', campos:[
    ['revenda','simnao'], ['revenda_mensalidade','dinheiro'], ['revenda_clientes','numero'],
  ]},
];

/* ★★★ o nome do campo na tela e o nome da coluna no servidor divergem nos
   dois campos de dinheiro: a tela manda o que a pessoa digitou e o servidor
   guarda centavos. Um mapa so, porque duas listas divergem. */
const CHAVE_NO_SERVIDOR = {
  orcamento_previsto: 'orcamento_previsto_centavos',
  revenda_mensalidade: 'revenda_mensalidade_centavos',
};

const ICO = {
  /* certo: o selo de que o que foi digitado chegou ao servidor */
  certo: '<path d="M20 6L9 17l-5-5"></path>',
  alerta: '<circle cx="12" cy="12" r="10"></circle><path d="M12 8v5"></path><path d="M12 16h.01"></path>',
  /* relogio: enquanto o salvamento esta no ar */
  relogio: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>',
  /* estimar: a varinha da IA, o mesmo icone das outras telas de estimativa */
  ia: '<path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"></path>',
  /* conta: a calculadora da conta por dentro, que e do closer e nao do cliente */
  /* baixar: o PDF do orcamento, o mesmo icone do Radar */
  baixar: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"></path><path d="M7 10l5 5 5-5"></path><path d="M12 15V3"></path>',
  /* mais: liga de volta um modulo que o closer desligou */
  mais: '<path d="M12 5v14"></path><path d="M5 12h14"></path>',
  /* presente: o bonus exclusivo da reuniao, caixa com laco */
  presente: '<rect x="3" y="8" width="18" height="13" rx="2"></rect><path d="M3 12h18"></path><path d="M12 8v13"></path><path d="M12 8C10 8 8 7 8 5.5S9 3 10 3s2 2 2 5z"></path><path d="M12 8c2 0 4-1 4-2.5S15 3 14 3s-2 2-2 5z"></path>',
  conta: '<rect x="5" y="3" width="14" height="18" rx="2"></rect><path d="M8 7h8"></path><path d="M8 12h.01"></path><path d="M12 12h.01"></path><path d="M16 12h.01"></path><path d="M8 16h.01"></path><path d="M12 16h.01"></path><path d="M16 16h.01"></path>',
};
function icone(c, tam){
  return '<svg width="' + (tam || 14) + '" height="' + (tam || 14) + '" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
    'style="flex:0 0 auto">' + c + '</svg>';
}
function caixa(tom, texto){
  return '<div class="aviso aviso-' + tom + '">' +
    icone(tom === 'certo' ? ICO.certo : ICO.alerta, 17) +
    '<span>' + esc(texto) + '</span></div>';
}

function emReais(centavos){
  const n = Number(centavos || 0) / 100;
  return n.toLocaleString(mapaLang[Idioma.escolhido()] || 'pt-BR',
    { style:'currency', currency:'BRL' });
}
const mapaLang = { pt:'pt-BR', en:'en-US', es:'es-ES' };

// ═══════════════════════════════════════════════════════════════════════════
// LER
// ═══════════════════════════════════════════════════════════════════════════
async function carregar(){
  if (!OPORTUNIDADE) { erro = t('lv.sem_oportunidade'); return desenhar(); }
  try {
    const r = await chamar('/levantamentos/' + OPORTUNIDADE);
    lev = r.levantamento || null;
    falta = r.falta || [];
    deQuantas = Number(r.de_quantas || 0);
    sugestao = r.sugestao || {};
  } catch (e) {
    erro = e.message;
  }
  /* ★★★★ a lista de servicos sai do catalogo, e falhar aqui NAO derruba o
     levantamento: sem ela o closer perde o seletor, nao a reuniao. Com um
     servico so, ele nem apareceria. */
  try {
    const c = await chamar('/catalogo');
    servicos = c.servicos || [];
    if (servicos.length && !servicoEscolhido) servicoEscolhido = servicos[0];
  } catch (e) { servicos = []; }
  desenhar();
}

function valorDe(campo){
  if (campo === 'orcamento_previsto') {
    const c = lev && lev.orcamento_previsto_centavos;
    return c == null ? '' : emReais(c);
  }
  if (campo === 'revenda_mensalidade') {
    const c = lev && lev.revenda_mensalidade_centavos;
    return c == null ? '' : emReais(c);
  }
  if (!lev) {
    /* ★★★ a empresa e o responsavel ja estao na oportunidade: a tela abre
       com eles preenchidos para o closer nao perder os primeiros segundos
       da reuniao digitando o que o sistema ja sabe. */
    if (campo === 'empresa') return sugestao.empresa || '';
    if (campo === 'responsavel') return sugestao.responsavel || '';
    return '';
  }
  const v = lev[campo];
  return v == null ? '' : v;
}

// ═══════════════════════════════════════════════════════════════════════════
// DESENHAR
// ═══════════════════════════════════════════════════════════════════════════
function desenhar(){
  let html = '';
  /* ★★★ O erro primeiro, e cada um na propria caixa. */
  if (erro) html += caixa('erro', erro);
  if (!OPORTUNIDADE) { ALVO.innerHTML = html; return; }

  html += seloDeSalvamento();
  html += andamento();
  for (const b of BLOCOS) html += bloco(b);
  html += rodape();

  ALVO.innerHTML = html;
  ligar();
}

function seloDeSalvamento(){
  let classe = '', ico = ICO.certo, texto = t('lv.salvo_sozinho');
  if (falhouSalvar) { classe = ' ruim'; ico = ICO.alerta; texto = falhouSalvar; }
  else if (salvando > 0) { classe = ' indo'; ico = ICO.relogio; texto = t('lv.salvando'); }
  else if (salvoEm) { texto = t('lv.salvo'); }
  return '<span class="selo-salvo' + classe + '" id="seloSalvo">' +
    icone(ico, 13) + ' ' + esc(texto) + '</span>';
}

function andamento(){
  const respondidas = Math.max(0, deQuantas - falta.length);
  return '<div class="andamento">' +
    '<span class="conta">' + respondidas + '/' + deQuantas + '</span>' +
    '<span class="dizer">' + esc(falta.length
      ? t('lv.ainda_falta').replace('{{n}}', falta.length)
      : t('lv.tudo_respondido')) + '</span>' +
    '</div>';
}

function bloco(b){
  let html = '<div class="bloco"><h2>' + esc(t('lv.bloco_' + b.id)) + '</h2>' +
    '<div class="sub">' + esc(t('lv.bloco_' + b.id + '_sub')) + '</div>';
  for (const [campo, tipo] of b.campos) html += pergunta(campo, tipo);
  return html + '</div>';
}

function pergunta(campo, tipo){
  /* ★★★ o ponto ambar sai do que o SERVIDOR disse que falta, e nao de olhar
     o campo aqui: duas contas do mesmo fato divergem, e a do servidor e a
     que o PDF e a IA tambem vao usar. */
  const aberta = falta.indexOf(CHAVE_NO_SERVIDOR[campo] || campo) >= 0;
  let dentro = '';
  if (tipo === 'area') {
    dentro = '<textarea id="c_' + campo + '" rows="2" data-campo="' + campo + '" ' +
      'placeholder="' + esc(t('lv.' + campo + '_dica')) + '">' + esc(valorDe(campo)) + '</textarea>';
  } else if (tipo === 'simnao') {
    const v = lev ? lev[campo] : null;
    dentro = '<div class="escolhas">' +
      [['sim', true], ['nao', false], ['aver', null]].map(function (par) {
        const marcada = (v === par[1]) || (v == null && par[1] === null && lev);
        return '<button type="button" class="escolha' + (marcada ? ' ativa' : '') +
          '" data-simnao="' + campo + '" data-valor="' + String(par[1]) + '">' +
          esc(t('lv.' + par[0])) + '</button>';
      }).join('') + '</div>';
  } else if (tipo === 'plataforma') {
    /* ★★★★★ TRES ESCOLHAS, DOIS PRECOS (leva 82). Ele pediu *"selecionavel
       para WEB, Mobile e aplicativo, pois muitos usuarios nao precisam de
       aplicativo, precisam apenas dele online mesmo"*.

       ★★★★★ E PERGUNTADO, confirmou que Web e Mobile sao a MESMA entrega: o
       sistema nasce responsivo, e usar do computador ou do celular pelo
       navegador e o mesmo trabalho. Por isso elas marcam juntas e nao mexem
       no preco; so o aplicativo cobra.

       ★★★★ A LINHA DE BAIXO DIZ ISSO EM PALAVRAS, e ela nao e enfeite: sem
       ela, o closer desmarca "Mobile" na frente do cliente esperando o preco
       cair, e tem de explicar por que nao caiu. */
    /* ★★★★★ WEB E MOBILE NAO SAO BOTAO, e virar isto em botao desligado
       custou a leva 83. Eu desenhei os tres como `button class="escolha
       ativa" disabled`: eles PARECEM marcados, e marcado convida a clicar
       para desmarcar. Ele clicou, nada aconteceu, e a tela nao tinha como
       explicar que aquilo nunca foi clicavel.

       ★★★★ Controle que nao responde a um clique e pior do que controle
       ausente: o closer fica sem saber se a tela travou ou se ele errou o
       alvo, e isso no meio da reuniao. Entao o que ja vem na entrega e
       TEXTO, com icone de confirmado, e nao fica onde a mao vai bater. */
    const temApp = !!(lev && lev.plataforma === 'web_mobile_app');
    dentro = '<div class="jaVem">' +
      '<span class="selo-ok">' + icone(ICO.certo) + esc(t('lv.plat_web')) + '</span>' +
      '<span class="selo-ok">' + icone(ICO.certo) + esc(t('lv.plat_mobile')) + '</span>' +
      '</div>' +
      /* ★★★★★ UM BOTAO SO, e o estado dele NAO mora no atributo. A versao
         anterior guardava no `data-plataforma` o valor que o botao ia virar
         no proximo clique, e o HTML nao se redesenhava depois de salvar: o
         atributo ficava velho, o segundo clique mandava o mesmo valor que ja
         estava gravado, a comparacao dava igual e o codigo APAGAVA a
         resposta. Dois cliques e a plataforma voltava a nao respondida, de
         graca, sem aviso. Estado em dois lugares sempre chega nisso. */
      '<div class="escolhas">' +
      '<button type="button" class="escolha' + (temApp ? ' ativa' : '') +
        '" data-plataforma-app="1" aria-pressed="' + (temApp ? 'true' : 'false') + '">' +
        esc(t('lv.plat_app')) + '</button>' +
      '</div><div class="ajuda">' + esc(t('lv.plat_dica')) + '</div>';
  } else {
    const tipoHtml = tipo === 'numero' ? 'number' : 'text';
    dentro = '<input type="' + tipoHtml + '" id="c_' + campo + '" data-campo="' + campo + '" ' +
      (tipo === 'numero' ? 'min="0" step="1" inputmode="numeric" ' : '') +
      'placeholder="' + esc(t('lv.' + campo + '_dica')) + '" value="' + esc(valorDe(campo)) + '">';
  }
  return '<div class="campo' + (aberta ? ' aberta' : '') + '">' +
    '<label for="c_' + campo + '">' + esc(t('lv.' + campo)) + '</label>' + dentro + '</div>';
}

/* ★★★★★ ESTIMAR ACONTECE AQUI, E NAO EM OUTRA TELA. Ele pediu em 06/12
   *"ali ao vivo falar o que vamos fazer com clareza para o cliente e passar
   o orcamento ao vivo tambem"*. Mandar o closer para outra tela no meio da
   reuniao, com o cliente esperando, e o contrario disso. */
/* ★★★★★ A BARRA DE PROGRESSO DA ESTIMATIVA (leva 78), pedida por ele depois
   de ver o erro de tempo. Um minuto de tela parada no meio de uma reuniao e
   o que faz o closer clicar de novo e criar uma segunda estimativa.

   ★★★★★ ELA NAO MEDE PROGRESSO, E NAO FINGE QUE MEDE. A resposta da IA
   chega inteira, de uma vez: nao ha pedacos para contar. O que a barra anda
   e TEMPO, contra o que uma estimativa costuma levar, e isso esta escrito
   na tela em palavras ("costuma levar cerca de um minuto"). Barra que
   mostra "73%" de um trabalho que ninguem mediu e numero inventado num
   lugar onde o closer vai confiar nele.

   ★★★★★ E ELA NUNCA CHEGA AO FIM SOZINHA. Vai desacelerando e para em 92%:
   uma barra que enche e fica parada em 100% diz que acabou, e o closer
   fica esperando uma tela que ja deveria ter mudado. Quem fecha a barra e a
   resposta chegando.

   ★★★★ O TEMPO TIPICO SAI DE DADO REAL, nao de palpite: as estimativas
   desta conta devolveram entre 1.949 e 3.910 tokens de saida, e as que
   levam o bonus ficam na ponta de cima. Sessenta segundos e o meio honesto
   dessa faixa. */
const SEGUNDOS_TIPICOS = 60;
function aBarraDaEstimativa(){
  const passou = estimarComecouEm ? (Date.now() - estimarComecouEm) / 1000 : 0;
  /* ★★★ curva que desacelera: rapido no comeco, cada vez mais devagar, e
     assintotica em 92. Linear ate 100 prometeria uma hora de chegada que
     ninguem pode cumprir. */
  const pct = Math.min(92, 92 * (1 - Math.exp(-passou / (SEGUNDOS_TIPICOS / 1.6))));
  const demorou = passou > SEGUNDOS_TIPICOS * 1.5;
  return '<div class="estimando">' +
    '<div class="topo">' +
      '<b>' + icone(ICO.ia, 14) + esc(t('lv.estimando_titulo')) + '</b>' +
      '<span class="relogio">' +
        esc(t('lv.estimando_tempo').replace('{{s}}', String(Math.floor(passou)))) +
      '</span>' +
    '</div>' +
    '<div class="trilho"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
    '<p' + (demorou ? ' class="demorou"' : '') + '>' +
      esc(demorou ? t('lv.estimando_demorou') : t('lv.estimando_dica')) +
    '</p>' +
  '</div>';
}

function rodape(){
  let html = '';
  if (estimando) html += aBarraDaEstimativa();
  if (erroDaEstimativa) html += caixa('erro', erroDaEstimativa);
  if (perguntasQueFaltam) html += oQueFaltaPerguntar();
  if (estimativa) html += oOrcamento();

  html += '<div class="pe-acao">' +
    '<a class="btn btn-fantasma" href="../oportunidades/?id=' + OPORTUNIDADE + '">' +
      esc(t('lv.ver_negocio')) + '</a>' +
    '<span class="espaco"></span>' +
    /* ★★★★ O PDF BAIXA COMO O ARQUIVO DO RADAR: `fetch` com o cabecalho de
       sessao e depois um blob. Um link simples obrigaria a rota a aceitar o
       token na URL, e token em URL fica no historico do navegador e no log
       de qualquer intermediario. */
    (estimativa
      ? '<button type="button" class="btn btn-secundario" id="btnOrcamentoPdf">' +
        icone(ICO.baixar, 14) + ' ' + esc(t('lv.baixar_orcamento')) + '</button>'
      : '') +
    (estimativa
      ? '<a class="btn btn-fantasma" href="../propostas/?oportunidade=' + OPORTUNIDADE +
        '&estimativa=' + estimativa.id + '">' + esc(t('lv.montar_proposta')) + '</a>'
      : '') +
    /* ★★★★★ O SERVICO E ESCOLHA DO CLOSER (leva 67): ele marca o tipo de
       trabalho e a IA so diz se e simples, robusto ou complexo dentro dele.
       Deixar a IA adivinhar o servico seria dar a ela a decisao que mais
       mexe no preco, com base numa conversa que ela nao ouviu.

       ★★★★★ COM UM SERVICO SO, A TELA NAO PERGUNTA. Hoje a Lider Commerce
       vende so desenvolvimento de software: um seletor de uma alternativa
       so, na frente do cliente, e atrito que nos inventamos. O servidor o
       escolhe sozinho nesse caso. */
    (servicos.length > 1
      ? '<select id="campoServico" style="max-width:260px">' +
          servicos.map(function (sv) {
            return '<option value="' + esc(sv) + '"' +
              (servicoEscolhido === sv ? ' selected' : '') + '>' + esc(sv) + '</option>';
          }).join('') + '</select>'
      : '') +
    '<button type="button" class="btn btn-principal" id="btnEstimar"' +
      (estimando ? ' disabled' : '') + '>' +
      icone(ICO.ia, 14) + ' ' +
      esc(estimando ? t('lv.estimando') : (estimativa ? t('lv.estimar_de_novo') : t('lv.estimar'))) +
    '</button>' +
    '</div>';
  return html;
}

/* ★★★★★ ESCOPO VAGO DEVOLVE PERGUNTA, E NAO PRECO CHUTADO, e esta parte ja
   existia no servidor desde a leva 39. Aqui ela ganha o lugar certo: as
   perguntas aparecem DURANTE a reuniao, que e quando ainda da para faze-las
   ao cliente. */
function oQueFaltaPerguntar(){
  return '<div class="entrega"><h3>' + esc(t('lv.falta_perguntar')) + '</h3><ul>' +
    perguntasQueFaltam.map(function (p) {
      return '<li>' + esc(typeof p === 'string' ? p : (p.pergunta || '')) + '</li>';
    }).join('') + '</ul></div>';
}

function oOrcamento(){
  const e = estimativa;
  const lingua = mapaLang[Idioma.escolhido()] || 'pt-BR';
  const modulos = Array.isArray(e.modulos) ? e.modulos : [];

  /* ══════════════════════════════════════════════════════════════════
     O CLOSER LIGA E DESLIGA MODULO NA REUNIAO (leva 82)
     ══════════════════════════════════════════════════════════════════
     ★★★★★ ELE PEDIU EM 08/12: *"ser facil aqui do comercial ou closer tirar
     alguma funcionalidade para baratear o projeto ou acrescentar alguma e
     gerar o PDF novamente, precisa ser ajustavel essa questao aqui"*.

     ★★★★★ A ROTA DE AJUSTE EXISTE DESDE A LEVA 64 e so era alcancada
     reescrevendo o escopo e estimando de novo, o que troca a estimativa
     inteira: modulos novos, horas novas, texto novo. Na reuniao isso e
     inutil, porque o cliente pediu para tirar UMA coisa e o closer nao pode
     devolver outro orcamento.

     ★★★★ DESLIGAR NAO APAGA. O modulo fica na lista, riscado, e volta com
     um clique: o cliente muda de ideia no meio da frase, e perder o texto
     que a IA escreveu obrigaria a estimar tudo de novo.

     ★★★ AS HORAS APARECEM AQUI AGORA, e isso mudou de regra na leva 82: o
     comentario antigo dizia que hora e conta da nossa casa. Ele decidiu o
     contrario, e para o cliente: *"quero que o usuario possa ver em horas o
     que vamos entregar, assim para aumentar o valor percebido"*. */
  /* ★★★★★ O AVISO VEM ANTES DE TUDO, e o lugar e a decisao. Medido em 14/12:
     um site de uma pagina somou 21,5 horas de trabalho, R$ 2.580, e saiu com
     proposta de R$ 25.000, que e o piso da faixa simples. O papel imprime a
     soma das horas desde a leva 82, de proposito, para o cliente conferir na
     calculadora do celular: ele dividia e achava R$ 1.111 por hora.

     ★★★★ ACIMA DA LISTA DE MODULOS E DO PRECO, porque depois deles o closer ja
     leu o orcamento e seguiu. Aviso que chega depois da decisao nao e aviso.

     ★★★ TOM `atencao`, e nao `erro`: vermelho e para erro, e isto nao e um.
     Pode ser venda barata de proposito, e quem sabe e quem esta vendendo. */
  let html = '';
  if (pisoPagaMais && trabalhoCentavos > 0) {
    html += caixa('atencao', t('lv.piso_paga_mais')
      .replace('{{hora}}', emReais(trabalhoCentavos))
      .replace('{{piso}}', emReais(e.preco_centavos)));
  }
  html += '<div class="entrega"><h3>' + esc(t('lv.o_que_entregamos')) + '</h3>' +
    '<div class="dica-modulos">' + esc(t('lv.modulos_dica')) + '</div><ul class="ligaveis">' +
    modulos.map(function (m, i) {
      const fora = m.desligado === true;
      const h = Number(m.horas) || 0;
      return '<li class="' + (fora ? 'fora' : '') + '">' +
        '<button type="button" class="liga" data-modulo="' + i + '" ' +
          'aria-pressed="' + (fora ? 'false' : 'true') + '">' +
          icone(fora ? ICO.mais : ICO.certo, 13) + '</button>' +
        '<div class="texto"><b>' + esc(m.nome || '') + '</b>' +
        (m.entrega || m.descricao ? '<small>' + esc(m.entrega || m.descricao) + '</small>' : '') +
        '</div>' +
        (h > 0 ? '<span class="horas">' + esc(Number(h).toLocaleString(lingua)) + ' h</span>' : '') +
        '</li>';
    }).join('') + '</ul></div>';

  html += '<div class="orcamento">' +
    '<div class="rotulo">' + esc(t('lv.investimento')) + '</div>' +
    '<div class="valor">' + esc(emReais(e.preco_centavos)) + '</div>' +
    /* ★★★★★ "ENTREGA EM 0 SEMANAS" SAIU DAQUI (leva 77). Ele viu na tela,
       com o preco ja adotado pela tabela de horas, e zero semana nao e
       prazo: e a ausencia de capacidade cadastrada escrita como se fosse
       uma promessa de entrega imediata.

       ★★★★★ O MOTOR JA SABIA RESPONDER ISSO DESDE A LEVA 71, e o PDF ja
       imprimia "prazo a definir". So a tela nunca foi corrigida: ela
       escrevia o numero sem olhar. Mesmo buraco do `faixa_sugerida`, que a
       rota manda e tela nenhuma desenha.

       ★★★★ E A REGRA SAI DE `semanas`, e nao de um aviso que so vem em
       algumas rotas: recarregar a estimativa traz `semanas` sempre, e
       projeto com horas nunca entrega em zero semana. O que nao pode e
       depender de qual rota trouxe o dado.

       ★★★ E O CONSERTO E DELE, entao a tela diz o passo em vez de so faltar
       com o numero. */
    '<div class="prazo">' + (Number(e.semanas) > 0
        ? esc(t('lv.em_semanas').replace('{{n}}', e.semanas))
        : esc(t('lv.prazo_a_definir'))) + '</div>' +
    (Number(e.semanas) > 0 ? ''
      : '<div class="prazo-passo">' + esc(t('lv.prazo_sem_capacidade')) + '</div>') +
    '</div>';

  /* ★★★ a conta por dentro nasce FECHADA: ninguem vira a tela para o cliente
     com as horas e o valor da hora a vista sem querer. */
  html += '<div class="pordentro' + (porDentroAberto ? ' aberta' : '') + '" id="porDentro">' +
    '<button type="button" id="btnPorDentro">' + icone(ICO.conta, 14) + ' ' +
      esc(t('lv.por_dentro')) + '</button>' +
    '<div class="conta">' +
      modulos.map(function (m) {
        return '<div class="linha"><span>' + esc(m.nome || '') + '</span>' +
          '<b>' + esc(Number(m.horas || 0).toLocaleString(lingua)) + ' h</b></div>';
      }).join('') +
      '<div class="linha"><span>' + esc(t('lv.total_horas')) + '</span>' +
        '<b>' + esc(Number(e.horas || 0).toLocaleString(lingua)) + ' h</b></div>' +
      '<div class="linha"><span>' + esc(t('lv.valor_hora')) + '</span>' +
        '<b>' + esc(emReais((e.regra || {}).valor_hora_centavos || 0)) + '</b></div>' +
      (e.piso_aplicado
        ? '<div class="linha"><span>' + esc(t('lv.piso_aplicado')) + '</span><b></b></div>' : '') +
    '</div></div>';

  /* ★★★★★ ESCOPO QUE PASSOU DO TETO DA FAIXA (leva 70). Ele avisou em 06/12
     que projeto muito grande nao cabe: *"uma rede loja de 500 lojas nunca
     deve ser apenas 100 mil o valor de sistema"*.

     ★★★★★ O AVISO FICA DENTRO DA CONTA POR DENTRO, que nasce FECHADA, pelo
     mesmo motivo das horas: o cliente nao precisa ver que a nossa tabela
     cobraria mais do que estamos cobrando dele. Fora dela, o closer viraria
     a tela e entregaria o argumento de graca.

     ★★★★ E A TROCA E UM CLIQUE DELE, com os dois numeros a vista. Preco que
     sobe sozinho no meio de uma reuniao e a pior coisa que esta tela pode
     fazer. */
  /* ★★★★★ O BOTAO DE ADOTAR A CONTA POR HORA SAIU DAQUI (leva 77). Ele
     corrigiu a regra em 07/12: a faixa e PISO, nao teto, e *"vamos manter
     sempre a tabela por horas como padrao"*. A conta por hora ja e o preco,
     entao nao ha mais um segundo numero para escolher.

     ★★★★★ E MANTER O AVISO SERIA PIOR DO QUE INUTIL: com o preco saindo das
     horas, a unica diferenca entre os dois numeros passou a ser o
     arredondamento para baixo. O card diria "pela tabela daria
     R$ 75.312,50 e a faixa esta cobrando R$ 75.300,00", um alarme sobre
     doze reais, com o cliente olhando a tela.

     ★★★★ NO LUGAR, O UNICO CASO QUE AINDA MERECE EXPLICACAO: o piso. E a
     unica situacao em que o preco NAO e a conta por hora, e o closer precisa
     do motivo certo para responder "por que nao baixa mais". Continua dentro
     da conta por dentro, que nasce fechada: e numero da nossa casa. */
  if (noPiso && precoPorHora > 0 && precoPorHora < Number(e.preco_centavos || 0)) {
    html += '<div class="estourou">' +
      '<div class="d">' + esc(t('lv.no_piso')
        .replace('{{hora}}', emReais(precoPorHora))
        .replace('{{piso}}', emReais(e.preco_centavos))) + '</div>' +
    '</div>';
  }
  /* ★★★ passou da faixa e informacao, e nao decisao: o projeto cresceu para
     fora do tamanho em que a IA o enquadrou. Sem botao, porque nao ha nada
     para escolher. */
  else if (acimaDaFaixa && Number(e.faixa_teto_centavos || 0) > 0) {
    html += '<div class="estourou">' +
      '<div class="d">' + esc(t('lv.passou_da_faixa')
        .replace('{{faixa}}', emReais(e.faixa_teto_centavos))
        .replace('{{preco}}', emReais(e.preco_centavos))) + '</div>' +
    '</div>';
  }

  /* ★★★★★ O BONUS EXCLUSIVO (leva 77). Ele pediu em 07/12 que a IA sugira
     *"algo alem do que o usuario esteja esperando (...) um bonus exclusivo
     para ele que nao foi mencionado anteriormente (...) vai ajudar a fechar
     o cliente na hora"*.

     ★★★★★ E E A UNICA COISA DO SISTEMA QUE A IA INVENTA DO ZERO. Tudo o mais
     ela deriva do que o cliente disse; isto ela propoe, num documento que
     vira contrato duas telas depois. "IA sugere e nao age" e decisao
     fundante deste projeto, e e aqui que ela mais pesa: sem este clique,
     uma promessa que ninguem leu chega ao cliente.

     ★★★★ O PORQUE SO APARECE ANTES DE APROVAR. Ele e argumento de venda,
     escrito para o closer FALAR, e o closer vira a tela para o cliente o
     tempo todo nesta reuniao. Aprovado, o cartao mostra o que o papel vai
     mostrar, e nada alem. */
  if (e.bonus && e.bonus.titulo) {
    const posto = e.bonus.aprovado === true;
    html += '<div class="bonus' + (posto ? ' posto' : '') + '">' +
      '<div class="r">' + icone(ICO.presente, 13) + esc(t('lv.bonus')) + '</div>' +
      '<h4>' + esc(e.bonus.titulo) + '</h4>' +
      (e.bonus.entrega ? '<p>' + esc(e.bonus.entrega) + '</p>' : '') +
      (!posto && e.bonus.porque
        ? '<div class="porque"><b>' + esc(t('lv.bonus_porque')) + '</b>' +
            esc(e.bonus.porque) + '</div>'
        : '') +
      (posto
        ? '<div class="onde">' + icone(ICO.certo, 13) + esc(t('lv.bonus_no_papel')) + '</div>' +
          /* ★★★★★ O PEDIDO DE OUTRO APARECE TAMBEM NO APROVADO (leva 101), e e
             o caso que doeu: ele ficou com *"dono, gerente, operador,
             repositor, acougueiro e faxineira"* num escritorio contabil, ja
             aprovado, e nao havia o que fazer. Aqui vai como link discreto e
             nao como botao, porque trocar um bonus ja aprovado e excecao: o
             comum e aprovar e seguir. */
          '<div class="acoes" style="padding-top:6px">' +
            '<button type="button" class="btn btn-fantasma" id="btnBonusTrocar">' +
              esc(t('lv.bonus_trocar')) + '</button>' +
          '</div>'
        : '<div class="porque" style="border:0;padding-top:4px">' +
            esc(t('lv.bonus_sugerido')) + '</div>' +
          '<div class="acoes">' +
            /* ★★★★ `btn-primario` NAO EXISTE no base.css, e nunca existiu: a
               classe e `btn-principal`. O botao mais importante do cartao do
               bonus saiu sem o violeta desde que nasceu, so com o `.btn` base.
               Achado na leva 101, procurando onde encaixar o botao de trocar. */
            '<button type="button" class="btn btn-principal" id="btnBonusSim">' +
              esc(t('lv.bonus_aprovar')) + '</button>' +
            '<button type="button" class="btn btn-secundario" id="btnBonusNao">' +
              esc(t('lv.bonus_recusar')) + '</button>' +
            '<button type="button" class="btn btn-fantasma" id="btnBonusTrocar">' +
              esc(t('lv.bonus_trocar')) + '</button>' +
          '</div>') +
    '</div>';
  }
  return html;
}

async function baixarOOrcamento(){
  const b = el('btnOrcamentoPdf');
  const antes = b.innerHTML;
  b.disabled = true;
  b.textContent = t('lv.baixando');
  try {
    const r = await baixando(API + '/estimativas/' + estimativa.id + '/orcamento.pdf?lingua=' +
      encodeURIComponent(Idioma.escolhido()), {
      headers: { Authorization: 'Bearer ' + Sessao.token() },
    });
    /* ★★★ o motivo que o servidor devolveu aparece, nunca trocado por um
       texto nosso dizendo que nao deu. */
    if (!r.ok) {
      let dito = '';
      try { const j = await r.json(); dito = (j && j.erro) || ''; } catch (e2) { dito = ''; }
      erroDaEstimativa = dito || t('lv.pdf_falhou');
      desenhar();
      return;
    }
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = t('lv.arquivo_orcamento') + '-' + estimativa.id + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  } catch (e) {
    erroDaEstimativa = e.message || t('lv.pdf_falhou');
    desenhar();
    return;
  } finally {
    /* ★★★ `finally`, e nao linha solta depois do `catch`: o `return` do
       `try` pulava a restauracao e o botao morria (leva 81, ver equipe/). */
    b.disabled = false;
    b.innerHTML = antes;
  }
}

async function estimar(){
  if (estimando) return;
  estimando = true; erroDaEstimativa = ''; perguntasQueFaltam = null;
  /* ★★★★★ O RELOGIO DA BARRA (leva 78). Um segundo e o passo certo: mais
     rapido gasta desenho a toa, mais devagar faz o contador pular numeros e
     a tela parece travada, que e justamente o que a barra veio resolver. */
  estimarComecouEm = Date.now();
  clearInterval(relogioDaBarra);
  relogioDaBarra = setInterval(function () {
    /* ★★★★ A GUARDA CONTRA O RELOGIO ORFAO: se por qualquer caminho
       `estimando` virar falso sem passar pelo `finally` (troca de tela,
       erro que ninguem previu), o intervalo continuaria redesenhando a tela
       para sempre, de segundo em segundo, gastando bateria do notebook do
       closer no meio da reuniao. */
    if (!estimando) { clearInterval(relogioDaBarra); relogioDaBarra = null; return; }
    desenhar();
  }, 1000);
  desenhar();
  try {
    const corpo = { oportunidade_id: OPORTUNIDADE };
    if (REUNIAO) corpo.reuniao_id = REUNIAO;
    /* ★★★ so vai quando ha mais de um para escolher; com um so, o servidor
       resolve e a tela nao precisa saber qual e. */
    const sel = el('campoServico');
    if (sel && sel.value) { corpo.servico = sel.value; servicoEscolhido = sel.value; }
    /* ★★★★★ ESTE PEDIDO ESPERA A IA ESCREVER O PROJETO INTEIRO, e com o
       teto curto de antes ele morria aos 20 segundos (leva 78). O servidor
       seguia trabalhando e gravava a estimativa depois, entao o closer via
       erro, clicava de novo e nascia uma segunda para a mesma oportunidade. */
    const r = await chamar('/estimativas', { method:'POST', body: JSON.stringify(corpo),
      tempo: window.TEMPO_IA });
    if (r.sem_modulos) {
      perguntasQueFaltam = r.perguntas || [];
      estimativa = null;
    } else {
      estimativa = r.estimativa || null;
      acimaDaFaixa = !!r.acima_da_faixa;
      noPiso = !!r.no_piso;
      pisoPagaMais = !!r.piso_paga_mais_que_o_trabalho;
      /* ★★★★★ O NUMERO DA FRASE E `trabalho_centavos`, e nao `preco_por_hora`.
         A leva 108 descobriu que `preco_por_hora_centavos` ja traz o piso do
         PRODUTO aplicado por dentro: no produto 9 ele vale R$ 20.000, entao a
         frase diria "este escopo soma R$ 20.000 de trabalho" para um site de
         R$ 2.580. O aviso perderia justamente o numero que o torna util. */
      trabalhoCentavos = Number(r.trabalho_centavos || 0);
      precoPorHora = Number(r.preco_por_hora_centavos) || 0;
    }
  } catch (e) {
    /* ★★★★ O QUE O SERVIDOR DISSE, e nao um texto nosso dizendo que nao deu:
       as recusas dele ensinam o passo (IA desligada, valor da hora sem
       cadastro, levantamento vazio), e trocar isso por uma frase generica
       deixaria o closer parado no meio da reuniao sem saber o que fazer. */
    erroDaEstimativa = e.message;
  }
  estimando = false;
  clearInterval(relogioDaBarra);
  relogioDaBarra = null;
  desenhar();
}

// ═══════════════════════════════════════════════════════════════════════════
// SALVAR, SOZINHO
// ═══════════════════════════════════════════════════════════════════════════
/* ★★★★★ O SELO E REDESENHADO SOZINHO, e nao pela tela inteira: redesenhar a
   tela a cada tecla tiraria o foco do campo que a pessoa esta digitando, no
   meio da reuniao. Esta e a razao de o selo ter id proprio. */
function pintarSelo(){
  const s = el('seloSalvo');
  if (!s) return;
  const novo = document.createElement('div');
  novo.innerHTML = seloDeSalvamento();
  s.replaceWith(novo.firstChild);
}

let esperando = null;
async function salvar(mudanca){
  salvando++; falhouSalvar = ''; pintarSelo();
  try {
    const corpo = Object.assign({}, mudanca);
    if (REUNIAO) corpo.reuniao_id = REUNIAO;
    const r = await chamar('/levantamentos/' + OPORTUNIDADE, { method:'PUT', body: JSON.stringify(corpo) });
    lev = r.levantamento || lev;
    falta = r.falta || falta;
    deQuantas = Number(r.de_quantas || deQuantas);
    salvoEm = Date.now();
  } catch (e) {
    /* ★★★★ O QUE O SERVIDOR DISSE, e nao um texto nosso dizendo que nao deu:
       se ele recusou o valor, o closer precisa saber qual campo arrumar. */
    falhouSalvar = e.message;
  }
  salvando--;
  pintarSelo();
  pintarAndamento();
}

/* ★★★ o contador tambem se redesenha sozinho, pelo mesmo motivo do selo. */
function pintarAndamento(){
  const a = document.querySelector('.andamento');
  if (!a) return;
  const novo = document.createElement('div');
  novo.innerHTML = andamento();
  a.replaceWith(novo.firstChild);
  for (const b of BLOCOS) {
    for (const [campo] of b.campos) {
      const entrada = el('c_' + campo);
      const dono = entrada ? entrada.closest('.campo') : null;
      if (!dono) continue;
      const chave = CHAVE_NO_SERVIDOR[campo] || campo;
      dono.classList.toggle('aberta', falta.indexOf(chave) >= 0);
    }
  }
}

function ligar(){
  document.querySelectorAll('[data-campo]').forEach(function (c) {
    const campo = c.getAttribute('data-campo');
    const manda = function () { salvar(montar(campo, c.value)); };
    /* ★★★★ SAI DO CAMPO, SALVA. E tambem salva sozinho depois de uma pausa,
       para quem digita a reuniao inteira num campo so e nunca sai dele: sem
       a pausa, fechar a aba perderia tudo o que nao tinha sido abandonado. */
    c.addEventListener('change', manda);
    c.addEventListener('input', function () {
      clearTimeout(esperando);
      esperando = setTimeout(manda, 1400);
    });
    c.addEventListener('blur', function () { clearTimeout(esperando); manda(); });
  });
  document.querySelectorAll('[data-simnao]').forEach(function (b) {
    b.addEventListener('click', function () {
      const campo = b.getAttribute('data-simnao');
      const cru = b.getAttribute('data-valor');
      const valor = cru === 'null' ? null : cru === 'true';
      const m = {}; m[campo] = valor;
      salvar(m).then(function () {
        b.parentElement.querySelectorAll('.escolha').forEach(function (o) {
          o.classList.toggle('ativa', o === b);
        });
      });
    });
  });
  /* ★★★ AQUI FICAVA O BOTAO DE ADOTAR O PRECO POR HORA, e ele saiu com a
     regra que o justificava (leva 77): a conta por hora virou o preco, e
     nao ha mais um segundo numero para o closer escolher. O `ligar` de um
     botao que nao e mais desenhado e lixo que engana quem vier depois. */

  /* ★★★★★ LIGAR E DESLIGAR MODULO (leva 82). O clique manda a lista inteira
     para a rota de ajuste, que recalcula preco e prazo e devolve a
     estimativa nova: a conta e feita num lugar so, no servidor, e a tela
     nunca soma nada por conta propria.

     ★★★★ E O MODULO DESLIGADO VIAJA COM HORA ZERO, mantendo nome e texto.
     Assim o preco cai de verdade e o closer continua vendo o que tirou, para
     religar se o cliente voltar atras. Mandar a lista sem ele apagaria o
     texto que a IA escreveu, e religar exigiria estimar tudo de novo. */
  document.querySelectorAll('[data-modulo]').forEach(function (b) {
    b.addEventListener('click', async function () {
      const i = Number(b.getAttribute('data-modulo'));
      const lista = (estimativa.modulos || []).map(function (m, j) {
        const desligado = j === i ? !(m.desligado === true) : (m.desligado === true);
        return {
          nome: m.nome, entrega: m.entrega || m.descricao || '',
          complexidade: m.complexidade || 'media',
          /* ★★★ `horas_cheias` guarda o tamanho original para o religar
             devolver o mesmo modulo, e nao um de zero hora. */
          horas_cheias: Number(m.horas_cheias || m.horas) || 0,
          horas: desligado ? 0 : (Number(m.horas_cheias || m.horas) || 0),
          desligado: desligado,
        };
      });
      document.querySelectorAll('[data-modulo]').forEach(function (x) { x.disabled = true; });
      try {
        const r = await chamar('/estimativas/' + estimativa.id + '/modulos', {
          method: 'PUT', body: JSON.stringify({ modulos: lista }),
        });
        estimativa = r.estimativa || estimativa;
        erroDaEstimativa = '';
      } catch (e) {
        erroDaEstimativa = e.message;
      }
      desenhar();
    });
  });

  /* ★★★★★ A DECISAO SOBRE O BONUS (leva 77). Os dois botoes chamam a MESMA
     rota com acoes diferentes: recusar nao e simplesmente nao clicar em
     aprovar. Deixar o closer sem o botao de recusar faria o cartao ficar na
     tela a reuniao inteira pedindo uma decisao que ele ja tomou.

     ★★★★ RECUSAR NAO APAGA O TEXTO: ele volta com um clique se tiver sido
     engano, e continua sendo o registro do que a IA ofereceu naquela
     conversa. Quem decide isso e o servidor; aqui so se manda a acao. */
  function decidirOBonus(qual) {
    const id = qual === 'aprovar' ? 'btnBonusSim' : 'btnBonusNao';
    const b = el(id);
    if (!b) return;
    b.addEventListener('click', async function () {
      const sim = el('btnBonusSim');
      const nao = el('btnBonusNao');
      if (sim) sim.disabled = true;
      if (nao) nao.disabled = true;
      try {
        const r = await chamar('/estimativas/' + estimativa.id + '/bonus', {
          method: 'PUT',
          body: JSON.stringify({ acao: qual }),
        });
        estimativa = r.estimativa || estimativa;
        /* ★★★ recusado, o cartao sai da tela: o bonus continua guardado no
           servidor, mas quem recusou nao precisa continuar olhando para ele
           no meio da reuniao. */
        if (qual === 'recusar' && estimativa.bonus) estimativa.bonus = null;
        erroDaEstimativa = '';
      } catch (e) {
        /* ★★★★ O QUE O SERVIDOR DISSE, e nao um texto nosso: a recusa dele
           ensina o passo (proposta ja enviada, estimativa sem bonus), e
           trocar por uma frase generica deixaria o closer parado. */
        erroDaEstimativa = e.message || t('lv.bonus_erro');
      }
      desenhar();
    });
  }
  decidirOBonus('aprovar');
  decidirOBonus('recusar');

  /* ★★★★★ O CLIQUE QUE A MIGRACAO 062 PROMETEU E NUNCA EXISTIU. O comentario
     dela diz que *"trocar e possivel, por clique do closer, nunca sozinho"*, e
     o congelamento foi construido contando com esta saida.

     ★★★★ ELE ESPERA A IA, com o mesmo teto do estimar: a troca chama o modelo
     de novo, e sem `tempo` a chamada morreria no teto curto no meio da reuniao
     (licao da leva 78).

     ★★★★ E O BOTAO VOLTA NO `finally`: o `return` do `try` pulava a restauracao
     e o botao ficava morto na tela (licao da leva 81). */
  (function pedirOutroBonus() {
    const b = el('btnBonusTrocar');
    if (!b) return;
    b.addEventListener('click', async function () {
      const antes = b.textContent;
      b.disabled = true;
      b.textContent = t('lv.bonus_trocando');
      const sim = el('btnBonusSim');
      const nao = el('btnBonusNao');
      if (sim) sim.disabled = true;
      if (nao) nao.disabled = true;
      try {
        const r = await chamar('/estimativas/' + estimativa.id + '/bonus/trocar', {
          tempo: window.TEMPO_IA,
          method: 'POST',
          body: '{}',
        });
        estimativa = r.estimativa || estimativa;
        erroDaEstimativa = '';
      } catch (e) {
        erroDaEstimativa = e.message || t('lv.bonus_erro');
      } finally {
        b.disabled = false;
        b.textContent = antes;
      }
      desenhar();
    });
  })();

  const estimarBtn = el('btnEstimar');
  if (estimarBtn) estimarBtn.addEventListener('click', estimar);
  const pdfBtn = el('btnOrcamentoPdf');
  if (pdfBtn) pdfBtn.addEventListener('click', baixarOOrcamento);
  const porDentro = el('btnPorDentro');
  if (porDentro) porDentro.addEventListener('click', function () {
    porDentroAberto = !porDentroAberto;
    el('porDentro').classList.toggle('aberta', porDentroAberto);
  });
  /* ★★★★★ O APLICATIVO E UM INTERRUPTOR, nao uma escolha entre varias.
     A versao anterior reusava a pintura do sim/nao, que acende UM botao e
     apaga os vizinhos. Aqui nao ha vizinho para apagar, e apagar Web e
     Mobile ao acender o aplicativo foi metade do que ele viu como "nao
     esta selecionando": dois selos se apagavam no mesmo clique.

     ★★★★ A LEITURA VEM DO `lev`, sempre, e nao do DOM. Depois de salvar o
     `lev` e a verdade, e o botao se pinta a partir dele. */
  document.querySelectorAll('[data-plataforma-app]').forEach(function (b) {
    b.addEventListener('click', function () {
      const tinha = !!(lev && lev.plataforma === 'web_mobile_app');
      /* ★★★ desligar o aplicativo volta para `web_mobile`, e NUNCA para
         null: a plataforma e sempre pelo menos web e mobile, porque o
         sistema nasce responsivo. Mandar null aqui apagaria uma resposta
         que o cliente nem precisa dar. */
      const virar = tinha ? 'web_mobile' : 'web_mobile_app';
      salvar({ plataforma: virar }).then(function () {
        const ligado = !!(lev && lev.plataforma === 'web_mobile_app');
        b.classList.toggle('ativa', ligado);
        b.setAttribute('aria-pressed', ligado ? 'true' : 'false');
      });
    });
  });
}

function montar(campo, valor){
  const m = {};
  if (campo === 'usuarios_qtd' || campo === 'revenda_clientes') {
    m[campo] = valor === '' ? null : valor;
  } else m[campo] = valor;
  return m;
}


/* ═══════════════════════════════════════════════════════════════════════════
   A PORTA DE ENTRADA
   ═══════════════════════════════════════════════════════════════════════════
   ★★★★ O ESTADO E ZERADO A CADA MONTAGEM. Sem isto, abrir a reuniao B depois
   da A mostraria por um instante as respostas da A na tela, com o cliente da
   B olhando. */
function montarNo(alvo, opcoes) {
  const o = opcoes || {};
  porOEstilo();
  ALVO = typeof alvo === 'string' ? el(alvo) : alvo;
  if (!ALVO) return;
  OPORTUNIDADE = Number(o.oportunidade_id || 0);
  REUNIAO = Number(o.reuniao_id || 0);
  aoMudar = typeof o.aoMudar === 'function' ? o.aoMudar : function () {};
  lev = null; falta = []; deQuantas = 0; sugestao = {}; erro = '';
  salvando = 0; salvoEm = null; falhouSalvar = '';
  estimativa = null; estimando = false; erroDaEstimativa = '';
  /* ★★★ desmontar a tela tem de parar o relogio: o modulo e remontado a
     cada abertura, e um intervalo por abertura se acumula em silencio. */
  clearInterval(relogioDaBarra); relogioDaBarra = null; estimarComecouEm = 0;
  perguntasQueFaltam = null; porDentroAberto = false;
  servicos = []; servicoEscolhido = '';
  carregar();
}

return {
  montar: montarNo,
  /* ★★★ a hospedeira pergunta se ja ha estimativa para decidir o que mostrar
     no resto do card, sem precisar refazer a chamada. */
  estimativa: function () { return estimativa; },
};

})();
