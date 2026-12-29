// ═══════════════════════════════════════════════════════════════════════════
// A BUSCA DA AJUDA · uma so, no painel e nas paginas publicas
// ═══════════════════════════════════════════════════════════════════════════
// Recebe os guias como { id, t: titulo, r: resumo, resto } e devolve os que
// respondem, do melhor para o pior.
'use strict';
window.AjudaBusca = (function () {
  const limpo = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* ★★★ A PESSOA ESCREVE FRASE, E NAO TERMO: "como mando mensagem". Palavra de
     ligacao sai da conta, e o fim da palavra tambem, para "mando" achar "mandar". */
  const LIGACAO = ('como que para por uma uns com sem dos das nos nas meu minha meus minhas seu sua faco fazer quero preciso posso onde qual quando ' +
    'how the can and for with what where when does want need from into our your ' +
    'puedo hacer hago quiero necesito donde cual cuando los las del una mis').split(' ');
  function procurar(termo, itens) {
    const palavras = limpo(termo).split(/[^a-z0-9]+/).filter((p) => p.length > 2 && LIGACAO.indexOf(p) < 0)
      .map((p) => (p.length > 7 ? p.slice(0, -3) : p.length > 4 ? p.slice(0, -1) : p));
    if (!palavras.length) return [];
    return itens.map(function (g) {
      const titulo = limpo(g.t); const resumo = limpo(g.r); const resto = limpo(g.resto);
      let pontos = 0;
      for (const p of palavras) {
        const v = titulo.includes(p) ? 9 : resumo.includes(p) ? 4 : resto.includes(p) ? 1 : 0;
        pontos += v || -3;
      }
      return { id: g.id, guia: g, pontos: pontos };
    }).filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos).slice(0, 8);
  }
  return { procurar: procurar };
}());
