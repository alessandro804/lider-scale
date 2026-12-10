// ═══════════════════════════════════════════════════════════════════════════
// QA · esperar pelo que tem de acontecer, e nao pelo relogio
// ═══════════════════════════════════════════════════════════════════════════
// ★★★★★ ISTO NASCEU DE UM PORTAO FICANDO VERMELHO COM O CODIGO CERTO. Na
//   leva 94, a suite do saldo reprovou no runner do GitHub dizendo "a tela
//   ficou nos esqueletos", e a prova de que era mentira estava na propria
//   saida, duas linhas abaixo: "a batida mudou a lista de 0 para 2". A lista
//   TINHA desenhado. Ela desenhou depois de eu ja ter medido.
//
//   A suite esperava 1500 ms fixos depois da carga. Nesta maquina da, no
//   runner do GitHub nao dava. O numero nao estava errado: o numero estava
//   adivinhando.
//
// ★★★★★ PORTAO QUE FICA VERMELHO DE VEZ EM QUANDO E PIOR QUE PORTAO NENHUM,
//   porque ensina a ignorar vermelho. Depois da terceira falha sem causa, a
//   pessoa aperta "re-run" por reflexo, e no dia em que o vermelho for de
//   verdade ela vai apertar "re-run" tambem.
//
// ★★★★ ENTAO NINGUEM MAIS ESPERA TEMPO: espera-se o FATO. O limite existe so
//   para a suite terminar quando o fato nao acontece, e quando estoura o
//   limite isso E a falha, com a espera dita no texto para quem for ler
//   saber que nao foi pressa.
'use strict';

async function esperarPor(condicao, opcoes) {
  const o = opcoes || {};
  const limite = o.limite || 15000;
  const intervalo = o.intervalo || 50;
  const comecou = Date.now();

  for (;;) {
    let pronto = false;
    try { pronto = !!(await condicao()); } catch (e) { pronto = false; }
    if (pronto) return { ok: true, esperou: Date.now() - comecou };
    if (Date.now() - comecou >= limite) return { ok: false, esperou: Date.now() - comecou };
    await new Promise((r) => setTimeout(r, intervalo));
  }
}

module.exports = { esperarPor };
